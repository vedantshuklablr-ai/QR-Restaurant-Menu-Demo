const fs = require('node:fs');
const path = require('node:path');
const out = path.join(__dirname, 'dist');
fs.mkdirSync(out, {recursive:true});
for (const file of ['index.html','style.css','app.js','menu.json','sw.js']) {
  fs.copyFileSync(path.join(__dirname,file),path.join(out,file));
}
if (fs.existsSync(path.join(__dirname,'images'))) {
  fs.cpSync(path.join(__dirname,'images'),path.join(out,'images'),{recursive:true});
}
console.log('Static site built in dist/');
