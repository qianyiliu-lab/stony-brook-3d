"""Stereo room, orchestral desk EQ, score automation and summing."""
import numpy as np
from scipy import signal
from session import SR, TEMP, T, LOOP_S, time_at
from audio import ease, amplitude, sec, db, pan, filt, transfer, rms, TAU

# Each stem has a fader, room send in dB and high-pass corner (Hz).
DESKS = {
    "left":       (-1.35,-10.6,40), "right":     (-.15,-9.3,86),
    "mechanics":  (-1.5,-13.0,47),  "plucked":   (-.45,-8,116),
    "inner":      (-2.25,-8.4,93),  "cantabile": (-1.7,-8.35,85),
    "wind":       (-1.5,-9,89),     "foundation":( .25,-15.5,32),
    "motion":     (-1.1,-10.1,73),  "pizz":      ( .0,-10.6,78),
    "concert":    (-.35,-8.2,29),   "frame":     (-1.4,-9.5,48),
    "brush":      (-4.65,-12.2,800), "metal":    (-1.95,-8.4,260)
}


def peaking(x,hz,width,gain):
    # RBJ peaking EQ
    a=10**(gain/40)
    w=TAU*hz/SR
    b=-2*np.cos(w)
    k=np.sin(w)/(2*width)
    return signal.lfilter([1+k*a,b,1-k*a],[1+k/a,b,1-k/a],x,axis=0)


def impulse(seed):
    # Four independent decay rates. High frequencies die sooner than the broad
    # floor and ceiling return. Early reflections retain a wider stereo image.
    rng=np.random.default_rng(seed)
    t=sec(4.45)
    start=ease((t-.024)/.052)
    x=rng.normal(size=len(t))
    y=np.zeros(len(t))
    prior=np.zeros(len(t))
    for cut,rt,weight in [(290,2.97,.76),(1420,2.67,.94),(3940,2.16,.93),(9600,1.48,.63)]:
        low=signal.sosfiltfilt(signal.butter(2,cut,fs=SR,output='sos'),x)
        decay=start*np.exp(-6.908*t/rt)
        y+=(low-prior)*decay*weight/np.linalg.norm(decay)
        prior=low
    y=filt(y,93,'high')
    # Interleave diffused early energy, then a scattering of distinct surfaces.
    for pos,amp in [(.016,.21),(.023,.205),(.032,-.175),(.035,.11),(.044,-.156),
                    (.055,.184),(.062,.155),(.074,-.164),(.091,.098),(.108,.091)]:
        c=round(SR*(pos+rng.uniform(-.0029,.0029)))
        y[c]+=amp
        taps=rng.standard_normal(190)
        y[c:c+len(taps)]+=taps*(.45*amp/np.linalg.norm(taps))
    return filt(y,10800).astype(np.float32)


def room(send,loop=False):
    # Stereo-to-stereo room including cross-stage early and late arrivals.
    # The causal convolution uses one period of history for the loop's first sample.
    buf=np.vstack((send[-SR*5:],send)) if loop else send
    y=np.zeros_like(buf)
    for ch in range(2):
        for j,amount in enumerate((.93,.41)):
            h=impulse(7821+ch*107+j*191)
            h*=amount
            y[:,ch]+=signal.oaconvolve(buf[:,ch^j],h,mode="full")[:len(buf)]
    return y[-len(send):]


def depth(t,loop=False):
    # A felt beater and a tuned, low resonance, with an air gap in front of the piano.
    dest=np.zeros((len(t),2),dtype=np.float32)
    if loop:
        return dest
    for k, m, level in [(0,26,-32.5),(2,35,-34),(4,30,-35),(10,35,-32),
                        (16,35,-34),(20,30,-33.5),(24,26,-31),(28,33,-33),
                        (30,31,-29.7),(32,28,-31),(34,26,-28)]:
        tt=sec(2.3)
        f=440*2**((m-69)/12)
        phase=TAU*f*(tt+.011*(1.-np.exp(-27*tt)))
        env=ease(tt/.042)*np.exp(-2.13*tt)*ease((2.3-tt)/.6)
        y=(np.sin(phase)+.19*np.sin(2*phase+.9))*env
        start=T[k]+(.214 if k==0 else .008)
        transfer(dest,start,pan(y,0.)*amplitude(level)/rms(y[:SR//5]))
    return dest


def mix(loop=False):
    folder=TEMP/('web' if loop else 'film')
    t=sec(LOOP_S if loop else T[-1])
    dest=depth(t,loop)
    send=np.zeros_like(dest)
    for part,(fader,aux,hp) in DESKS.items():
        if part=="concert" and loop:
            continue
        track=np.load(folder/f"{part}.npy")
        assert track.shape==dest.shape
        if loop:
            track=np.vstack((track[-SR:],track))
        track=filt(track,hp,"high")
        if part in ('inner','cantabile','motion'):
            track=peaking(track,2750,.94,-1.45 if part=='cantabile' else -1.25)
        elif part in ('left','right'):
            track=peaking(track,550,.74,-1.05)
            track=peaking(track,3800,.66,1.25)
        elif part in ('foundation','concert'):
            track=peaking(track,57,.73,1.75)
        elif part=='wind':
            track=peaking(track,870,.75,-1.1)
        if loop:
            track=track[-len(t):]
        track*=amplitude(fader)
        dest+=track
        if part in ('inner','right','left','cantabile') and not loop:
            u=ease((t-T[16])/2.5)*ease((T[20]+.76-t)/1.35)
            send+=amplitude(aux+1.35*u)[:,None]*track
        else:
            send+=amplitude(aux)*track
    verb=room(send,loop)
    print("direct / room RMS",round(db(rms(dest)),2),round(db(rms(verb)),2),flush=True)
    dest+=verb
    if not loop:
        # The narrative carries across cuts. Expose the grass and water shots,
        # hold the contrast through the piano solo, then let the finale open up.
        anchors=np.array([0,1,2,3.7,6.5,7.8,8.3,9.4,10.5,12.5,14.1,15.6,16.4,17.4,17.9,
                          18.07,19.8,20.6,22.5,24.6,25.7,26.4,27.5,28.4,30.3,31.7,
                          32.4,33.6,34.2,35.4,36])
        levels=[.25,.35,.85,.55,.05,-.2,-.05,-.05,.35,.25,-.27,.03,.4,.54,.08,
                .16,.27,.21,.08,.33,-.08,-.28,-.18,.15,.6,.6,.35,-.2,.33,-.32,-.6]
        g=np.interp(t,[time_at(4*v) for v in anchors],levels)
        dest*=(amplitude(g)*ease(t/.009)*ease((T[-1]-t)/1.75))[:,None]
    else:
        dest=np.vstack([dest[-SR:],dest])
    dest=peaking(dest,127,.76,.84)
    dest=peaking(dest,356,.82,-.91)
    dest=peaking(dest,8000,.78,1.32)
    dest=filt(dest,26,"high",2)
    return dest[-len(t):].astype(np.float32)
