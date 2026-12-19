'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {qr}=require('./qr');
const args=process.argv.slice(2);
function arg(name,fallback){const i=args.indexOf(name);return i<0?fallback:args[i+1];}
const base=arg('--base','https://yourdomain.com/');
const table=arg('--table','01');
if(!/^\d{1,4}$/.test(table)||Number(table)<1)throw Error('Table must be 1–9999.');
const url=new URL(base);
if(url.protocol!=='https:'||url.search||url.hash||url.username||url.password)throw Error('Use a clean HTTPS base URL without credentials, query or fragment.');
url.searchParams.set('table',table);
const grid=qr(url.href),n=grid.length;
const green='#14362B',gold='#B9974A',cream='#F7F5EE';
const xml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function modules(){
  let d='';
  grid.forEach((row,y)=>row.forEach((v,x)=>{if(v)d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';}));
  let accents='';
  for(const [x,y] of [[7,7],[n-4+4,7],[7,n-4+4]]){
    accents+='<rect x="'+(x-1.35)+'" y="'+(y-1.35)+'" width="2.7" height="2.7" fill="none" stroke="'+gold+'" stroke-width=".18"/>';
  }
  return '<rect width="49" height="49" fill="'+cream+'"/><path d="'+d+'" fill="'+green+'" shape-rendering="crispEdges"/>'+accents;
}
const qrSvg='<svg xmlns="http://www.w3.org/2000/svg" width="98mm" height="98mm" viewBox="0 0 49 49"><title>'+xml(url.href)+'</title>'+modules()+'</svg>';
function leaf(x,y,angle,scale=1){
 return '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')"><path d="M0 0 Q-3.7 -5 0 -9 Q3.7 -5 0 0Z" fill="'+gold+'" fill-opacity=".16" stroke="'+gold+'" stroke-width=".55"/><path d="M0 0V-7" stroke="'+gold+'" stroke-width=".4"/></g>';
}
function sprig(x,y,angle,scale=1){
 let s='<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')"><path d="M0 0 Q9 -13 5 -31" fill="none" stroke="'+gold+'" stroke-width=".7"/>';
 for(let i=0;i<5;i++){let yy=-4-i*5,xx=3+Math.sin(i/4*Math.PI)*3;s+=leaf(xx,yy,-55,.77)+leaf(xx+1,yy-2,55,.77);}
 return s+leaf(5,-29,4,.75)+'</g>';
}
function text(x,y,content,size,opts=''){
 return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" '+opts+'>'+xml(content)+'</text>';
}
const serif='font-family="Georgia,Times New Roman,serif"';
const sans='font-family="Arial,Helvetica,sans-serif"';
function icon(x,y,type){
 const paths={wifi:'<path d="M-5 -1Q0 -6 5 -1M-3 1Q0 -2 3 1M-1 3Q0 2 1 3"/><circle cy="4" r=".65" fill="'+gold+'"/>',
 key:'<circle cx="-2" cy="-1" r="2.6"/><path d="M0 1l5 5m-2-2 2-2m-4 0 2-2"/>',
 cloche:'<path d="M-5 3h10M-4 1a4 4 0 0 1 8 0M-1 -4h2M0 -4v-1"/>'};
 return '<g transform="translate('+x+' '+y+')" fill="none" stroke="'+gold+'" stroke-width=".65" stroke-linecap="round" stroke-linejoin="round">'+paths[type]+'</g>';
}
let corners='';
for(const [x,y,a] of [[11,11,135],[199,11,225],[199,286,315],[11,286,45]]){
 corners+='<g transform="translate('+x+' '+y+') rotate('+a+')">'+sprig(0,0,0,.68)+'</g>';
}
const poster='<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">'+
 '<title>The Bistro &amp; Grill table '+xml(table)+' menu poster</title>'+
 '<rect width="210" height="297" fill="'+cream+'"/>'+
 '<g fill="none" stroke="'+gold+'"><rect x="5" y="5" width="200" height="287" rx=".5" stroke-width=".55"/><rect x="7" y="7" width="196" height="283" stroke-width=".24"/></g>'+corners+
 '<g fill="'+green+'">'+
 text(105,30,'WELCOME TO',3.5,sans+' letter-spacing="1.2" font-weight="600"')+
 text(105,43,'THE BISTRO & GRILL',8.1,serif+' font-weight="bold"')+
 text(105,53,'FRESH • LOCAL • SEASONAL',3.3,sans+' letter-spacing=".65" font-weight="600"')+
 '</g>'+sprig(22,47,-15,.83)+sprig(188,47,15,.83)+
 '<path d="M69 60H141" stroke="'+gold+'" stroke-width=".4"/><circle cx="105" cy="60" r="1" fill="'+gold+'"/>'+
 '<g fill="'+green+'">'+text(105,71,'SCAN TO VIEW OUR MENU',4.6,sans+' font-weight="700" letter-spacing=".4"')+
 text(105,78,'Open your phone camera and scan the code below',3.4,sans)+'</g>'+
 '<g transform="translate(56 83) scale(2)">'+modules()+'</g>'+
 '<g transform="translate(105 190)" fill="none" stroke="'+gold+'" stroke-width=".55" stroke-linecap="round"><circle r="5"/><rect x="-1.2" y="-2.8" width="2.4" height="5.6" rx=".5"/><path d="M-5 -2v2q0 1 1 1v2m0-5v2m0-2v2m2-2q-1 1-1 3h1v2m5-5v5"/></g>'+
 '<path d="M40 200H170" stroke="'+gold+'" stroke-width=".4"/>'+
 '<g fill="'+green+'">'+text(105,210,'DIGITAL MENU • DAILY SPECIALS • DRINKS & DESSERTS',3.25,sans+' font-weight="700"')+
 text(105,218,'Order at your table or browse our seasonal selection',3.4,sans)+'</g>'+
 '<path d="M33 229H177" stroke="'+gold+'" stroke-width=".4"/>'+
 icon(65,239,'wifi')+icon(65,251,'key')+icon(65,263,'cloche')+
 '<g fill="'+green+'" font-family="Arial,Helvetica,sans-serif" font-size="3.6" font-weight="600">'+
 '<text x="76" y="240">FREE WI-FI: Bistro_Guest</text><text x="76" y="252">PASSWORD: enjoyourfood</text><text x="76" y="264">TABLE NO. ______</text></g>'+
 '<path d="M76 276H134" stroke="'+gold+'" stroke-width=".4"/>'+
 '</svg>';
const out=path.resolve(arg('--out','posters'));
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'table-'+table+'.svg'),poster);
fs.writeFileSync(path.join(out,'table-'+table+'-qr.svg'),qrSvg);
console.log('Created '+out+' for '+url.href);
