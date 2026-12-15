"""Build disposable native and geometry test drivers isolated from production."""
from pathlib import Path
import sys
HERE=Path(__file__).resolve().parent
BASE=HERE.parent

def clone(name,edits,folder=BASE):
    file=folder/name
    source=file.read_text(encoding='utf8')
    for before,after in edits:
        if before not in source:raise ValueError((name,before))
        source=source.replace(before,after)
    (HERE/name).write_text(source,encoding='utf8')

def actor_target(lod):
    return [('cast/people-data.js','cast/look/cache/'+('cast-lod.js' if lod else 'people-data.js')),
            ('../three.min','../../three.min'),
            ("'people.js'","'cast/look/people.js'")]

def hands(lod=False):
    alternate=[('cast/people-dev.js','cast/look/people.js')]
    for file in ('check','steps','seating-check','desk-check'):
        check=[('cast/samples.json','cast/look/cache/samples.json')] if file=='check' else []
        clone(file+'.cjs',actor_target(lod)+alternate+check)
    roster=[('cast/cache/scene-actors.json','cast/look/cache/scene-actors.json')] if lod else []
    clone('palms.cjs',actor_target(lod)+alternate+roster+[('cast/cache/palms.json','cast/look/cache/palms.json')])
    clone('palms.py',[("str(HERE/'packages')","str(BASE/'packages')"),
        ('HERE=Path(__file__).resolve().parent','HERE=Path(__file__).resolve().parent\nBASE=HERE.parent'),
        ("HERE/'people-data.js'","HERE/'cache'/'people-data.js'"),
        ("actors=json.loads((HERE/'cache'/'palms.json').read_text())",
         "actors=json.loads((HERE/'cache'/('gestures.json' if 'gestures' in sys.argv else 'palms.json')).read_text())")])

def blanket(lod=False):
    clone('lawn-check.cjs',actor_target(lod)+[
        ('cast/people-dev.js','cast/look/people.js'),
        ('cast/cache/blanket.json','cast/look/cache/blanket.json'),
        ('n:Array.from(cloth.geometry.attributes.normal.array),geometries', 'n:Array.from(cloth.geometry.attributes.normal.array),ground:Array.from({length:P.count},(_,k)=>D.floorY(P.getX(k),P.getZ(k))),geometries')])
    clone('bake-blanket.py',[("HERE/'packages'","HERE.parent/'packages'"),("cwd=HERE.parent","cwd=HERE.parent.parent"),("HERE/'people-dev.js'","HERE/'people.js'"),("assert len(p)==161*117", """assert len(p)==161*117
a=np.arange(161*117).reshape(117,161)[:-1,:-1].ravel()
cloth=np.vstack((np.stack((a,a+161,a+1),axis=1),np.stack((a+1,a+161,a+162),axis=1)))
geometry.append(TriangleMesh(scene,p,np.ascontiguousarray(cloth,'i4')))""")])

def native(lod=True):
    js='cast-lod.js' if lod else 'people-data.js'
    replay=[] if "require('./replay.cjs')" in (BASE/'sample-motion.cjs').read_text(encoding='utf8') else [
        ("D.interiorPeople=input.interiorPeople;", "require('./replay.cjs')(D,input);\nD.interiorPeople=input.interiorPeople;")]
    clone('sample-motion.cjs',actor_target(lod)+replay+[('cast/cache/scene-actors.json','cast/look/cache/scene-actors.json'),("path.resolve(__dirname,'..')","path.resolve(__dirname,'../..')")])
    clone('native-test.cjs',[('cast/cache/scene-actors.json','cast/look/cache/scene-actors.json'),('cast/fitting.html','cast/look/fitting.html'),('cast/cache/native-actors.glb','cast/look/cache/native-actors.glb')])
    clone('fitting.html',[('../three.min','../../three.min'),('src="people-data.js"','src="cache/'+js+'"'),('src="people-dev.js"','src="people.js"')])
    clone('verify-motion.py',[("ROOT=HERE.parent","ROOT=HERE.parents[1]"),("m.activate(scene,ROOT,strict=not partial)","m.activate(scene,ROOT,strict=not partial,archive=HERE/'motion.npz')")])
    if "MASK='Dressed portrait zones'" in (BASE/'motion.py').read_text(encoding='utf8'):
        clone('key-motion.py',[("HERE/'people-data.js'","HERE/'cache'/'"+js+"'")])
        clone('lod.mjs',[("from './tools/","from '../tools/")])
        shader=(HERE/'character_shader.py').read_text(encoding='utf8')
        shader=shader[shader.index('MASK='):shader.index('def stage(')]
        template=(BASE/'motion.py').read_text(encoding='utf8')
        source=template[:template.index('MASK=')]+shader+'\n'+template[template.index('def _bind('):]
        (HERE/'motion.py').write_text(source,encoding='utf8')
        return
    clone('key-motion.py',[("HERE/'people-data.js'","HERE/'cache'/'"+js+"'"),("geometry[prefix+'w']=skin","geometry[prefix+'w']=skin\n        geometry[prefix+'tint']=tint")])
    clone('lod.mjs',[("from './tools/","from '../tools/"),
        ("attr[q+5+chan]+=weights[i*4+j]/255","""if(joint<34)attr[q+5+chan]+=weights[i*4+j]/255;
      else{
        const parent=[5,11,8,14][joint-34];
        attr[q+5+parent]+=weights[i*4+j]/510;
        attr[q+6+parent]+=weights[i*4+j]/510
      }""")])
    shader=(HERE/'character_shader.py').read_text(encoding='utf8')
    shader=shader[shader.index('MASK='):shader.index('def stage(')]
    clone('motion.py',[
        ("bag=src[prefix+'bag'],maps={})","bag=src[prefix+'bag'],maps={},\n                          tint=src[prefix+'tint'] if prefix+'tint' in src else None)"),
        ("['Body','Face','Hands']","['Body','Face','Hands','Bend corrections']"),
        ("elif i==23:tail=head+[0,-.068,-.045]","elif i==23:tail=head+[0,-.068,-.045]\n                elif i>=34:tail=head+(rest[meta['parents'][i]]-head)*.157"),
        ("else 1 if i<24 else 2].assign","else 1 if i<24 else 2 if i<34 else 3].assign"),
        ("def _bind(body,rig,tpl,row,names):",shader+"\ndef _bind(body,rig,tpl,row,names):"),
        ("_,verts,normals,batches=_matching(data,tpl,row['unpacked'])","by_vertex,verts,normals,batches=_matching(data,tpl,row['unpacked'])"),
        ("    data.vertices.foreach_set('co',verts)","""    if tpl.get('tint') is not None:
        mark_mesh(body,tpl['tint'][by_vertex])
        studio(body.data.materials[0])
    data.vertices.foreach_set('co',verts)"""),
        ("    mod.use_bone_envelopes=False;mod.use_vertex_groups=True","""    mod.use_bone_envelopes=False;mod.use_vertex_groups=True
    for lens in body.children:
        if not lens.name.startswith('Fitted spectacle lenses') or lens.type!='MESH':continue
        if lens.data.users>1:lens.data=lens.data.copy()
        lens.data.transform(Matrix.Translation(Vector(tpl['rest'][4])))
        lens.matrix_parent_inverse=Matrix.Identity(4)
        lens.matrix_basis=Matrix.Identity(4)
        lens.vertex_groups.clear()
        head=lens.vertex_groups.new(name=names[4])
        head.add(list(range(len(lens.data.vertices))),1.,'REPLACE')
        modifier=lens.modifiers.new('Head tracking','ARMATURE')
        modifier.object=rig;modifier.use_vertex_groups=True;modifier.use_bone_envelopes=False
        lens.visible_shadow=False
        if lens.data.materials:optics(lens.data.materials[0])"""),
        ("def activate(scene,root,*,strict=True):","def activate(scene,root,*,strict=True,archive=None):"),
        ("with np.load(Path(root)/'cast'/'motion.npz',allow_pickle=False) as source:","with np.load(archive or Path(root)/'cast'/'motion.npz',allow_pickle=False) as source:")])

if __name__=='__main__':
    if '--native' in sys.argv:native('--lod' in sys.argv)
    hands('--lod' in sys.argv)
    blanket('--lod' in sys.argv)
