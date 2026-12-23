const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hm=t=>{t=((Math.round(t)%1440)+1440)%1440;return String(t/60|0).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const dur=m=>m<60?`${m} min`:`${m/60|0} h${m%60?' '+m%60+' min':''}`;
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{return null}};
const json=k=>{try{return JSON.parse(store(k))}catch{return null}};
Live.loadGeo(GEO);
const API='https://api.railradar.in/v1',PREVIEW=/claude|anthropic/i.test(location.hostname)||!!window.claude||self!==top,STILL=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(PREVIEW)store('as-key',null);
let key=PREVIEW?'':store('as-key')||'',left=store('as-left'),names=null,recent=json('as-recent')||[],T=null,M=[],boards={},got=0,shift=0,sample=false,boardAt=0,polling=false,pause=0,saved=0,warned=false,gpsAt=0,skew=0,drift=null,auth=true,fol=new Map(),folAt=new Map(),pace=store('as-pace')||'auto',busy=0,watch=null,pend=null,blocked=false,lock=null;
const POP=[['12309','Rajendra Nagar Patna Rajdhani','Patna to New Delhi'],['12951','Mumbai Rajdhani','Mumbai to New Delhi'],['12301','Howrah Rajdhani','Howrah to New Delhi'],['12621','Tamil Nadu Express','Chennai to New Delhi'],['12137','Punjab Mail','Mumbai to Firozpur']];
const nice=n=>String(n||'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/\b(NEW|[A-Z]{4,})\b/g,w=>w[0]+w.slice(1).toLowerCase()).replace(/\bExp\b/g,'Express').replace(/\s*-\s*/g,'–').replace(/\s+/g,' ').trim();
const S=k=>nice(T.names[k]).replace(/ Jn\.?$/,' Junction'),clock=()=>Date.now()/60000+330+skew,now=()=>sample?got+(clock()-got)*10+shift:clock()+shift;
const ico={cross:'<svg width="18" height="18" viewBox="0 0 24 24"><path d="M8 20V5m0 0L4 9m4-4 4 4M16 4v15m0 0 4-4m-4 4-4-4"/></svg>',pass:'<svg width="18" height="18" viewBox="0 0 24 24"><path d="m6 11 6-6 6 6M6 19l6-6 6 6"/></svg>',go:'<svg width="20" height="20" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',me:'<svg width="17" height="17" viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="14" rx="4"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/></svg>'};
/* ---------- data ---------- */
addEventListener('securitypolicyviolation',e=>{if(/railradar/.test(e.blockedURI))blocked=true});
const WHY={401:"RailRadar didn't accept your key.",403:'Your RailRadar key is not active.',404:"RailRadar doesn't know that train number.",422:"This train isn't running today.",429:'You have used up your lookups for now. Wait a minute, or check your monthly limit on RailRadar.',503:"RailRadar isn't answering. Try again in a few minutes."};
async function call(path){
  const s0=Date.now();let r;try{r=await fetch(API+path,{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout?.(20000)})}catch(e){throw Error(e.name==='TimeoutError'?'RailRadar took too long to answer. Try again.':blocked?"This page can't reach live data. Open the site at its own web address.":navigator.onLine===false?"You're offline. Try again when you have signal.":"Couldn't reach RailRadar. Check your signal and try again.")}
  const q=r.headers.get('X-RateLimit-Remaining-Month');if(q!==null)left=q;else if(left!==null&&r.status!==401)left=Math.max(0,left-1);if(left!==null)store('as-left',left);
  const j=await r.json().catch(()=>null);if(!r.ok||!j?.success){const e=Error(WHY[r.status]||j?.error?.message||"RailRadar sent an answer this site couldn't read.");e.key=r.status===401||r.status===403;e.code=r.status;throw e}
  const ts=Live.min(j.meta?.timestamp);if(ts){const o=ts-(s0+Date.now())/120000-330;if(Math.abs(o)<.25)skew=0;else if(drift!==null&&Math.abs(o-drift)<.1)skew=o;drift=o} // correct a phone clock that is off
  return j.data;
}
const board=c=>call(`/stations/${encodeURIComponent(c)}/live?hours=4&includeIntermediate=true`);
// a train's newest report. authoritative asks RailRadar to skip its own cache
async function report(no,date){const u=`/trains/${encodeURIComponent(no)}/live?includeCoordinates=true`+(/^\d{4}-\d\d-\d\d$/.test(date||'')?'&date='+date:'');if(auth)try{return await call(u+'&authoritative=true')}catch(e){if(e.code!==400&&e.code!==503&&e.code!==500)throw e;auth=false}return call(u)}
const ks=()=>{const k=T.code.map((c,i)=>boards[c]?i:-1).filter(i=>i>=0);return k.length?k:Live.probes(T,got)};
const reach=()=>ks().at(-1)??T.st.length-1;
function solve(){const k=ks();M=Live.meets(T,k,k.map(i=>boards[T.code[i]]),got,fol);if(built===T)relay();nx=null}
function step(n,s){busy=n;$('prog').hidden=!n;$('bot').hidden=$('rail').hidden=$('key3').hidden=!!n&&!T?.ready;$('upd').disabled=!!n;$('upd').classList.toggle('spin',!!n);if(n){$('prog').firstChild.textContent=s;$('prog').querySelector('i').style.width=n+'%'}}
// Fetch everything first, then swap it in at once, so the old view keeps running until the new one is ready
async function boardsFor(X,n,note=()=>{}){
  const p=Live.probes(X,n),b={};let c=0;note(35,`Checking ${p.length} stations ahead`);
  const r=await Promise.allSettled(p.map(k=>board(X.code[k]).finally(()=>note(35+60*++c/p.length,`Checking ${p.length} stations ahead`))));
  r.forEach((x,i)=>{if(x.status==='fulfilled')b[X.code[p[i]]]=x.value});return{b,bad:r.filter(x=>x.status==='rejected').length,of:p.length};
}
const keep=d=>{if(clock()-saved>1){saved=clock();store('as-ride',JSON.stringify({got,d,boards}))}};
async function ride(no,note){
  const d=await report(no),n=clock(),X=Live.train(d,n,T?.no===no&&!sample?T:null,every(99)+.5);let m='',b={};if(!X.st.length)throw Error('RailRadar sent no route for this train.');
  if(n>=X.arr.at(-1))m='This run has finished. Try again when the next one is on the way.';
  else if(X.dep[0]-n>45)m=`Your train leaves at ${hm(X.dep[0])}. Refresh just before it departs to see what's coming.`;
  else{const q=await boardsFor(X,n,note);b=q.b;if(q.bad)m=`${q.bad} of ${q.of} stations didn't answer, so some trains may be missing. Refresh to try again.`}
  if(!m&&!X.fix)m='RailRadar has no live report for this train right now, so this is only the timetable.';
  return()=>{fol.clear();folAt.clear();T=X;got=n;boardAt=n;boards=b;T.ready=true;solve();saved=0;keep(d);return m};
}
async function load(no){
  no=String(no).trim();if(!no||busy)return;if(!key){pend=no;connect();return}
  show('ride');stopGps();const again=!sample&&T?.ready&&T.no===no;sample=false;shift=0;if(!again){T=null;M=[];$('mine').children[0].textContent='Train '+no;$('mine').children[1].textContent='';$('late').textContent='';built=null}follow=true;seenAt=null;
  say('');step(12,'Finding your train');
  try{
    const m=(await ride(no,step))();step(0);
    recent=[[T.no,nice(T.name),`${S(0)} to ${S(T.st.length-1)}`],...recent.filter(x=>x[0]!==T.no)].slice(0,5);store('as-recent',JSON.stringify(recent));
    const hash='#'+T.no.replace(/[^\w-]/g,'-');if(location.hash!==hash)history.replaceState(null,'',hash);
    say(m);awake();
  }catch(e){step(0);if(!T?.ready){T=null;home(e.message,e.key?['Change key',connect]:['Try again',()=>load(no)])}else say(e.message,e.key?['Change key',connect]:null)}
  beat();
}
// How often to ask for new reports, in minutes. w: minutes to the next crossing or overtake
const PACE={eco:['Saver','Every 5 minutes',20],auto:['Balanced','Every 2 minutes, then every 30 seconds as a train gets near',120],max:['Fastest','Every 6 seconds',800]};
const mode=()=>left!==null&&left<40?'eco':pace,every=w=>({eco:5,auto:w<3?.5:w<8?1:2,max:.1})[mode()];
// While a ride is open: my train's newest report, and the next train's own report once it is close
async function auto(){
  const n=clock(),me=T;if(sample||busy||polling||!key||n<pause||left!==null&&left<5||n>T.arr.at(-1)+5||T.dep[0]-n>5&&!T.fix)return;
  if(left!==null&&left<40&&!warned){warned=true;say(`Only ${left} lookups left this month, so updates have slowed down.`)}
  const near=M.find(m=>m.t>n-.3),w=near?near.t-n:99,iv=every(w),gps=watch!==null&&n-gpsAt<.5;
  const mine=!gps&&n-got>=iv-.01,x=near&&w<{eco:6,auto:8,max:15}[mode()]?R.find(r=>r.o.no===near.o.no):null,other=x&&n-(folAt.get(x.o.no)||0)>=iv-.01;
  const e=reach(),old=n-boardAt,stn=old>(mode()==='eco'?45:30)||old>(Object.keys(boards).length?8:3)&&e<T.st.length-1&&T.arr[e]-n<12;
  if(!mine&&!other&&!stn)return;polling=true;if(other)folAt.set(x.o.no,n);if(stn)boardAt=n;if(mine)got=n;
  const[a,b,c]=await Promise.allSettled([mine?report(T.no,T.date):null,other?report(x.o.no,x.date):null,stn?boardsFor(T,n):null]);polling=false;
  for(const q of[a,b])if(q.status==='rejected'&&q.reason.code===429)pause=clock()+1;
  if(T!==me||busy||$('ride').hidden)return;const t=clock();
  if(a.value){const X=Live.train(a.value,t,me,iv+.5);if(X.st.length){X.ready=true;T=X;got=t;keep(a.value)}}
  if(b.value){const X=Live.train(b.value,t,fol.get(x.o.no),iv+.5);if(X.fix)fol.set(x.o.no,X);else fol.delete(x.o.no)}
  if(c.value&&Object.keys(c.value.b).length)boards=c.value.b;
  solve();try{paint()}catch(e){console.error(e)}
}
function demo(){
  const n=clock(),iso=m=>new Date((n+m-330)*60000).toISOString(),q=SAMPLE;
  const d={trainNumber:q.no,trainName:q.name,train:{type:'Rajdhani'},currentLocation:{sequence:3,status:'at-station'},route:q.stops.map((x,i)=>({sequence:i+1,stationCode:x[0],stationName:x[1],scheduledArrival:iso(x[2]),scheduledDeparture:iso(x[3]),isHalt:!!x[4],distance:x[5]}))},b={};
  for(const x of q.trains)for(const[c,a,l]of x[6])(b[c]??={trains:[]}).trains.push({train:{number:x[0],name:x[1],type:x[2],source:x[3],destination:x[4]},live:{type:'upcoming',expectedArrivalTime:iso(a),expectedDepartureTime:iso(l),delayMinutes:x[5]}});
  stopGps();follow=true;shift=0;sample=true;built=null;fol.clear();T=Live.train(d,n,null,q.stops[2][3]);T.ready=true;boards=b;got=n;solve();if(location.hash!=='#sample')location.hash='sample';show('ride');step(0);say('');beat();
}
/* ---------- screens ---------- */
function show(v){const r=v==='ride';if($('ride').hidden!==r)return;$('ride').hidden=!r;$('home').hidden=r;scrollTo(0,0)}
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
/* ---------- sheets ---------- */
const D=$('dlg');function sheet(t,h){$('dt').textContent=t;$('dc').innerHTML=h;if(!D.open)D.showModal();D.scrollTop=0}
D.onclick=e=>{if(e.target===D||e.target.closest('#dx'))D.close()};
const kv=a=>`<ul class="kv">${a.filter(x=>x[1]).map(x=>`<li><span>${esc(x[0])}</span><b>${esc(x[1])}</b></li>`).join('')}</ul>`;
function connect(){
  if(PREVIEW){sheet('Live trains',"<p>This is a design preview, so it only runs the sample ride. Live trains work on your own site, where your key is saved.</p><button class=\"btn\" id=\"ks\">Start the sample ride</button>");$('ks').onclick=()=>{D.close();demo()};return}
  if(key){
    const last=k=>left===null?'':(h=>`, lasts about ${h<1?Math.max(1,Math.round(h*60))+' min':Math.round(h)+' h'}`)(left/PACE[k][2]);
    sheet('Live updates',`<p>New reports for your train, and for the next train you meet. Between reports, trains keep moving at their reported speed.</p><div class="pc" role="radiogroup" aria-label="How often to update">${Object.entries(PACE).map(([k,v])=>`<button role="radio" aria-checked="${k===pace}" data-p="${k}"><b>${v[0]}</b><span>${v[1]}${last(k)}</span></button>`).join('')}</div>${kv([['Lookups left this month',left??'Not known yet']])}<button class="btn alt" id="kr">Use a different key</button>`);
    $('dc').querySelector('.pc').onclick=e=>{const b=e.target.closest('[data-p]');if(b){pace=b.dataset.p;store('as-pace',pace);connect();beat()}};
    $('kr').onclick=()=>{key='';store('as-key',null);left=null;store('as-left',null);list();connect()};return}
  sheet('Connect live trains',`<p>Live positions come from RailRadar. You need your own free key, once.</p><ol class="steps"><li>Sign up at <a href="https://railradar.in/developers" target="_blank" rel="noopener">railradar.in/developers</a></li><li>Create a free API key and copy it</li><li>Come back and paste it here</li></ol><form id="kf"><label for="key">Your RailRadar key</label><input id="key" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste your key"><p id="ke" role="alert" hidden></p><button class="btn" id="kb">Connect</button></form><p style="margin-top:14px;color:var(--soft);font-size:15px">Your key stays in this browser and is sent only to RailRadar. The free plan is for non-commercial use, with 500 lookups a month.</p>`);
  $('kf').onsubmit=async e=>{e.preventDefault();const v=$('key').value.trim();if(!v)return;key=v;$('kb').disabled=true;$('kb').textContent='Checking your key';$('ke').hidden=true;
    try{names=null;const d=await call('/lookup/trains');names=Array.isArray(d)?d.map(x=>Array.isArray(x)?x:[x.number??x.train_number,x.name??x.train_name]):Object.entries(d);store('as-names',JSON.stringify(names));store('as-key',key);D.close();home();if(pend){const p=pend;pend=null;load(p)}else $('q').focus()}
    catch(x){key='';$('ke').hidden=false;$('ke').textContent=x.message;$('kb').disabled=false;$('kb').textContent='Connect'}};
}
$('abt').onclick=()=>sheet('How it works',`<p>The site reads your train's live position, then checks the stations ahead for trains heading your way, and works out where you will meet.</p><p>Times are estimates. A signal stop or platform change can move a crossing by several minutes. Some trains joining from branch lines are missed, and freight trains are never shown. Faded trains were seen by only one station, so their place is a guess.</p><p>Your train is placed where RailRadar last reported it, and keeps moving at its reported speed until the next report. The next train you meet is followed the same way once it is close. Reports come from passengers' phones, so on quiet lines they can be several minutes old. Tap the time at the bottom of a ride to change how often it updates. Scroll up and down the track to look ahead or behind. Blue trains are coming towards you, orange trains go your way. Tap any train or station for more. On board, use the location button to move your train to where your phone is.</p><p>Film from the platform or inside the coach, never from the door or the tracks.</p><p>Live data: <a href="https://railradar.in" target="_blank" rel="noopener">RailRadar</a>. Station positions: DataMeet, CC0. Station notes, places and photos: Wikipedia and Wikimedia Commons, credited on each page. Food notes are general knowledge. The number of tracks, train lengths and colours are illustrative. Not connected with Indian Railways.</p>`);
/* ---------- phone extras ---------- */
async function awake(){try{lock=await navigator.wakeLock?.request('screen')}catch{}}
function stopGps(){if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;$('gps').setAttribute('aria-pressed',false)}
$('gps').onclick=()=>{
  if(watch!==null)return stopGps();
  if(!navigator.geolocation){say('This browser has no GPS access.');return}
  $('gps').setAttribute('aria-pressed',true);say('Finding you by GPS');
  let bad=0;watch=navigator.geolocation.watchPosition(p=>{const n=clock(),c=p.coords;if(!T||n-gpsAt<.03||c.accuracy>1500)return;const g=Live.gps(T,c.latitude,c.longitude);
    if(!g){if(++bad>2){stopGps();say("Your phone isn't on this train's route, so GPS is off.")}return}
    bad=0;const v=c.speed===null||isNaN(c.speed)?(T.fix?.v??null):c.speed*3.6;gpsAt=n;T.seen=n;Live.refix(T,{t:n,km:g.km,k:g.k,v,stand:v!==null&&v<3},.5);paintKey='';solve();if($('msg').textContent)say('');frame()},e=>{stopGps();say(e.code===1?'Location is blocked. Allow it for this site in your browser settings.':'No GPS signal yet. Try near a window.')},{enableHighAccuracy:true,maximumAge:2000,timeout:20000});
};
/* ---------- events ---------- */
$('scroll').addEventListener('touchstart',()=>{drag=true;follow=false},{passive:true});for(const e of['touchend','touchcancel'])$('scroll').addEventListener(e,()=>{drag=false},{passive:true});
$('scroll').addEventListener('wheel',()=>{follow=false},{passive:true});$('scroll').addEventListener('keydown',e=>{if(/Arrow|Page|Home|End|Tab/.test(e.key))follow=false});$('scroll').addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')follow=false});
$('find').onclick=()=>{follow=true;seenAt=0;const sc=$('scroll');sc.scrollTo({top:Math.max(0,yMe(now())-sc.clientHeight*.36),behavior:STILL?'instant':'smooth'});$('find').hidden=true};$('scroll').addEventListener('scroll',()=>{if(!follow)finder()},{passive:true});
$('q').onfocus=getNames;$('q').oninput=list;$('q').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();const b=$('res').querySelector('button');if(b){$('q').blur();b.click()}}};
$('res').onclick=e=>{const b=e.target.closest('[data-no]');if(b){$('q').value='';load(b.dataset.no)}};
$('try').onclick=demo;$('conn').onclick=()=>{pend=null;connect()};
$('back').onclick=()=>{stopGps();T=null;home()};
$('upd').onclick=()=>{if(T&&!sample)load(T.no)};
$('skip').onclick=()=>{const t=now(),m=M.find(m=>m.t>t+1.2);if(!m)return;follow=true;shift+=m.t-1-t;beat()}; // land a minute before the next meeting
$('ago').onclick=connect;$('next').onclick=()=>{const r=nx&&R.find(r=>r.o.no===nx.o.no);if(r)about(r)};
$('stns').onclick=e=>{const b=e.target.closest('[data-k]');if(b)station(+b.dataset.k)};
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(!h&&$('home').hidden){stopGps();T=null;home()}else if(h==='sample'&&!sample)demo()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(T&&!sample)awake();beat()});
matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change',()=>{tile();beat()});new MutationObserver(()=>{tile();beat()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
/* ---------- start: reopen a recent ride without spending lookups ---------- */
function boot(st){list();tile();const h=location.hash.slice(1),r=json('as-ride');
  if(h==='sample'||st?.sample){demo();if(st?.shift){shift=st.shift;beat()}}
  else if(h&&key&&r&&clock()-r.got<30&&r.d.trainNumber===h){try{T=Live.train(r.d,r.got);T.ready=true;got=r.got;boards=r.boards;boardAt=got;solve();show('ride');step(0);say('')}catch{T=null;store('as-ride',null);home()}}
  else if(h&&key&&/^\w{4,6}$/.test(h))load(h);
  else if(h)home();
  beat()}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({sample:sample&&!$('ride').hidden,shift}));hot?.ready?hot.ready(d=>boot(d||{})):boot(hot?.data);
