"""Bake only the architectural letter outlines. Keep all buildings in metres."""
from pathlib import Path
import subprocess,json
from matplotlib.font_manager import FontProperties
from matplotlib.textpath import TextPath
from shapely.geometry import Polygon
import matplotlib
here=Path(__file__).resolve().parent
def outlines(text):
    if text in ('SIMONS CENTER FOR GEOMETRY AND PHYSICS', 'WALTER J. HAWRYS CAMPUS RECREATION CENTER'):
        text=' '.join(text)
    path=TextPath((0,0),text,size=22,prop=FontProperties(family='DejaVu Sans',weight='normal'))
    g=path.get_extents()
    rings=[Polygon(a).simplify(.081) for a in path.to_polygons() if len(a)>3]
    def pack(p):
        return [round(10000*((x-origin)/span-.5)) for q in list(p.exterior.coords)[:-1]
                for x,origin,span in [(q[0],g.x0,g.width),(q[1],g.y0,g.height)]]
    return [[pack(p)]+[pack(h) for h in rings if h.exterior.is_ccw and p.contains(h)]
            for p in rings if not p.exterior.is_ccw]
def text(file):
    return (here/file).read_text(encoding='utf8')
source=text('quad_frame.js').replace('/* @paving */',text('quad_paving.js')+'\n'+text('quad_garden.js'))
source=source.replace('/* @equipment */',text('equipment.js'))
ids=[];labels=[]
for part,building_ids,signs in [
    ('psych',[55675447,55675448],['PSYCH A','PSYCHOLOGY','PSYCH B']),
    ('humanities',[60912001],['HUMANITIES']),
    ('javits',[54719246],['Jacob K. Javits','LECTURE CENTER']),
    ('sbs',[60911990],['SOCIAL & BEHAVIORAL SCIENCES']),
    ('ecc',[835679665],['EDUCATIONAL COMMUNICATIONS CENTER'])
]:
    component=here/('quad_'+part+'.js')
    if component.exists():
        ids.extend(building_ids);labels.extend(signs)
        code=component.read_text(encoding='utf-8')
    else:code=''
    if part=='psych':code=code.replace('/* @psychPlant */',text('psych_plant.js'))
    source=source.replace('/* @'+part+' */',code)
deck=text('quad_north.js') if (here/'quad_north.js').exists() else ''
north_ids=[]
for part,building_ids,signs in [
    ('chem',[60911995],['CHEMISTRY']),
    ('phys',[60912003],['PHYSICS','D','C','B','A']),
    ('math',[60912002],['MATHEMATICS','UMBILIC TORUS']),
    ('sim',[289263333],['SIMONS CENTER FOR GEOMETRY AND PHYSICS']),
    ('frey',[60911996],['FREY HALL']),
    ('ess',[54722289],['EARTH AND SPACE SCIENCES']),
    ('harr',[60912004],['HARRIMAN HALL','W. AVERELL','College of','Business']),
    ('rec',[551685386],['WALTER J. HAWRYS','CAMPUS RECREATION CENTER']),
    ('van',[60912005],[])
]:
    component=here/('north_'+part+'.js')
    if component.exists() and deck:
        ids.extend(building_ids);north_ids.extend(building_ids);labels.extend(signs)
        code=component.read_text(encoding='utf-8')
    else:code=''
    if part=='math':code=code.replace('/* @torus */',text('north_torus.js'))
    if part=='ess':
        for unit in ['entry','observatory','court']:
            m=here/('ess_'+unit+'.js')
            code=code.replace('/* @'+unit+' */',m.read_text(encoding='utf-8') if m.exists() else '')
    if part=='rec':
        for unit in ['skin','rooms','courts','site','glow']:
            m=here/('rr_'+unit+'.js')
            code=code.replace('/* @'+unit+' */',m.read_text(encoding='utf-8') if m.exists() else '')
    if part=='sim':
        for partname in ('facade','patio','garden'):
            m=here/('scgp_'+partname+'.js')
            code=code.replace('/* @'+partname+' */',m.read_text(encoding='utf-8') if m.exists() else '')
    deck=deck.replace('/* @'+part+' */',code)
source=source.replace('/* @ids */',','.join(map(str,ids)))
source=source.replace('/* @courtclearance */',text('ess_cut.json') if (here/'ess_court.js').exists() else '[]')
source=source.replace('/* @letters */',json.dumps({k:outlines(k) for k in labels},separators=(',',':')))
reflection=text('pond_reflection.js').replace('A pond-side','An Academic Mall').replace('Roth • reflected lake and garden','Quad • reflected fountain and lawn')
reflection=reflection.replace('-77.481,4.756,333.628','150.614,2.853,74.269').replace('384:832','352:736')
reflection=reflection.replace('x+65','x-119.8').replace('z-381.7','z-42.91').replace('pondBronze4','quadBronze').replace('pondAtrium4','quadAtrium')
reflection=reflection.replace('vec3(.617,.837,1.19)','vec3(.714,.932,1.193)').replace('*.53)','*.49)')
reflection=reflection.replace('cReflection+=vec3(.011,.032,.049)*(1.-pondNight);',
'''float skyVis=smoothstep(.084,.321,proj.y);
    vec3 paleSky=mix(vec3(.612,.719,.814),vec3(.117,.376,.649),smoothstep(.169,.866,proj.y));
    cReflection=mix(cReflection,paleSky*(1.-pondNight),.53*skyVis);
    cReflection+=vec3(.015,.038,.054)*(1.-pondNight);''')
source=source.replace('/* @reflection */',reflection)
if north_ids:
    reflect=reflection.replace('Quad • reflected fountain and lawn','Quad • reflected science courtyard')
    reflect=reflect.replace('150.614,2.853,74.269','-234.88,4.842,-85.341').replace('352:736','320:624')
    reflect=reflect.replace('x-119.8','x+211.74').replace('z-42.91','z+108.12').replace('*.011+','*.0041+').replace('*.011))','*.0041))')
    reflect=reflect.replace('quadBronze','northSilver').replace('quadAtrium','northClear')
    reflect=reflect.replace('!==glass&&','!==solar&&o.material!==skyglass&&o.material!==glass&&').replace('[glass,wallglass]','[glass,wallglass,solar,skyglass]')
    reflect=reflect.replace("()=>m===glass?", "()=>m===solar?'northSolar':m===skyglass?'quadsClearSky':m===glass?")
    reflect=reflect.replace('(.707+.193*grazing)','(.631+.238*grazing)').replace(',.707+.193*grazing',',.631+.238*grazing')
    reflect=reflect.replace('=.273;','=.351;')
    reflect=reflect.replace('smoothstep(.084,.321,proj.y)','smoothstep(.281,.716,proj.y)')
    reflect=reflect.replace('vec3(.612,.719,.814)','vec3(.426,.578,.713)').replace('vec3(.117,.376,.649)','vec3(.088,.258,.555)')
    reflect=reflect.replace('float grazing=','''#ifdef USE_COLOR
    float film=.489+1.614*dot(vColor.rgb,vec3(.248,.606,.146));
    cReflection*=film*vec3(.774,.927,1.116);
    #endif
    float grazing=''')
    reflect=reflect.replace("  m.onBeforeCompile=s=>{","  m.onBeforeCompile=s=>{\n   if(m===solar)s.defines={...s.defines,SCGP_VISION:1};\n   if(m===skyglass)s.defines={...s.defines,OPEN_PLAZA:1};")
    reflect=reflect.replace("    float grazing=", """    #ifdef SCGP_VISION
    cReflection=cReflection*vec3(.611,1.153,1.273)+vec3(.012,.078,.088)*(1.-pondNight);
    #endif
    #ifdef OPEN_PLAZA
    float seen=smoothstep(.018,.33,proj.y);
    vec3 openRay=mix(vec3(.427,.572,.632),vec3(.188,.372,.68),smoothstep(.148,.69,proj.y));
    cReflection=mix(cReflection,openRay*(1.-.963*pondNight),.841*seen);
    #endif
    float grazing=""")
    deck=deck.replace('/* @northReflect */',reflect)
source=source.replace('/* @north */',deck if north_ids else '')
source+='\n/* Fixed cast-metal inscriptions, DejaVu Sans.\n'+(Path(matplotlib.get_data_path())/'fonts/ttf/LICENSE_DEJAVU').read_text(encoding='utf8')+'\n*/\n'
assert '/* @' not in source
(here/'quad_check.js').write_text(source,encoding='utf8')
subprocess.run(['node','frontage/pond_check.cjs','quads'],cwd=here.parent,check=True)
(here/'quads.js').write_text(source,encoding='utf8')
