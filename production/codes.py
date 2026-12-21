"""Generate and validate first-party QR codes. pip install qrcode pillow zxing-cpp"""
from pathlib import Path
import sys
import qrcode, zxingcpp
from PIL import Image
base = 'https://qianyiliu-lab.github.io/stony-brook-3d/'
out = Path(__file__).resolve().parents[1]/'docs'/'qr'
out.mkdir(exist_ok=True)
for key,suffix in [('center','#isc'),('campus','')]:
    url = base+suffix
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H,box_size=32,border=5)
    qr.add_data(url)
    qr.make(fit=True)
    file = out/(key+'.png')
    if '--verify' not in sys.argv:
        qr.make_image(fill_color='#132636',back_color='white').save(str(file))
        grid=qr.get_matrix()
        n=len(grid)
        path=''.join(f'M{x} {y}h1v1h-1z' for y,row in enumerate(grid) for x,b in enumerate(row) if b)
        (out/(key+'.svg')).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" width="1024" height="1024" shape-rendering="crispEdges"><title>{url}</title><rect width="{n}" height="{n}" fill="white"/><path fill="#132636" d="{path}"/></svg>',encoding='utf8')
    for f in [file]+([out/(key+'-poster.png')] if '--verify' in sys.argv else []):
        im=Image.open(f)
        test=im.copy()
        test.thumbnail((720,1080) if 'poster' in f.name else (196,196))
        for i in (im,test):
            b=zxingcpp.read_barcode(i)
            assert b and b.text==url, (f,i.size)
            print(f.name,i.size,b.text)
