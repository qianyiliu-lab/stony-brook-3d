const fs=require('fs'),path=require('path');
const home=__dirname;
const files=fs.readdirSync(home).filter(n=>/^\d\d-.+\.js$/.test(n)).sort();
const source=files.map(n=>fs.readFileSync(path.join(home,n),'utf8')).join('\n').replace('__PATCH__',fs.readFileSync(path.join(home,'relief.json'),'utf8'));
new Function(source);
fs.writeFileSync(path.join(home,'candidate.js'),source);
console.log(files,source.length);
