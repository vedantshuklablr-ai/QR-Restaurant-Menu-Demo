const fs=require('node:fs');
const path=require('node:path');
const out=path.join(__dirname,'dist');
fs.mkdirSync(out,{recursive:true});
for(const file of ['index.html','style.css','app.js','menu.json','sw.js'])fs.copyFileSync(path.join(__dirname,file),path.join(out,file));
for(const dir of ['images','fonts','vendor'])fs.cpSync(path.join(__dirname,dir),path.join(out,dir),{recursive:true});
console.log('Static site built in dist/');
