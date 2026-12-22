/* Chart library for the notebooks: hand-drawn SVG, no dependencies. */
(function(){
const INK='#0b2b33',MUTE='#3b565d',GRID='#0b2b3324',PAPER='#fff8e6',REST='#a9b3ae';
const TAX={Bacillota:'#e5383b',Firmicutes:'#e5383b',Gammaproteobacteria:'#b184e8',Verrucomicrobiota:'#e8a200',Bacteroidota:'#2f5fd0',Desulfovibrionales:'#0f8a5f',Desulfobacterota:'#0f8a5f'};
const STACK=['Bacillota','Gammaproteobacteria','Verrucomicrobiota','Bacteroidota','Desulfovibrionales','Desulfobacterota','Other phyla'];
const tax=t=>TAX[t]||REST,isTax=t=>t in TAX;
const NS='http://www.w3.org/2000/svg';
function make(e,a,k){for(const n in a||{}){const v=a[n];if(v==null)continue;if(n.startsWith('on'))e.addEventListener(n.slice(2),v);else e.setAttribute(n,v)}k.flat(3).forEach(c=>{if(c!=null&&c!==false)e.append(c)});return e}
const s=(t,a,...k)=>make(document.createElementNS(NS,t),a,k),h=(t,a,...k)=>make(document.createElement(t),a,k);
const txt=(x,y,t,a)=>s('text',Object.assign({x,y,fill:INK,'font-size':14},a),String(t));
const num=v=>v==null?'–':typeof v!=='number'?String(v):Math.abs(v)>=1000?Math.round(v).toLocaleString('en-US'):Number.isInteger(v)?String(v):Math.abs(v)<.1&&v?String(+v.toPrecision(2)):String(+v.toFixed(2));
const max=a=>a.reduce((m,v)=>v>m?v:m,-Infinity),min=a=>a.reduce((m,v)=>v<m?v:m,Infinity);
const sum=a=>a.reduce((m,v)=>m+(v||0),0),med=a=>{a=a.filter(v=>v!=null).sort((x,y)=>x-y);const n=a.length;return n?(a[(n-1)>>1]+a[n>>1])/2:null};
const range=n=>Array.from({length:n},(_,i)=>i),uniq=a=>[...new Set(a)];
const rows=o=>{const k=Object.keys(o);return o[k[0]].map((_,i)=>Object.fromEntries(k.map(c=>[c,o[c][i]])))};
const group=(a,f)=>{const m=new Map();a.forEach(d=>{const k=f(d);m.has(k)?m.get(k).push(d):m.set(k,[d])});return m};
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function ticks(lo,hi,n){const st=(hi-lo)/n,p=10**Math.floor(Math.log10(st)),q=[1,2,2.5,5,10].map(m=>m*p).find(v=>v>=st*.99),o=[];for(let v=Math.ceil(lo/q-1e-9)*q;v<=hi+q*1e-6;v+=q)o.push(+v.toPrecision(12));return o}
const clip=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t;
let mc;const tw=(t,z,b)=>{mc=mc||document.createElement('canvas').getContext('2d');mc.font=(b?'700 ':'500 ')+(z||14)+"px 'Zen Kaku Gothic New',sans-serif";return mc.measureText(t).width};

/* ---- tooltip ---- */
const tipEl=h('div',{class:'tip',role:'status',hidden:''});document.body.append(tipEl);
function tip(e,t){if(!t){tipEl.hidden=true;return}
  tipEl.replaceChildren(h('b',{},t[0]),...t.slice(1).filter(r=>r).map(r=>Array.isArray(r)?h('div',{},h('span',{},r[0]),h('strong',{},num(r[1])+(r[2]||''))):h('p',{},r)));
  tipEl.hidden=false;const b=tipEl.getBoundingClientRect(),W=document.documentElement.clientWidth;
  let x=e.clientX+16,y=e.clientY+16;if(x+b.width>W-8)x=Math.max(8,e.clientX-b.width-16);if(y+b.height>innerHeight-8)y=Math.max(8,e.clientY-b.height-14);
  tipEl.style.transform=`translate(${x}px,${y}px)`}
addEventListener('scroll',()=>tip(),{passive:true});addEventListener('keydown',e=>{if(e.key==='Escape')tip()});
const hover=(el,fn)=>{el.addEventListener('pointermove',e=>tip(e,fn()));el.addEventListener('pointerleave',()=>tip());return el};
/* nearest-mark hover for dense plots: pts = [{x,y,t}] in svg units */
function near(g,pts,o){o=o||{};const ring=s('circle',{r:o.r||8,fill:'none',stroke:INK,'stroke-width':3,visibility:'hidden','pointer-events':'none'});g.svg.append(ring);
  const f=e=>{const b=g.svg.getBoundingClientRect(),k=g.w/b.width,x=(e.clientX-b.left)*k,y=(e.clientY-b.top)*k;let c=null,m=(o.reach||26)**2;
    for(const p of pts){const d=(p.x-x)**2+(p.y-y)**2;if(d<m){m=d;c=p}}
    if(c){ring.setAttribute('cx',c.x);ring.setAttribute('cy',c.y);ring.setAttribute('r',(c.r||4)+4);ring.setAttribute('visibility','visible');tip(e,c.t());o.on&&o.on(c)}else{ring.setAttribute('visibility','hidden');tip();o.on&&o.on(null)}};
  g.svg.addEventListener('pointermove',f);g.svg.addEventListener('pointerdown',f);g.svg.addEventListener('pointerleave',()=>{ring.setAttribute('visibility','hidden');tip();o.on&&o.on(null)})}

/* ---- table ---- */
function table(box,T,open){let q='',by=-1,dir=1,n=T.page||(open?10:12);
  const body=h('tbody'),count=h('p',{class:'n'}),more=h('button',{type:'button'},'Show more'),hd=h('tr');
  const draw=()=>{let r=T.rows;if(q)r=r.filter(a=>a.some(c=>String(c??'').toLowerCase().includes(q)));
    if(by>=0)r=[...r].sort((a,b)=>{const x=a[by],y=b[by];if(x==null)return 1;if(y==null)return -1;return dir*(typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y)))});
    body.replaceChildren(...r.slice(0,n).map(a=>h('tr',{},a.map((c,i)=>h(i?'td':'th',{scope:i?null:'row',class:typeof c==='number'?'r':null},c&&c.nodeType?c:num(c))))));
    count.textContent=`Showing ${Math.min(n,r.length)} of ${r.length.toLocaleString('en-US')}`;more.hidden=r.length<=n;
    [...hd.children].forEach((th,i)=>th.setAttribute('aria-sort',i===by?(dir>0?'ascending':'descending'):'none'))};
  T.cols.forEach((c,i)=>{const num=T.rows.some(r=>typeof r[i]==='number');hd.append(h('th',{scope:'col',class:num?'r':null},h('button',{type:'button',onclick:()=>{dir=by===i?-dir:num?-1:1;by=i;draw()}},c)))});
  more.onclick=()=>{n+=25;draw()};const parts=[];
  if(T.rows.length>12)parts.push(h('label',{class:'find'},'Search ',h('input',{type:'search',oninput:e=>{q=e.target.value.trim().toLowerCase();draw()}})));
  parts.push(h('div',{class:'scroll',tabindex:0,role:'region','aria-label':T.label||'Table of values'},h('table',{},h('thead',{},hd),body)));
  if(T.rows.length>12)parts.push(h('div',{class:'foot'},count,more));box.append(...parts);draw()}

/* keep upright labels inside a narrow chart: slide centered ones, shrink the rest */
const fit=v=>{const b=v.getBoundingClientRect();if(!b.width)return;const k=v.viewBox.baseVal.width/b.width;v.querySelectorAll('text:not([transform])').forEach(t=>{const r=t.getBoundingClientRect(),l=(b.left-r.left)*k,o=(r.right-b.right)*k;if(l<1&&o<1)return;if(t.getAttribute('text-anchor')==='middle'&&r.width<b.width){t.setAttribute('x',+t.getAttribute('x')+(l>0?l:-o));return}const f=parseFloat(getComputedStyle(t).fontSize);t.setAttribute('font-size',Math.max(11,f*(1-(Math.max(l,o)+1)/(r.width*k))).toFixed(1))})};

/* ---- figure frame ---- */
function fig(id,o){const root=document.getElementById(id);if(!root)throw Error('No figure '+id);
  const st={},ctl=h('div',{class:'ctl'}),lg=h('ul',{class:'lg'}),plot=h('div',{class:'plot'});let lastW=0;
  const draw=()=>{const w=plot.clientWidth;if(!w)return;lastW=w;tip();const hh=typeof o.h==='function'?o.h(w,st):o.h;
    const g={w,h:hh,st,redraw:draw,root,small:w<620};if(o.html){plot.replaceChildren();o.html(plot,g)}else{
    g.svg=s('svg',{viewBox:`0 0 ${w} ${hh}`,width:w,height:hh,role:'img','aria-label':typeof o.alt==='function'?o.alt(st):o.alt});o.draw(g);plot.replaceChildren(g.svg);if(g.small)fit(g.svg)}
    const L=typeof o.legend==='function'?o.legend(st):o.legend;lg.replaceChildren(...(L||[]).map(([n,c,k])=>h('li',{},h('i',{class:k||null,style:k==='ring'?`border-color:${c}`:`background:${c}`}),n)));lg.hidden=!L};
  (o.pick?[].concat(o.pick):[]).forEach(p=>{st[p.key]=p.value??(p.options?p.options[0]:p.min);
    if(p.range){const out=h('output',{},num(st[p.key]));ctl.append(h('label',{class:'sl'},p.label+' ',h('input',{type:'range',min:p.min,max:p.max,step:1,value:st[p.key],oninput:e=>{st[p.key]=+e.target.value;out.textContent=e.target.value;draw()}}),out))}
    else ctl.append(h('div',{class:'seg',role:'group','aria-label':p.label},h('span',{},p.label),p.options.map(v=>h('button',{type:'button','aria-pressed':String(v===st[p.key]),onclick:e=>{st[p.key]=v;[...e.target.parentNode.querySelectorAll('button')].forEach(b=>b.setAttribute('aria-pressed',String(b===e.target)));draw()}},v))))});
  const cap=root.querySelector('figcaption');root.insertBefore(plot,cap);root.insertBefore(lg,plot);if(o.pick)root.insertBefore(ctl,lg);
  if(o.table){const d=h('details',{class:'vals'},h('summary',{},'Show the values'));let done=0;d.addEventListener('toggle',()=>{if(d.open&&!done){done=1;table(d,o.table())}});root.append(d)}
  draw();new ResizeObserver(()=>{if(Math.abs(plot.clientWidth-lastW)>1)draw()}).observe(plot);return {draw,st}}

/* ---- axes ---- */
function xAxis(g,b,T,x,o){o=o||{};T.forEach(t=>{const p=x(t);if(!o.nogrid)g.svg.append(s('line',{x1:p,x2:p,y1:b.t,y2:b.b,stroke:GRID}));g.svg.append(txt(p,b.b+19,(o.fmt||num)(t),{'text-anchor':'middle',fill:MUTE}))});
  if(o.label)g.svg.append(txt((b.l+b.r)/2,b.b+40,o.label,{'text-anchor':'middle'}))}
function yAxis(g,b,T,y,o){o=o||{};T.forEach(t=>{const p=y(t);g.svg.append(s('line',{x1:b.l,x2:b.r,y1:p,y2:p,stroke:GRID}));if(!o.nolab)g.svg.append(txt(b.l-7,p+5,(o.fmt||num)(t),{'text-anchor':'end',fill:MUTE}))})}
const lin=(a,b,p,q)=>v=>p+(v-a)/((b-a)||1)*(q-p),log=(a,b,p,q)=>v=>p+(Math.log10(v)-Math.log10(a))/(Math.log10(b)-Math.log10(a))*(q-p);
const base=(g,x1,y1,x2,y2)=>g.svg.append(s('line',{x1,y1,x2,y2,stroke:INK,'stroke-width':2.5}));

/* ---- horizontal bars; rows = [{n,v,c,seg:[{v,c,n}],t}] ---- */
function bars(R,o){o=o||{};const rh=o.rh||30,bh=o.bh||19,top=o.head?26:4;const M=o.max||max(R.map(r=>r.seg?sum(r.seg.map(q=>q.v)):r.v));
  return {h:top+R.length*rh+(o.gaps||0)+4,draw(g){const lw=Math.min(g.w*(g.small?.4:.36),max(R.map(r=>tw(r.n,g.small?14:15)))+14);let vw=max(R.map(r=>tw((o.fmt||num)(r.v??sum(r.seg.map(q=>q.v))),14,1)))+12;const x=lin(0,M,lw,g.w-vw);let y=top,y1=top;
    R.forEach((r,i)=>{if(r.head&&i)base(g,lw,y1,lw,y);if(r.gap)y+=r.gap;if(r.head)g.svg.append(txt(0,y+4,r.head,{'font-weight':700,'font-size':16}));if(r.head){y+=18;y1=y}
      const k=s('g');let nm=r.n;while(tw(nm,g.small?14:15)>lw-8&&nm.length>4)nm=nm.slice(0,-2);if(nm!==r.n)nm+='…';
      k.append(s('rect',{x:0,y,width:g.w,height:rh,fill:'transparent'}),txt(lw-9,y+rh/2+5,nm,{'text-anchor':'end','font-size':g.small?14:15}));
      let v=0;(r.seg||[{v:r.v,c:r.c||o.c||'#2f5fd0'}]).forEach((q,j,A)=>{if(q.v>0){const a=x(v),b=x(v+q.v);k.append(s('rect',{x:a+(j&&v?1:0),y:y+(rh-bh)/2,width:Math.max(1.5,b-a-(j<A.length-1?1:0)),height:bh,fill:q.c}))}v+=q.v});
      k.append(txt(x(v)+8,y+rh/2+5,(o.fmt||num)(r.v??v),{'font-weight':700}));hover(k,()=>r.t||[r.n,[o.unit||'Value',r.v??v],...(r.seg||[]).map(q=>[q.n,q.v])]);g.svg.append(k);y+=rh});base(g,lw,y1,lw,y)}}}

/* ---- facet grid ---- */
function grid(w,n,minw,maxc){const c=Math.max(1,Math.min(maxc||n,n,Math.floor((w+18)/(minw+18))));return {c,r:Math.ceil(n/c)}}

/* ---- scatter facets; F=[{n,pts:[{x,y,c,r,t,hi}],bg:[...]}] ---- */
function scatter(F,o){const lay=w=>{const G=grid(w,F.length,o.minw||230,o.cols);const lm=o.lm||46,pw=(w-lm-(G.c-1)*18-6)/G.c;const ph=Math.min(o.ph||300,Math.max(190,pw*(o.ratio||.85)));return {...G,lm,pw,ph,rowh:ph+(o.titles===false?14:36)+(o.xl?50:30)}};
  const X=o.xlog?log:lin,Y=o.ylog?log:lin;
  return {h:w=>{const L=lay(w);return L.r*L.rowh+(o.yl?22:0)},draw(g){const L=lay(g.w),hot=[],y0=o.yl?22:0;if(o.yl)g.svg.append(txt(0,13,o.yl));
    F.forEach((f,i)=>{const c=i%L.c,r=Math.floor(i/L.c),b={l:L.lm+c*(L.pw+18),t:y0+r*L.rowh+(o.titles===false?8:30)};b.r=b.l+L.pw;b.b=b.t+L.ph;
      const x=X(o.x[0],o.x[1],b.l+6,b.r-6),y=Y(o.y[0],o.y[1],b.b-6,b.t+6);
      yAxis(g,b,o.yt,y,{nolab:c>0,fmt:o.yf});xAxis(g,b,o.xt,x,{fmt:o.xf,label:o.xl&&(L.c===1||F.length===1)?o.xl:null});
      if(o.titles!==false){g.svg.append(txt(b.l,b.t-10,f.n,{'font-weight':700,'font-size':16}));if(f.sub&&tw(f.n,16,1)+tw(f.sub)+8<L.pw)g.svg.append(txt(b.r,b.t-10,f.sub,{'text-anchor':'end',fill:MUTE}))}
      base(g,b.l,b.t,b.l,b.b);base(g,b.l,b.b,b.r,b.b);
      if(o.diag)g.svg.append(s('line',{x1:x(Math.max(o.x[0],o.y[0])),y1:y(Math.max(o.x[0],o.y[0])),x2:x(Math.min(o.x[1],o.y[1])),y2:y(Math.min(o.x[1],o.y[1])),stroke:INK,'stroke-width':1.5}));
      (f.bg||[]).forEach(p=>g.svg.append(s('circle',{cx:x(p.x),cy:y(p.y),r:2.5,fill:'#0b2b3322'})));
      f.pts.forEach(p=>{const q={x:x(p.x),y:y(p.y),r:p.r||5,t:()=>p.t};hot.push(q);g.svg.append(s('circle',{cx:q.x,cy:q.y,r:q.r,fill:p.c,stroke:PAPER,'stroke-width':1.5}))});
      (f.lines||[]).forEach(l=>g.svg.append(s('line',{x1:l.x!=null?x(l.x):b.l,x2:l.x!=null?x(l.x):b.r,y1:l.y!=null?y(l.y):b.t,y2:l.y!=null?y(l.y):b.b,stroke:INK,'stroke-width':2})));
      f.pts.filter(p=>p.lab&&!(g.small&&p.lab2)).forEach(p=>{const L=x(p.x)+tw(p.lab)+12>b.r||p.left;g.svg.append(txt(x(p.x)+(L?-1:1)*((p.r||5)+5),y(p.y)+(p.dy||5),p.lab,{'text-anchor':L?'end':'start',stroke:PAPER,'stroke-width':4,'paint-order':'stroke'}))})});
    if(o.xl&&L.c>1&&F.length>1)g.svg.append(txt(L.lm+(g.w-L.lm)/2,L.r*L.rowh+y0-4,o.xl,{'text-anchor':'middle'}));near(g,hot)}}}

/* ---- dots in rows: F=[{n,rows:[{n,c,pts:[{v,t,c}],m}]}] ---- */
function strips(F,o){const rh=o.rh||44,X=o.log?log:lin;const lay=w=>grid(w,F.length,o.minw||300,o.cols);
  return {h:w=>{const L=lay(w);let t=0;for(let r=0;r<L.r;r++)t+=max(F.slice(r*L.c,(r+1)*L.c).map(f=>f.rows.length))*rh+84;return t},draw(g){const L=lay(g.w),hot=[],pw=(g.w-(L.c-1)*26)/L.c;let y0=0;const lw=Math.min(pw*.44,max(F.flatMap(f=>f.rows.map(r=>tw(r.n,15))))+14);
    F.forEach((f,i)=>{const c=i%L.c;if(i&&!c)y0+=max(F.slice(i-L.c,i).map(q=>q.rows.length))*rh+84;const b={l:c*(pw+26)+(L.c>1&&c&&o.share?14:lw),t:y0+30};b.r=c*(pw+26)+pw-8;b.b=b.t+f.rows.length*rh;const x=X((f.x||o.x)[0],(f.x||o.x)[1],b.l+5,b.r-5);
      if(f.n)g.svg.append(txt(c*(pw+26),y0+16,f.n,{'font-weight':700,'font-size':16}));xAxis(g,b,f.xt||o.xt,x,{fmt:o.xf,label:o.xl});
      (o.marks||[]).forEach(m=>{g.svg.append(s('line',{x1:x(m.v),x2:x(m.v),y1:b.t-4,y2:b.b,stroke:INK,'stroke-width':2}));if(!i)g.svg.append(txt(x(m.v)-6,b.t-10,m.n,{'text-anchor':'end','font-weight':700}))});
      f.rows.forEach((r,j)=>{const cy=b.t+(j+.5)*rh;if(j&&!(o.every&&j%o.every))g.svg.append(s('line',{x1:b.l,x2:b.r,y1:b.t+j*rh,y2:b.t+j*rh,stroke:GRID}));g.svg.append(txt(b.l-9,cy+(r.sub?-2:5),r.n,{'text-anchor':'end','font-size':15}));if(r.sub)g.svg.append(txt(b.l-9,cy+15,r.sub,{'text-anchor':'end',fill:MUTE,'font-size':13}));
        const R=o.r||(r.pts.length>150?2.6:r.pts.length>40?3.6:4.6),lanes=[],mxl=(rh-10)/2;
        [...r.pts].sort((a,q)=>a.v-q.v).forEach(p=>{const px=x(p.v);let k=0;while(lanes[k]!=null&&px-lanes[k]<R*1.75)k++;lanes[k]=px;let off=(k%2?-1:1)*Math.ceil(k/2)*R*1.75;if(Math.abs(off)>mxl)off=((k*7.3)%(2*mxl))-mxl;const q={x:px,y:cy+off,r:R,t:()=>p.t};hot.push(q);g.svg.append(s('circle',{cx:q.x,cy:q.y,r:R,fill:p.c||r.c,stroke:PAPER,'stroke-width':R>3?1:.5}))});
        if(r.m!=null){g.svg.append(s('line',{x1:x(r.m),x2:x(r.m),y1:cy-rh*.42,y2:cy+rh*.42,stroke:PAPER,'stroke-width':7}),s('line',{x1:x(r.m),x2:x(r.m),y1:cy-rh*.42,y2:cy+rh*.42,stroke:INK,'stroke-width':3.5}))}});
      base(g,b.l,b.t,b.l,b.b)});near(g,hot,{reach:18})}}}

/* ---- heatmap ---- */
function heat(o){const n=o.cols.length;const lay=w=>{const lw=Math.min(w*(w<620?.5:.42),max(o.rows.map(r=>tw(r,w<620?13:15)))+12);const cw=(w-lw)/n;const rot=!o.flat&&o.cols.some(c=>cw<tw(c,14)+6);return {lw,cw,rot,top:o.heads||rot?(o.top||70)+(rot&&w<620&&!o.heads?36:0):o.rowheads?62:30,ch:o.ch||Math.max(30,Math.min(44,cw))}};
  const gapAt=i=>sum((o.gaps||[]).filter(q=>q<=i).map(()=>o.gap||26));
  return {h:w=>{const L=lay(w);return L.top+o.rows.length*L.ch+gapAt(o.rows.length)+4},draw(g){const L=lay(g.w),t0=L.top,f=g.small?13:15;
    const cg=o.colgaps||[];const cx=j=>L.lw+j*L.cw;
    o.cols.forEach((c,j)=>{const ang=L.rot;g.svg.append(ang?txt(cx(j)+L.cw/2+4,t0-8,c,{transform:`rotate(${g.small?-80:o.ang||-40} ${cx(j)+L.cw/2+4} ${t0-8})`,'font-size':f-1}):txt(cx(j)+L.cw/2,(o.rowheads&&!o.heads?20:t0-9),c,{'text-anchor':'middle','font-size':f-1}))});
    (o.heads||[]).forEach(q=>g.svg.append(txt(cx(q.at)+2,16,q.n,{'font-weight':700,'font-size':15})));
    o.rows.forEach((r,i)=>{const y=t0+i*L.ch+gapAt(i);(o.rowheads||[]).filter(q=>q.at===i).forEach(q=>g.svg.append(txt(0,y-8,q.n,{'font-weight':700,'font-size':15})));g.svg.append(txt(L.lw-9,y+L.ch/2+5,r,{'text-anchor':'end','font-size':f}));
      o.cols.forEach((c,j)=>{const v=o.v[i][j],k=v==null?0:Math.pow(Math.min(1,v/(o.max||1)),o.pow||1);const e=s('g',{},s('rect',{x:cx(j)+1+(cg.includes(j)?5:0),y:y+1,width:Math.max(1,L.cw-2-(cg.includes(j)?5:0)),height:L.ch-2,fill:v==null?'none':mix(o.lo||(o.c?'#fdeec0':'#dde5f7'),o.c||'#24449f',k)}));
        if(o.fmt&&v!=null&&L.cw>tw(o.fmt(v),13)+4&&(v||o.zero))e.append(txt(cx(j)+L.cw/2,y+L.ch/2+5,o.fmt(v),{'text-anchor':'middle',fill:k>.5?'#fff':INK,'font-size':L.cw<44?13:14}));hover(e,()=>o.t(i,j,v));g.svg.append(e)})})}}}

/* ---- stacked areas; F=[{n,d:{key:[v..]}}], x values, keys bottom to top ---- */
function areas(F,o){const lay=w=>{const G=grid(w,F.length,o.minw||230,o.cols||4),pw=(w-48-(G.c-1)*28-14)/G.c,ph=o.ph||230;return {...G,pw,ph,rh:ph+64}};const M=o.max||max(F.flatMap(f=>o.xv.map((_,i)=>sum(o.keys.map(k=>(f.d[k]||[])[i])))));
  return {h:w=>{const L=lay(w);return 22+L.r*L.rh+16},draw(g){const L=lay(g.w),T=ticks(0,M,4);g.svg.append(txt(0,13,o.yl));
    F.forEach((f,i)=>{const c=i%L.c,r=Math.floor(i/L.c),b={l:48+c*(L.pw+28),t:22+r*L.rh+28};b.r=b.l+L.pw;b.b=b.t+L.ph;const x=lin(o.xv[0],o.xv.at(-1),b.l,b.r),y=lin(0,M,b.b,b.t);yAxis(g,b,T,y,{nolab:c>0});g.svg.append(txt(b.l,b.t-10,f.n,{'font-weight':700,'font-size':16}));
      const B=o.xv.map(()=>0);o.keys.forEach(k=>{const v=f.d[k];if(!v)return;const lo=[...B];v.forEach((q,j)=>B[j]+=q||0);if(!sum(v))return;g.svg.append(s('path',{d:'M'+o.xv.map((t,j)=>x(t)+' '+y(B[j])).join('L')+'L'+o.xv.map((t,j)=>x(t)+' '+y(lo[j])).reverse().join('L')+'Z',fill:o.color(k),stroke:PAPER,'stroke-width':1.5,'stroke-linejoin':'round'}))});
      o.xv.forEach(t=>g.svg.append(txt(x(t),b.b+19,t,{'text-anchor':'middle',fill:MUTE})));base(g,b.l,b.b,b.r,b.b);
      const ln=s('line',{y1:b.t,y2:b.b,stroke:INK,'stroke-width':2,visibility:'hidden'}),hit=s('rect',{x:b.l-8,y:b.t,width:L.pw+16,height:L.ph+22,fill:'transparent'});
      const mv=e=>{const q=hit.getBoundingClientRect(),v=o.xv[0]+(e.clientX-q.left-8)/(q.width-16)*(o.xv.at(-1)-o.xv[0]);let j=0;o.xv.forEach((t,a)=>{if(Math.abs(t-v)<Math.abs(o.xv[j]-v))j=a});ln.setAttribute('x1',x(o.xv[j]));ln.setAttribute('x2',x(o.xv[j]));ln.setAttribute('visibility','visible');tip(e,[`${f.n}, ${o.xn} ${o.xv[j]}`,...[...o.keys].reverse().filter(k=>f.d[k]&&f.d[k][j]>0).map(k=>[k,Math.round(f.d[k][j])]),['Total',Math.round(sum(o.keys.map(k=>(f.d[k]||[])[j])))]])};
      hit.addEventListener('pointermove',mv);hit.addEventListener('pointerdown',mv);hit.addEventListener('pointerleave',()=>{ln.setAttribute('visibility','hidden');tip()});g.svg.append(ln,hit)});
    g.svg.append(txt(48+(g.w-48)/2,22+L.r*L.rh+6,o.xl,{'text-anchor':'middle'}))}}}

/* ---- trees ---- */
function readTree(t){const N=new Map();t.node.forEach((n,i)=>N.set(n,{n,p:t.parent[i],len:Math.max(0,t.len[i]||0),lab:t.label[i],k:[]}));let root;N.forEach(a=>{const p=N.get(a.p);if(p&&a.p!==a.n)p.k.push(a);else root=a});
  const sz=a=>a.sz=a.k.length?sum(a.k.map(sz)):1;sz(root);const tips=[];(function go(a,d){a.d=d+a.len;a.k.sort((x,y)=>x.sz-y.sz);if(!a.k.length){a.i=tips.length;tips.push(a)}else{a.k.forEach(c=>go(c,a.d));a.i=(a.k[0].i+a.k.at(-1).i)/2}})(root,-root.len);return {root,tips,all:[...N.values()]}}
function fan(tr,o){return {h:w=>Math.min(w,o.max||820),draw(g){const D=g.h,cx=g.w/2+(o.dx||0)*D,cy=D/2+(o.dy||0)*D,R=(D/2-6)*(o.zoom||1),nr=o.rings.length,rw=R*(o.rw||.42)/Math.max(1,nr),r1=R-rw*nr-(nr?6:0),bw=o.band?Math.max(6,R*.03):0,rt=r1-bw-5;const n=tr.tips.length,gap=.28,A=i=>-Math.PI/2+gap/2+(i+.5)/n*(2*Math.PI-gap);
    const dm=max(tr.tips.map(t=>t.d)),cap=o.cap?dm*o.cap:dm,rr=d=>8+(rt-8)*Math.min(1,d/cap),P=(r,a)=>(cx+r*Math.cos(a)).toFixed(1)+' '+(cy+r*Math.sin(a)).toFixed(1);
    const col=a=>{if(!a.k.length)return a.c=o.color(a);const c=uniq(a.k.map(col));return a.c=c.length===1?c[0]:null};col(tr.root);const by={};
    tr.all.forEach(a=>{const c=a.c||INK;by[c]=by[c]||'';const p=a===tr.root?a.d:a.d-a.len;if(a!==tr.root)by[c]+=`M${P(rr(p),A(a.i))}L${P(rr(a.d),A(a.i))}`;if(a.k.length>1){const x=A(a.k[0].i),y=A(a.k.at(-1).i);by[c]+=`M${P(rr(a.d),x)}A${rr(a.d)} ${rr(a.d)} 0 ${y-x>Math.PI?1:0} 1 ${P(rr(a.d),y)}`}});
    const wd=(2*Math.PI-gap)/n;const wedge=(a,r0,r2,q)=>`M${P(r0,a-wd*q)}L${P(r2,a-wd*q)}A${r2} ${r2} 0 0 1 ${P(r2,a+wd*q)}L${P(r0,a+wd*q)}A${r0} ${r0} 0 0 0 ${P(r0,a-wd*q)}Z`;
    if(o.guide!==false)g.svg.append(s('path',{d:tr.tips.map(t=>`M${P(rr(t.d)+1,A(t.i))}L${P(rt,A(t.i))}`).join(''),stroke:'#0b2b331c','stroke-width':.8,fill:'none'}));
    for(const c in by)g.svg.append(s('path',{d:by[c],stroke:c,'stroke-width':n>400?1.1:1.8,fill:'none','stroke-linecap':'round'}));
    if(o.band){const q={};tr.tips.forEach(t=>{const c=o.band(t);if(c)q[c]=(q[c]||'')+wedge(A(t.i),rt+3,rt+3+bw,.52)});for(const c in q)g.svg.append(s('path',{d:q[c],fill:c}))}
    if(o.dot)tr.tips.forEach(t=>{const d=o.dot(t);if(d){const [x,y]=P(rr(t.d)+4,A(t.i)).split(' ');g.svg.append(s('circle',{cx:x,cy:y,r:d.r||5,fill:d.fill?d.c:PAPER,stroke:d.fill?PAPER:d.c,'stroke-width':d.fill?1:2.5}))}});
    o.rings.forEach((k,j)=>{const a=r1+6+j*rw+2,b=a+rw-4,m=k.max||max(tr.tips.map(t=>k.get(t)||0));const s0=A(-.5),s1=A(n-.5);g.svg.append(s('path',{d:`M${P(a,s0)}L${P(b,s0)}A${b} ${b} 0 1 1 ${P(b,s1)}L${P(a,s1)}A${a} ${a} 0 1 0 ${P(a,s0)}Z`,fill:'#0b2b330f'}));
      g.svg.append(s('path',{d:tr.tips.map(t=>{const v=k.get(t);return v>0?wedge(A(t.i),a,a+(b-a)*Math.max(.06,Math.min(1,v/m)),n>400?.5:.42):''}).join(''),fill:k.c||INK}));if(!g.small)g.svg.append(txt(cx,cy-(a+b)/2+5,j+1,{'text-anchor':'middle','font-weight':700}))});
    const beam=s('path',{fill:'#0b2b3322',visibility:'hidden'});g.svg.append(beam);
    const f=e=>{const b=g.svg.getBoundingClientRect(),q=g.w/b.width,x=(e.clientX-b.left)*q-cx,y=(e.clientY-b.top)*q-cy,r=Math.hypot(x,y);let a=Math.atan2(y,x)+Math.PI/2;if(a<0)a+=2*Math.PI;const i=Math.floor((a-gap/2)/(2*Math.PI-gap)*n);if(r>R+6||r<R*.12||i<0||i>=n){beam.setAttribute('visibility','hidden');return tip()}const t=tr.tips[i];beam.setAttribute('d',wedge(A(i),rr(t.d),R,n>200?1.4:.6));beam.setAttribute('visibility','visible');tip(e,o.tip(t))};
    g.svg.addEventListener('pointermove',f);g.svg.addEventListener('pointerdown',f);g.svg.addEventListener('pointerleave',()=>{beam.setAttribute('visibility','hidden');tip()})}}}

/* ---- zoomable treemap; T=[[label,parent,value]] ---- */
function treemap(T,o){T=T.map(t=>[...t]);const tops=T.map((t,i)=>t[1]<0?i:-1).filter(i=>i>=0);if(tops.length>1){T.push([o.all||'All',-1,sum(tops.map(i=>T[i][2]))]);tops.forEach(i=>T[i][1]=T.length-1)}const K=T.map(()=>[]);let root=0;T.forEach((t,i)=>{if(t[1]>=0)K[t[1]].push(i);else root=i});let at=o.start??root;
  const top=i=>{let c=i;while(T[c][1]>=0&&!o.key(T[c][0]))c=T[c][1];return o.key(T[c][0])||REST};
  function split(it,x,y,w,hh,out){if(!it.length)return;let tot=sum(it.map(i=>T[i][2]));it=[...it].sort((a,b)=>T[b][2]-T[a][2]);while(it.length){const ar=w*hh/tot,sh=Math.min(w,hh);let r=[],best=Infinity;while(r.length<it.length){const q=it.slice(0,r.length+1),A=sum(q.map(i=>T[i][2]*ar)),sd=A/sh,wr=max(q.map(i=>{const l=T[i][2]*ar/sd;return Math.max(l/sd,sd/l)}));if(wr>best)break;best=wr;r=q}
      const S=sum(r.map(i=>T[i][2])),sd=S*ar/sh;let p=0;r.forEach(i=>{const l=T[i][2]/S*sh;out.push(w>=hh?[i,x,y+p,sd,l]:[i,x+p,y,l,sd]);p+=l});if(w>=hh){x+=sd;w-=sd}else{y+=sd;hh-=sd}tot-=S;it=it.slice(r.length)}}
  return {html(box,g){let skip=at;while(K[skip].length===1&&K[K[skip][0]].length)skip=K[skip][0];const path=[];for(let c=at;c!==undefined&&c>=0;c=T[c][1])path.unshift(c);
    box.append(h('nav',{class:'crumb','aria-label':'Lineage'},path.map((c,i)=>i<path.length-1?h('button',{type:'button',onclick:()=>{at=c;g.redraw()}},T[c][0]):h('b',{},`${T[c][0]}, ${num(T[c][2])} ${o.unit}`))));
    const H=g.small?460:560,out=[];split(at===root&&K[skip].length<=3?K[skip].flatMap(i=>K[i].length?K[i]:[i]):K[skip],0,0,g.w,H,out);const f=h('div',{class:'map',style:`height:${H}px`});
    out.forEach(([i,x,y,w,hh])=>{const sub=K[i].length>0,c=top(i),dark=lum(c)<.32;const e=h(sub?'button':'div',{class:'cell',type:sub?'button':null,'aria-label':sub?`Open ${T[i][0]}, ${T[i][2]} ${o.unit}`:null,style:`left:${x}px;top:${y}px;width:${Math.max(0,w-2)}px;height:${Math.max(0,hh-2)}px;background:${c};color:${dark?'#fff':INK}`});
      if(sub){const kk=[];if(w>70&&hh>56){split(K[i],0,0,w-2,hh-2,kk);kk.slice(0,60).forEach(([q,a,b,c2,d])=>e.append(h('i',{style:`left:${a}px;top:${b}px;width:${c2}px;height:${d}px;`+(o.key(T[q][0])?`background:${o.key(T[q][0])}`:'')})))}}
      if(w>54&&hh>24){const fs=Math.max(13,Math.min(26,w/9));const n=Math.floor((w-14)/(fs*.56));e.append(h('span',{style:`font-size:${fs}px`},clip(T[i][0],Math.max(3,n))));if(hh>fs+34)e.append(h('small',{},num(T[i][2])))}
      if(sub)e.addEventListener('click',()=>{at=i;tip();g.redraw()});hover(e,()=>[T[i][0],[o.unit[0].toUpperCase()+o.unit.slice(1),T[i][2]],['Share of '+T[skip][0],100*T[i][2]/T[skip][2],'%'],sub?'Select to open this lineage':null]);f.append(e)});box.append(f)}}}
const lum=c=>{const v=[1,3,5].map(i=>{const q=parseInt(c.slice(i,i+2),16)/255;return q<=.04?q/12.92:((q+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};

/* ---- network with zoom buttons and drag; nodes=[{n,c,r,x,y,t}], edges=[[a,b,w]] ---- */
const turn=(N,wide)=>{const n=N.length,mx=sum(N.map(a=>a.x))/n,my=sum(N.map(a=>a.y))/n;let a=0,b=0,c=0;N.forEach(q=>{const x=q.x-mx,y=q.y-my;a+=x*x;b+=x*y;c+=y*y});const t=Math.atan2(2*b,a-c)/2-(wide?0:Math.PI/2),C=Math.cos(t),S=Math.sin(t);return N.map(q=>({...q,x:(q.x-mx)*C+(q.y-my)*S,y:(q.y-my)*C-(q.x-mx)*S}))};
function net(o){return {html(box,g){const N=turn(o.nodes(g.st),g.w>620),E=o.edges(g.st),on=new Set(E.flatMap(e=>[e[0],e[1]])),vis=range(N.length).filter(i=>on.has(i)),H=g.small?420:o.H||620;const wrap=h('div',{class:'net'});g.h=H;g.svg=s('svg',{viewBox:`0 0 ${g.w} ${H}`,width:g.w,height:H,role:'img','aria-label':o.alt});
    const X=[min(vis.map(i=>N[i].x)),max(vis.map(i=>N[i].x))],Y=[min(vis.map(i=>N[i].y)),max(vis.map(i=>N[i].y))],k=Math.min((g.w-70)/(X[1]-X[0]||1),(H-60)/(Y[1]-Y[0]||1)),ox=(g.w-k*(X[1]-X[0]))/2,oy=(H-k*(Y[1]-Y[0]))/2;let z=1,tx=0,ty=0;
    const sf=g.small?.62:1,px=i=>ox+k*(N[i].x-X[0]),py=i=>oy+k*(N[i].y-Y[0]),mw=max(E.map(e=>e[2]));const L=s('g'),eg=s('g'),ng=s('g'),lg=s('g',{'pointer-events':'none'});L.append(eg,ng,lg);g.svg.append(L);
    const adj=new Map();E.forEach(e=>{[[e[0],e[1]],[e[1],e[0]]].forEach(([a,b])=>{adj.has(a)||adj.set(a,[]);adj.get(a).push([b,e[2]])})});
    const lines=E.map(e=>{const l=s('line',{x1:px(e[0]),y1:py(e[0]),x2:px(e[1]),y2:py(e[1]),stroke:INK,'stroke-opacity':.1+.6*Math.sqrt(e[2]/mw),'stroke-width':.6+(o.ew||5)*e[2]/mw});eg.append(l);return l});
    const dots=new Map();[...vis].sort((a,b)=>N[b].r-N[a].r).forEach(i=>{const c=s('circle',{cx:px(i),cy:py(i),r:Math.max(3,N[i].r*sf),fill:N[i].c,stroke:PAPER,'stroke-width':1.5});dots.set(i,c);ng.append(c)});
    const placed=[];const labs=[...vis].filter(i=>N[i].lab).sort((a,b)=>N[b].r-N[a].r);const relabel=()=>{lg.replaceChildren();placed.length=0;labs.forEach(i=>{const f=14/z,w=tw(N[i].lab,14)/z,x=px(i),y=py(i)-Math.max(3,N[i].r*sf)-4/z,b=[x-w/2,y-f,x+w/2,y+3/z];if(placed.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]))return;placed.push(b);lg.append(txt(x,y,N[i].lab,{'text-anchor':'middle','font-size':f,'font-weight':700,stroke:PAPER,'stroke-width':4/z,'paint-order':'stroke'}))})};relabel();
    const T=()=>{L.setAttribute('transform',`translate(${tx} ${ty}) scale(${z})`);wrap.classList.toggle('z',z>1)};let cur=null,drag=null;
    const show=i=>{if(i===cur)return;cur=i;const nb=i==null?null:new Set([i,...adj.get(i).map(a=>a[0])]);dots.forEach((c,j)=>c.setAttribute('opacity',!nb||nb.has(j)?1:.15));lines.forEach((l,j)=>l.setAttribute('visibility',i==null||E[j][0]===i||E[j][1]===i?'visible':'hidden'));lg.setAttribute('visibility',i==null?'visible':'hidden')};
    const mv=e=>{if(drag&&z>1){tx=drag[2]+e.clientX-drag[0];ty=drag[3]+e.clientY-drag[1];T();return tip()}const b=g.svg.getBoundingClientRect(),q=g.w/b.width,x=((e.clientX-b.left)*q-tx)/z,y=((e.clientY-b.top)*q-ty)/z;let c=null,m=(22/z)**2;vis.forEach(i=>{const d=Math.max(0,Math.hypot(px(i)-x,py(i)-y)-Math.max(3,N[i].r*sf))**2;if(d<m){m=d;c=i}});show(c);if(c==null)return tip();const nb=[...adj.get(c)].sort((a,b)=>b[1]-a[1]);tip(e,[N[c].n,...N[c].t,`Most often beside ${nb.slice(0,4).map(a=>`${N[a[0]].n} (${a[1]})`).join(', ')}`])};
    g.svg.addEventListener('pointermove',mv);g.svg.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,tx,ty];if(z>1)g.svg.setPointerCapture(e.pointerId);mv(e)});g.svg.addEventListener('pointerup',()=>drag=null);g.svg.addEventListener('pointerleave',()=>{drag=null;show(null);tip()});
    const zoom=f=>{const q=Math.max(1,Math.min(8,z*f));tx=g.w/2-(g.w/2-tx)*q/z;ty=H/2-(H/2-ty)*q/z;z=q;if(z===1)tx=ty=0;T();relabel()};
    wrap.append(g.svg,h('div',{class:'zb'},h('button',{type:'button','aria-label':'Zoom in',onclick:()=>zoom(1.6)},'+'),h('button',{type:'button','aria-label':'Zoom out',onclick:()=>zoom(1/1.6)},'−')));box.append(wrap,h('p',{class:'n'},`${vis.length} communities, ${E.length.toLocaleString('en-US')} links`))}}}

/* ---- small table helper for figures ---- */
const load=(u,f)=>fetch(u).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(f).then(()=>document.body.dataset.ready='1').catch(e=>{console.error(e);document.querySelectorAll('.fig').forEach(q=>{if(!q.querySelector('.plot'))q.prepend(h('p',{class:'err'},'This chart could not load. Reload the page to try again.'))})});
const wire=(c,o)=>Object.assign({h:c.h,draw:c.draw,html:c.html},o);
window.NB={INK,MUTE,GRID,PAPER,REST,TAX,STACK,tax,isTax,s,h,txt,num,max,min,sum,med,range,uniq,rows,group,mix,ticks,tw,tip,hover,near,table,fig,xAxis,yAxis,lin,log,base,bars,grid,scatter,strips,heat,areas,readTree,fan,treemap,net,load,wire,clip};
})();
