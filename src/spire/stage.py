"""Prepare an isolated test candidate from the Wang geometry.

Tests write only to spire/proof. For an already-integrated scene use
node spire/audit.cjs test --live. --live here selects the pre-integration
woodland source to prepare an isolated comparison, preserving its line endings.
"""
import sys, pathlib
here=pathlib.Path(__file__).resolve().parent
proof=here/'proof'
proof.mkdir(exist_ok=True)
live=here.parent/'woodland'/'wang.js'
stage=here.parent/'woodland'/'proof'/'wang-stage.js'
source=live if '--live' in sys.argv or not stage.exists() else stage
s=source.read_text(encoding='utf-8')
if 'makeWangExterior' in s:
    raise SystemExit('This source is already integrated. Use it directly.')
(proof/'prior.js').write_bytes(source.read_bytes())
def patch(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
def when(a,b,before,after=' }'):
    global s
    assert s.count(a)==1,a
    first=s.index(a)
    last=s.index(b,first)
    s=s[:first]+before+'\n'+s[first:last]+after+'\n'+s[last:]

patch(' const door=17.51;',""" const door=17.51;
 const shell=typeof makeWangExterior==='function' ? makeWangExterior(T,facade,{
   D,F,L,door,book,roof,brickwork,hardware,extGlass,skyGlass,washi,exterior,label
 }) : null;""")
when('  rod(hardware,x,z,5.14,30.68','  wall(x,z,.58,.58,0,F-.233','  if(!shell){','  }')
when(' for(let s of [-1,1]){\n  const x=s*7.545;', ' function auxGate(',
     """ if(shell){
   shell.south();
   for(let s of [-1,1])wall(s*7.545,door,11.48,.51);
 }else{""")
when('  for(let i=0;i<10;i++){\n   let x=s*(2.654', '  for(let z of [17.77,19.79,21.80,23.8,25.8,27.8])', '  if(!shell){','  }')
when(' for(let i=0;i<16;i++){\n  const x=(i-7.5)*1.63;', ' // East auditorium shell',' if(!shell){')
patch('  windows(-3.97,5.847*s,3.97,5.847*s,2.74,4.33,5,2,washi);','  if(!shell)windows(-3.97,5.847*s,3.97,5.847*s,2.74,4.33,5,2,washi);')
when(' for(let j=0;j<7;j++){\n  let y=10.22',' for(let s of [-1,1]){\n  slab(exterior,8.91*s',' if(shell)shell.lantern();else{')
patch(' for(let {name,sf,material,parent,cast} of book){',' shell?.finish();\n for(let {name,sf,material,parent,cast} of book){')
when(' auxGate(-60.75',' // Concealed reveals',' if(!shell){')
patch('  if(i>=8&&i<=27)continue;','  if(i>=8&&i<=27)continue;\n  if(shell&&(i<=51||i>=68))continue;')
when(' capShape(roof,[...footprint.slice(68)',' capShape(roof,[...footprint.slice(50',' if(!shell){')
patch(' capShape(roof,[...footprint.slice(3,10)',' if(!shell)capShape(roof,[...footprint.slice(3,10)')
when(' capShape(roof,[...footprint.slice(29,55)',' slab(exterior,29.2,-5.207',' if(!shell){')
when(' slab(exterior,35.03,-2.091',' // Octagonal lantern',' if(shell)shell.wings(footprint);else{')
patch(' const glassPlane=v=>2.572+(v-9.529)*.223;',
      ' const glassPitch=shell?.pitch??.223;\n const glassPlane=v=>2.572+(v-9.529)*glassPitch;')
patch(' const ridge=.5*(9.58+17.31),halfG=12.435;',
      ' const glassEnd=shell?.glassEnd??17.31,glassSpan=glassEnd-9.58;\n'
      ' const ridge=.5*(9.58+glassEnd),halfG=12.435;')
start=s.index(' const gp=(x,v)=>')
end=s.index(' for(let i of [-9.619',start)
light=s[start:end]
new=light
for a,b in [
    (',0,.223)',',0,glassPitch)'), ('17.31','glassEnd'),('7.73','glassSpan'),
    ('7.83','glassSpan+.1'),('7.821','glassSpan+.091'), ('7.882','glassSpan+.152'),
    ('17.172','glassEnd-.138'), ('7.94','glassSpan+.21'),('7.986','glassSpan+.256')
]:
    assert a in new,a
    new=new.replace(a,b)
patch(light,new)
when(' capShape(roof,[[14.19,-10.73]',' lightsAt(0,.457,1.052',' if(!shell){')
(proof/'stage.js').write_bytes(s.encode('utf-8'))
print(source.name,len(s))
