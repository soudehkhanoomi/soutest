'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const {pages,products,gallery,contact,socials}=window.catalog;
const fa=v=>String(v).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const money=v=>v.toLocaleString('fa-IR')+' تومان';
const fmt=n=>String(n).padStart(2,'0');
const xml=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const icons={
  list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0m-2.2 5.4 5.4 5.4',
  plus:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0m-2.2 5.4 5.4 5.4M7.5 10h6m-3-3v6',
  minus:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0m-2.2 5.4 5.4 5.4M7.5 10h6',
  full:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  share:'M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0m13-7a3 3 0 1 1-6 0 3 3 0 1 1 6 0m0 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 10.5l7-4M8 13.5l7 4',
  bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z',
  sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m-6 0 6-6',
  headphone:'M3 14v-2a9 9 0 0 1 18 0v2m-16-1h3v8H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2Zm14 0h-3v8h3a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2Z',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',dots:'M4 12h.2m7.7 0h.2m7.7 0h.2',
  play:'M6 4v16l13-8Z',pause:'M8 5v14M16 5v14',close:'M5 5l14 14m0-14L5 19',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.5',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  phone:'M4 3h4l2 5-2 2q2 4 6 6l2-2 5 2v4C11 24 0 11 4 3Z',
  chat:'M21 11a9 9 0 0 1-12 9l-6 1 1.5-5A9 9 0 1 1 21 11Z',
  copy:'M9 9h12v12H9zM5 16H3V3h13v2',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  cart:'M2 3h3l3 13h11l3-10H6M10 20h.2M18 20h.2',check:'M4 13l5 5L20 6'
};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}" ${k==='dots'||k==='pause'?'stroke-width="3"':''}/></svg>`;
const btn=(action,text,symbol,cls='chip')=>`<button data-do="${action}" class="${cls}">${symbol?icon(symbol):''}${text}</button>`;
const link=(address,label)=>`<a class="chip" href="${xml(address)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
$$('[data-icon]').forEach(b=>{b.innerHTML=icon(b.dataset.icon);b.title=b.getAttribute('aria-label')});
const book=$('#book'),viewport=$('#viewport'),dialog=$('#modal'),voice=$('#voice');
const read=(key,d)=>{try{return JSON.parse(localStorage.getItem('soutest-'+key))??d}catch{return d}};
function write(key,v){try{localStorage.setItem('soutest-'+key,JSON.stringify(v))}catch{}}
let marks=read('marks',[]),cart=read('cart',{}),current=0,one=false,width=0,selection=0;
let zoom=1,tx=0,ty=0,sound=false,queue=[],playing=-1,notice,flipping,activeSlide=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const first=p=>one?p:p-p%2;
const parsePage=()=>clamp((Number(location.hash.match(/^#p=(\d+)/)?.[1])||1)-1,0,22);
const visible=()=>one||current===22?[current]:[current,current+1];
const inView=p=>visible().includes(p);
const norm=s=>s.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s‌-]/g,'');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function toast(s){clearTimeout(notice);$('#toast').textContent=s;$('#toast').hidden=false;notice=setTimeout(()=>$('#toast').hidden=true,2700)}
// The icon buttons use Prism's SVG renderer. Keep native button semantics and local labels.
let lensId=0;
function halo(el,shape,key,label=''){
  el.classList.add('halo');
  const v=PrismVector,m=v.model(shape);
  const holder=document.createElement('span');
  holder.className='shine';holder.setAttribute('aria-hidden','true');
  holder.innerHTML=v.svg(shape,{prefix:'reader'+(++lensId)});
  holder.querySelector('[data-labels]').remove();
  holder.querySelector('svg').setAttribute('preserveAspectRatio','none');
  el.replaceChildren(holder);el.insertAdjacentHTML('beforeend',icon(key)+label);
  const rays=Array.from({length:m.count},(_,i)=>[...holder.querySelectorAll(`[data-lens="${i}"]`)]);
  let target=m.phase,pos=m.phase,active=false,frame=0,last=0;
  function paint(now){
    if(!el.isConnected||reduced.matches){frame=0;return}
    if(now-last>40){
      last=now;
      pos=active?v.wrap(pos+(v.wrap(target-pos+.5)-.5)*.4):v.wrap(pos+.0017);
      rays.forEach((els,i)=>{
        const matrices=v.lens(m,v.wrap(pos+i/m.count),active?1:0,i);
        els.forEach((g,j)=>g.setAttribute('gradientTransform',matrices[j]));
      });
    }
    frame=requestAnimationFrame(paint);
  }
  el.onpointermove=e=>{active=true;const r=el.getBoundingClientRect();target=m.edge.nearest((e.clientX-r.left)*m.width/r.width,(e.clientY-r.top)*m.height/r.height)};
  el.onpointerleave=()=>active=false;
  frame=requestAnimationFrame(paint);
}
halo($('.backward'),'power','right');
halo($('.forward'),'power','left');
function markup(i){
  const p=pages[i];let inner='';
  if(!i)inner=`<div class="coverText"><h1 dir="ltr">soutest<span>.</span></h1><p>تیکات | تلفیق طراحی ژورنالی و هوش تجاری</p><button class="enter" data-do="enter" aria-label="ورود به کاتالوگ"></button><small>برای شنیدن روایت صفحات، صدا را روشن کنید</small></div>`;
  else if(i===1)inner=btn('about','دربارهٔ تیکات','info','info');
  else if(p.kind==='products')inner=`<h2>محصولات و خدمات</h2><div class="catalogItems">${products.map((item,k)=>`<button class="product" data-product="${k}"><img src="${item.image}" alt=""><span><b>${item.name}</b><small>${fa(item.details)}</small><strong>${money(item.price)}</strong><del>${item.original.toLocaleString('fa-IR')}</del><span class="sale">${fa(Math.round((1-item.price/item.original)*100))}٪ تخفیف</span></span></button>`).join('')}</div>`;
  else if(p.kind==='gallery')inner=`<div class="galleryGrid">${gallery.map((im,k)=>`<button data-photo="${k}"><img src="${im}" alt="تصویر ${fa(k+1)} از گالری"></button>`).join('')}</div>`;
  else if(p.kind==='contact'){
    const rows=[['تلفن',contact.phone,'tel:'+contact.phone,'phone'],['موبایل',contact.mobile,'tel:'+contact.mobile,'phone'],['واتساپ',contact.whatsapp,'https://wa.me/98'+contact.whatsapp.slice(1),'chat'],['موبایل',contact.phones[0].number,'tel:'+contact.phones[0].number,'phone'],['وب‌سایت','tcat.ir',contact.website,'globe'],...socials.map(x=>[x.label,'تیکات',x.url,'globe'])];
    inner=`<h2>تماس با تیکات</h2><div class="contactLinks">${rows.map(([t,d,u,k])=>`<a href="${xml(u)}" target="_blank" rel="noopener noreferrer">${icon(k)}<span>${t}</span><b>${fa(d)}</b></a>`).join('')}<div>هر روز از ساعت ۱۰ تا ۲۰</div></div>`;
  }else{
    inner=`<h2 dir="ltr" class="pageTitle ${p.align==='center'?'center':''}" style="--ts:${p.scale*7.9}cqw">${p.title}.</h2>`;
    if(i===9||i===19)inner+=`<p class="subtitle">${i===9?'نمونه گالری در صفحهٔ بعد':'در ۴ مرحله کاتالوگ خود را بسازید'}</p>`;
    if(p.kind==='video')inner+=`<video controls playsinline preload="metadata" aria-label="معرفی امکانات soutest" poster="${p.image}" src="media/showcase.webm"></video>`;
  }
  return `<article data-page="${i}" aria-label="${p.name}" class="page ${p.kind} ${i===5?'voice':i===13?'report':''}"><img src="${p.image}" alt="${p.description}" draggable="false" class="art">${inner}${i?`<span class="pnum">${fmt(i===22?23:i)}</span>`:''}</article>`;
}
function layout(){
  const {clientWidth:w,clientHeight:h}=viewport;
  const n=visible().length;
  width=Math.min((w-(one?20:164))/(one?1:2),h/1.5);
  book.style.setProperty('--page',width+'px');
  book.style.width=n*width+'px';book.style.height=width*1.5+'px';
  setZoom(1);
}
function setZoom(next,x=tx,y=ty){
  zoom=clamp(next,1,3);
  const dx=Math.max(0,(book.offsetWidth*zoom-viewport.clientWidth)/2+12);
  const dy=Math.max(0,(book.offsetHeight*zoom-viewport.clientHeight)/2+12);
  tx=zoom===1?0:clamp(x,-dx,dx);ty=zoom===1?0:clamp(y,-dy,dy);
  book.style.transform=`translate(${tx}px,${ty}px) scale(${zoom})`;
  book.classList.toggle('zoom',zoom>1);
  $$('[data-do=fit]').forEach(el=>el.textContent=fa(Math.round(100*zoom))+'٪');
  $$('[data-do=out]').forEach(el=>el.disabled=zoom<=1);
  $$('[data-do=in]').forEach(el=>el.disabled=zoom>=3);
}
function turn(old,forward){
  if(!old.length||reduced.matches)return;
  const fresh=[...book.children];
  if(one||old.length!==2||fresh.length!==2){
    book.animate([{opacity:.42,translate:forward?'-7%':'7%'},{opacity:1,translate:'0'}],{duration:280,easing:'ease-out'});return;
  }
  const moving=old[forward?0:1],back=fresh[forward?1:0].cloneNode(true);
  const under=old[forward?1:0],leaf=document.createElement('div');
  leaf.className='leaf';leaf.inert=true;leaf.style[forward?'left':'right']='0';
  leaf.style.transformOrigin=forward?'right center':'left center';
  under.style.cssText=`position:absolute;${forward?'right':'left'}:0;top:0;z-index:2`;under.inert=true;
  leaf.append(moving,back);book.append(under,leaf);
  const dir=forward?1:-1;
  const anim=leaf.animate([{transform:'rotateY(0)'},{transform:`rotateY(${dir*180}deg)`}],{duration:550,easing:'cubic-bezier(.27,.58,.21,1)',fill:'forwards'});
  const vanish=under.animate([{opacity:1,offset:0},{opacity:1,offset:.46},{opacity:0,offset:.55},{opacity:0}],{duration:550,fill:'forwards'});
  const cleanup=()=>{anim.cancel();vanish.cancel();under.remove();leaf.remove();if(flipping===cleanup)flipping=null};
  flipping=cleanup;anim.onfinish=cleanup;
}
function show(index,animate=true,history=true){
  flipping?.();
  const prior=current;
  selection=clamp(index,0,22);
  current=first(selection);
  const indices=visible();
  const old=animate&&prior!==current?[...book.children]:[];
  book.querySelector('video')?.pause();
  book.innerHTML=indices.map(markup).join('');
  layout();
  if($('.enter'))halo($('.enter'),'save','headphone','ورود به کاتالوگ');
  if($('video'))$('video').onplay=()=>{voice.pause();$('#audioPanel').hidden=true};
  if(old.length)turn(old,current>prior);
  const counter=indices.map(i=>fa(i+1)).join('–');
  $('#counter').innerHTML=`<i class="status"></i><span class="name">${pages[selection].name}</span><i class="sep">·</i><b dir="ltr">${counter}</b><i>/</i>۲۳`;
  $('#hint').textContent=current===0?'برای ورق زدن بکشید یا از کلیدهای جهت استفاده کنید':pages[selection].name;
  $$('[data-do=prev]').forEach(b=>b.disabled=current===0);
  $$('[data-do=next]').forEach(b=>b.disabled=current===22);
  $$('[data-jump]').forEach((b,i)=>{b.className=inView(i)?'current':i<current?'past':'';b.setAttribute('aria-current',inView(i)?'page':'false')});
  if(history)window.history.replaceState(null,'','#p='+(selection+1));
  updateSound();
  if(current<22){const img=new Image();img.src=pages[current+indices.length].image}
}
function move(dir){if(dir>0&&current===22||dir<0&&current===0)return;show(current+dir*(one?1:2))}
function resize(){
  const prev=one;one=matchMedia('(max-width:820px)').matches||viewport.clientWidth/viewport.clientHeight<1.02;
  if(prev!==one||!book.children.length)show(selection,false,false);
  else {flipping?.();layout()}
}
function updateSound(){
  const b=$('#sound');
  b.innerHTML=icon(sound?'sound':'muted');
  b.title=sound?'خاموش کردن روایت صوتی':'روشن کردن روایت صوتی';
  b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(sound));
  voice.pause();$('#audioPanel').hidden=true;
  queue=visible().filter(i=>pages[i].voice);
  if(selection!==current&&pages[selection].voice)queue=[selection];
  if(sound&&queue.length)playTrack();
}
function playTrack(){
  if(!queue.length){$('#audioPanel').hidden=true;return}
  playing=queue.shift();
  voice.src=pages[playing].voice;
  $('#track').textContent='صفحهٔ '+fa(playing+1);
  $('#audioPanel').hidden=false;voice.volume=.8;
  voice.play().catch(e=>{if(e.name!=='AbortError')toast('برای شروع روایت، پخش را بزنید.')});
}
const autoNext=$('#autoNext');
autoNext.value=read('autoplay',true);
autoNext.addEventListener('prism-change',()=>write('autoplay',autoNext.value));
voice.onended=()=>{
  if(queue.length)playTrack();
  else if(autoNext.value&&sound&&current<22)move(1);
  else if(!autoNext.value)audioState();
  else $('#audioPanel').hidden=true;
};
function audioState(){
  const b=$('[data-do=play]');b.innerHTML=icon(voice.paused?'play':'pause');
  b.setAttribute('aria-label',voice.paused?'پخش':'مکث');
}
voice.onplay=audioState;voice.onpause=audioState;
const seek=$('#audioPanel input');
voice.ontimeupdate=()=>{seek.value=voice.duration?1000*voice.currentTime/voice.duration:0;$('#time').textContent=fa(Math.floor(voice.currentTime/60)+':'+fmt(Math.floor(voice.currentTime%60)))};
seek.oninput=()=>{if(voice.duration)voice.currentTime=voice.duration*seek.value/1000};


let resume=false;
function modal(kind,title,body){
  if(!dialog.open){resume=!voice.paused;voice.pause();$('video')?.pause()}
  dialog.dataset.kind=kind;
  dialog.innerHTML=`<div class="bar"><h2 id="modalTitle">${title}</h2><button class="tool" aria-label="بستن" data-do="close">${icon('close')}</button></div><div class="content">${body}</div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function close(){dialog.close()}
dialog.addEventListener('close',()=>{if(dialog.open)return;if(resume&&sound&&inView(playing))voice.play().catch(()=>{});resume=false;dialog.replaceChildren()});
function jump(i){resume=false;close();show(i)}
function entry(p,i){
  return `<button class="entry ${inView(i)?'highlight':''}" data-go="${i}"><span class="ix">${fmt(i+1)}</span><span class="desc"><b>${p.name}</b><span class="en">${p.title}</span></span><img src="${p.image}" alt="" loading="lazy"></button>`;
}
function contents(search=false){
  modal(search?'search':'contents',search?'جست‌وجو در کاتالوگ':'فهرست',
    (search?'<input type="search" placeholder="نام صفحه، محصول یا موضوع…" aria-label="جست‌وجو" autocomplete="off">':'<prism-period label="فیلتر صفحات" labels="نشان‌ها|صوتی|همه" value="month"></prism-period>')+'<div class="list"></div>');
  const list=$('.list');
  function filter(q='',type='month'){
    const query=norm(q);
    const rows=pages.map((p,i)=>(type==='month'||(type==='week'&&p.voice)||(type==='day'&&marks.includes(i)))&&norm(p.name+p.title+p.description+fa(i+1)+' '+(i+1)).includes(query)?entry(p,i):'').join('');
    const items=!query?'':products.map((p,i)=>norm(p.name+p.details).includes(query)?`<button class="entry" data-product="${i}">${icon('cart')}<span class="desc">${p.name}</span><img src="${p.image}" alt=""></button>`:'').join('');
    list.innerHTML=items+rows||`<p class="empty">${type==='day'?'هنوز صفحه‌ای نشان نشده است.':'نتیجه‌ای پیدا نشد.'}</p>`;
  }
  filter();
  if(search){
    const field=dialog.querySelector('input');field.focus();
    field.oninput=()=>filter(field.value);field.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()};
  }else dialog.querySelector('prism-period').addEventListener('prism-change',e=>filter('',e.detail.value));
}
function lightbox(k){
  activeSlide=(k+gallery.length)%gallery.length;
  modal('lightbox','گالری تصاویر',`<img class="zoomPhoto" src="${gallery[activeSlide]}" alt="تصویر ${fa(activeSlide+1)}"><div class="line">${btn('prevPic','قبلی','right')}<span>${fa(activeSlide+1)} از ۶</span>${btn('nextPic','بعدی','left')}</div>`);
}
function product(i){
  const p=products[i];
  modal('product','جزئیات محصول',`<div class="detail"><img src="${p.image}" alt=""><div><h3>${p.name}</h3><p>${fa(p.details)}</p><p><del>${money(p.original)}</del></p><b class="price">${money(p.price)}</b></div></div><div class="actions">${btn('add:'+i,'افزودن به پیش‌فاکتور','cart','chip primary')}${btn('basket','مشاهدهٔ پیش‌فاکتور','list')}${btn('goProducts','همهٔ محصولات','right')}</div>`);
}
const cartRows=()=>products.map((p,i)=>({...p,i,count:cart[i]||0})).filter(p=>p.count);
const total=()=>cartRows().reduce((s,p)=>s+p.price*p.count,0);
function change(i,n){
  cart[i]=clamp((cart[i]||0)+n,0,99);write('cart',cart);basket();
}
function basket(){
  const rows=cartRows();
  modal('basket','پیش‌فاکتور',rows.length?`<p>پیش‌فاکتور آزمایشی است و سفارشی ارسال نمی‌شود.</p>
    ${rows.map(p=>`<div class="orderRow"><div>${p.name}<br><small>${money(p.price*p.count)}</small></div><div class="quantity"><button aria-label="کاهش ${p.name}" data-do="sub:${p.i}">−</button>${fa(p.count)}<button aria-label="افزایش ${p.name}" data-do="add:${p.i}">+</button></div></div>`).join('')}
    <div class="line" style="margin:18px 0"><b>جمع کل</b><strong>${money(total())}</strong></div>
    <div class="prismRow"><prism-generate label="پیش‌فاکتور" done="آماده" duration="650"></prism-generate></div>
    <div class="actions">${btn('goProducts','بازگشت به محصولات','right')}</div>`:
    `<p>هنوز محصولی انتخاب نکرده‌اید.</p><div class="actions">${btn('goProducts','دیدن محصولات','cart')}</div>`);
}
function saved(){
  modal('saved','نشانک و ذخیره',`<p>صفحهٔ مورد نظر را در همین مرورگر نشان کنید.</p>
    <div id="markOptions" class="actions">${visible().map(i=>`<div class="line"><span>${fa(i+1)} · ${pages[i].name}</span><prism-save style="width:146px" data-mark="${i}" label="ذخیره" done="ذخیره شد" ${marks.includes(i)?'saved':''} duration="550"></prism-save></div>`).join('')}</div>
    <div class="list" id="markList"></div>
    <div class="actions">${btn('print','چاپ یا ذخیرهٔ PDF','download')}${btn('basket','پیش‌فاکتور','cart')}</div><div class="prismRow" id="clear"></div>`);
  refreshMarks();
}
function refreshMarks(){
  $('#markList').innerHTML=marks.map(i=>`<div class="line">${entry(pages[i],i)}<button data-do="remove:${i}" aria-label="حذف نشانک">${icon('close')}</button></div>`).join('');
  $('#clear').innerHTML=marks.length?'<prism-hold style="width:220px" label="حذف کل نشان‌ها" done="پاک شد"></prism-hold>':'';
}
dialog.addEventListener('prism-complete',e=>{
  if(e.detail.kind==='generate'){printView(true);return}
  if(e.detail.kind==='save'){marks=[...new Set([...marks,Number(e.target.dataset.mark)])]}
  if(e.detail.kind==='hold'){marks=[];$$('[data-mark]').forEach(x=>x.reset())}
  write('marks',marks);refreshMarks();
});
async function printView(invoice=false){
  resume=false;close();
  const paper=$('#paper');
  paper.innerHTML=invoice?`<h1>پیش‌فاکتور آزمایشی soutest</h1><p>${new Date().toLocaleDateString('fa-IR')}</p>${cartRows().map(p=>`<div class="orderRow"><b>${p.name} × ${fa(p.count)}</b><span>${money(p.price*p.count)}</span></div>`).join('')}<h2>جمع کل ${money(total())}</h2><p>این برگه برای بررسی هزینه‌هاست و به‌منزلهٔ ثبت سفارش نیست.</p>`:
    pages.map((p,i)=>`<article><h2>${fa(i+1)} · ${p.name}</h2>${i===8?products.map(x=>`<p>${x.name} — ${money(x.price)}</p>`).join(''):i===22?`<p>${fa(contact.phone)} · ${fa(contact.mobile)} · ${contact.website}</p>`:i===10?`<div style="display:grid;grid-template-columns:1fr 1fr">${gallery.map(f=>`<img src="${f}" style="height:84mm">`).join('')}</div>`:`<img src="${p.image}">`}</article>`).join('');
  await Promise.all([...paper.querySelectorAll('img')].map(img=>img.decode().catch(()=>{})));
  window.print();
}
function share(){
  const url=location.href.split('#')[0]+'#p='+(selection+1);
  modal('share','اشتراک‌گذاری صفحه',`<p>نشانی صفحهٔ ${fa(selection+1)} برای استفاده روی همین رایانه است.</p><div class="actions"><input class="copyLink" readonly aria-label="نشانی صفحه" value="${xml(url)}">${btn('copy','کپی نشانی محلی','copy','chip primary')}${link('https://tcat.ir/c/tcat?v=2','مشاهدهٔ کاتالوگ اصلی تیکات')}</div>`);
}
function more(){
  modal('more','ابزار کاتالوگ',`<div class="more">${btn('full','تمام‌صفحه','full')}${btn('share','اشتراک‌گذاری','share')}${btn('saved','ذخیره و نشانک','bookmark')}${btn('basket','پیش‌فاکتور','cart')}${btn('in','بزرگ‌نمایی','plus')}${btn('out','کوچک‌نمایی','minus')}${btn('fit','اندازهٔ اصلی')}${btn('contact','تماس با تیکات','phone')}</div>`);
}
function about(){
  modal('about','دربارهٔ تیکات',`<p>تیکات ابزاری برای معرفی محصولات در یک کاتالوگ ورق‌زدنی است. هر صفحه می‌تواند تصویر، ویدیو یا توضیح صوتی داشته باشد.</p><p>در این نسخه می‌توانید مشخصات و قیمت چهار محصول را مقایسه کنید، پیش‌فاکتور آزمایشی بگیرید و صفحه‌های دلخواه را نشان کنید.</p><div class="actions">${btn('goProducts','محصولات و خدمات','cart')}${btn('contact','تماس با تیکات','phone')}</div>`);
}
function toggleSound(){
  sound=!sound;updateSound();
  if(sound&&!inView(1)&&!visible().some(i=>pages[i].voice))toast('روایت روشن شد. این صفحه فایل صوتی ندارد.');
}
const actions={
  prev:()=>move(-1),next:()=>move(1),enter:()=>{sound=true;show(1,false)},
  contents:()=>contents(),search:()=>contents(true),saved,share,more,about,basket,
  full:async()=>{if(dialog.open)close();try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('مرورگر از تمام‌صفحه پشتیبانی نمی‌کند.')}},
  in:()=>{if(dialog.open)close();setZoom(zoom+.25)},out:()=>{if(dialog.open)close();setZoom(zoom-.25)},fit:()=>{if(dialog.open)close();setZoom(1)},
  sound:toggleSound,play:()=>voice.paused?voice.play().catch(()=>toast('پخش صدا در دسترس نیست.')):voice.pause(),
  close,contact:()=>jump(22),goProducts:()=>jump(8),nextPic:()=>lightbox(activeSlide+1),prevPic:()=>lightbox(activeSlide-1),
  add:i=>change(i,1),sub:i=>change(i,-1),remove:i=>{marks=marks.filter(v=>v!==i);write('marks',marks);saved()},
  print:()=>printView(),copy:async()=>{const f=$('.copyLink');f.select();try{await navigator.clipboard.writeText(f.value)}catch{if(!document.execCommand('copy'))return}const b=$('[data-do=copy]');b.textContent='کپی شد'}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a');if(!b)return;
  const d=b.dataset;
  if(b.id==='home'){e.preventDefault();sound=false;show(0);return}
  if(d.do){const [action,i]=d.do.split(':');actions[action]?.(Number(i));return}
  if(d.go!=null)jump(+d.go);
  if(d.jump!=null)show(+d.jump);
  if(d.product!=null)product(+d.product);
  if(d.photo!=null)lightbox(+d.photo);
});
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}});
window.addEventListener('keydown',e=>{
  if(dialog.open&&e.key==='Escape'){e.preventDefault();close();return}
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,video'))return;
  if(dialog.open){
    if(dialog.dataset.kind==='lightbox'&&['ArrowLeft','ArrowRight'].includes(e.key))lightbox(activeSlide+(e.key==='ArrowLeft'?1:-1));return;
  }
  const shortcuts={ArrowLeft:actions.next,ArrowRight:actions.prev,PageDown:actions.next,PageUp:actions.prev,'/':actions.search,Home:()=>show(0),End:()=>show(22),'+':actions.in,'=':actions.in,'-':actions.out,Escape:actions.fit,f:actions.full,m:actions.sound};
  if(shortcuts[e.key]){e.preventDefault();shortcuts[e.key]()}
});
let drag=null,points=new Map(),initialPinch=0,startZoom=1;
function distance(){const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)}
viewport.addEventListener('pointerdown',e=>{
  if(e.target.closest('button,video,a,.contactLinks')||e.button!==0)return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});viewport.setPointerCapture(e.pointerId);
  if(points.size===1)drag={x:e.clientX,y:e.clientY,tx,ty};
  else{initialPinch=distance();startZoom=zoom;drag=null}
});
viewport.addEventListener('pointermove',e=>{
  if(!points.has(e.pointerId))return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(points.size===2&&initialPinch)setZoom(startZoom*distance()/initialPinch);
  else if(drag&&zoom>1)setZoom(zoom,drag.tx+e.clientX-drag.x,drag.ty+e.clientY-drag.y);
});
viewport.addEventListener('pointerup',e=>{
  points.delete(e.pointerId);if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null;
  if(zoom===1&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.25)move(dx>0?1:-1);
});
viewport.addEventListener('pointercancel',e=>{points.delete(e.pointerId);drag=null});
viewport.addEventListener('dblclick',e=>{if(!e.target.closest('button,a,video,.contactLinks'))setZoom(zoom===1?2:1)});
viewport.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();setZoom(zoom-Math.sign(e.deltaY)*.25)}},{passive:false});
$('#timeline').innerHTML=pages.map((p,i)=>`<button data-jump="${i}" aria-label="صفحهٔ ${fa(i+1)}، ${p.name}" title="${fa(i+1)} · ${p.name}"></button>`).join('');
selection=parsePage();
window.addEventListener('resize',resize);
window.addEventListener('hashchange',()=>show(parsePage(),true,false));
resize();
