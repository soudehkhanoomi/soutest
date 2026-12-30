/* Prism UI · SVG geometry and static rendering. */
(function(global){
  'use strict';
  const ns='http://www.w3.org/2000/svg';
  const icons={
    power:`<path d="M24 5v17m-11-11a17 17 0 1 0 22 0" fill="none" stroke="currentColor" stroke-width="5.3" stroke-linecap="round"/>`,
    bolt:`<path fill="currentColor" d="M28.8 1.5c1.2-1.6 3.8-.5 3.5 1.6l-3.1 15h11.3c1.8 0 2.6 2 1.5 3.4L19.6 47c-1.4 1.5-3.8.4-3.5-1.6l3-15.5H7.4a2 2 0 0 1-1.5-3.3Z"/>`,
    cursor:`<path d="M7 3v36l10-9 7 15 7-3-7-15h14Z" stroke="white" fill="#060607" stroke-width="2.2" stroke-linejoin="round"/>`
  };
  const specs={
    power:[126,126,37,8,9,'Power','Power'],
    period:[632,126,63,0,9,'Day|Week|Month',''],
    generate:[800,176,88,10,12,'Generate','Ready'],
    hold:[420,126,38,7,9,'Hold to delete','Deleted'],
    save:[338,126,63,7,9,'Save','Saved']
  };
  const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));
  const num=n=>Math.round(n*100)/100;
  const wrap=n=>(n%1+1)%1;
  const clamp=n=>Math.min(1,Math.max(0,n));
  function icon(name){
    if (!Object.hasOwn(icons,name)) throw new Error('Invalid icon');
    return `<svg xmlns="${ns}" viewBox="0 0 48 48" width="48" height="48" color="white" role="img" aria-label="${name}">${icons[name]}</svg>`;
  }
  // Rounded rectangle measured clockwise from the middle of its top edge.
  function pathModel(w,h,r,inset){
    const l=inset,t=inset,b=h-inset,a=w-inset,cr=r-inset;
    const dx=w-2*r,dy=h-2*r,q=Math.PI*cr/2;
    const length=2*(dx+dy)+4*q;
    const path=`M${w/2} ${t}H${w-r}A${cr} ${cr} 0 0 1 ${a} ${r}V${h-r}A${cr} ${cr} 0 0 1 ${w-r} ${b}H${r}A${cr} ${cr} 0 0 1 ${l} ${h-r}V${r}A${cr} ${cr} 0 0 1 ${r} ${t}Z`;
    function sample(u){
      let s=wrap(u+dx/2/length)*length;
      const arc=(cx,cy,angle)=>{
        const k=s/cr+angle;
        return [cx+cr*Math.sin(k),cy-cr*Math.cos(k),k];
      };
      if(s<dx)return [r+s,t,0];s-=dx;
      if(s<q)return arc(w-r,r,0);s-=q;
      if(s<dy)return [a,r+s,Math.PI/2];s-=dy;
      if(s<q)return arc(w-r,h-r,Math.PI/2);s-=q;
      if(s<dx)return [w-r-s,b,Math.PI];s-=dx;
      if(s<q)return arc(r,h-r,Math.PI);s-=q;
      if(s<dy)return [l,h-r-s,-Math.PI/2];s-=dy;
      return arc(r,r,-Math.PI/2);
    }
    function nearest(x,y){
      let best=0,dist=Infinity;
      for(let j=0;j<128;j++){
        const [px,py]=sample(j/128);
        const d=(px-x)**2+(py-y)**2;
        if(d<dist){best=j/128;dist=d;}
      }
      return best;
    }
    return {path,sample,nearest,length};
  }
  function model(kind,options={}){
    const [width,height,radius,margin,band,label,done]=specs[kind];
    const tabs=kind==='period';
    const w=tabs?206:width,h=tabs?104:height,r=tabs?52:radius;
    const edge=pathModel(w,h,r,margin+band/2);
    const labels=tabs?(options.labels||label.split('|')):[options.label||label,options.done||done];
    const pos=tabs?Math.max(0,Math.min(2,options.index??1)):0;
    const power=kind==='power', big=kind==='generate';
    const count=power?3:4;
    const phase={power:.07,period:.16,generate:.12,hold:.18,save:.06}[kind];
    const reach=power?58:big?194:tabs?84:110;
    return {kind,width,height,w,h,r,edge,tabs,labels,pos,power,big,margin,band,phase,count,reach};
  }
  const styles={
    // The luminous rim is built from overlapping radial lenses, with warm and cool sides.
    glass:[['0','#39393b'],['.43','#2a2a2b'],['1','#19191a']],
    bevel:[['0','#787878'],['.1','#414143'],['.54','#232324'],['1','#181819']],
    surface:[['0','#59595b'],['.15','#38383a'],['.6','#303033'],['1','#1c1c1f']],
    track:[['0','#282829'],['1','#171719']],
    foil:[['0','#f9f8fc'],['.45','#b9b7bf'],['.53','#fdfdfd'],['1','#faf9ff']],
    warm:[[0,'#fffce9'],[.11,'#ffec92'],[.33,'#ffad38',.94],[.56,'#ff3e05',.68],[.82,'#e12500',.15],[1,'#ff3500',0]],
    cool:[[0,'#f8ffff'],[.12,'#8eeeff'],[.32,'#39adff',.98],[.61,'#183bfc',.61],[.83,'#3034af',.19],[1,'#0029ff',0]],
    ray:[[0,'white'],[.42,'#fff'],[.63,'#fffffd',.93],[.8,'#fafbff',.49],[1,'#fff',0]],
    haze:[[0,'#fff',.82],[.19,'#fffef2',.52],[.5,'white',.23],[1,'white',0]],
    amber:[[0,'#ffcb71',.64],[.38,'#ffac48',.26],[1,'#ff7030',0]],
    blue:[[0,'#83deff',.62],[.44,'#4e9dff',.27],[1,'#4289ff',0]]
  };
  function transformAt(m,u,len,depth){
    const [x,y,a]=m.edge.sample(u);
    return `translate(${num(x)} ${num(y)}) rotate(${num(a*180/Math.PI)}) scale(${num(len)} ${num(depth)})`;
  }
  function lens(m,u,focus,i){
    const hot=focus>0&&i===0?focus:0;
    const reach=m.reach*(i===0?1.18:(i===2?.94:.75));
    const span=reach*(.65+hot*.4);
    const sign=i%2===0?1:-1;
    const shift=(.19+.27*hot)*span*sign/m.edge.length;
    return [
      transformAt(m,u-shift,span,m.band*3.4+span*.22),
      transformAt(m,u+shift,span,m.band*3.4+span*.22),
      transformAt(m,u,span*(.18+hot*.7),m.band*2+span*.2),
      transformAt(m,u-shift-sign*.13*span/m.edge.length,span*1.17,span*1.08),
      transformAt(m,u+shift+sign*.13*span/m.edge.length,span*1.17,span*1.08),
      transformAt(m,u,span*(.93+.26*hot),span*.82)
    ];
  }
  function svg(kind,options={}){
    const m=model(kind,options);
    const {w,h,width,height,r,margin,band,tabs,edge,labels,pos,count,big,power}=m;
    const id=options.prefix||('prism-'+kind);
    const url=name=>`url(#${id}-${name})`;
    const rect=(pad,fill,extra='')=>`<rect x="${pad}" y="${pad}" width="${w-2*pad}" height="${h-2*pad}" rx="${r-pad}" fill="${fill}" ${extra}/>`;
    const ring=(color,thickness,attr='')=>`<path d="${edge.path}" stroke="${color}" stroke-width="${thickness}" fill="none" ${attr}/>`;
    const stops=name=>styles[name].map(([off,c,a=1])=>`<stop offset="${off}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
    let defs=['glass','surface','bevel','track','foil'].map(n=>`<linearGradient id="${id}-${n}" x2="${n==='foil'?'.8':0}" y2="1">${stops(n)}</linearGradient>`).join('');
    defs+=`<filter id="${id}-bloom" x="-60%" y="-180%" width="220%" height="460%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${big?26:16}"/></filter>`;
    let glow='',rays='';
    for(let i=0;i<count;i++){
      const active=options.busy?1:0;
      const gain=active&&i>0?.09:1;
      const matrices=lens(m,wrap((active?.34:m.phase)+i/count),active,i);
      const colors=['warm','cool','ray','amber','blue','haze'];
      colors.forEach((name,j)=>{
        const key='l'+i+'-'+j;
        defs+=`<radialGradient id="${id}-${key}" data-lens="${i}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="${matrices[j]}">${stops(name)}</radialGradient>`;
        if(j<3)rays+=ring(url(key),band*(j===2?.52:.7),`opacity="${gain*(j===2?.52+.48*active:.95)}" data-rim="${i}"`);
        else glow+=`<rect x="-240" y="-240" width="${w+480}" height="${h+480}" fill="${url(key)}" opacity="${gain*(j===5?.27+.42*active:.38)}" data-aura="${i}"/>`;
      });
    }
    const selected=tabs?`translate(${7+206*pos} 11)`:'';
    const faceInset=margin+band;
    const track=tabs?`<rect x="1" y="1" width="630" height="124" rx="62" fill="${url('track')}" stroke="${url('bevel')}" stroke-width="2"/>`:'';
    const off=options.off&&power;
    const complete=options.complete&&!power&&!tabs;
    let shell=tabs?'':rect(1,url('glass'),`stroke="${url('bevel')}" stroke-width="2.4"`);
    shell+=rect(margin,'#060607',`stroke="#ffffff" stroke-opacity=".14" stroke-width="1.4"`);
    shell+=rect(faceInset,url('surface'),`stroke="${url('bevel')}" stroke-width="2"`);
    const center=height/2;
    const text=(x,y,size,str,opacity)=>`<text x="${x}" y="${y}" fill="white" opacity="${opacity}" font-family="Inter, Arial, Tahoma, sans-serif" font-weight="500" font-size="${size}" text-anchor="middle" letter-spacing="-.65">${esc(str)}</text>`;
    let caption='';
    if(power)caption=`<g transform="translate(39 39)" color="#fff" opacity="${off?.32:1}">${icons.power}</g>`;
    else if(tabs) caption=labels.map((v,i)=>text(110+206*i,center+12,33,v,i===pos?1:.53)).join('');
    else for(let j=0;j<2;j++){
      const active=Number(complete)===j;
      const size=big?47:34;
      caption+=`<g data-caption="${j}" opacity="${active?1:0}">`;
      if(big){
        const x=width/2-27-Math.min(labels[j].length*11.7,275);
        caption+=`<g transform="translate(${x-22} 62) scale(1.02)" color="white">${icons.bolt.replace('currentColor',url('foil'))}</g>`;
      }
      caption+=text(width/2+(big?32:0),center+size*.35,size,labels[j],1)+'</g>';
    }
    const progress=clamp(options.progress||0);
    const state=options.state||'';
    const frame=`${track}<g data-shell="" transform="${selected}">${shell}
      <g data-lights="" opacity="${off?.13:1}">${glow}${rays}</g>
      <g data-flash="" opacity="${complete?1:0}">
        ${ring('#fff',band*2,`filter="${url('bloom')}" opacity=".82"`)}
        ${ring('white',band*.68)}
        ${rect(faceInset,'#fff','opacity=".085"')}
      </g>
      ${ring('white',band*.52,`data-progress="" pathLength="1" stroke-dasharray="${progress} 1"`)}
      </g><g data-labels="">${caption}</g>`;
    const bleed=options.bleed||0;
    return `<svg xmlns="${ns}" viewBox="${-bleed} ${-bleed} ${width+2*bleed} ${height+2*bleed}" width="${width+2*bleed}" height="${height+2*bleed}" overflow="visible" role="img" aria-label="${esc(state||labels[complete?1:0])}"><defs>${defs}</defs>${frame}</svg>`;
  }
  const api={specs,icon,svg,model,lens,wrap,clamp};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else global.PrismVector=api;
})(globalThis);

/* Prism UI · self-contained browser controls, load after vector.js. */
(function(){
  'use strict';
  const V=globalThis.PrismVector;
  let sequence=0;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const events=['prism-change','prism-action','prism-complete','prism-cancel'];
  const css=`:host{display:inline-block;position:relative;vertical-align:middle;max-width:100%;isolation:isolate;outline:none;-webkit-tap-highlight-color:transparent;user-select:none;touch-action:manipulation}
    :host([hidden]){display:none}:host([disabled]){opacity:.42}
    svg{width:100%;height:auto;display:block;overflow:visible;pointer-events:none;transition:transform .15s ease;filter:var(--prism-filter,none)}
    [data-labels]{filter:drop-shadow(0 1px 2px #0006)}
    text{font-family:var(--prism-font,Inter,"Segoe UI",Arial,Tahoma,sans-serif);font-weight:var(--prism-weight,400);letter-spacing:0}
    button{position:absolute;inset:0;width:100%;height:100%;border-radius:var(--radius,999px);border:0;background:transparent;padding:0;cursor:pointer;outline:none;touch-action:manipulation}
    button:disabled{cursor:default}
    button:focus-visible{outline:2px solid #fff;outline-offset:4px}
    :host([data-press]) svg{transform:scale(.977)}
    [data-caption]{transition:opacity .21s,transform .28s cubic-bezier(.22,.75,.22,1)}
    [data-shell]{transition:transform .38s cubic-bezier(.24,.86,.27,1.08)}
    text{transition:opacity .22s}
    @media(prefers-reduced-motion:reduce){*{transition:none!important}:host([data-press]) svg{transform:none}}
    @media(forced-colors:active){button{border:2px solid ButtonText}svg{forced-color-adjust:none}}`;
  class Control extends HTMLElement {
    static observedAttributes=['value','off','disabled','label','done','labels','saved'];
    constructor(){
      super();
      this.attachShadow({mode:'open'});
      this._id='p'+(++sequence);
    }
    connectedCallback(){this._build()}
    disconnectedCallback(){this._destroy()}
    attributeChangedCallback(name,oldVal,val){
      if(!this.isConnected||oldVal===val||!this.m)return;
      if(name==='off'||name==='value'||name==='saved')this._sync();
      else this._build();
    }
    _destroy(){
      this._listeners?.abort();
      cancelAnimationFrame(this._raf);
      this._raf=0;
      this.removeAttribute('data-press');
    }
    _build(){
      this._destroy();
      this._listeners=new AbortController();
      const on=(target,name,fn)=>target.addEventListener(name,fn,{signal:this._listeners.signal});
      this.kind=this.localName.slice(6);
      const opts={label:this.getAttribute('label'),done:this.getAttribute('done'),prefix:this._id};
      const items=(this.getAttribute('labels')||'Day|Week|Month').split('|');
      if(items.length===3)opts.labels=items;
      const m=this.m=V.model(this.kind,opts),root=this.shadowRoot;
      const radius=m.tabs?'999px':`${m.r/m.width*100}% / ${m.r/m.height*100}%`;
      root.innerHTML=`<style>${css}:host{width:${m.width*.68}px;--radius:${radius}}</style>`+V.svg(this.kind,opts);
      const svg=root.querySelector('svg');
      svg.setAttribute('aria-hidden','true');
      this._svg=svg;
      this._shell=svg.querySelector('[data-shell]');
      this._flash=svg.querySelector('[data-flash]');
      this._prog=svg.querySelector('[data-progress]');
      this._lights=svg.querySelector('[data-lights]');
      this._captions=[...svg.querySelectorAll('[data-caption]')];
      this._rays=Array.from({length:m.count},(_,i)=>({
        lens:[...svg.querySelectorAll(`[data-lens="${i}"]`)],
        rim:[...svg.querySelectorAll(`[data-rim="${i}"]`)],
        aura:[...svg.querySelectorAll(`[data-aura="${i}"]`)]
      }));
      this._buttons=[];
      this._start=0;this._done=0;this._last=0;this._hover=false;this._phase=m.phase;this._painted=false;
      this._target=m.phase;this._strength=0;this._clock=0;this._press=null;
      let parent=root;
      if(m.tabs){
        parent=document.createElement('div');
        parent.setAttribute('role','radiogroup');
        parent.setAttribute('aria-label',opts.label||'Period');
        root.append(parent);
      }
      for(let i=0;i<(m.tabs?3:1);i++){
        const b=document.createElement('button');
        b.disabled=this.hasAttribute('disabled');
        b.type='button';
        if(m.tabs){
          b.setAttribute('role','radio');
          b.setAttribute('aria-label',m.labels[i]);
          b.style.cssText=`width:33.333333%;left:${i*100/3}%;right:auto`;
        }
        parent.append(b);
        this._buttons.push(b);
        on(b,'click',()=>this._action(i));
        on(b,'keydown',e=>this._key(e,i));
        on(b,'keyup',e=>{
          if(this._press==='key'&&(e.key===' '||e.key==='Enter'))this._release();
        });
        on(b,'blur',()=>{if(this._press==='key')this._release()});
        on(b,'pointerdown',e=>{
          if(b.disabled||!e.isPrimary||e.button!==0)return;
          if(!m.tabs)this.setAttribute('data-press','');
          if(this.kind==='hold'){
            e.preventDefault();
            b.setPointerCapture(e.pointerId);
            this._begin(e.pointerId);
          }
        });
        for(const event of ['pointerup','pointercancel','lostpointercapture'])on(b,event,e=>{
          this.removeAttribute('data-press');
          if(this._press===e.pointerId)this._release();
        });
        on(b,'pointerleave',()=>this.removeAttribute('data-press'));
        if(this.kind==='hold')on(b,'contextmenu',e=>e.preventDefault());
      }
      on(this,'pointermove',e=>{
        if(this.hasAttribute('disabled'))return;
        const rect=this.getBoundingClientRect();
        const x=(e.clientX-rect.left)*m.width/rect.width-(m.tabs?7+206*this.index:0);
        const y=(e.clientY-rect.top)*m.height/rect.height-(m.tabs?11:0);
        this._target=m.edge.nearest(x,y);
        this._hover=true;
        this._wake();
      });
      on(this,'pointerleave',()=>{this._hover=false;this._wake()});
      on(window,'blur',()=>{this._hover=false;this._release()});
      on(document,'visibilitychange',()=>{if(document.hidden)this._release();else this._wake()});
      on(motion,'change',()=>this._wake());
      this._sync();
      this._wake();
    }
    get index(){const i=['day','week','month'].indexOf(this.getAttribute('value'));return i<0?1:i}
    get value(){
      if(this.kind==='period')return ['day','week','month'][this.index];
      if(this.kind==='power')return !this.hasAttribute('off');
      return this._start?'busy':this._done||this.hasAttribute('saved')?'done':'idle';
    }
    set value(v){
      if(this.kind==='period')this.setAttribute('value',v);
      if(this.kind==='power')this.toggleAttribute('off',!v);
    }
    _emit(type){
      this.dispatchEvent(new CustomEvent(events[type],{bubbles:true,composed:true,detail:{kind:this.kind,value:this.value}}));
    }
    _sync(){
      const m=this.m;
      if(m.tabs){
        this._shell.setAttribute('transform',`translate(${7+206*this.index} 11)`);
        this._svg.querySelectorAll('text').forEach((el,i)=>{
          const active=this.index===i;
          el.setAttribute('opacity',active?1:.54);
          this._buttons[i].setAttribute('aria-checked',active);
          this._buttons[i].tabIndex=active?0:-1;
        });
      }else{
        const b=this._buttons[0];
        const d=!!this._done||this.hasAttribute('saved');
        b.setAttribute('aria-label',m.labels[Number(d&&!m.power)]);
        b.setAttribute('aria-busy',!!this._start);
        if(m.power){
          b.setAttribute('aria-pressed',this.value);
          this._svg.querySelector('[data-labels]').setAttribute('opacity',this.value?1:.31);
          this._lights.setAttribute('opacity',this.value?1:.1);
        }
        this._captions.forEach((g,i)=>{
          g.style.opacity=Number(i===Number(d));
          g.style.transform=`translateY(${(i-Number(d))*21}px)`;
        });
      }
      this._wake();
    }
    _key(e,i){
      if(this.m.tabs&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
        e.preventDefault();
        const next=e.key==='Home'?0:e.key==='End'?2:(i+(['ArrowLeft','ArrowUp'].includes(e.key)?2:1))%3;
        this._action(next);this._buttons[next].focus();
      }else if(this.kind==='hold'&&(e.key===' '||e.key==='Enter')){
        e.preventDefault();if(!e.repeat)this._begin('key');
      }else if(e.key==='Escape')this._release();
    }
    _action(i){
      if(this.hasAttribute('disabled')||this.kind==='hold')return;
      if(this.m.tabs){
        if(i===this.index)return;
        this.value=['day','week','month'][i];this._emit(0);
      }else if(this.m.power){
        this.value=!this.value;
        this._done=this.value?performance.now():0;
        this._emit(0);
      }else this._begin(null);
    }
    _begin(press){
      if(this._start||this._done||this.hasAttribute('disabled'))return;
      this.removeAttribute('saved');
      this._press=press;
      this._start=performance.now();
      this._duration=Math.max(150,Number(this.getAttribute('duration'))||({generate:1900,save:1100,hold:1420})[this.kind]);
      this._sync();this._emit(1);
    }
    _release(){
      this.removeAttribute('data-press');
      if(this._press===null)return;
      this._press=null;
      if(this._start){
        if(performance.now()-this._start>=this._duration){this._finish(performance.now());return}
        this._start=0;this._prog.setAttribute('stroke-dasharray','0 1');
        this._sync();this._emit(3);
      }
    }
    _finish(now){
      this._start=0;this._done=now;this._press=null;
      this.removeAttribute('data-press');
      this._prog.setAttribute('stroke-dasharray','0 1');
      if(this.kind==='save')this.setAttribute('saved','');
      this._sync();this._emit(2);
    }
    reset(){
      this._start=this._done=0;
      this._press=null;this._hover=false;
      this.removeAttribute('saved');this.removeAttribute('data-press');
      this._prog.setAttribute('stroke-dasharray','0 1');
      this._flash.setAttribute('opacity','0');
      this._sync();
    }
    _wake(){
      if(!this._raf&&this.isConnected&&!document.hidden)this._raf=requestAnimationFrame(t=>this._tick(t));
    }
    _tick(now){
      this._raf=0;
      const m=this.m,still=motion.matches;
      const dt=Math.max(0,Math.min(50,now-this._last));
      if(!still&&dt<31&&dt>0){this._wake();return}
      this._last=now;
      const t=this._start?V.clamp((now-this._start)/this._duration):0;
      if(this.kind==='hold'&&this._start)this._prog.setAttribute('stroke-dasharray',`${t} 1`);
      if(t>=1)this._finish(now);
      const age=now-this._done;
      let flash=0;
      if(this._done){
        const life=m.power?650:1400;
        flash=still?0:V.clamp(Math.min(age/160,(life-age)/360));
        if(age>=life){this._done=0;this._sync()}
      }
      this._flash.setAttribute('opacity',flash);
      const chase=!!this._start;
      this._strength+=((chase||this._hover?1:0)-this._strength)*(1-Math.exp(-dt/105));
      const hot=still?0:this._strength;
      if(chase)this._phase=this.kind==='hold'?t:V.wrap(t*(m.big?2:1));
      else if(this._hover)this._phase=V.wrap(this._phase+(V.wrap(this._target-this._phase+.5)-.5)*(1-Math.exp(-dt/65)));
      else this._phase=V.wrap(this._phase+dt/23800);
      if(!still||!this._painted){
        this._rays.forEach(({lens,rim,aura},i)=>{
          const u=V.wrap(this._phase+i/m.count+(i?.028*Math.sin(now/1000+i):0));
          const mats=V.lens(m,u,hot,i);
          lens.forEach((g,j)=>g.setAttribute('gradientTransform',mats[j]));
          const gain=i===0?1:1-hot*(chase?.96:.53);
          rim.forEach((el,j)=>el.setAttribute('opacity',gain*(j===2?.55+hot*.45:.97)));
          aura.forEach((el,j)=>el.setAttribute('opacity',gain*(j===2?.25+hot*.44:.34+hot*.08)));
        });
        this._painted=true;
      }
      if(chase||this._done||(!still&&!this.hasAttribute('disabled')&&(!m.power||this.value)))this._wake();
    }
  }
  for(const name of Object.keys(V.specs)){
    const tag='prism-'+name;
    if(!customElements.get(tag))customElements.define(tag,class extends Control{});
  }
})();

