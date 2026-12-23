/* ---------- the track map: three tracks, one per kind of train ---------- */
const OPP=70,MINE=105,SAME=140,BAND=164,LANE={opp:OPP,me:MINE,same:SAME};
let Y=[],R=[],mt=new Map(),nx=null,follow=true,built=null,low=null,high=null,cvTop=-1e9,cvH=0,chips=new Map(),paintKey='',live=[],go=true,roll=0,moved=true;
const yKm=x=>{const K=T.km;let lo=0,hi=K.length-1;while(lo<hi){const m=(lo+hi+1)>>1;K[m]<=x?lo=m:hi=m-1}const n=lo+1;return n>=K.length?Y[lo]:Y[lo]+(Y[n]-Y[lo])*clamp((x-K[lo])/(K[n]-K[lo]||1),0,1)};
const yMe=t=>{const p=Live.at(T,t);return p.f?Y[p.k]+(Y[p.k+1]-Y[p.k])*p.f:Y[p.k]};
const kmMe=t=>{const p=Live.at(T,t);return p.f?T.km[p.k]+(T.km[p.k+1]-T.km[p.k])*p.f:T.km[p.k]};
const place=m=>m.at>=0?'At '+S(m.at):`Between ${S(m.k)} and ${S(m.k+1)}`;
const VERB={cross:'Crossing',pass:'You overtake it',passed:'It overtakes you'};
const sideOf=r=>r.dir<0?'opp':'same';
function layout(){
  built=T;Y=[90];for(let k=1;k<T.st.length;k++)Y.push(Y[k-1]+clamp((T.km[k]-T.km[k-1])*24,132,420));
  $('rail').style.height=Y.at(-1)+190+'px';
  $('stns').innerHTML=T.st.map((_,k)=>`<button class="stn${T.halt[k]?' halt':''}" data-k="${k}" style="top:${Y[k]}px"><span class="tm"></span><b>${esc(S(k))}</b>${T.halt[k]?'<small></small>':''}</button>`).join('');
  $('chips').innerHTML='';chips.clear();relay();
}
function relay(){R=M.runs||[];mt=new Map(M.map(m=>[m.o.no,m]));paintKey='';cvTop=-1e9;
  const e=reach(),d=$('edge');d.style.top=(e+1<Y.length?(Y[e]+Y[e+1])/2:Y[e]+100)+'px';d.textContent=e>=T.st.length-1?'End of the line':'Refresh later to see trains beyond here'}
const CV=()=>dark()?{land:'#17211d',edge:'#101714',bal:'#34373f',b2:'#4a4e58',b3:'#282b32',sl:'#7a7f8a',sd:'#17191e',ra:'#dfe5f0',rb:'#7d6a5e',pf:'#565a65',pt:'#676c78',ps:'#d9b23a',rf:'#6d2b3a'}:{land:'#d5e2c6',edge:'#c3d3b1',bal:'#aba195',b2:'#c9c0b4',b3:'#8d8377',sl:'#e3dfd8',sd:'#6e655b',ra:'#4d5563',rb:'#8a6552',pf:'#cfc8bd',pt:'#e2dcd2',ps:'#e6b41f',rf:'#9c4152'};
// still parts, painted only when the view moves far: ground and ballast below, rails and platforms above
function ground(top,h){
  const z=DPR(),C=CV(),mk=e=>{e??=document.createElement('canvas');e.width=BAND*z;e.height=h*z;const g=e.getContext('2d');g.scale(z,z);g.translate(0,-top);return[e,g]};let g;[low,g]=mk(low);
  const a=Math.max(top,Y[0]-70),b=Math.min(top+h,Y.at(-1)+70);
  const q=g.createLinearGradient(44,0,BAND,0);q.addColorStop(0,C.edge);q.addColorStop(.2,C.land);q.addColorStop(.85,C.land);q.addColorStop(1,C.edge);g.fillStyle=q;g.fillRect(44,top,BAND-44,h);
  for(let y=Math.floor(top/7)*7,i=0;y<top+h;y+=7,i++){const r=Math.abs(Math.sin(y*3.7)*999)%1;g.fillStyle=i%2?'#ffffff14':'#00000012';g.fillRect(45+r*8,y,2,3);g.fillRect(BAND-8+r*6,y+3,2,3)}
  const n=b-a;if(n>0)for(const x of[OPP,MINE,SAME]){const w=g.createLinearGradient(x-16,0,x+16,0);w.addColorStop(0,C.bal+'00');w.addColorStop(.12,C.bal);w.addColorStop(.88,C.bal);w.addColorStop(1,C.bal+'00');g.fillStyle=w;g.fillRect(x-16,a,32,n)}
  [high,g]=mk(high);
  if(n>0)for(const x of[OPP,MINE,SAME])for(const s of[-7,7]){g.fillStyle='#0004';g.fillRect(x+s-.4,a,3,n);g.fillStyle=C.rb;g.fillRect(x+s-1.6,a,3.2,n);g.fillStyle=C.ra;g.fillRect(x+s-.8,a,1.6,n)}
  T.st.forEach((_,k)=>{const y=Y[k];if(y<top-130||y>top+h+130)return;const H=T.halt[k],m=H?96:30;for(const x of[44.5,BAND-11.5]){box(g,'#00000038',x+1,y-m+3,10,m*2,1.5);box(g,C.pf,x,y-m,10.5,m*2,1.5);for(let i=-m+2;i<m-3;i+=5)box(g,C.pt,x+2,y+i,6.5,4,.4);const e=x<60?x+9:x;box(g,C.ps,e,y-m+1,1.5,m*2-2);if(H){box(g,C.rf,x+(x<60?0:2.5),y-m*.6,8,m*1.2,1.5);g.fillStyle='#ffffff2e';for(let i=-m*.6;i<m*.6;i+=4)g.fillRect(x+(x<60?0:2.5),y+i,8,1)}}});
}
// sleepers and stones for one track, long enough to slide past without a seam
const strip=h=>{const D=dark();return sprite('st'+D+Math.ceil(h),30,h+108,DPR(),g=>{const C=CV(),n=h+108,r=rnd(5),st=[];for(let i=0;i<130;i++)st.push([r()*30,r()*108,r()]);for(let o=0;o<n;o+=108)for(const[x,y,k]of st){g.fillStyle=k>.5?C.b2:C.b3;g.fillRect(x,y+o,1.3+k,1.1+k*.8)}for(let y=0;y<n;y+=12){box(g,C.sd+'88',3.6,y+1.4,24,5,1);const q=g.createLinearGradient(3,0,27,0);q.addColorStop(0,dk(C.sl,.16));q.addColorStop(.5,C.sl);q.addColorStop(1,dk(C.sl,.2));g.fillStyle=q;g.beginPath();g.roundRect(3,y,24,5,1);g.fill()}})};
function where(t){const my=yMe(t),lim=yKm(T.km[reach()])+260;live=[];for(const r of R){if(t<r.a||t>r.z)continue;const x=Live.pos(r,t);if(x<=0||x>=T.km.at(-1))continue;const y=yKm(x),m=mt.get(r.o.no);if(y>lim||y<my-900||y<my-LEN(5)-30&&!(m&&m.t>t))continue;live.push({r,y,m})}return my}
function map(ts){
  const sc=$('scroll'),st=sc.scrollTop,vh=sc.clientHeight,e=$('tk');if(!vh||!T?.ready)return;const t=now(),my=where(t),z=DPR();
  if(follow&&!drag){const w=my-vh*.46;if(Math.abs(w-st)>.6)sc.scrollTop=Math.abs(w-st)>vh*2||STILL?w:st+(w-st)*.18}
  const s2=sc.scrollTop,h=vh+560;
  if(s2<cvTop+10&&cvTop>-280||s2+vh>cvTop+h-10||cvH!==h||cvTop<-1e8){cvTop=Math.max(-280,Math.round(s2-280));if(cvH!==h||e.width!==Math.round(BAND*z)){cvH=h;e.width=Math.round(BAND*z);e.height=h*z;e.style.height=h+'px'}e.style.top=cvTop+'px';ground(cvTop,h)}
  const g=e.getContext('2d'),D=dark(),sp=strip(h);g.setTransform(1,0,0,1,0,0);g.drawImage(low,0,0);g.setTransform(z,0,0,z,0,-cvTop*z);
  g.save();g.beginPath();g.rect(44,Y[0]-70,BAND-44,Y.at(-1)-Y[0]+140);g.clip();
  const F={opp:STILL?0:ts*.075,me:-roll,same:-roll};for(const k in LANE){const o=((F[k]-cvTop)%108+108)%108;g.drawImage(sp,LANE[k]-15,cvTop+o-108,30,h+108)}
  g.restore();g.setTransform(1,0,0,1,0,0);g.drawImage(high,0,0);g.setTransform(z,0,0,z,0,-cvTop*z);
  const vis=y=>y>s2-300&&y<s2+vh+300;
  for(const v of live){const c=chips.get(v.r);if(!c||c.hid||!vis(v.y))continue;const k=sideOf(v.r),x=LANE[k];g.strokeStyle=D?lt(PAINT[k][0],.35):PAINT[k][0];g.lineWidth=2;g.lineCap='round';g.beginPath();g.moveTo(x,v.y-v.r.dir*14);g.lineTo(BAND-4,c.y);g.lineTo(BAND,c.y);g.stroke()}
  for(const v of live)if(vis(v.y)){const k=sideOf(v.r);if(!v.r.sure)g.globalAlpha=.6;topTrain(g,v.y,v.r.dir,k,4,LANE[k],ts,F[k],D);g.globalAlpha=1}
  if(vis(my))topTrain(g,my,1,'me',5,MINE,ts,go?F.me:0,D);
  const away=my<s2+20?-1:my>s2+vh-30?1:0,f=$('find');if(f.dataset.d!==String(away)){f.dataset.d=away;f.hidden=!away;f.firstChild.style.transform=away<0?'rotate(180deg)':''}
}
/* labels beside the track: never on top of a station name */
function label(t){
  const my=where(t),busy=Y.map((y,k)=>[y-(T.halt[k]?25:16),y+(T.halt[k]?25:16)]),me=$('me');
  const fit=(y,h)=>{for(let d=0;d<200;d+=4)for(const s of d?[1,-1]:[1]){const c=y+s*d;if(!busy.some(b=>c+h/2>b[0]&&c-h/2<b[1])){busy.push([c-h/2-3,c+h/2+3]);return c}}return null};
  const p=Live.at(T,t),v=p.f?(T.km[p.k+1]-T.km[p.k])/(T.arr[p.k+1]-T.dep[p.k]||1)*60:0;
  me.style.transform=`translateY(${fit(my-20,36)??my}px)`;me.lastElementChild.textContent=p.end?'arrived':v?`${Math.round(v/5)*5} km/h`:'standing';
  const seen=new Set();
  for(const v of [...live].sort((a,b)=>Math.abs(a.y-my)-Math.abs(b.y-my))){const{r,m}=v;if(r.dir<0&&!(m&&m.t>=t-.25))continue;const w=!m?0:m.t-t<1?0:Math.ceil(m.t-t);let c=chips.get(r);seen.add(r);
    if(!c){const e=document.createElement('button');e.innerHTML='<b></b><small></small>';e.onclick=()=>about(r);$('chips').append(e);chips.set(r,c={e})}
    const y=fit(v.y-r.dir*14,44);c.hid=y===null;c.e.hidden=c.hid;if(c.hid)continue;c.y=y;
    const past=!m||m.t<t-.25,tx=past?(v.y>my?'Same way, ahead':'Same way, behind'):r.dir<0?(w?`Crosses in ${dur(w)}`:'Crossing now'):m.kind==='pass'?(w?`You overtake in ${dur(w)}`:'Overtaking now'):w?`Overtakes you in ${dur(w)}`:'Overtaking you now';
    if(c.tx!==tx){c.tx=tx;c.e.children[1].textContent=tx;c.e.children[0].textContent=brief(r.o.name);c.e.className='press '+sideOf(r)+(r.sure?'':' maybe')}
    c.e.style.transform=`translateY(${y}px)`}
  for(const[r,c]of chips)if(!seen.has(r)){c.e.remove();chips.delete(r)}
}
// "Ajmer–Rajendra Nagar Ziyarat Express" -> "Ziyarat Express" where the train has a name of its own
const brief=n=>{n=nice(n);const m=n.match(/^.+?–.*?\b((?:\S+ )?(?:Rajdhani|Duronto|Garib Rath|Shatabdi|Humsafar|Tejas|Vande Bharat)\b.*)$/);if(m)return n.replace(/ (SF )?Express$/,'');const x=n.match(/ ([A-Z]\S+) (SF )?Express$/);return n.includes('–')&&x&&!n.split('–').at(-1).startsWith(x[1])&&!/^(Delhi|Nagar|City|Road|Town|Junction|T\.?|Terminal|Terminus|Central)$/.test(x[1])?x[1]+' Express':n};
function paint(){
  const t=now(),p=Live.at(T,t);if(built!==T)layout();nx=M.find(m=>m.t>t-.25)||null;
  $('mine').children[0].textContent=brief(T.name);const s=$('mine').children[1],dl=Math.round(T.delay);
  let k=p.k+(p.halt&&!p.f||p.wait?0:1);while(k<T.st.length-1&&!T.halt[k])k++;
  s.textContent=p.end?`Arrived at ${S(T.st.length-1)}`:p.wait?`Leaves ${S(0)} at ${hm(T.dep[0])}`:p.halt&&T.halt[p.k]?`At ${S(p.k)} until ${hm(T.dep[p.k])}`:`${S(k)} at ${hm(T.arr[k])}`;
  const l=$('late');l.textContent=sample?'Sample':dl>4?dur(dl)+' late':'';l.className=dl>4&&!sample?'late':'';if(!sample&&dl<=4&&!p.end)s.textContent+=', on time';
  const n=$('next');n.className='press '+(nx?(nx.kind==='cross'?'opp':'same'):'none');
  if(nx){const w=nx.t-t,q=Math.ceil(w);$('cn').textContent=w<1?'Now':q<60?q:`${q/60|0}h${q%60?' '+q%60:''}`;$('cu').textContent=w<1?'':q<60?'min':'';$('nn').textContent=brief(nx.o.name);$('np').textContent=(nx.sure?'':'Likely ')+{cross:'crosses you',pass:'you overtake it',passed:'overtakes you'}[nx.kind]}
  else{$('cn').textContent=$('cu').textContent='';$('nn').textContent=p.end?'This ride has ended':'No more trains found ahead';$('np').textContent=p.end?'':'Refresh to look further'}
  $('skip').hidden=!sample;$('skip').disabled=!nx||skip!==null;$('upd').hidden=$('gps').hidden=sample;
  const a=Math.max(0,Math.floor(clock()-got));$('ago').textContent=sample||!a?'':`Updated ${dur(a)} ago`;
  const K=[Math.floor(t),p.k].join();if(K!==paintKey){paintKey=K;[...$('stns').children].forEach((e,i)=>{const h=T.dep[i]-T.arr[i]>=1&&i;e.classList.toggle('past',T.dep[i]<t&&i<=p.k);e.children[0].innerHTML=h?`${hm(T.arr[i])}<br>${hm(T.dep[i])}`:hm(T.arr[i]);if(T.halt[i])e.children[2].textContent=(i===0?'Starts here':i===T.st.length-1?'Ends here':h?`Stops ${dur(Math.round(T.dep[i]-T.arr[i]))}`:'Stops here')+(T.pf[i]?`, platform ${T.pf[i]}`:'')})}
  label(t);
}
/* ---------- side view ---------- */
let cx={},off=0,vel=0,shut=false;
function size(){for(const i of['cv','hc']){const e=$(i),r=e.getBoundingClientRect();if(!r.width)continue;const d=DPR(),g=e.getContext('2d');e.width=r.width*d;e.height=r.height*d;g.setTransform(d,0,0,d,0,0);cx[i]={g,W:r.width,H:r.height}}}
function cam(open){shut=!open;$('cam').classList.toggle('shut',shut);$('cx').setAttribute('aria-label',shut?'Show side view':'Hide side view');if(open){size();scene()}}
function scene(){
  const o=cx.cv;if(!o||shut)return;const{g,W,H}=o,t=now(),w=world(g,W,H,t,off),s=w.s,nt=w.L.night,nose=W*.72,y=TY.map(f=>H*f);
  // oncoming trains sweep past at the sum of both speeds; overtakes play out slower
  for(const m of M){const d=m.t-t;if(m.kind==='cross'&&d<.045&&d>-.16)sideTrain(g,W,nose+d*60*520*s,y[0],-1,'opp',.9*s,nt,9,off*2)}
  sideTrain(g,W,nose,y[1],1,'me',s,nt,6,off);
  for(const m of M){const d=m.t-t,n=5,K=60*150*s,q=(LO+n*(SL+4))*1.08*s;if(m.kind==='cross')continue;const x=nose+(m.kind==='pass'?d:-d)*K;if(x>-20&&x-q<W+20)sideTrain(g,W,x,y[2],1,'same',1.08*s,nt,n,off*(m.kind==='pass'?.8:1.3))}
  w.front();
}
function hero(){const o=cx.hc;if(!o)return;const{g,W,H}=o,w=world(g,W,H,clock(),off),s=w.s,n=w.L.night,P=W*3+3200*s;sideTrain(g,W,W*2-(off*1.9)%P,H*TY[0],-1,'opp',.9*s,n,8,off*2);sideTrain(g,W,W*.74,H*TY[1],1,'me',s,n,6,off);w.front()}
/* ---------- loop ---------- */
let last=0,lp=0,lm=0,drag=false;function frame(force){
  const n=performance.now(),d=Math.min(.05,(n-last)/1000);last=n;
  if(!$('home').hidden){off+=d*230;if(!STILL||force)hero();return}
  if(!T?.ready)return;
  if(skip!==null){const k=skip-now();if(k<=.004){skip=null}else shift+=Math.min(k,Math.max(.003,k*d*2.4))}
  const p=Live.at(T,now());go=!(p.halt||p.wait||p.end);vel+=((go?1:0)-vel)*Math.min(1,d*1.2);if(!STILL){off+=vel*230*d;roll+=vel*70*d}
  if(force||n-lp>200){lp=n;paint()}if(!STILL||force||n-lm>200||follow&&n-lm>50){lm=n;map(STILL?0:n)}if(!STILL||force||n-lp<5)scene();
}
const tick=()=>{if(!document.hidden)frame();requestAnimationFrame(tick)};
