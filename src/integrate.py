from enhance_util import amend
amend("index.html",('<script src="light.js">','<script src="daylight-data.js"></script><script src="daylight.js"></script><script src="surfaces-data.js"></script><script src="surfaces.js"></script><script src="light.js">'))
amend('light.js',('let people,','let opticsSuite,people,'),('updateOptics=await optics();branches=addCanopies(flora);build.visible=false;light(.83);','''updateOptics=await optics();branches=addCanopies(flora);build.visible=false;light(.83);
 if(typeof upgradeSurfaces==='function')await upgradeSurfaces(T,land,civic,D);
 opticsSuite=await initDaylight();light(.83);'''),(' opal.emissiveIntensity=',' opticsSuite?.update(n);opal.emissiveIntensity='))
amend('direction.js',('[78,13,9],[85,11,11],[118,5,-67],[118,4,-62],33','[102,18,2],[117,15,3],[121,5,-69],[119,6,-65],39'),('[309,25,-63],[297,21,-59],[277,15.5,-94],[277,14.6,-93],30','[312,24,-50],[299,22,-48],[277,17,-94],[277,16.9,-93],38'),('[272,-3.6,-46],[271.5,-4.23,-50],[274,-2.12,-69],[274,-2.18,-69],31','[270,-3.3,-38],[269,-3.9,-43],[273.2,-1.63,-69],[273.1,-1.61,-69],30'))
amend('features.js',('Wang(0,5.24,12,30,10.5,11,0x695754);',"""let brickVeneer=mat('Wang • struck masonry',0x92705c,{map:brick.clone()});brickVeneer.map.repeat.set(7,2.85);brickVeneer.map.needsUpdate=true;
 Wang(0,5.24,12,30,10.5,11,0xffffff,brickVeneer);"""),('Wang(0,3.3,17.52,28,6.6,.4,0x766158)','Wang(0,3.3,17.52,28,6.6,.4,0xffffff,brickVeneer)'),
 (' Wang(0,.45,23,13,.9,11,0x908b83);',""" for(let u of [-2.56,-1.28,0,1.28,2.56])Wang(u,2.4,18.22,.074,3.2,.11,black);
 for(let u of [-1.46,-1.1,1.1,1.46])Wang(u,2.2,18.34,.036,.73,.052,ivory,steel);
 for(let h of [1.25,2.02,3.83])Wang(0,h,18.24,5.21,.065,.083,black);
 Wang(0,.45,23,13,.9,11,0x908b83);"""),
 ('for(let z of [18,21,24,27])','for(let z of [18,20,22,24,26,27.9])'))
amend("export.cjs",('if(!obj.visible||obj.isPoints','if(/soft contact|individual maple|Light pools/i.test(obj.name))continue;\n if(!obj.visible||obj.isPoints'))
