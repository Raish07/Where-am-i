/* ---------- station page ---------- */
const WK='https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&';
const FAME=/\b(known (for|as)|famous|renowned|birthplace|was born|pilgrim|heritage|temple|fort|palace|battle|ashram|gharana|largest|oldest|busiest|longest|first|holy|sacred|capital of|founded|named after|award)\b/i;
const PLACE=/\b(temple|fort|palace|museum|mosque|church|cathedral|gurdwara|gurudwara|tomb|mausoleum|monument|memorial|park|garden|zoo|sanctuary|ghat|lake|dam|waterfall|beach|cave|caves|stupa|monastery|ashram|heritage|archaeological|tourist|planetarium|dargah|shrine|hill station|viewpoint)\b/i;
const wk=async q=>{const r=await fetch(WK+q);if(!r.ok)throw Error('wiki');return r.json()};
const E_=encodeURIComponent,sents=x=>(x.replace(/\s+/g,' ').match(/[^.!?]+(?:\.(?=\S)[^.!?]*)*[.!?]/g)||[]).map(v=>v.trim()).filter(v=>v.length>35&&v.length<230);
// Reads a Wikipedia station article: fact box, neighbouring stations, what it is known for, and links to the town
function readStation(html,code){
  const d=new DOMParser().parseFromString(html,'text/html');d.querySelectorAll('sup,style,script,.reference').forEach(e=>e.remove());
  const tx=e=>e?.textContent.replace(/\[.*?\]/g,'').replace(/\s+/g,' ').trim()||'',b=d.querySelector('table.infobox');if(!b)return null;
  const row={};b.querySelectorAll('tr').forEach(r=>{const h=r.querySelector('th'),v=r.querySelector('td');if(h&&v)row[tx(h).toLowerCase()]=v});
  const f=(...n)=>{for(const k in row)if(n.some(x=>k===x||k===x+'s'||k===x+'(s)'))return row[k]};
  if(!new RegExp(`\\b${code}\\b`).test(tx(f('station code','code'))))return null;
  const num=e=>tx(e).match(/\d+/)?.[0],year=tx(f('opened','inaugurated','open')).match(/\b(1[89]|20)\d\d\b/)?.[0],lines=[],ln=f('line');
  d.querySelectorAll('table').forEach(t=>{if(!/preceding station/i.test(t.textContent))return;t.querySelectorAll('tr').forEach(r=>{const c=[...r.children].map(tx).filter((x,i,a)=>x||a.length<=5);if(/preceding station/i.test(r.textContent)||c.length<3)return;const w=[c[0],c.slice(1,-1).find(Boolean)||'',c.at(-1)].map(x=>x.replace(/\s*towards .*$/i,'').replace(/^(terminus)$/i,'')),n=w[1];if(n&&n.length<90)lines.push([n,w[0],w[2]])})});
  if(!lines.length&&ln){const a=[...ln.querySelectorAll('a')].map(tx).filter(x=>/line|section|chord|corridor|route/i.test(x));(a.length?a:tx(ln)?[tx(ln).slice(0,120)]:[]).slice(0,8).forEach(n=>lines.push([n,'','']))}
  const ps=[...d.querySelectorAll('p')],lead=ps.find(p=>tx(p).length>60),loc=f('location','address'),links=[...(lead?.querySelectorAll('a')||[]),...(loc?.querySelectorAll('a')||[])].map(a=>a.getAttribute('title')).filter(x=>x&&!/railway|station|division|line|district|India$|Express|:/i.test(x));
  const all=sents(ps.map(tx).join(' ')),good=all.filter(v=>FAME.test(v)&&!/station code|serves /i.test(v)).slice(0,3);
  return{open:year,pf:num(f('platform')),tr:num(f('track')),lines,sf:good,links:[...new Set(links)].slice(0,5)};
}
const TOWN=/\b(city|town|village|settlement|municipality|capital|suburb|neighbou?rhood|locality|metropolis|census)\b/i;
async function photos(title,want){
  const p=await wk(`action=query&generator=images&gimlimit=40&redirects=1&titles=${E_(title.replace(/_/g,' '))}&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=800&iiextmetadatafilter=Artist|LicenseShortName`),tx=h=>new DOMParser().parseFromString(h||'','text/html').body.textContent.replace(/\s+/g,' ').trim().slice(0,60);
  return(p.query?.pages||[]).filter(x=>x.imageinfo?.[0]?.thumburl&&/jpe?g|webp/.test(x.imageinfo[0].mime)&&!/\b(map|logo|icon|flag|seal|diagram|locator|chart|signature|portrait)\b/i.test(x.title)).map(x=>{const i=x.imageinfo[0],m=i.extmetadata||{};return{u:i.thumburl,p:i.descriptionurl,c:[tx(m.Artist?.value),tx(m.LicenseShortName?.value)].filter(Boolean).join(', '),s:/railway|station|junction|terminus|platform/i.test(x.title)?1:0}}).sort((a,b)=>b.s-a.s).slice(0,want);
}
async function facts(k){
  const c=T.code[k],own=FACTS[c];if(own&&PREVIEW)return own;const key='sn-'+c,s=json(key);if(s)return s;if(PREVIEW)return null;
  let f=own?{...own}:null;const nm=S(k);
  if(!f){
    const q=await wk(`action=query&list=search&srlimit=4&srsearch=${E_(`"${c}" ${nm.replace(/ Junction| Bihar/,'')} railway station`)}`);
    for(const h of(q.query?.search||[]).filter(h=>/station|junction|terminus|terminal/i.test(h.title)).slice(0,3)){const p=await wk(`action=parse&prop=text&redirects=1&page=${E_(h.title)}`);f=readStation(p.parse?.text||'',c);if(f){f.wiki=h.title.replace(/ /g,'_');break}}
    f??={lines:[],links:[]};
    const names=[...new Set([(f.wiki||'').replace(/_/g,' ').replace(/ (junction|terminal|terminus|railway|halt|road|central|city|station)\b.*$/i,''),...f.links,nm.replace(/ (Junction|Road|Halt|City|Cantt).*$/,'')])].filter(Boolean).slice(0,6);delete f.links;
    const p=await wk(`action=query&prop=description&redirects=1&titles=${E_(names.join('|'))}`),alias=n=>{for(const l of[p.query?.normalized,p.query?.redirects])n=l?.find(x=>x.from===n)?.to??n;return n};
    const hit=names.map(n=>p.query?.pages?.find(x=>x.title===alias(n))).find(x=>x&&TOWN.test(x.description||'')&&/India|Bengal|Pradesh|Nadu/i.test(x.description+Object.keys(FOOD.state).filter(s=>x.description.includes(s))));
    if(hit){f.city=hit.title.replace(/,.*$/,'');f.st=Object.keys(FOOD.state).find(s=>hit.description.includes(s));f.cityWiki=hit.title.replace(/ /g,'_');const e=await wk(`action=query&prop=extracts&explaintext=1&titles=${E_(hit.title)}`),x=(e.query?.pages?.[0]?.extract||'').replace(/^=+.*=+$/gm,''),a=sents(x),g=a.filter(v=>FAME.test(v)).slice(0,3);f.cf=g.length?g:a.slice(0,2)}
  }
  // extras: a miss here should not lose the rest of the page
  const la=T.lat[k],lo=T.lng[k],got2=await Promise.allSettled([
    (async()=>{f.pics=f.wiki?await photos(f.wiki,5):[];if(!f.pics.length&&(f.cityWiki||f.city))f.pics=await photos(f.cityWiki||f.city,3)})(),
    (async()=>{if(la==null)return;const p=await wk(`action=query&generator=geosearch&ggscoord=${la}|${lo}&ggsradius=10000&ggslimit=50&prop=description|pageimages&piprop=thumbnail&pithumbsize=320&pilimit=50`),a=(p.query?.pages||[]).filter(x=>PLACE.test((x.description||'')+' '+x.title)&&!/station|railway|district|constituency|school|college|stadium|metro/i.test(x.title+' '+(x.description||''))).sort((a,b)=>!!b.thumbnail-!!a.thumbnail||a.index-b.index).slice(0,6).map(x=>({n:x.title,d:x.description||'',i:x.thumbnail?.source}));if(a.length>=2||!f.see)f.see=a.length?a:f.see})()]);
  if(got2.every(x=>x.status==='fulfilled'))store(key,JSON.stringify(f));return f; // keep only a full answer
}
const wurl=n=>`https://en.wikipedia.org/wiki/${E_(n.replace(/ /g,'_'))}`,ext=(u,h,c='')=>`<a ${c?`class="${c}" `:''}href="${esc(u)}" target="_blank" rel="noopener">${h}</a>`;
function lineMap(L){return`<ul class="lm">${L.map(([n,a,b],i)=>`<li style="--c:${['#a81c2e','#1f58b5','#0d7a43','#d5721a','#6a3fb5','#0b7f8c'][i%6]}"><b>${esc(n)}</b>${a||b?`<div><span>${esc(a)}</span><i class="${a?'':'nl'} ${b?'':'nr'}"></i><span>${esc(b)}</span></div>`:''}</li>`).join('')}</ul>`}
function trainsAt(k){const x=T.km[k],t=now(),out=[];for(const r of R){const w=Live.when(r,x);if(w&&w[1]>t-3)out.push({a:w[0],d:Math.max(w[1],w[0]+.5),no:r.o.no,n:r.o.name,dir:r.dir,l:r.delay})}return out.sort((a,b)=>a.a-b.a)}
function station(k){
  const c=T.code[k],b=boards[c],t=now(),nm=S(k);
  const row=x=>`<li><i class="${x.me?'mi':x.dir<0?'up':x.dir>0?'dn':'ot'}"></i><b>${esc(brief(x.n))}</b><small>${x.me?'Your train':x.dir<0?'Towards you':x.dir>0?'Same way as you':'Another line'}${x.l>4?', '+esc(dur(x.l))+' late':''}</small><em>${hm(x.a)}</em></li>`;
  const list=b=>{let v;if(b)v=b.trains.filter(x=>x.train.number!==T.no&&x.live?.type!=='cancelled').map(x=>{const a=Live.min(x.live?.expectedArrivalTime)??Live.min(x.live?.expectedDepartureTime),d=Live.min(x.live?.departedAt)??Live.min(x.live?.expectedDepartureTime)??a;return{a,d:Math.max(d,a+.5),no:x.train.number,n:x.train.name,l:x.live?.delayMinutes||0,at:x.live?.type==='at-station',dir:R.find(r=>r.o.no===x.train.number)?.dir||0}}).filter(x=>x.a!==null);else v=trainsAt(k);
    if(T.dep[k]>t-.2)v.push({a:T.arr[k],d:T.dep[k]+.2,n:T.name,me:1,l:0});v.sort((a,b)=>a.a-b.a);
    const here=v.filter(x=>x.at||x.a<=t+.5&&x.d>=t-.5),next=v.filter(x=>!here.includes(x)&&x.a>t).slice(0,25);
    return`<h3>At the station now</h3>${here.length?`<ul class="tl">${here.map(row).join('')}</ul>`:'<p class="mut">No train right now, as far as we know.</p>'}${next.length?`<h3>Coming next</h3><ul class="tl">${next.slice(0,3).map(row).join('')}</ul>${next.length>3?`<details><summary>Show ${next.length-3} more</summary><ul class="tl">${next.slice(3).map(row).join('')}</ul></details>`:''}`:''}`};
  sheet(nm,`<div id="ph"><div class="nb"><b>${esc(nm)}</b><span>${esc(c)}</span></div></div><div id="fx"><p class="mut">Looking up this station</p></div><div id="tb">${list(b)}</div>${b||sample?'':'<button class="btn alt" id="lb">Show every train due here</button><p class="mut" id="le">Uses 1 of your lookups.</p>'}<div id="cy"></div>`);
  if($('lb'))$('lb').onclick=async()=>{const q=$('lb');q.disabled=true;q.textContent='Loading';try{const x=await board(c);$('tb').innerHTML=list(x);$('le').remove();q.remove()}catch(e){$('le').textContent=e.message;q.disabled=false;q.textContent='Try again'}};
  const me=['Your line',k?S(k-1):'',k<T.st.length-1?S(k+1):''],id=$('fx'),know=u=>ext(u,`Know more about ${esc(nm)} station`,'btn know');
  facts(k).then(f=>{if(!id.isConnected)return;f??={lines:[],none:1};
    if(f.pics?.length)$('ph').innerHTML=`<div class="gal">${f.pics.map((p,i)=>`<figure><img src="${esc(p.u)}" alt="${esc(nm)}, photo ${i+1}" ${i?'loading="lazy"':''}><figcaption>${ext(p.p,'Photo: '+esc(p.c||'Wikimedia Commons'))}</figcaption></figure>`).join('')}</div>`,$('ph').querySelectorAll('img').forEach(e=>e.onerror=()=>e.parentNode.remove());
    const n=[['Opened',f.open],['Platforms',f.pf],['Tracks',f.tr]].filter(x=>x[1]);
    id.innerHTML=(n.length?`<ul class="nums">${n.map(x=>`<li><b>${esc(x[1])}</b><span>${x[0]}</span></li>`).join('')}</ul>`:'')+(f.now?`<p>Now called ${esc(f.now)}.</p>`:'');
    const ul=a=>`<ul class="fame">${a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`,F=FOOD.city[f.city]||FOOD.state[f.st]||[],eat=f.eat?.join(', ')||F[0],fr=f.fruit?.join(', ')||F[1],own=f.eat||FOOD.city[f.city]?f.city:f.st;
    const see=f.see?.length?(f.see[0].n?`<div class="gal sm">${f.see.map(x=>ext(wurl(x.n),`${x.i?`<img src="${esc(x.i)}" alt="" loading="lazy">`:'<i></i>'}<b>${esc(x.n)}</b>`)).join('')}</div>`:ul(f.see)):'';
    $('cy').innerHTML='<h3>Lines through here</h3>'+lineMap(f.lines?.length?f.lines:[me])
      +(f.sf?.length?'<h3>What the station is known for</h3>'+ul(f.sf):'')+(f.cf?.length?`<h3>What ${esc(f.city)} is known for</h3>`+ul(f.cf):'')
      +(eat?`<h3>Try the local food${own?` of ${esc(own)}`:''}</h3><p>${esc(eat)}</p>${fr?`<p><span class="mut">Fruit</span> ${esc(fr)}</p>`:''}`:'')+(see?'<h3>Places to visit nearby</h3>'+see:'')
      +(f.none?`<p class="mut">${PREVIEW?'On your own site, this page looks the station up on Wikipedia. The preview has notes for the bigger stops only.':''}</p>`:f.open?'':'<p class="mut">We couldn’t find when this station opened.</p>')
      +know(f.wiki?wurl(f.wiki):`https://en.wikipedia.org/w/index.php?search=${E_(nm+' railway station '+c)}`)+(f.wiki||f.cityWiki?'<p class="mut">Notes from Wikipedia, CC BY-SA.</p>':'');
  }).catch(()=>{if(id.isConnected){id.innerHTML='';$('cy').innerHTML='<h3>Lines through here</h3>'+lineMap([me])+'<p class="mut">Station notes didn’t load. Check your signal and open this page again.</p>'}});
}
function about(r){
  const m=mt.get(r.o.no),t=now(),w=m?Math.ceil(m.t-t):0,nm=c=>{const k=T.code.indexOf(c);return k>=0?S(k):''},e=m?.own?1:m?.sure?2:5,x=Live.pos(r,t),k=T.km.findIndex(v=>v>x);
  sheet(nice(r.o.name),kv([['Train number',r.o.no],['Now',k>0?`Near ${S(x-T.km[k-1]<T.km[k]-x?k-1:k)}`:''],['Speed',r.X&&Live.speed(r.X,t)>=3?`${Math.round(Live.speed(r.X,t))} km/h`:r.X?'Standing':''],['Last seen',r.X?(a=>a<1.5?`${Math.round(a*60)} s ago`:dur(Math.round(a))+' ago')(Math.max(0,clock()-r.X.seen)):''],['Running',r.delay>4?dur(r.delay)+' late':'On time'],[m?VERB[m.kind]:'Overtake',m?`${hm(m.t-e)} to ${hm(m.t+e)}${w>0?', in '+dur(w):''}`:r.dir<0?'':'None on the stretch checked'],['Where',m?place(m):''],['Coming from',nm(r.o.from)],['Going to',nm(r.o.to)]])
    +(r.sure?'':'<p>Only one station ahead has seen this train, so its position and direction are a best guess.</p>')+(sample?'':'<button class="btn alt" id="fol">Follow this train instead</button>'));
  if($('fol'))$('fol').onclick=()=>{D.close();load(r.o.no)};
}
