const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.avif':'image/avif'};
http.createServer((req,res)=>{
  const name = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const files = {'/':'index.html','/index.html':'index.html','/style.css':'style.css','/app.js':'app.js','/menu.json':'menu.json','/sw.js':'sw.js'};
  const file = files[name] || (/^\/images\/[a-zA-Z0-9_-]+\.(svg|jpg|jpeg|png|webp|avif)$/i.test(name) ? name.slice(1) : null);
  if (!file) {res.writeHead(404);res.end('Not found');return;}
  fs.readFile(path.join(__dirname,file),(err,data)=>{
    if(err){res.writeHead(500);res.end('Unable to read file');return;}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]});res.end(data);
  });
}).listen(process.env.PORT || 8080,()=>console.log('Menu available at http://localhost:'+(process.env.PORT || 8080)));
