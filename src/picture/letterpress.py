"""Preview real animation and editor frames through the text and grade path."""
from grading import *
from negative import plan
CINEMA=FP/'web'
def trial(tall=False):
    size=(612,1088) if tall else (1376,774)
    ui=FP/'ui'/('tall03' if tall else 'wide03')
    old=CINEMA/('slateB' if tall else 'slateA')
    topo=CINEMA/('topoE' if tall else 'topoD')
    re=FP/'ui'/('tall04' if tall else 'wide04')
    cut=plan('film',tall)
    out=FP/'titles'/('tall' if tall else 'wide')
    out.mkdir(exist_ok=True)
    sources={
        73:old/'aperture_0059.jpg',
        177:topo/'returns_0039.jpg',
        284:topo/'survey_0050.jpg',
        382:topo/'relief_0026.jpg',
        438:(CINEMA/('topoE' if tall else 'topoD')/'returns_0000.jpg'),
        504:ui/'wind_0024.png',
        641:ui/'panels_0041.png',
        681:ui/'brick_0021.png',
        979:FP/'plates/layout/assemble_0019.png',
        1034:FP/'ui'/('frontDeskV' if tall else 'frontDesk')/'develop_0099.png',
        1589:re/'plumage_0029.png',
        1633:re/'wake_0025.png',
        2048:old/'dawn_0000.jpg',
        2122:old/'dawn_0119.jpg',
    }
    with Printer(size,words=True) as lab:
        W,H=size
        for t,path in sources.items():
            if not path.is_file():
                print('Missing',path.relative_to(ROOT));continue
            p=next(v for v in cut if v.at<=t<v.tail)
            graph=f'scale={W}:{H}:flags=lanczos:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1'
            buf=subprocess.check_output(command(['-threads',2,'-i',path,'-vf',graph,'-f','rawvideo','-pix_fmt','rgb48le','-']))
            raw=lab.print(buf,recipe(p),t,fade=ease((2160-t-.5)/31.))
            target=out/f'{t}.png'
            subprocess.run(command([*from_pixels(*size),'-frames:v',1,'-pix_fmt','rgb24','-compression_level',2,target]),input=raw,check=True)
    print('Proofed',out)
if __name__=='__main__':
    trial(False)
    trial(True)
