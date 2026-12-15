"""Editable vector inscriptions. Shape proportions use the Library history photo."""
from pathlib import Path
import sys,json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from frontage.manufacture import line,FontProperties,findfont
font=FontProperties(family='DejaVu Serif',weight='regular')
assert 'DejaVuSerif' in findfont(font)
names=[line('Frank Melville, Jr. Memorial',2.196,1.391,.104,.0048,font),
       line('Library',1.844,1.417,.281,.0063,font)]
Path(__file__).with_name('lettering.js').write_text('const melvilleInlay='+json.dumps(names,separators=(',',':'))+';\n',encoding='ascii')
print(len(names[0]),len(names[1]))
