'use strict';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const filterNames=['Vegetarian','Vegan','Gluten-Free','Spicy',"Chef's Pick"];
const tableValid=s=>/^\d{1,4}$/.test(s)&&Number(s)>0;
const state={menu:null,table:'',shareTable:'01',view:'menu',bag:[],filters:new Set(),query:'',dialog:'',pending:'',activeSection:''};
let toastTimer;
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:state.menu?.currency||'USD'}).format(n);
const dish=id=>state.menu.items.find(i=>i.id===id);
const defaultMods=i=>Object.fromEntries(i.modifiers.map(m=>[m.id,0]));
const unitPrice=(i,mods)=>i.price+i.modifiers.reduce((sum,m)=>sum+(m.options[mods[m.id]??0]?.price||0),0);
function toast(message){const t=$('#toast');t.textContent=message;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),2600);}
function totals(){
 const subtotal=state.bag.reduce((s,l)=>s+unitPrice(dish(l.id),l.mods)*l.qty,0);
 const tax=Math.round(subtotal*state.menu.taxRate*100)/100;
 const service=Math.round(subtotal*state.menu.serviceRate*100)/100;
 return {subtotal,tax,service,total:subtotal+tax+service};
}
function tableOptions(selected){
 const values=Array.from({length:20},(_,n)=>String(n+1).padStart(2,'0'));
 if(selected&&!values.includes(selected))values.push(selected);
 return values.map(v=>'<option value="'+v+'" '+(v===selected?'selected':'')+'>Table '+v+'</option>').join('');
}
function readRoute(){
 const p=new URLSearchParams(location.search),t=p.get('table')||'',share=p.get('shareTable')||'';
 state.table=tableValid(t)?t:'';
 state.shareTable=tableValid(share)?share:(state.table||'01');
 const wide=matchMedia('(min-width: 1025px), (min-width: 768px) and (orientation: landscape)').matches;
 state.view=state.table?'menu':p.get('view')==='qr'?'welcome':p.get('view')==='menu'?'menu':wide?'welcome':'menu';
}
function route(params,replace=false){
 const u=new URL(location.href);u.search='';u.hash='';
 for(const [k,v] of Object.entries(params))if(v)u.searchParams.set(k,v);
 history[replace?'replaceState':'pushState'](null,'',u);
 readRoute();showView();window.scrollTo(0,0);
}
function shareUrl(){
 const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('table',state.shareTable);return u.href;
}
function qrMatrix(){
 const qr=qrcode(0,'H');qr.addData(shareUrl(),'Byte');qr.make();return qr;
}
function qrSvg(qr,size=1024){
 const n=qr.getModuleCount(),side=n+8;let path='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 '+side+' '+side+'" shape-rendering="crispEdges"><rect width="'+side+'" height="'+side+'" fill="#F7F5EE"/><path d="'+path+'" fill="#14362B"/></svg>';
}
function renderQR(){
 $('#shareTable').innerHTML=tableOptions(state.shareTable);
 $('#qrTable').textContent='Table '+state.shareTable;
 $('#qrCode').setAttribute('aria-label','QR code for table '+state.shareTable);
 try{$('#qrCode').innerHTML=qrSvg(qrMatrix());}
 catch{$('#qrCode').textContent='This URL is too long to encode. Use a shorter deployment URL.';}
}
function showView(){
 $('#welcome').hidden=state.view!=='welcome';$('#menuApp').hidden=state.view!=='menu';
 if(state.view==='welcome')renderQR();
 else{
  $('#tableButton').textContent=state.table?'Table '+state.table:'Select Table';
  if(state.menu){renderTicket();updateBar();spy();}
 }
}
function openDialog(title,html,mode){
 state.dialog=mode;$('#dialogTitle').textContent=title;$('#dialogBody').innerHTML=html;
 if(!$('#dialog').open)$('#dialog').showModal();$('#dialog').scrollTop=0;
}
function closeDialog(){if($('#dialog').open)$('#dialog').close();state.dialog='';}
function chooseTable(pending=''){
 state.pending=pending;
 openDialog('Select Table','<form id="tableForm"><label for="tableSelect">Table number</label><select id="tableSelect">'+tableOptions(state.table||'01')+'</select><p class="notice">Choose the number printed on your table.</p><div class="dialog-actions"><button class="button primary" type="submit">Set Table</button><button class="button outline" type="button" data-action="browse">Browse Only</button></div></form>','table');
}
function downloadFile(blob,filename){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function downloadDialog(){
 openDialog('Download Print QR','<p class="notice">Table '+escapeHTML(state.shareTable)+' · '+escapeHTML(shareUrl())+'</p><div class="dialog-actions"><button class="button primary" data-action="svg">Download SVG</button><button class="button outline" data-action="png">Download PNG</button></div><p class="notice">SVG is ideal for print. PNG is approximately 2048 pixels square. Keep the cream margin intact.</p>','download');
}
function downloadQR(format){
 const qr=qrMatrix(),filename='bistro-table-'+state.shareTable;
 if(format==='svg'){downloadFile(new Blob([qrSvg(qr)],{type:'image/svg+xml'}),filename+'.svg');}
 else{
  const n=qr.getModuleCount(),scale=Math.floor(2048/(n+8)),canvas=document.createElement('canvas');
  canvas.width=canvas.height=(n+8)*scale;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#F7F5EE';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#14362B';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale);
  canvas.toBlob(blob=>{if(blob)downloadFile(blob,filename+'.png');else toast('PNG export failed. Try SVG.');},'image/png');
 }
 closeDialog();toast('Print QR downloaded');
}
function matches(i){
 const text=[i.name,i.description,...i.allergens,...(i.ingredients||[])].join(' ').toLowerCase();
 return (!state.query||text.includes(state.query))&&[...state.filters].every(f=>i.tags.includes(f)||(f==='Vegetarian'&&i.tags.includes('Vegan')));
}
function initFilters(){
 $('#desktopFilters').innerHTML=filterNames.map((f,n)=>'<label class="filter-check"><input type="checkbox" data-filter="'+escapeHTML(f)+'" id="filter-'+n+'">'+escapeHTML(f)+'</label>').join('');
 $('#mobileFilters').innerHTML=filterNames.map(f=>'<button class="filter-chip" data-filter="'+escapeHTML(f)+'" aria-pressed="false">'+escapeHTML(f)+'</button>').join('');
}
function syncFilters(){
 $$('[data-filter]').forEach(el=>{
  if(el.tagName==='INPUT')el.checked=state.filters.has(el.dataset.filter);
  else el.setAttribute('aria-pressed',String(state.filters.has(el.dataset.filter)));
 });
}
function baseLine(i){
 const key=JSON.stringify([i.id,defaultMods(i),'']);return state.bag.findIndex(l=>l.key===key);
}
function stepper(index){
 const l=state.bag[index];
 return '<div class="stepper"><button data-change="'+index+'" data-delta="-1" aria-label="Remove one '+escapeHTML(dish(l.id).name)+'">−</button><span>'+l.qty+'</span><button data-change="'+index+'" data-delta="1" aria-label="Add one '+escapeHTML(dish(l.id).name)+'">+</button></div>';
}
function foot(i){
 const index=baseLine(i);
 return '<span class="price">'+money(i.price)+'</span>'+(index>=0?stepper(index):'<button class="add" data-add="'+escapeHTML(i.id)+'" aria-label="Add '+escapeHTML(i.name)+'">+ Add</button>');
}
function photo(i,cls){
 const src=i.image?escapeHTML(i.image):'';
 return src?'<img class="'+cls+'" src="'+src+'" alt="" loading="lazy" decoding="async">':'<div class="'+cls+'" aria-hidden="true"></div>';
}
function card(i){
 return '<article class="dish" data-item="'+escapeHTML(i.id)+'"><button class="dish-open" data-detail="'+escapeHTML(i.id)+'" aria-label="Customize '+escapeHTML(i.name)+'">'+photo(i,'dish-photo')+'<div class="dish-text"><h3>'+escapeHTML(i.name)+'</h3><p class="dish-desc">'+escapeHTML(i.description)+'</p>'+(i.tags.length?'<p class="diet">'+escapeHTML(i.tags.join(' · '))+'</p>':'')+'</div></button><div class="dish-foot">'+foot(i)+'</div></article>';
}
function renderMenu(){
 if(!state.menu)return;
 const groups=state.menu.categories.map((name,n)=>({name,n,items:state.menu.items.filter(i=>i.category===name&&matches(i))})).filter(g=>g.items.length);
 $('#results').innerHTML=groups.length?groups.map(g=>'<section class="menu-section" id="section-'+g.n+'"><div class="section-title"><span class="section-number">'+String(g.n+1).padStart(2,'0')+'</span><h2>'+escapeHTML(g.name)+'</h2></div><div class="dish-grid">'+g.items.map(card).join('')+'</div></section>').join(''):'<p class="notice">No dishes match your search and filters.</p>';
 const nav=groups.map(g=>'<button data-section="section-'+g.n+'" aria-current="false"><span class="nav-number">'+String(g.n+1).padStart(2,'0')+'</span><span>'+escapeHTML(g.name)+'</span></button>').join('');
 $('#sectionNav').innerHTML=nav;
 $('#mobileNav').innerHTML=groups.map(g=>'<button data-section="section-'+g.n+'" aria-current="false">'+escapeHTML(g.name)+'</button>').join('');
 syncFilters();spy();
}
function refreshCards(){
 $$('.dish[data-item]').forEach(el=>{const i=dish(el.dataset.item);if(i)el.querySelector('.dish-foot').innerHTML=foot(i);});
}
function spy(){
 if(state.view!=='menu')return;
 const sections=$$('.menu-section');if(!sections.length)return;
 const mobile=matchMedia('(max-width: 1024px)').matches;
 const threshold=mobile?($('.topbar').offsetHeight+$('.mobile-tools').offsetHeight+20):($('.topbar').offsetHeight+24);
 let id=sections[0].id;for(const s of sections)if(s.getBoundingClientRect().top<=threshold)id=s.id;
 state.activeSection=id;
 $$('[data-section]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.section===id)));
}
function addLine(i,mods=defaultMods(i),notes='',qty=1){
 const key=JSON.stringify([i.id,mods,notes]),line=state.bag.find(l=>l.key===key);
 if(line)line.qty+=qty;else state.bag.push({key,id:i.id,mods,notes,qty});
 updateOrder();
}
function changeQty(index,delta){
 const line=state.bag[index];if(!line)return;
 line.qty+=delta;if(line.qty<=0)state.bag.splice(index,1);
 updateOrder();
 if(state.dialog==='bag')showBag();
}
function updateOrder(){refreshCards();renderTicket();updateBar();}
function updateBar(){
 const count=state.bag.reduce((n,l)=>n+l.qty,0);
 $('#bagBar').hidden=!count;document.body.classList.toggle('has-bag',!!count);
 $('#bagCount').textContent=count+' item'+(count===1?'':'s')+' · '+money(totals().subtotal);
}
function modifiersText(l){
 return dish(l.id).modifiers.map(m=>m.options[l.mods[m.id]]?.name).filter(n=>n&&n!=='None').join(' · ');
}
function totalsHTML(){
 const t=totals();return '<div class="totals"><p class="total-line"><span>Subtotal</span><strong>'+money(t.subtotal)+'</strong></p><p class="total-line"><span>Tax estimate</span><span>'+money(t.tax)+'</span></p><p class="total-line"><span>Service estimate</span><span>'+money(t.service)+'</span></p><p class="total-line grand"><span>Total estimate</span><span>'+money(t.total)+'</span></p></div>';
}
function linesHTML(editable){
 return state.bag.map((l,n)=>'<div class="ticket-line"><div class="line-head"><h3>'+escapeHTML(dish(l.id).name)+'</h3><span class="price">'+money(unitPrice(dish(l.id),l.mods)*l.qty)+'</span></div><p class="line-meta">'+escapeHTML(modifiersText(l))+(l.notes?' · '+escapeHTML(l.notes):'')+'</p>'+(editable?'<div class="line-head">'+stepper(n)+'<button class="edit-link" data-edit="'+n+'">Edit</button></div>':'<p class="notice">Quantity: '+l.qty+'</p>')+'</div>').join('');
}
function ticketHTML(){
 return '<div class="ticket-heading"><h2>Order Ticket</h2><span class="ticket-table">'+(state.table?'Table '+escapeHTML(state.table):'Browse only')+'</span></div>'+
 (state.bag.length?linesHTML(true):'<div class="empty-ticket">'+icon('ticket')+'<p>Your ticket is empty.</p><p>Add a dish to begin.</p></div>')+
 totalsHTML()+'<div class="ticket-actions"><button class="button primary" data-action="place" '+(state.bag.length?'':'disabled')+'>Place Order</button><div class="pair"><button class="button outline" data-action="server">Call Server</button><button class="button outline" data-action="bill">Request Bill</button></div><button class="button outline" data-action="show" '+(state.bag.length?'':'disabled')+'>Show Ticket to Server</button></div><p class="notice">Present the ticket to staff to confirm your request.</p>';
}
function renderTicket(){if(state.menu)$('#dockTicket').innerHTML=ticketHTML();}
function showBag(){openDialog('Order Ticket',ticketHTML(),'bag');}
function detail(id,index=-1){
 const i=dish(id);if(!i)return;
 const line=index>=0?state.bag[index]:null,mods=line?.mods||defaultMods(i);
 openDialog(i.name,photo(i,'detail-photo')+'<p>'+escapeHTML(i.description)+'</p><p class="notice">Allergens: '+escapeHTML(i.allergens.join(', ')||'None listed')+'. Please confirm allergies with your server.</p>'+
 '<form id="detailForm" data-id="'+escapeHTML(id)+'" data-index="'+index+'">'+i.modifiers.map(m=>'<label for="mod-'+escapeHTML(m.id)+'">'+escapeHTML(m.name)+(m.required?' (required)':' (optional)')+'</label><select id="mod-'+escapeHTML(m.id)+'" name="'+escapeHTML(m.id)+'" '+(m.required?'required':'')+'>'+m.options.map((o,n)=>'<option value="'+n+'" '+(mods[m.id]===n?'selected':'')+'>'+escapeHTML(o.name)+(o.price?' +'+money(o.price):'')+'</option>').join('')+'</select>').join('')+
 '<label for="notes">Kitchen Notes</label><textarea id="notes" maxlength="250" rows="3">'+escapeHTML(line?.notes||'')+'</textarea><p class="total-line grand"><span>Item price</span><strong id="detailPrice">'+money(unitPrice(i,mods))+'</strong></p><div class="dialog-actions"><button class="button primary" type="submit">'+(line?'Save Changes':'Add to Ticket')+'</button></div></form>','detail');
}
function readMods(form,i){return Object.fromEntries(i.modifiers.map(m=>[m.id,Number(form.elements.namedItem(m.id).value)]));}
function showSlip(action){
 const title={place:'Order Request',server:'Server Request',bill:'Bill Request',show:'Order Ticket'}[action];
 $('#slipBody').innerHTML='<h2 id="slipTitle">'+title+'</h2><p class="notice">'+(state.table?'Table '+escapeHTML(state.table):'Browse only')+' · '+escapeHTML(new Date().toLocaleString())+'</p>'+
 (action==='server'||action==='bill'?'':linesHTML(false)+totalsHTML())+'<p class="notice">Show this screen to your server to confirm the request.</p>';
 $('#slip').showModal();
}
function requestAction(action){
 if(action==='show')return showSlip(action);
 if(!state.table)return chooseTable(action);
 showSlip(action);
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.id==='browseMenu')return route({table:state.shareTable});
 if(b.id==='shareButton')return route({view:'qr',shareTable:state.table||state.shareTable});
 if(b.id==='downloadQr')return downloadDialog();
 if(b.id==='tableButton')return chooseTable();
 if(b.id==='closeDialog')return closeDialog();
 if(b.id==='closeSlip')return $('#slip').close();
 if(b.id==='openBag')return showBag();
 if(d.section){document.getElementById(d.section)?.scrollIntoView({behavior:'smooth'});return;}
 if(d.filter!==undefined){state.filters.has(d.filter)?state.filters.delete(d.filter):state.filters.add(d.filter);renderMenu();return;}
 if(d.add){addLine(dish(d.add));return;}
 if(d.detail)return detail(d.detail);
 if(d.change!==undefined)return changeQty(Number(d.change),Number(d.delta));
 if(d.edit!==undefined){const n=Number(d.edit);return detail(state.bag[n].id,n);}
 if(d.copy){try{await navigator.clipboard.writeText(d.copy);toast('Copied to clipboard');}catch{toast('Copy unavailable. Select the text to copy.');}return;}
 if(d.action==='browse'){closeDialog();state.pending='';return route({view:'menu'});}
 if(d.action==='svg'||d.action==='png')return downloadQR(d.action);
 if(['place','server','bill','show'].includes(d.action))return requestAction(d.action);
});
document.addEventListener('change',e=>{
 if(e.target.id==='shareTable'){
  state.shareTable=e.target.value;
  const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('view','qr');u.searchParams.set('shareTable',state.shareTable);
  history.replaceState(null,'',u);renderQR();return;
 }
 if(e.target.matches('input[data-filter]')){
  e.target.checked?state.filters.add(e.target.dataset.filter):state.filters.delete(e.target.dataset.filter);renderMenu();
 }
 if(e.target.closest('#detailForm')){
  const f=e.target.form,i=dish(f.dataset.id);$('#detailPrice').textContent=money(unitPrice(i,readMods(f,i)));
 }
});
$('#search').addEventListener('input',e=>{state.query=e.target.value.trim().toLowerCase();renderMenu();});
document.addEventListener('submit',e=>{
 if(e.target.id==='tableForm'){
  e.preventDefault();const t=$('#tableSelect').value,action=state.pending;state.pending='';closeDialog();
  route({table:t});if(action)showSlip(action);
 }
 if(e.target.id==='detailForm'){
  e.preventDefault();const f=e.target,i=dish(f.dataset.id),mods=readMods(f,i),notes=$('#notes').value.trim(),index=Number(f.dataset.index);
  const qty=index>=0?state.bag[index].qty:1;if(index>=0)state.bag.splice(index,1);
  addLine(i,mods,notes,qty);closeDialog();if(index>=0)showBag();else toast('Added to ticket');
 }
});
$('#dialog').addEventListener('close',()=>{if(!$('#dialog').open){state.dialog='';state.pending='';}});
document.addEventListener('error',e=>{
 if(e.target instanceof HTMLImageElement){
  const fallback=document.createElement('div');
  fallback.className=e.target.className+' photo-fallback';
  fallback.innerHTML=icon('leaf');fallback.setAttribute('aria-hidden','true');
  e.target.replaceWith(fallback);
 }
},true);
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog'))closeDialog();});
window.addEventListener('popstate',()=>{readRoute();showView();});
window.addEventListener('scroll',spy,{passive:true});
function mountMenu(){
 initFilters();$('#hours').textContent='Hours · '+state.menu.hours;
 const link=$('#locationLink');link.href=state.menu.locationUrl||'https://www.google.com/maps/search/?api=1&query=The%20Bistro%20%26%20Grill';
 link.textContent=state.menu.locationLabel||'Find us ↗';
 renderMenu();renderTicket();updateBar();
}
async function loadMenu(){
 try{const c=JSON.parse(localStorage.getItem('bistro-menu-v1'));if(c?.items&&c?.categories){state.menu=c;mountMenu();}}catch{}
 try{
  const r=await fetch('./menu.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();
  const fresh=await r.json();if(!Array.isArray(fresh.items)||!Array.isArray(fresh.categories))throw Error();
  const changed=JSON.stringify(fresh)!==JSON.stringify(state.menu);
  try{localStorage.setItem('bistro-menu-v1',JSON.stringify(fresh));}catch{}
  if(changed&&!state.bag.length&&!state.dialog){state.menu=fresh;mountMenu();}
 }catch{}
 if(!state.menu)$('#results').textContent='Menu unavailable. Please reconnect and refresh.';
}
readRoute();showView();loadMenu();
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
