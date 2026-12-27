"""Generate the sky cards' QR codes, or check the exported posters at sharing sizes."""
import io
import sys
from pathlib import Path

import qrcode
import zxingcpp
from PIL import Image

site = 'https://qianyiliu-lab.github.io/stony-brook-3d/between-classes/'
args = [a for a in sys.argv[1:] if not a.startswith('--')]
out = Path(args[0] if args else 'docs/between-classes/share')
out.mkdir(parents=True, exist_ok=True)

for lang in ['en', 'zh']:
    tag = lang.upper()
    # The browser opens a small comparison. Loading the walk is optional.
    url = f'{site}?lang={lang}#sky'
    code = out / f'QR-Sky-{tag}.png'
    checks = [(code, (220,))]
    if '--verify' in sys.argv:
        checks.append((out / f'Sky-{tag}.png', (900, 720, 540)))
    else:
        grid = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=24, border=5)
        grid.add_data(url)
        grid.make(fit=True)
        grid.make_image(fill_color='#182d40', back_color='white').save(str(code))
        print(tag, len(grid.get_matrix()), url)
    for file, sizes in checks:
        image = Image.open(file).convert('RGB')
        for width in (image.width, *sizes):
            frame = image
            if width != image.width:
                frame = image.copy()
                frame.thumbnail((width, width * 2))
                buf = io.BytesIO()
                frame.save(buf, quality=78, format='JPEG')
                buf.seek(0)
                frame = Image.open(buf)
            hit = zxingcpp.read_barcode(frame)
            if not hit or hit.text != url:
                raise ValueError((file, frame.size, 'Unexpected QR result'))
            print(file.name, frame.size, 'OK')
