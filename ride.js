/* ---------- the track map: three tracks, one per kind of train ---------- */
const OPP=70,MINE=105,SAME=140,BAND=164,LANE={opp:OPP,me:MINE,same:SAME};
let Y=[],R=[],mt=new Map(),nx=null,follow=true,built=null,runs=new Map(),paintKey='',live=[],drag=false,seenAt=null;
const yKm=x=>{const K=T.km;let lo=0,hi=K.length-1;while(lo<hi){const m=(lo+hi+1)>>1;K[m]<=x?lo=m:hi=m-1}const n=lo+1;return n>=K.length?Y[lo]:Y[lo]+(Y[n]-Y[lo])*clamp((x-K[lo])/(K[n]-K[lo]||1),0,1)};
// A new report can put a train slightly behind where it was drawn. It then waits there, or eases back slowly, and never jumps backwards.
const drawn=new Map();function ease(id,x,dir){const o=drawn.get(id);let v=x;if(o!==undefined){const d=(o-x)*dir;if(d>0&&d<2)v=o-dir*d*.05}drawn.set(id,v);return v}
const yMe=()=>yKm(drawn.get('me')??Live.kmAt(T,now()));
const place=m=>m.at>=0?'At '+S(m.at):`Between ${S(m.k)} and ${S(m.k+1)}`;
const VERB={cross:'Crossing',pass:'You overtake it',passed:'It overtakes you'};
const sideOf=r=>r.dir<0?'opp':'same';
function layout(){
  if(built&&built.code.join()===T.code.join()&&$('stns').children.length){built=T;relay();return}
  built=T;Y=[90];for(let k=1;k<T.st.length;k++)Y.push(Y[k-1]+clamp((T.km[k]-T.km[k-1])*24,132,420));
  $('rail').style.height=Y.at(-1)+190+'px';$('tk').style.height=Y.at(-1)-90+140+'px';
  $('pfs').innerHTML=T.st.map((_,k)=>`<i class="${T.halt[k]?'big':''}" style="top:${Y[k]}px"></i>`).join('');
  $('stns').innerHTML=T.st.map((_,k)=>`<button class="stn${T.halt[k]?' halt':''}" data-k="${k}" style="top:${Y[k]}px"><span class="tm"></span><b>${esc(S(k))}</b>${T.halt[k]?'<small></small>':''}</button>`).join('');
  wipe();relay();
}
const wipe=()=>{$('runs').innerHTML='';runs.clear();drawn.clear();seenAt=null};
function relay(){R=M.runs||[];mt=new Map(M.map(m=>[m.o.no,m]));paintKey='';const n={};for(const r of R){n[r.o.no]=(n[r.o.no]||0)+1;r.id=r.o.no+'/'+n[r.o.no]+(r.dir<0?'u':'d')}
  const e=reach(),d=$('edge');d.style.top=(e+1<Y.length?(Y[e]+Y[e+1])/2:Y[e]+100)+'px';d.textContent=e>=T.st.length-1?'End of the line':'Trains beyond here show up as you get closer'}
const CV=()=>dark()?{land:'#17211d',edge:'#101714',bal:'#34373f',b2:'#4a4e58',b3:'#282b32',sl:'#7a7f8a',sd:'#17191e',ra:'#dfe5f0',rb:'#7d6a5e',pf:'#565a65',pt:'#676c78',ps:'#d9b23a',rf:'#6d2b3a'}:{land:'#d5e2c6',edge:'#c3d3b1',bal:'#aba195',b2:'#c9c0b4',b3:'#8d8377',sl:'#e3dfd8',sd:'#6e655b',ra:'#4d5563',rb:'#8a6552',pf:'#cfc8bd',pt:'#e2dcd2',ps:'#e6b41f',rf:'#9c4152'};
// the ground, ballast, sleepers and rails: one still tile that the browser repeats. It never moves.
function tile(){
  const z=DPR(),C=CV(),h=108,e=document.createElement('canvas');e.width=Math.round(BAND*z);e.height=Math.round(h*z);const g=e.getContext('2d');g.scale(e.width/BAND,e.height/h);
  const q=g.createLinearGradient(44,0,BAND,0);q.addColorStop(0,C.edge);q.addColorStop(.2,C.land);q.addColorStop(.85,C.land);q.addColorStop(1,C.edge);g.fillStyle=q;g.fillRect(44,0,BAND-44,h);
  const r=rnd(5);for(let i=0;i<44;i++){g.fillStyle=i%2?'#ffffff1c':'#00000014';g.fillRect(i%4<2?45+r()*9:BAND-10+r()*8,r()*104,2,3)}
  for(const x of[OPP,MINE,SAME]){
    const w=g.createLinearGradient(x-16,0,x+16,0);w.addColorStop(0,C.bal+'00');w.addColorStop(.12,C.bal);w.addColorStop(.88,C.bal);w.addColorStop(1,C.bal+'00');g.fillStyle=w;g.fillRect(x-16,0,32,h);
    for(let i=0;i<130;i++){const k=r();g.fillStyle=k>.5?C.b2:C.b3;g.fillRect(x-15+r()*29,r()*106,1.3+k,1.1+k*.8)}
    for(let y=3;y<h;y+=12){box(g,C.sd+'88',x-11.4,y+1.4,24,5,1);const q=g.createLinearGradient(x-12,0,x+12,0);q.addColorStop(0,dk(C.sl,.16));q.addColorStop(.5,C.sl);q.addColorStop(1,dk(C.sl,.2));g.fillStyle=q;g.beginPath();g.roundRect(x-12,y,24,5,1);g.fill()}
    for(const s of[-7,7]){g.fillStyle='#0004';g.fillRect(x+s-.4,0,3,h);g.fillStyle=C.rb;g.fillRect(x+s-1.6,0,3.2,h);g.fillStyle=C.ra;g.fillRect(x+s-.8,0,1.6,h)}
  }
  $('tk').style.backgroundImage=`url(${e.toDataURL()})`;const c=$('pfs').style;c.setProperty('--pf',C.pf);c.setProperty('--ps',C.ps);c.setProperty('--rf',C.rf);wipe();
}
function where(t){const my=yKm(ease('me',Live.kmAt(T,t),1)),lim=yKm(T.km[reach()])+260;live=[];for(const r of R){if(t<r.a||t>r.z)continue;const x=ease(r.id,Live.pos(r,t),r.dir);if(x<=0||x>=T.km.at(-1))continue;const y=yKm(x),m=mt.get(r.o.no);if(y>lim||y<my-900||y<my-LEN(5)-30&&!(m&&m.t>t))continue;live.push({r,y,m})}return my}
/* Each train is one element holding its picture and its label. Moving it is a single CSS transform. */
function unit(id,kind,dir,n,pill){let u=runs.get(id);if(u)return u;const e=document.createElement('div');e.className='run '+kind;e.append(trainPic(kind,dir,n));const l=document.createElement('i');l.className='ln';e.append(l,pill);runs.set(id,u={e,l,p:pill,x:LANE[kind],new:1});return u}
function put(u,y,dy,ty){ // y: nose of the train, dy: label centre from there, ty: where the line meets the train
  u.e.style.transform=`translate3d(0,${y.toFixed(1)}px,0)`;u.p.hidden=u.l.hidden=dy===null;
  if(dy!==null&&u.dy!==dy){u.dy=dy;u.p.style.transform=`translateY(${dy}px)`;const w=BAND-u.x,h=dy-ty;u.l.style.cssText=`left:${u.x}px;top:${ty}px;width:${Math.hypot(w,h)}px;transform:rotate(${Math.atan2(h,w)}rad)`}
  if(u.new){u.new=0;$('runs').append(u.e)}
}
function trains(t){
  const my=where(t),busy=Y.map((y,k)=>[y-(T.halt[k]?25:16),y+(T.halt[k]?25:16)]).filter(b=>b[1]>my-1400&&b[0]<my+6000);
  const fit=(y,h)=>{for(let d=0;d<200;d+=4)for(const s of d?[1,-1]:[1]){const c=y+s*d;if(!busy.some(b=>c+h/2>b[0]&&c-h/2<b[1])){busy.push([c-h/2-3,c+h/2+3]);return c}}return null};
  const p=Live.at(T,t),v=Live.speed(T,t),seen=new Set(['me']);
  let u=runs.get('me');if(!u){const e=document.createElement('div');e.id='me';e.innerHTML='<span>You</span><span></span>';u=unit('me','me',1,5,e)}
  put(u,my,Math.round((fit(my-20,36)??my-20)-my),-20);u.p.lastElementChild.textContent=p.end?'arrived':!T.fix&&!sample?'timetable only':v>=3?`${Math.round(v)} km/h`:'standing';
  for(const v of live.sort((a,b)=>Math.abs(a.y-my)-Math.abs(b.y-my))){const{r,m}=v,k=sideOf(r);seen.add(r.id);u=runs.get(r.id);
    if(!u){const e=document.createElement('button');e.innerHTML='<b></b><small></small>';e.onclick=()=>{const q=R.find(q=>q.id===r.id);if(q)about(q)};u=unit(r.id,k,r.dir,4,e);u.e.classList.toggle('maybe',!r.sure)}
    const tag=r.dir>0||m&&m.t>=t-.25,at=-r.dir*14,y=tag?fit(v.y+at,44):null;put(u,v.y,y===null?null:Math.round(y-v.y),at);if(y===null)continue;
    const w=!m||m.t-t<1?0:Math.ceil(m.t-t),past=!m||m.t<t-.25,tx=past?(v.y>my?'Same way, ahead':'Same way, behind'):r.dir<0?(w?`Crosses in ${dur(w)}`:'Crossing now'):m.kind==='pass'?(w?`You overtake in ${dur(w)}`:'Overtaking now'):w?`Overtakes you in ${dur(w)}`:'Overtaking you now';
    if(u.tx!==tx){u.tx=tx;u.p.children[1].textContent=tx;u.p.children[0].textContent=brief(r.o.name);u.p.classList.toggle('now',/now$/.test(tx))}}
  for(const[k,u]of runs)if(!seen.has(k)){u.e.remove();runs.delete(k)}
  view(my);
}
// The view stays put while the train runs down it. It moves on only when the train nears the bottom.
function view(my){
  const sc=$('scroll'),vh=sc.clientHeight,st=sc.scrollTop;if(!vh)return;
  if(follow&&!drag&&(seenAt===null||my-st>vh*.7||my-st<vh*.16)){const top=Math.max(0,my-vh*.36);sc.scrollTo({top,behavior:seenAt===null||STILL?'instant':'smooth'});seenAt=top;$('find').hidden=true;return}
  seenAt??=0;finder();
}
function finder(){if(!T?.ready||built!==T)return;const sc=$('scroll'),st=sc.scrollTop,my=yMe(now()),away=my<st+20?-1:my>st+sc.clientHeight-10?1:0,f=$('find');f.hidden=!away||follow;f.firstChild.style.transform=away<0?'rotate(180deg)':''}
// "Ajmer–Rajendra Nagar Ziyarat Express" -> "Ziyarat Express" where the train has a name of its own
const brief=n=>{n=nice(n);const m=n.match(/^.+?–.*?\b((?:\S+ )?(?:Rajdhani|Duronto|Garib Rath|Shatabdi|Humsafar|Tejas|Vande Bharat)\b.*)$/);if(m)return n.replace(/ (SF )?Express$/,'');const x=n.match(/ ([A-Z]\S+) (SF )?Express$/);return n.includes('–')&&x&&!n.split('–').at(-1).startsWith(x[1])&&!/^(Delhi|Nagar|City|Road|Town|Junction|T\.?|Terminal|Terminus|Central)$/.test(x[1])?x[1]+' Express':n};
function paint(){
  const t=now(),p=Live.at(T,t);if(built!==T)layout();nx=M.find(m=>m.t>t-.25)||null;
  $('mine').children[0].textContent=brief(T.name);const s=$('mine').children[1],dl=Math.max(0,Math.round(T.delay));
  let k=p.k+(p.halt&&!p.f||p.wait?0:1);while(k<T.st.length-1&&!T.halt[k])k++;
  s.textContent=p.end?`Arrived at ${S(T.st.length-1)}`:p.wait?`Leaves ${S(0)} at ${hm(T.dep[0])}`:p.halt&&T.halt[p.k]?`At ${S(p.k)} until ${hm(T.dep[p.k])}`:`${S(k)} at ${hm(T.arr[k])}`;
  const l=$('late');l.textContent=sample?'Sample 10x':dl>4?dur(dl)+' late':'';l.className=dl>4&&!sample?'late':'';if(!sample&&dl<=4&&!p.end)s.textContent+=', on time';
  const n=$('next');n.className='press '+(nx?(nx.kind==='cross'?'opp':'same'):'none');
  if(nx){const w=nx.t-t,q=Math.ceil(w);$('cn').textContent=w<1?'Now':q<60?q:`${q/60|0}h${q%60?' '+q%60:''}`;$('cu').textContent=w<1?'':q<60?'min':'';$('nn').textContent=brief(nx.o.name);$('np').textContent=(nx.sure?'':'Likely ')+{cross:'crosses you',pass:'you overtake it',passed:'overtakes you'}[nx.kind]}
  else{$('cn').textContent=$('cu').textContent='';$('nn').textContent=p.end?'This ride has ended':'No more trains found ahead';$('np').textContent=p.end?'':'Refresh to look further'}
  $('skip').hidden=!sample;$('skip').disabled=!nx;$('upd').hidden=$('gps').hidden=sample;
  const a=T.seen===null?null:Math.max(0,clock()-T.seen),g=$('ago');g.hidden=sample||p.end;g.textContent=!T.fix?'Timetable only':a<1.5?`Seen ${Math.round(a*60)} s ago`:`Seen ${dur(Math.round(a))} ago`;g.classList.toggle('old',!T.fix||a>6);
  const K=[Math.floor(t),p.k].join();if(K!==paintKey){paintKey=K;[...$('stns').children].forEach((e,i)=>{const h=T.dep[i]-T.arr[i]>=1&&i;e.classList.toggle('past',T.dep[i]<=t&&i<=p.k);e.children[0].innerHTML=h?`${hm(T.arr[i])}<br>${hm(T.dep[i])}`:hm(T.arr[i]);if(T.halt[i])e.children[2].textContent=(i===0?'Starts here':i===T.st.length-1?'Ends here':h?`Stops ${dur(Math.round(T.dep[i]-T.arr[i]))}`:'Stops here')+(T.pf[i]?`, platform ${T.pf[i]}`:'')})}
  trains(t);
}
/* ---------- heartbeat: a light update every few seconds, and nothing in between ---------- */
let bt=0,bad=0;
function frame(){if($('ride').hidden||!T?.ready)return;$('rail').classList.toggle('fast',sample);paint();auto()}
function beat(){
  clearTimeout(bt);bt=setTimeout(beat,sample?1000:2000);if(document.hidden)return;
  try{frame();bad=0}catch(e){console.error(e);if(++bad>2){bad=0;store('as-ride',null);stopGps();T=null;home('This ride stopped updating, so it was closed. Pick your train again.')}}
}
