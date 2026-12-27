"""Check the image actually saved by a visitor at common phone sharing sizes."""
import io
import json
import sys
from pathlib import Path
from PIL import Image
import zxingcpp

root = Path(sys.argv[1])
rows = json.loads((root / 'links.json').read_text())
failed = []
for row in rows:
    for label, trials in [('card', [900, 720, 540]), ('qr', [220, 165])]:
        image = Image.open(root / row[label]).convert('RGB')
        for width in [image.width, *trials]:
            frame = image
            if width != image.width:
                frame = image.resize((width, round(image.height * width / image.width)), Image.Resampling.LANCZOS)
                stream = io.BytesIO()
                frame.save(stream, quality=76, format='JPEG')
                stream.seek(0)
                frame = Image.open(stream)
            hit = zxingcpp.read_barcode(frame)
            if not hit or hit.text != row['href']:
                failed.append((row[label], width))
    print(row['card'], row['href'].split('#')[-1])
print('Checked', len(rows) * 7, 'QR scans including JPEG copies')
if failed:
    raise ValueError(failed)
