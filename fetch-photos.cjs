const fs=require('node:fs');
const sources=JSON.parse(fs.readFileSync('photo-sources.json','utf8').replace(/^\uFEFF/,''));
(async()=>{
 for(const [id,source] of Object.entries(sources)){
   const url='https://images.unsplash.com/photo-'+source+'?auto=format&fit=crop&w=900&q=78&fm=webp';
   try{
     const r=await fetch(url);
     if(!r.ok || !r.headers.get('content-type')?.startsWith('image/'))throw Error('HTTP '+r.status);
     const data=Buffer.from(await r.arrayBuffer());
     fs.writeFileSync('images/'+id+'.webp',data);
     console.log(id,data.length,r.headers.get('content-type'));
   }catch(e){console.log(id,String(e));process.exitCode=1;}
 }
})();
