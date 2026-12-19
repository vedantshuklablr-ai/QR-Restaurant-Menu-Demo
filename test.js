'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const menu=JSON.parse(fs.readFileSync('menu.json','utf8').replace(/^\uFEFF/,''));
assert.deepEqual(menu.categories,['Starters','Mains','Daily Specials','Drinks','Desserts']);
assert.equal(new Set(menu.items.map(i=>i.id)).size,menu.items.length);
for(const i of menu.items){
 assert(menu.categories.includes(i.category)&&i.name&&i.description&&i.price>0);
 assert(fs.existsSync(i.image),'Missing photo: '+i.image);
 for(const m of i.modifiers){assert(m.options.length);for(const o of m.options)assert(o.price>=0);}
}
const qrcode=require('./vendor/qrcode.js');
for(const table of ['01','20']){
 const qr=qrcode(0,'H');qr.addData('https://bistro-menu-deploy.vercel.app/?table='+table,'Byte');qr.make();
 const n=qr.getModuleCount();assert(n>=21&&n%4===1);
 assert(qr.isDark(0,0)&&qr.isDark(0,n-1)&&qr.isDark(n-1,0));
}
const elements=new Map();
function el(s){
 if(!elements.has(s))elements.set(s,{innerHTML:'',textContent:'',hidden:false,open:false,offsetHeight:60,dataset:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},showModal(){this.open=true;},close(){this.open=false;},querySelector(){return el(s+' child');},append(){},replaceChildren(){}});
 return elements.get(s);
}
const document={querySelector:el,querySelectorAll:()=>[],addEventListener(){},body:el('body'),createElement:()=>el('created'),getElementById:el};
const context=vm.createContext({document,window:{addEventListener(){},scrollTo(){}},location:{href:'https://bistro-menu-deploy.vercel.app/?table=01',search:'?table=01',protocol:'https:'},history:{pushState(){},replaceState(){}},navigator:{},localStorage:{getItem(){return null;},setItem(){}},matchMedia:()=>({matches:true}),fetch:async()=>{throw Error('offline');},URL,URLSearchParams,Intl,Set,Map,console,setTimeout,clearTimeout,HTMLImageElement:class{}});
vm.runInContext(fs.readFileSync('vendor/qrcode.js','utf8'),context);
vm.runInContext(fs.readFileSync('app.js','utf8'),context);
const run=s=>vm.runInContext(s,context);
run('state.menu='+JSON.stringify(menu));
assert.equal(run('state.table'),'01');assert.equal(run('state.view'),'menu');
assert.equal(run('shareUrl()'),'https://bistro-menu-deploy.vercel.app/?table=01');
assert(run('qrSvg(qrMatrix()).includes("shape-rendering")'));
run('addLine(dish("m1"))');assert.equal(run('totals().subtotal'),32);assert.equal(run('totals().total'),34.56);
run('addLine(dish("m1"))');assert.equal(run('state.bag[0].qty'),2);
run('changeQty(0,-1)');assert.equal(run('state.bag[0].qty'),1);
run('state.filters.add("Vegan");state.query="avocado"');
assert.equal(run('state.menu.items.filter(matches).length'),1);
console.log('Passed menu, image, QR, route, filter and order checks.');
