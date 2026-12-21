"""Build the same cut-through from the original Melville sources for both viewers."""
from pathlib import Path
base=Path(__file__).resolve().parent.parent
src=base/'src'
out=base/'docs/tour'
def read(f):return (src/f).read_text('utf-8')
lib=read('interiors/library.js')
at='restrict(-39.217,35.153,-38.773,47.451,.48,4.073,brick,0xc1a78f);'
assert at in lib
lib=lib.replace(at,'''restrict(-39.217,35.153,-38.773,41.99,.48,4.073,brick,0xc1a78f);
 restrict(-39.217,46.274,-38.773,47.451,.48,4.073,brick,0xc1a78f);
 restrict(-39.217,41.99,-38.773,46.274,3.543,4.073,brick,0xc1a78f);''')
lib=lib.replace('D.library=room;return room;', 'D.library=room;if(!D.localEdition)linkS1450(T,D,room);return room;')
(out/'melville.js').write_text(lib,encoding='utf8')
quick=lib.split('function melvilleGlazing(')[0]
files=['fabric.js','interiors/rooms.js','interiors/ficus.js','interiors/joinery.js','interiors/reading.js']
code='function interiorWing(T,scene,center){\nconst D={localEdition:true,fromLawn:(x,z)=>[x,z]};\n'
code+='\n'.join(read(f) for f in files)+'\n'+quick
code+="""
const hall=addMelville(T,scene,D);
hall.root.rotation.y=0;hall.root.position.set(35.465,-.48,-47.56);
hall.root.updateMatrixWorld(true);
linkS1450(T,D,hall,center);
return hall;
}
"""
(out/'wing.js').write_text(code,encoding='utf8')
