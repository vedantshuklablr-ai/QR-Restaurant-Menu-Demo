'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {qr}=require('./qr');
const menu=JSON.parse(fs.readFileSync('menu.json','utf8').replace(/^\uFEFF/,''));
assert.deepEqual(menu.categories,['Starters','Mains','Daily Specials','Drinks','Desserts']);
assert.equal(new Set(menu.items.map(i=>i.id)).size,menu.items.length);
for(const c of menu.categories)assert(menu.items.some(i=>i.category===c));
for(const i of menu.items){
  assert(menu.categories.includes(i.category));assert(i.name&&i.description&&i.price>0);
  assert(Array.isArray(i.tags)&&Array.isArray(i.allergens));
  for(const m of i.modifiers){assert(m.options.length);for(const o of m.options)assert(o.price>=0);}
}
// Read the version 6 matrix independently, unmask and validate RS syndromes.
function decode(g){
  const n=41;assert.equal(g.length,n);
  const reserved=(x,y)=>
    x===6||y===6||
    (x<=8&&y<=8)||(x>=n-8&&y<=8)||(x<=8&&y>=n-8)||
    (Math.abs(x-34)<=2&&Math.abs(y-34)<=2);
  const bits=[];
  let up=true;
  for(let right=40;right>0;right-=2){
    if(right===6)right--;
    for(let v=0;v<n;v++){
      const y=up?n-1-v:v;
      for(const x of [right,right-1])if(!reserved(x,y))bits.push(Number(g[y][x])^Number((x+y)%2===0));
    }
    up=!up;
  }
  assert.equal(bits.length,172*8+7);
  const words=[];
  for(let i=0;i<172*8;i+=8)words.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));
  function gf(a,b){let r=0;while(b){if(b&1)r^=a;b>>=1;a<<=1;if(a&256)a^=0x11d;}return r;}
  const data=[];
  for(let b=0;b<4;b++){
    const block=[];
    for(let i=0;i<15;i++)block.push(words[i*4+b]);
    data.push(...block);
    for(let i=0;i<28;i++)block.push(words[60+i*4+b]);
    let root=1;
    for(let j=0;j<28;j++){assert.equal(block.reduce((a,v)=>gf(a,root)^v,0),0,'RS syndrome');root=gf(root,2);}
  }
  const stream=data.flatMap(v=>Array.from({length:8},(_,j)=>(v>>(7-j))&1));
  const read=(p,n)=>stream.slice(p,p+n).reduce((a,b)=>a*2+b,0);
  assert.equal(read(0,4),4);
  const len=read(4,8);
  return Buffer.from(Array.from({length:len},(_,i)=>read(12+8*i,8))).toString('utf8');
}
for(const url of ['https://yourdomain.com/?table=01','https://example.com/menu/?table=9999','https://a.co/?table=02'])assert.equal(decode(qr(url)),url);
assert.throws(()=>qr('x'.repeat(59)));
// Exercise menu state in a minimal DOM harness.
const elements=new Map(),listeners={};
function element(s){
  if(!elements.has(s))elements.set(s,{innerHTML:'',textContent:'',dataset:{},hidden:false,open:false,offsetHeight:65,style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},append(){},replaceChildren(){},setAttribute(){},showModal(){this.open=true;},close(){this.open=false;}});
  return elements.get(s);
}
const document={querySelector:element,querySelectorAll:()=>[],addEventListener:(n,f)=>listeners[n]=f,createElement:()=>({}),documentElement:element('root'),body:element('body')};
const context=vm.createContext({document,window:{addEventListener(){}},location:{search:'?table=01',href:'https://example.com/?table=01',protocol:'https:'},URL,URLSearchParams,AbortSignal,Intl,Set,Map,console,setTimeout,clearTimeout,ResizeObserver:class{observe(){}},fetch:async()=>({ok:true,json:async()=>menu}),localStorage:{setItem(){},getItem(){}},navigator:{}});
vm.runInContext(fs.readFileSync('app.js','utf8'),context);
setImmediate(()=>{
  try{
    const run=s=>vm.runInContext(s,context);
    assert.equal(run('table'),'01');
    assert.equal(run('validTable("0000")'),false);
    run('add(itemById("m1"))');
    assert.equal(run('totals().subtotal'),32);
    assert.equal(run('totals().total'),34.56);
    run('add(itemById("m1")); showBag()');
    assert.equal(run('bag[0].qty'),2);
    assert.equal(run('drawerMode'),'bag');
    run('ticket("send")');assert.equal(run('drawerMode'),'ticket');
    run('active.add("Vegan"); query="pumpkin"');
    assert.equal(run('menu.items.filter(matches).length'),1);
    run('changeLine(bag[0].key,-1)');assert.equal(run('bag[0].qty'),1);
    console.log('Passed menu validation, QR decoding and parity, table context, filtering and order totals.');
  }catch(e){console.error(e);process.exitCode=1;}
});
