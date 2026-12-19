'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const filters=["Vegetarian","Vegan","Gluten-Free","Spicy","Chef's Pick"];
let menu,table='',bag=[],active=new Set(),query='',drawerMode='',toastTimer,pendingAction='';
const validTable=v=>/^\d{1,4}$/.test(v)&&Number(v)>0;
const param=new URLSearchParams(location.search).get('table');
if(param&&validTable(param)) table=param;
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:menu?.currency||'USD'}).format(n);
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2600);}
function art(kind='bowl'){
  const colors={tomato:['#9c3627','#d95b36','#f1b453'],soup:['#bd5927','#ef9739','#f6cd70'],crispy:['#ab702f','#e4ad50','#f4db85'],steak:['#713627','#a95838','#d1935e'],chicken:['#a86135','#e2a15e','#f4d294'],risotto:['#b69558','#dfc486','#775237'],bowl:['#a45b33','#d99b48','#75a44c'],fish:['#b87948','#e9c48c','#85a44f'],drink:['#d9a533','#f4d76f','#e4a84b'],coffee:['#75472c','#bb8457','#ead5a6'],cake:['#d2aa70','#f4ddae','#a53c51'],dessert:['#633928','#94533c','#c55458']};
  const p=colors[kind]||colors.bowl;
  let pieces='';
  for(let i=0;i<29;i++){
    const a=i*2.39996,r=12+Math.sqrt(i/29)*47,x=120+Math.cos(a)*r,y=68+Math.sin(a)*r*.73;
    const col=p[i%3];
    if(kind==='tomato'||kind==='bowl'||kind==='crispy'||kind==='risotto'||kind==='soup'){
      pieces+='<ellipse cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" rx="'+(4+i%4)+'" ry="'+(3+i%3)+'" transform="rotate('+i*29+' '+x.toFixed(1)+' '+y.toFixed(1)+')" fill="'+col+'" stroke="#604325" stroke-opacity=".22" stroke-width=".7"/>';
    } else {
      pieces+='<ellipse cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" rx="4" ry="2" fill="'+col+'"/>';
    }
  }
  let center='';
  if(['steak','chicken','fish'].includes(kind)){
    center='<path d="M73 65 Q88 37 131 40 Q163 43 167 62 Q151 87 105 94 Q76 89 73 65Z" fill="'+p[0]+'" stroke="#603924" stroke-width="2"/>';
    for(let i=0;i<5;i++)center+='<path d="M'+(83+i*13)+' 54 l14 24" stroke="'+p[1]+'" stroke-width="3" stroke-linecap="round"/>';
  }
  if(['drink','coffee'].includes(kind))center='<circle cx="120" cy="67" r="31" fill="#f4e8c8" stroke="#bba57e" stroke-width="3"/><circle cx="120" cy="67" r="25" fill="'+p[0]+'"/><path d="M106 67q14-19 28 0q-14 18-28 0" fill="'+p[2]+'"/>';
  if(['cake','dessert'].includes(kind))center='<path d="M84 77 L130 37 L158 68 L110 93Z" fill="'+p[1]+'" stroke="'+p[0]+'" stroke-width="3"/><path d="M84 77l26 16 48-25v10l-48 25-26-16Z" fill="'+p[0]+'"/>';
  let leaves='';
  for(let i=0;i<5;i++)leaves+='<ellipse cx="'+(70+i*5)+'" cy="'+(47+i*3)+'" rx="9" ry="3.5" transform="rotate('+(-45+i*22)+' '+(70+i*5)+' '+(47+i*3)+')" fill="#54834a"/>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 136"><rect width="240" height="136" fill="#d8c8a7"/><path d="M0 24L240 4M0 74L240 53M0 124L240 103" stroke="#bda989" opacity=".6" stroke-width="2"/><ellipse cx="122" cy="73" rx="85" ry="59" fill="#624e37" opacity=".24"/><ellipse cx="120" cy="67" rx="84" ry="57" fill="#f5efdc" stroke="#b9ab8c" stroke-width="2"/><ellipse cx="120" cy="67" rx="70" ry="49" fill="#e6d9bb" stroke="#c5b89b"/><ellipse cx="120" cy="67" rx="62" ry="43" fill="'+p[0]+'"/>'+pieces+center+leaves+'</svg>';
}
function imageFor(item){
  if(item.image)return '<img class="food-img" loading="lazy" alt="" src="'+esc(item.image)+'" data-fallback="'+esc(item.art)+'">';
  return '<img class="food-img" loading="lazy" alt="" src="data:image/svg+xml,'+encodeURIComponent(art(item.art))+'">';
}
function showDrawer(title,html,mode){drawerMode=mode;$('#drawerTitle').textContent=title;$('#drawerBody').innerHTML=html;if(!$('#drawer').open)$('#drawer').showModal();$('#drawer').scrollTop=0;}
function closeDrawer(){$('#drawer').close();drawerMode='';}
function tableLabel(){$('#tableButton').textContent=table?'Table '+table:'Select Table';}
function chooseTable(action=''){
  pendingAction=action;
  showDrawer('Select Table','<form id="tableForm"><label for="tableInput">Table number</label><input id="tableInput" inputmode="numeric" pattern="[0-9]{1,4}" maxlength="4" required placeholder="e.g. 01" value="'+esc(table)+'"><p class="notice">Enter the number printed on your table, or browse without a table.</p><div class="drawer-actions"><button class="primary" type="submit">Set table</button><button class="secondary" type="button" data-action="browse">Browse only</button></div></form>','table');
}
function setTable(v){table=v;const action=pendingAction;pendingAction='';const url=new URL(location.href);if(v)url.searchParams.set('table',v);else url.searchParams.delete('table');history.replaceState(null,'',url);tableLabel();closeDrawer();if(v&&action)ticket(action);}
function defaultMods(item){return Object.fromEntries(item.modifiers.map(m=>[m.id,0]));}
function unitPrice(item,mods){return item.price+item.modifiers.reduce((s,m)=>s+(m.options[mods[m.id]??0]?.price||0),0);}
function add(item,mods=defaultMods(item),notes=''){
  const key=JSON.stringify([item.id,mods,notes.trim()]);
  const line=bag.find(l=>l.key===key);if(line)line.qty++;else bag.push({key,id:item.id,mods,notes:notes.trim(),qty:1});
  updateBag();renderMenu();
}
function baseLine(item){const key=JSON.stringify([item.id,defaultMods(item),'']);return bag.find(l=>l.key===key);}
function changeLine(key,delta){const l=bag.find(x=>x.key===key);if(!l)return;l.qty+=delta;if(l.qty<=0)bag=bag.filter(x=>x!==l);updateBag();renderMenu();if(drawerMode==='bag')showBag();}
function itemById(id){return menu.items.find(i=>i.id===id);}
function stepper(line){return '<div class="stepper"><button aria-label="Remove one" data-minus="'+esc(line.key)+'">−</button><span>'+line.qty+'</span><button aria-label="Add one" data-plus="'+esc(line.key)+'">+</button></div>';}
function card(i){
  const l=baseLine(i);
  return '<article class="card"><button class="card-open" data-detail="'+esc(i.id)+'" aria-label="Details for '+esc(i.name)+'">'+imageFor(i)+'<div class="card-content"><h3>'+esc(i.name)+'</h3><p class="desc">'+esc(i.description)+'</p><div class="tags">'+i.tags.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+(i.allergens.length?'<span class="tag">Contains '+esc(i.allergens.join(', '))+'</span>':'')+'</div></div></button><div class="card-bottom"><span class="price">'+money(i.price)+'</span>'+(l?stepper(l):'<button class="primary" data-add="'+esc(i.id)+'" aria-label="Add '+esc(i.name)+'">+ Add</button>')+'</div></article>';
}
function matches(i){return (!query||[i.name,i.description,...i.allergens].join(' ').toLowerCase().includes(query))&&[...active].every(t=>i.tags.includes(t)||(t==='Vegetarian'&&i.tags.includes('Vegan')));}
function renderMenu(){
  const sections=menu.categories.map((c,n)=>({c,n,items:menu.items.filter(i=>i.category===c&&matches(i))})).filter(s=>s.items.length);
  $('#results').innerHTML=sections.length?sections.map(s=>'<section class="menu-section" id="cat-'+s.n+'"><h2>'+esc(s.c)+'</h2><div class="cards">'+s.items.map(card).join('')+'</div></section>').join(''):'<p class="notice">No dishes match your search and filters.</p>';
  $('#categories').innerHTML=sections.map((s,n)=>'<button data-cat="cat-'+s.n+'" aria-current="'+(n===0)+'">'+esc(s.c)+'</button>').join('');
  spy();
}
function spy(){
  const sections=[...document.querySelectorAll('.menu-section')];if(!sections.length)return;
  const threshold=$('.top').offsetHeight+$('#categories').offsetHeight+18;
  let current=sections[0].id;for(const s of sections)if(s.getBoundingClientRect().top<=threshold)current=s.id;
  document.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.cat===current)));
}
function showDetail(id,editKey){
  const i=itemById(id);if(!i)return;
  const line=bag.find(l=>l.key===editKey);
  const mods=line?{...line.mods}:defaultMods(i);
  showDrawer(i.name,'<p class="desc">'+esc(i.description)+'</p><p class="notice">Allergens: '+esc(i.allergens.join(', ')||'None listed')+'. Please confirm allergies with your server.</p><form id="detailForm" data-id="'+esc(id)+'" data-edit="'+esc(editKey||'')+'">'+i.modifiers.map(m=>'<label for="mod-'+esc(m.id)+'">'+esc(m.name)+(m.required?' (required)':' (optional)')+'</label><select id="mod-'+esc(m.id)+'" name="'+esc(m.id)+'" '+(m.required?'required':'')+'>'+m.options.map((o,n)=>'<option value="'+n+'" '+(mods[m.id]===n?'selected':'')+'>'+esc(o.name)+(o.price?' +'+money(o.price):'')+'</option>').join('')+'</select>').join('')+'<label for="notes">Special Kitchen Notes</label><textarea id="notes" maxlength="250" rows="3" placeholder="Any preparation requests?">'+esc(line?.notes||'')+'</textarea><p class="total-line"><strong>Price</strong><strong id="detailPrice">'+money(unitPrice(i,mods))+'</strong></p><div class="drawer-actions"><button class="primary" type="submit">'+(line?'Save changes':'Add to order')+'</button></div></form>','detail');
}
function readMods(form,i){return Object.fromEntries(i.modifiers.map(m=>[m.id,Number(form.elements.namedItem(m.id).value)]));}
function totals(){
  const subtotal=bag.reduce((s,l)=>s+unitPrice(itemById(l.id),l.mods)*l.qty,0);
  const tax=Math.round(subtotal*menu.taxRate*100)/100,service=Math.round(subtotal*menu.serviceRate*100)/100;
  return {subtotal,tax,service,total:subtotal+tax+service};
}
function updateBag(){
  const count=bag.reduce((s,l)=>s+l.qty,0);$('#bagBar').hidden=!count;document.body.classList.toggle('has-bag',!!count);
  $('#bagCount').textContent=count+' item'+(count===1?'':'s')+' · '+money(totals().subtotal);
}
function lineDetails(l){const i=itemById(l.id);return i.modifiers.map(m=>m.options[l.mods[m.id]]?.name).filter(n=>n&&n!=='None').join(' · ');}
function totalHTML(){const t=totals();return '<p class="total-line"><span>Subtotal</span><strong>'+money(t.subtotal)+'</strong></p><p class="total-line"><span>Tax estimate</span><span>'+money(t.tax)+'</span></p><p class="total-line"><span>Service estimate</span><span>'+money(t.service)+'</span></p><p class="total-line"><strong>Total estimate</strong><strong>'+money(t.total)+'</strong></p>';}
function showBag(){
  showDrawer('Order Summary','<p class="notice">'+(table?'Table '+esc(table):'Browse only · Select a table before requesting service.')+'</p>'+bag.map(l=>'<div class="order-line"><div class="line-head"><strong>'+esc(itemById(l.id).name)+'</strong><strong>'+money(unitPrice(itemById(l.id),l.mods)*l.qty)+'</strong></div><p class="notice">'+esc(lineDetails(l))+(l.notes?' · '+esc(l.notes):'')+'</p><div class="line-head">'+stepper(l)+'<button class="secondary" data-edit="'+esc(l.key)+'">Edit</button></div></div>').join('')+totalHTML()+'<div class="drawer-actions"><button class="primary" data-action="send">Send Order to Table</button><button class="secondary" data-action="server">Call Server</button><button class="secondary" data-action="bill">Request Bill</button><button class="secondary" data-action="ticket">Show Order Summary to Server</button></div><p class="notice">Requests are shown as a ticket for your server. No order is transmitted electronically.</p>','bag');
}
function ticket(action){
  const title={send:'Order request',server:'Server request',bill:'Bill request',ticket:'Order ticket'}[action];
  showDrawer(title,'<div class="ticket"><h3>The Bistro & Grill</h3><p><strong>'+(table?'Table '+esc(table):'No table selected')+'</strong></p><p class="notice">'+esc(title)+' · '+esc(new Date().toLocaleString())+'</p>'+(action==='server'||action==='bill'?'':'<hr>'+bag.map(l=>'<div class="order-line"><div class="line-head"><strong>'+l.qty+' × '+esc(itemById(l.id).name)+'</strong><span>'+money(unitPrice(itemById(l.id),l.mods)*l.qty)+'</span></div><p class="notice">'+esc(lineDetails(l))+(l.notes?' · '+esc(l.notes):'')+'</p></div>').join('')+totalHTML())+'</div><p class="notice">Show this screen to your server to complete the request.</p><div class="drawer-actions"><button class="secondary" data-action="back">Back to order</button></div>','ticket');
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(b.id==='closeDrawer')return closeDrawer();
  if(b.id==='tableButton')return chooseTable();
  if(b.id==='openBag')return showBag();
  if(d.request==='server'||d.request==='bill'){
    if(!table){chooseTable(d.request);toast('Select a table to request service');return;}
    return ticket(d.request);
  }
  if(d.filter!==undefined){active.has(d.filter)?active.delete(d.filter):active.add(d.filter);b.setAttribute('aria-pressed',String(active.has(d.filter)));return renderMenu();}
  if(d.cat){document.getElementById(d.cat)?.scrollIntoView({behavior:'smooth'});return;}
  if(d.detail)return showDetail(d.detail);
  if(d.add)return add(itemById(d.add));
  if(d.minus)return changeLine(d.minus,-1);
  if(d.plus)return changeLine(d.plus,1);
  if(d.edit){const l=bag.find(x=>x.key===d.edit);if(l)return showDetail(l.id,l.key);}
  if(d.copy){try{await navigator.clipboard.writeText(d.copy);toast('Copied to clipboard');}catch{toast('Copy unavailable. Select the text to copy.');}return;}
  if(d.action==='browse')return setTable('');
  if(d.action==='back')return showBag();
  if(['send','server','bill','ticket'].includes(d.action)){
    if(!table&&d.action!=='ticket'){chooseTable(d.action);toast('Select a table to request service');return;}
    return ticket(d.action);
  }
});
document.addEventListener('input',e=>{
  if(e.target.id==='search'){query=e.target.value.trim().toLowerCase();renderMenu();}
  if(e.target.closest('#detailForm')&&e.target.tagName==='SELECT'){
    const f=e.target.form,i=itemById(f.dataset.id);$('#detailPrice').textContent=money(unitPrice(i,readMods(f,i)));
  }
});
document.addEventListener('submit',e=>{
  if(e.target.id==='tableForm'){e.preventDefault();const v=$('#tableInput').value.trim();if(validTable(v))setTable(v);else toast('Enter a table number from 1 to 9999.');}
  if(e.target.id==='detailForm'){
    e.preventDefault();const f=e.target,i=itemById(f.dataset.id),mods=readMods(f,i),notes=$('#notes').value.trim(),old=bag.find(l=>l.key===f.dataset.edit);
    const qty=old?.qty||1;if(old)bag=bag.filter(l=>l!==old);
    const key=JSON.stringify([i.id,mods,notes]),existing=bag.find(l=>l.key===key);
    if(existing)existing.qty+=qty;else bag.push({key,id:i.id,mods,notes,qty});
    updateBag();renderMenu();closeDrawer();if(old)showBag();else toast('Added to order');
  }
});
document.addEventListener('error',e=>{if(e.target.matches?.('img[data-fallback]')){const img=e.target;delete img.dataset.fallback;img.src='data:image/svg+xml,'+encodeURIComponent(art(img.getAttribute('data-art')||'bowl'));}},true);
window.addEventListener('scroll',spy,{passive:true});
new ResizeObserver(()=>{
  document.documentElement.style.setProperty('--header-height',$('.top').offsetHeight+'px');
}).observe($('.top'));
function mountMenu(){
  tableLabel();$('#heroArt').innerHTML=art('bowl');
  $('#filters').innerHTML=filters.map(f=>'<button class="chip" data-filter="'+esc(f)+'" aria-pressed="false">'+esc(f)+'</button>').join('');
  $('#hours').textContent='Hours · '+menu.hours;
  const a=document.createElement('a');a.textContent=menu.locationLabel||'Find us';a.href=menu.locationUrl||'https://www.google.com/maps/search/?api=1&query=The%20Bistro%20%26%20Grill';a.target='_blank';a.rel='noopener noreferrer';$('#location').replaceChildren(a);
  renderMenu();updateBag();
}
async function init(){
  try{const cached=JSON.parse(localStorage.getItem('bistro-menu-v1'));if(cached?.items&&cached?.categories){menu=cached;mountMenu();}}catch{}
  try{
    const r=await fetch('./menu.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)});
    if(!r.ok)throw Error();
    const fresh=await r.json();
    if(!Array.isArray(fresh.items)||!Array.isArray(fresh.categories))throw Error();
    const changed=JSON.stringify(fresh)!==JSON.stringify(menu);
    try{localStorage.setItem('bistro-menu-v1',JSON.stringify(fresh));}catch{}
    if(changed&&!bag.length&&drawerMode===''){menu=fresh;mountMenu();}
  }catch{}
  if(!menu?.items||!menu?.categories)$('#results').textContent='Menu unavailable. Please reconnect and refresh.';
}
init();
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
