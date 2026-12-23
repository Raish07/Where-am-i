{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hm=t=>{t=((Math.round(t)%1440)+1440)%1440;return String(t/60|0).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const dur=m=>m<60?`${m} min`:`${m/60|0} h${m%60?' '+m%60+' min':''}`;
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{return null}};
const json=k=>{try{return JSON.parse(store(k))}catch{return null}};
Live.loadGeo(GEO);
const API='https://api.railradar.in/v1',PREVIEW=/claude|anthropic/i.test(location.hostname)||!!window.claude||self!==top,STILL=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(PREVIEW)store('as-key',null);
let key=PREVIEW?'':store('as-key')||'',left=store('as-left'),names=null,recent=json('as-recent')||[],T=null,M=[],boards={},got=0,shift=0,skip=null,sample=false,busy=0,watch=null,pend=null,blocked=false,lineKey='',lock=null,buzzed='';
const POP=[['12309','Rajendra Nagar Patna Rajdhani','Patna to New Delhi'],['12951','Mumbai Rajdhani','Mumbai to New Delhi'],['12301','Howrah Rajdhani','Howrah to New Delhi'],['12621','Tamil Nadu Express','Chennai to New Delhi'],['12137','Punjab Mail','Mumbai to Firozpur']];
const nice=n=>String(n||'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/\b(NEW|[A-Z]{4,})\b/g,w=>w[0]+w.slice(1).toLowerCase()).replace(/\bExp\b/g,'Express').replace(/\s*-\s*/g,'–').replace(/\s+/g,' ').trim();
const S=k=>nice(T.names[k]).replace(/ Jn\.?$/,' Junction'),clock=()=>Date.now()/60000+330,now=()=>clock()+shift;
const ico={cross:'<svg width="18" height="18" viewBox="0 0 24 24"><path d="M8 20V5m0 0L4 9m4-4 4 4M16 4v15m0 0 4-4m-4 4-4-4"/></svg>',pass:'<svg width="18" height="18" viewBox="0 0 24 24"><path d="m6 11 6-6 6 6M6 19l6-6 6 6"/></svg>',go:'<svg width="20" height="20" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',me:'<svg width="17" height="17" viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="14" rx="4"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/></svg>'};
/* ---------- data ---------- */
addEventListener('securitypolicyviolation',e=>{if(/railradar/.test(e.blockedURI))blocked=true});
const WHY={401:"RailRadar didn't accept your key.",403:'Your RailRadar key is not active.',404:"RailRadar doesn't know that train number.",422:"This train isn't running today.",429:'You have used up your lookups for now. Wait a minute, or check your monthly limit on RailRadar.',503:"RailRadar isn't answering. Try again in a few minutes."};
async function call(path){
  let r;try{r=await fetch(API+path,{headers:{Authorization:'Bearer '+key}})}catch{throw Error(blocked?"This page can't reach live data. Open the site at its own web address.":navigator.onLine===false?"You're offline. Try again when you have signal.":"Couldn't reach RailRadar. Check your signal and try again.")}
  const q=r.headers.get('X-RateLimit-Remaining-Month');if(q!==null)left=q;else if(left!==null&&r.status!==401)left=Math.max(0,left-1);if(left!==null)store('as-left',left);
  const j=await r.json().catch(()=>null);if(!r.ok||!j?.success){const e=Error(WHY[r.status]||j?.error?.message||"RailRadar sent an answer this site couldn't read.");e.key=r.status===401||r.status===403;throw e}
  return j.data;
}
const board=c=>call(`/stations/${encodeURIComponent(c)}/live?hours=4&includeIntermediate=true`);
const ks=()=>{const k=T.code.map((c,i)=>boards[c]?i:-1).filter(i=>i>=0);return k.length?k:Live.probes(T,got)};
const reach=()=>ks().at(-1)??T.st.length-1;
function solve(){const k=ks();M=Live.meets(T,k,k.map(i=>boards[T.code[i]]),got);lineKey=''}
function step(n,s){busy=n;$('prog').hidden=!n;$('next').hidden=$('tip').hidden=$('lh').hidden=$('line').hidden=!!n&&!T?.ready;$('upd').disabled=!!n;if(n){$('prog').firstChild.textContent=s;$('prog').querySelector('i').style.width=n+'%'}}
async function load(no){
  no=String(no).trim();if(!no||busy)return;if(!key){pend=no;connect();return}
  show('ride');stopGps();sample=false;shift=0;const again=T?.ready&&T.no===no;if(!again){T=null;M=[];$('mine').children[0].textContent='Train '+no;$('mine').children[1].textContent='Looking it up'}
  say('');step(12,'Finding your train');
  try{
    const d=await call(`/trains/${encodeURIComponent(no)}/live?includeCoordinates=true`),n=clock(),X=Live.train(d,n);if(!X.st.length)throw Error('RailRadar sent no route for this train.');
    T=X;got=n;boards={};M=[];recent=[[T.no,nice(T.name),`${S(0)} to ${S(T.st.length-1)}`],...recent.filter(x=>x[0]!==T.no)].slice(0,5);store('as-recent',JSON.stringify(recent));
    const hash='#'+T.no.replace(/[^\w-]/g,'-');if(location.hash!==hash)history.replaceState(null,'',hash);
    let m='';
    if(n>=T.arr.at(-1))m='This run has finished. Try again when the next one is on the way.';
    else if(T.dep[0]-n>45)m=`Your train leaves at ${hm(T.dep[0])}. Refresh just before it departs to see what's coming.`;
    else{
      const p=Live.probes(T,n);let c=0;step(35,`Checking ${p.length} stations ahead`);
      const r=await Promise.allSettled(p.map(k=>board(T.code[k]).finally(()=>step(35+60*++c/p.length,`Checking ${p.length} stations ahead`))));
      r.forEach((x,i)=>{if(x.status==='fulfilled')boards[T.code[p[i]]]=x.value});const bad=r.filter(x=>x.status==='rejected');if(bad.length)m=`${bad.length} of ${p.length} stations didn't answer, so some trains may be missing. Refresh to try again.`;
    }
    T.ready=true;solve();store('as-ride',JSON.stringify({got,d,boards}));step(0);say(m);awake();
  }catch(e){step(0);if(!T?.ready){T=null;home(e.message,e.key?['Change key',connect]:['Try again',()=>load(no)])}else say(e.message,e.key?['Change key',connect]:null)}
  frame(1);
}
function demo(){
  const n=clock(),iso=m=>new Date((n+m-330)*60000).toISOString(),q=SAMPLE;
  const d={trainNumber:q.no,trainName:q.name,train:{type:'Rajdhani'},currentLocation:{sequence:3,status:'at-station'},route:q.stops.map((x,i)=>({sequence:i+1,stationCode:x[0],stationName:x[1],scheduledArrival:iso(x[2]),scheduledDeparture:iso(x[3]),isHalt:!!x[4],distance:x[5]}))},b={};
  for(const x of q.trains)for(const[c,a,l]of x[6])(b[c]??={trains:[]}).trains.push({train:{number:x[0],name:x[1],type:x[2],source:x[3],destination:x[4]},live:{type:'upcoming',expectedArrivalTime:iso(a),expectedDepartureTime:iso(l),delayMinutes:x[5]}});
  stopGps();shift=0;skip=null;sample=true;T=Live.train(d,n);T.ready=true;boards=b;got=n;solve();if(location.hash!=='#sample')location.hash='sample';show('ride');step(0);say('');frame(1);
}
/* ---------- screens ---------- */
function show(v){const r=v==='ride';if($('ride').hidden!==r)return;$('ride').hidden=!r;$('home').hidden=r;scrollTo(0,0);size()}
function home(m,b){show('home');if(location.hash)history.replaceState(null,'',location.pathname+location.search);const n=$('note');n.hidden=!m;n.textContent=m||'';if(b)act(n,b);list()}
const act=(n,[s,f])=>{const x=document.createElement('button');x.textContent=s;x.onclick=f;n.append(x)};
function say(m,b){const n=$('msg');n.hidden=!m;n.textContent=m||'';if(b)act(n,b)}
function list(){
  $('conn').classList.toggle('on',!!key);$('connt').textContent=key?'Live':'Connect live';
  const q=$('q').value.trim().toLowerCase();$('try').hidden=!!q||!!key;let v;
  if(q){const w=q.split(/\s+/);v=(names||POP).filter(x=>w.every(y=>(x[0]+' '+x[1]+' '+(x[2]||'')).toLowerCase().includes(y))).sort((a,b)=>b[0].startsWith(q)-a[0].startsWith(q)).slice(0,20);if(/^\d{4,6}$/.test(q)&&!v.some(x=>x[0]===q))v.unshift([q,'Train '+q,'Look up this number'])}
  else v=recent.length?recent:POP;
  $('lt').textContent=q?(v.length?'Is this your train?':'No match. Try the 5-digit number on your ticket.'):recent.length?'Your recent trains':'Popular trains';
  $('res').innerHTML=v.map(x=>`<button class="tr press" data-no="${esc(x[0])}"><b>${esc(nice(x[1]))}</b><span>${esc(x[0])}${x[2]&&!/^Look/.test(x[2])?', '+esc(x[2]):x[2]?'. '+esc(x[2]):''}</span>${ico.go}</button>`).join('');
}
async function getNames(){if(names||!key)return;names=json('as-names');if(names)return;try{const d=await call('/lookup/trains');names=Array.isArray(d)?d.map(x=>Array.isArray(x)?x:[x.number??x.train_number,x.name??x.train_name]):Object.entries(d);store('as-names',JSON.stringify(names));list()}catch{names=null}}
/* ---------- ride ---------- */
const seen=m=>$('loc').checked||!m.local;
const place=m=>m.at>=0?'At '+S(m.at):`Between ${S(m.k)} and ${S(m.k+1)}`;
const VERB={cross:'Crossing',pass:'You overtake it',passed:'It overtakes you'};
let nx=null;
function paint(){
  const t=now(),p=Live.at(T,t);nx=M.find(m=>m.t>t-.25&&seen(m))||null;
  $('mine').children[0].textContent=nice(T.name);const s=$('mine').children[1],dl=Math.round(T.delay);s.textContent=sample?'Sample ride, not live':dl>0?dur(dl)+' late':'On time';s.className=dl>4&&!sample?'late':'';
  if(nx){const w=nx.t-t,n=Math.ceil(w);
    $('cn').className=w<1?'word':'';$('cn').textContent=w<.12?'Look now':w<1?'Any moment':n<60?n:`${n/60|0}h ${n%60}`;$('cu').textContent=w<1?'':'min';
    $('nn').textContent=(nx.kind==='cross'?'until you cross ':nx.kind==='pass'?'until you overtake ':'until you are overtaken by ')+nice(nx.o.name);if(w<1)$('nn').textContent=nice(nx.o.name);
    $('np').textContent=`${place(nx)}, about ${hm(nx.t)}`;
    $('tip').hidden=!!busy&&!T.ready;$('tip').lastElementChild.textContent=!nx.sure?'Likely, not certain: only one station ahead has seen it':nx.at>=0?'You should meet at the station':nx.kind==='cross'?'Usually on your right, facing forward':'Watch the line beside yours';
    if(!sample&&w<1&&buzzed!==nx.o.no){buzzed=nx.o.no;try{navigator.vibrate?.([200,100,200])}catch{}}
  }else{$('cn').className='word';$('cn').textContent=p.end?'Arrived':'All clear';$('cu').textContent='';$('nn').textContent=p.end?`This ride ended at ${S(T.st.length-1)}`:'No more trains found ahead';$('np').textContent=p.end?'':'Refresh to look further along the line';$('tip').hidden=true}
  const a=Math.max(0,Math.floor(clock()-got));$('upd').children[0].textContent=sample?'Skip to next train':'Refresh';$('upd').children[1].textContent=sample?'Sample only':a?`Updated ${dur(a)} ago`:'Updated just now';if(sample)$('upd').disabled=!nx||skip!==null;
  const K=[Math.floor(t),p.k,p.halt,nx?.o.no,$('loc').checked,T.no,got,M.length].join();if(K===lineKey)return;lineKey=K;
  const end=reach(),it=[];for(let k=p.k+1;k<=end;k++)if(T.halt[k])it.push([T.arr[k],k]);for(const m of M)if(m.t>t-.25&&seen(m))it.push([m.t,m]);it.sort((x,y)=>x[0]-y[0]);
  $('line').innerHTML=`<li class="me"><span class="n">${ico.me}</span><div>You, ${p.halt||p.wait||p.end?'at':'just past'} ${esc(S(p.k))}</div></li>`+it.map(([w,x])=>typeof x==='number'?`<li class="st"><span class="n"></span><button data-k="${x}"><span>${esc(S(x))}</span><span>${hm(w)}</span></button></li>`
    :`<li class="${x.kind==='cross'?'ev':'ov'}"><span class="n">${ico[x.kind==='cross'?'cross':'pass']}</span><button class="press" data-m="${M.indexOf(x)}"><b>${esc(nice(x.o.name))}</b><em>${Math.ceil(w-t)<1?'Now':dur(Math.ceil(w-t))}</em><small>${esc(x.kind==='cross'?(x.sure?'':'Likely. ')+place(x):VERB[x.kind])}</small><small class="r">${hm(w)}</small></button></li>`).join('')
    +`<li class="fin"><span class="n"></span><div>${p.end?'End of the ride':end===T.st.length-1?'End of the line':`Checked as far as ${esc(S(end))}, ${hm(T.arr[end])}`}</div></li>`;
}
/* ---------- drawing ---------- */
const box=(g,c,x,y,w,h,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
const mix=(a,b,f)=>{const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=p(a),B=p(b);return`rgb(${A.map((v,i)=>v+(B[i]-v)*f|0)})`};
const LIV=y=>/rajdhani|tejas/i.test(y)?['#c8282f','#e9e4dc','#8f1a22']:/vande/i.test(y)?['#f4f6fa','#1b4fc4','#c9d1e2']:/shatabdi/i.test(y)?['#3a72c9','#e9edf4','#28539a']:/duronto/i.test(y)?['#e8c21f','#2f9a58','#b8960d']:/garib/i.test(y)?['#2f9a58','#f1e9c9','#1f7040']:/pass|memu|demu|local|emu|suburban/i.test(y)?['#8a3244','#f0e2be','#662231']:['#2a5cb8','#b9d3f0','#1c4288'];
function train(g,W,x,y,dir,type,s,night,n){
  const[c,c2,sh]=LIV(type),L=78*s,H=30*s,b=y-6*s,R=(col,i,w,yy,h,r=0)=>box(g,col,dir>0?x-i-w:x+i,yy,w,h,r),X=i=>dir>0?x-i:x+i,lit=night?'#ffe49a':'#25324a';
  if(night){const q=g.createLinearGradient(X(0),0,X(-170*s),0);q.addColorStop(0,'#fff0b080');q.addColorStop(1,'#fff0b000');g.fillStyle=q;g.beginPath();g.moveTo(X(0),b-9*s);g.lineTo(X(-170*s),b-26*s);g.lineTo(X(-170*s),y+4*s);g.lineTo(X(0),b-5*s);g.fill()}
  for(let k=0;k<=n;k++){
    const a=k*(L+3*s);if(dir>0?x-a<-10:x+a>W+10)break;
    R('#2b303c',a+7*s,L-14*s,b-1*s,4*s,1);
    if(!k){ // engine
      g.fillStyle='#f5f6f8';g.beginPath();g.moveTo(X(L),b);g.lineTo(X(L),b-H+3*s);g.quadraticCurveTo(X(L),b-H,X(L-3*s),b-H);g.lineTo(X(15*s),b-H);g.quadraticCurveTo(X(6*s),b-H,X(3*s),b-H*.52);g.lineTo(X(0),b-6*s);g.quadraticCurveTo(X(0),b,X(5*s),b);g.fill();
      g.fillStyle=c==='#f4f6fa'?'#1b4fc4':c;g.beginPath();g.moveTo(X(L),b);g.lineTo(X(L),b-9*s);g.lineTo(X(1*s),b-9*s);g.lineTo(X(0),b-5*s);g.quadraticCurveTo(X(0),b,X(5*s),b);g.fill();
      g.fillStyle='#25324a';g.beginPath();g.moveTo(X(15*s),b-H+4*s);g.lineTo(X(10*s),b-H+4*s);g.quadraticCurveTo(X(7*s),b-H+5*s,X(5.4*s),b-H*.56);g.lineTo(X(15*s),b-H*.56);g.fill();
      for(let i=0;i<5;i++)R('#c5cad5',(25+i*9)*s,5*s,b-H+7*s,6*s,1);
      g.strokeStyle=night?'#8f97ad':'#4b5366';g.lineWidth=1.6*s;g.lineJoin='round';g.beginPath();g.moveTo(X(54*s),b-H);g.lineTo(X(61*s),b-H-8*s);g.lineTo(X(52*s),b-H-15*s);g.moveTo(X(46*s),b-H-15*s);g.lineTo(X(58*s),b-H-15*s);g.stroke();box(g,'#fff3c0',X(0)-(dir>0?3*s:0),b-7.5*s,3*s,3*s,1);
    }else{R(c,a,L,b-H+2*s,H-2*s,3.5*s);R(sh,a,L,b-5*s,5*s,2);R(c2,a,L,b-H+8*s,11*s);for(let i=0;i<8;i++)R(lit,a+(5+i*8.8)*s,6*s,b-H+10*s,7*s,1.2*s);R('#ffffff40',a+3*s,L-6*s,b-H+3.4*s,1.4*s,1)}
    for(const i of[13,22,56,65]){g.fillStyle='#1c202a';g.beginPath();g.arc(X(a+i*s),y-3*s,3.4*s,0,7);g.fill();g.fillStyle='#7d8597';g.beginPath();g.arc(X(a+i*s),y-3*s,1.2*s,0,7);g.fill()}
  }
}
// hour, sky top, sky low, far hill, near hill, field
const SKY=[[0,'#0f1638','#2a3468','#1f2a55','#1a2446','#18283a'],[4.7,'#1c2456','#7a5a86','#3a3f70','#2c335c','#25354a'],[6.2,'#5b8fd0','#ffd3a8','#b5a3b8','#8a9a86','#86a860'],[8,'#4aa3e0','#cfeefa','#a3cbd8','#83b596','#8fc065'],[16.4,'#4aa3e0','#d9f0f2','#a3cbd8','#83b596','#8fc065'],[18.1,'#4a62b8','#ffb27a','#a97f98','#7c7b80','#7f9455'],[19.4,'#1c2456','#7a5a86','#3a3f70','#2c335c','#25354a'],[24,'#0f1638','#2a3468','#1f2a55','#1a2446','#18283a']];
function land(g,W,H,t,off,y0){
  const h=((t%1440)+1440)%1440/60;let i=0;while(SKY[i+1][0]<h)i++;const A=SKY[i],B=SKY[i+1],f=(h-A[0])/(B[0]-A[0]||1),c=k=>mix(A[k],B[k],f),night=h<5.5||h>18.9;
  const q=g.createLinearGradient(0,0,0,y0);q.addColorStop(0,c(1));q.addColorStop(1,c(2));g.fillStyle=q;g.fillRect(0,0,W,H);
  if(night){g.fillStyle='#fffc';for(let k=0;k<40;k++)g.fillRect((k*137.5)%W,(k*47.3)%(y0*.8),1.6,1.6);box(g,'#f4efda',W*.78,y0*.34,30,30,30);box(g,c(1),W*.78+9,y0*.34-5,28,28,28)}
  else{const d=(h-5.5)/13.4,x=W*(.1+.8*d),y=y0*(.95-Math.sin(d*Math.PI)*.45);box(g,'#fff6d455',x-30,y-30,60,60,30);box(g,'#fff3c4',x-19,y-19,38,38,19)}
  const hill=(col,v,base,a,w)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W+10;x+=10){const z=x+off*v;g.lineTo(x,base-Math.sin(z*w)*a-Math.sin(z*w*2.3+1.7)*a*.45)}g.lineTo(W,H);g.fill()};
  hill(c(3),.04,y0-H*.09,H*.045,.0085);hill(c(4),.1,y0-H*.03,H*.028,.013);g.fillStyle=c(5);g.fillRect(0,y0,W,H);
  const n=Math.ceil(W/95)+2,span=n*95;for(let k=0;k<n;k++){const x=(((k*95+(k*53)%47-off*.32)%span)+span)%span-50,z=.75+(k*37%10)/18,b=y0+3+(k*5)%7;g.fillStyle=mix(night?'#142b33':'#3f8f5d',night?'#1b3540':'#69ad62',(k%4)/4);
    if(k%3===1){g.fillRect(x-1.5,b-46*z,3,46*z);for(let a=0;a<7;a++){g.save();g.translate(x,b-46*z);g.rotate(a*.9);g.beginPath();g.ellipse(11*z,0,12*z,2.8*z,.3,0,7);g.fill();g.restore()}}else{g.beginPath();g.arc(x,b-24*z,14*z,0,7);g.arc(x+13*z,b-16*z,11*z,0,7);g.arc(x-13*z,b-16*z,11*z,0,7);g.fill();g.fillRect(x-2,b-16*z,4,17*z)}}
  return night;
}
const rail=(g,W,y,off,night,z)=>{box(g,night?'#2b3345':'#b9ab9d',0,y-1,W,12*z);g.fillStyle=night?'#1b2130':'#85776b';const d=12*z;for(let x=-(off%d);x<W;x+=d)g.fillRect(x,y+2.5*z,6*z,4*z);box(g,night?'#8a93aa':'#5d6474',0,y-1,W,2.6*z)};
let cx={},off=0,vel=0;
function size(){for(const i of['cv','hc']){const e=$(i),r=e.getBoundingClientRect();if(!r.width)continue;const d=Math.min(2,devicePixelRatio||1),g=e.getContext('2d');e.width=r.width*d;e.height=r.height*d;g.setTransform(d,0,0,d,0,0);cx[i]={g,W:r.width,H:r.height}}}
function scene(){
  const o=cx.cv;if(!o)return;const{g,W,H}=o,t=now(),s=Math.min(1.7,Math.max(1.12,W/420)),y0=H*.55,yF=H*.665,yN=H*.85,nose=W*.46,night=land(g,W,H,t,off,y0);
  rail(g,W,yF,off,night,.9*s);
  // x follows minutes left; the last minute is stretched so the pass itself is visible
  const room=W-nose+20,X=m=>nose+(m>=0?room*Math.pow(Math.min(1,m/12),.42):-(nose+W)*Math.min(1,-m/.6));
  for(const m of M.filter(m=>m.kind==='cross'&&seen(m)&&m.t-t<12&&m.t-t>-.9).reverse())train(g,W,X(m.t-t),yF,-1,m.o.type,.95*s,night,m.t-t>1.5?3:14);
  rail(g,W,yN,off,night,1.15*s);
  const ms=230*s;g.fillStyle=night?'#77809a':'#6b7385';g.fillRect(0,yF-56*s,W,1.2);for(let x=W+40-(off%ms);x>-40;x-=ms){g.fillRect(x,yF-68*s,3,68*s+16*s);g.fillRect(x-26*s,yF-62*s,28*s,2.4)}
  train(g,W,nose,yN,1,T.type,1.2*s,night,8);
}
function hero(){const o=cx.hc;if(!o)return;const{g,W,H}=o,s=Math.min(1.5,Math.max(1.05,W/430)),y=H*.86;g.clearRect(0,0,W,H);
  const hill=(c,v,b,a,w)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W+10;x+=10)g.lineTo(x,b-Math.sin((x+off*v)*w)*a);g.lineTo(W,H);g.fill()};hill('#3558ea',.05,H*.5,H*.11,.009);hill('#5574f2',.12,H*.68,H*.07,.014);
  rail(g,W,H*.7,off,0,.8*s);const p=(off*.9)%(W*2.6);train(g,W,W*1.5-p,H*.7,-1,'Duronto',.85*s,0,5);g.fillStyle='#8fc065';g.fillRect(0,y+8*s,W,H);rail(g,W,y,off,0,s);train(g,W,W*.62,y,1,'Rajdhani',1.05*s,0,8)}
/* ---------- loop ---------- */
let last=0,lp=0;function frame(force){
  const n=performance.now(),d=Math.min(.05,(n-last)/1000);last=n;
  if(!$('home').hidden){off+=d*70;if(!STILL||force)hero();return}
  if(!T){const o=cx.cv;if(o){off+=d*90;const nt=land(o.g,o.W,o.H,clock(),off,o.H*.55);rail(o.g,o.W,o.H*.85,off,nt,1.3)}return}
  if(skip!==null){const k=skip-now();if(k<=.01){skip=null}else shift+=Math.min(k,Math.max(.012,k*d*2.6))}
  const p=Live.at(T,now()),go=!(p.halt||p.wait||p.end);vel+=((go?150:0)-vel)*Math.min(1,d*1.6);off+=vel*d;
  if(force||n-lp>200){lp=n;paint()}if(!STILL||force||n-lp<5)scene();
}
const tick=()=>{if(!document.hidden)frame();requestAnimationFrame(tick)};
/* ---------- sheets ---------- */
const D=$('dlg');function sheet(t,h){$('dt').textContent=t;$('dc').innerHTML=h;if(!D.open)D.showModal();D.scrollTop=0}
D.onclick=e=>{if(e.target===D||e.target.closest('#dx'))D.close()};
const kv=a=>`<ul class="kv">${a.filter(x=>x[1]).map(x=>`<li><span>${esc(x[0])}</span><b>${esc(x[1])}</b></li>`).join('')}</ul>`;
function about(m){
  const w=Math.ceil(m.t-now()),nm=c=>{const k=T.code.indexOf(c);return k>=0?S(k):''};
  sheet(nice(m.o.name),kv([['Train number',m.o.no],['What happens',VERB[m.kind]],['When',`${hm(m.t-(m.sure?2:5))} to ${hm(m.t+(m.sure?2:5))}${w>0?', in '+dur(w):''}`],['Where',place(m)],['Coming from',nm(m.o.from)],['Going to',nm(m.o.to)],['Running',m.delay>4?dur(m.delay)+' late':'On time']])+(m.sure?'':'<p>Only one station ahead has seen this train, so its direction is a best guess.</p>')+(sample?'':`<button class="btn alt" id="fol">Follow this train instead</button>`));
  if($('fol'))$('fol').onclick=()=>{D.close();load(m.o.no)};
}
function station(k){
  const c=T.code[k],b=boards[c],h=kv([['Your train',`${hm(T.arr[k])}${T.dep[k]-T.arr[k]>=1?', stops '+dur(Math.round(T.dep[k]-T.arr[k])):''}`],['Platform',T.pf[k]]]);
  if(!b){sheet(S(k),h+(sample?'<p>With live trains connected, you can see every train due at this station here.</p>':'<button class="btn" id="lb">Show all trains due here</button><p id="le" style="margin-top:10px">Uses 1 of your lookups.</p>'));if($('lb'))$('lb').onclick=async()=>{$('lb').disabled=true;$('lb').textContent='Loading';try{const x=await board(c);if(boards[c]===undefined)view(x)}catch(e){$('le').textContent=e.message;$('lb').disabled=false;$('lb').textContent='Try again'}}}else view(b);
  function view(b){const v=b.trains.map(x=>[Live.min(x.live?.expectedDepartureTime)??Live.min(x.live?.expectedArrivalTime),x]).filter(x=>x[0]>=now()-3&&x[1].train.number!==T.no).sort((a,b)=>a[0]-b[0]).slice(0,30);
    sheet(S(k),h+`<h3>Also due here</h3>${v.map(([w,x])=>`<div class="tr" style="cursor:default"><b>${esc(nice(x.train.name))}</b><span>${esc(x.train.number)}, ${x.live?.type==='cancelled'?'cancelled':x.stop?.isHalt===false?'passes through':'stops here'}${x.live?.delayMinutes>4?', '+esc(dur(x.live.delayMinutes))+' late':''}</span><b style="grid-row:1/3;grid-column:2">${hm(w)}</b></div>`).join('')||'<p>No other trains due soon.</p>'}`)}
}
function connect(){
  if(PREVIEW){sheet('Live trains',"<p>This is a design preview, so it only runs the sample ride. Live trains work on your own site, where your key is saved.</p><button class=\"btn\" id=\"ks\">Start the sample ride</button>");$('ks').onclick=()=>{D.close();demo()};return}
  if(key){sheet('Live trains are on',kv([['Lookups left this month',left??'Not known yet'],['Each ride check uses','About 5']])+'<button class="btn alt" id="kr">Use a different key</button>');$('kr').onclick=()=>{key='';store('as-key',null);left=null;store('as-left',null);list();connect()};return}
  sheet('Connect live trains',`<p>Live positions come from RailRadar. You need your own free key, once.</p><ol class="steps"><li>Sign up at <a href="https://railradar.in/developers" target="_blank" rel="noopener">railradar.in/developers</a></li><li>Create a free API key and copy it</li><li>Come back and paste it here</li></ol><form id="kf"><label for="key">Your RailRadar key</label><input id="key" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste your key"><p id="ke" role="alert" hidden></p><button class="btn" id="kb">Connect</button></form><p style="margin-top:14px;color:var(--soft);font-size:15px">Your key stays in this browser and is sent only to RailRadar. The free plan is for non-commercial use, with 500 lookups a month.</p>`);
  $('kf').onsubmit=async e=>{e.preventDefault();const v=$('key').value.trim();if(!v)return;key=v;$('kb').disabled=true;$('kb').textContent='Checking your key';$('ke').hidden=true;
    try{names=null;const d=await call('/lookup/trains');names=Array.isArray(d)?d.map(x=>Array.isArray(x)?x:[x.number??x.train_number,x.name??x.train_name]):Object.entries(d);store('as-names',JSON.stringify(names));store('as-key',key);D.close();home();if(pend){const p=pend;pend=null;load(p)}else $('q').focus()}
    catch(x){key='';$('ke').hidden=false;$('ke').textContent=x.message;$('kb').disabled=false;$('kb').textContent='Connect'}};
}
$('abt').onclick=()=>sheet('How it works',`<p>The site reads your train's live position, then checks the stations ahead for trains heading your way, and works out where you will meet.</p><p>Times are estimates. A signal stop or platform change can move a crossing by several minutes. Some trains joining from branch lines are missed, and freight trains are never shown.</p><p>Film from the platform or inside the coach, never from the door or the tracks.</p><p>Live data: <a href="https://railradar.in" target="_blank" rel="noopener">RailRadar</a>. Station positions: DataMeet, CC0. Train colours are illustrative. Not connected with Indian Railways.</p>`);
/* ---------- phone extras ---------- */
async function awake(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
function stopGps(){if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;$('gps').setAttribute('aria-pressed',false);$('gps').children[0].textContent='Use my GPS';$('gps').children[1].textContent="If you're on board"}
$('gps').onclick=()=>{
  if(watch!==null)return stopGps();if(sample){say('GPS works on a live ride. It moves your train to where your phone really is.');return}
  if(!navigator.geolocation){say('This browser has no GPS access.');return}
  $('gps').setAttribute('aria-pressed',true);$('gps').children[0].textContent='Finding you';$('gps').children[1].textContent='Tap to stop';
  watch=navigator.geolocation.watchPosition(p=>{const n=clock(),d=Live.gps(T,p.coords.latitude,p.coords.longitude,n);
    if(d===null){stopGps();say("Your phone isn't on this train's route, so GPS is off.");return}
    if(Math.abs(d)<720&&Math.abs(d)>.3){T.arr=T.arr.map(v=>v+d);T.dep=T.dep.map(v=>v+d);solve()}$('gps').children[0].textContent='GPS on';say('');frame(1)},e=>{stopGps();say(e.code===1?'Location is blocked. Allow it for this site in your browser settings.':'No GPS signal yet. Try near a window.')},{enableHighAccuracy:true,maximumAge:5000,timeout:20000});
};
/* ---------- events ---------- */
$('q').onfocus=getNames;$('q').oninput=list;$('q').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const b=$('res').querySelector('button');if(b){$('q').blur();b.click()}}};
$('res').onclick=e=>{const b=e.target.closest('[data-no]');if(b){$('q').value='';load(b.dataset.no)}};
$('try').onclick=demo;$('conn').onclick=()=>{pend=null;connect()};
$('back').onclick=()=>{stopGps();T=null;home()};
$('upd').onclick=()=>{if(sample){if(nx){const w=nx.t-now();skip=w>.3?nx.t-.16:nx.t+.4}}else if(T)load(T.no)};
$('next').onclick=()=>nx&&about(nx);$('loc').onchange=()=>frame(1);
$('line').onclick=e=>{const b=e.target.closest('button');if(!b)return;b.dataset.k?station(+b.dataset.k):about(M[+b.dataset.m])};
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(!h&&$('home').hidden){stopGps();T=null;home()}else if(h==='sample'&&!sample)demo()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&T&&!sample)awake()});
const ro=new ResizeObserver(()=>{size();frame(1)});ro.observe(document.body);ro.observe($('cv'));
/* ---------- start: reopen a recent ride without spending lookups ---------- */
function boot(st){list();size();const h=location.hash.slice(1),r=json('as-ride');
  if(h==='sample'||st?.sample){demo();if(st?.shift)shift=st.shift}
  else if(h&&key&&r&&clock()-r.got<30&&r.d.trainNumber===h){try{T=Live.train(r.d,r.got);T.ready=true;got=r.got;boards=r.boards;solve();show('ride');step(0);say('')}catch{T=null;home()}}
  else if(h)home();
  frame(1);requestAnimationFrame(tick)}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({sample:sample&&!$('ride').hidden,shift}));hot?.ready?hot.ready(d=>boot(d||{})):boot(hot?.data);
}
