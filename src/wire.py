from enhance_util import amend
amend("index.html",('<script src="botany.js">','<script src="architectural.js"></script><script src="people.js"></script><script src="sac.js"></script><script src="botany.js">'))
amend("light.js",("let branches,","let people,branches,"),("air?.update(t,night);","people?.update(t,night);air?.update(t,night);"),("canopy();flush();","canopy();roofDetails();flush();"),("if(typeof addAtmosphere", """if(typeof addSAC==='function')addSAC(T,detail,D);
 if(typeof addPeople==='function')people=addPeople(T,street,D);
 if(typeof addAtmosphere"""))
amend("film.js",("air?.update(t,night);","people?.update(t,night);air?.update(t,night);"))
amend("export.cjs",("lm.update(2,.04);","lm.update(2,.04);people?.update(2,.04);air?.update(2,.04);"))
