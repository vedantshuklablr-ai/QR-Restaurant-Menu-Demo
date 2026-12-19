const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
http.createServer((req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const file=name==='/'?'index.html':name.slice(1);
 if(!/^(index\.html|style\.css|app\.js|menu\.json|sw\.js|(images|fonts|vendor)\/[a-zA-Z0-9_.-]+)$/.test(file)){res.writeHead(404);res.end('Not found');return;}
 fs.readFile(path.join(__dirname,file),(err,data)=>{
  if(err){res.writeHead(404);res.end('Not found');return;}
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data);
 });
}).listen(process.env.PORT||8080,()=>console.log('Menu available at http://localhost:'+(process.env.PORT||8080)));
