/* ---------- colours: one per kind of train ---------- */
const box=(g,c,x,y,w,h,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
const mix=(a,b,f)=>{const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*f).toString(16).padStart(2,'0')).join('')};
const dk=(c,f)=>mix(c,'#000000',f),lt=(c,f)=>mix(c,'#ffffff',f),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const dark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches};
const PAINT={me:['#a81c2e','#e9e1d3'],opp:['#1f58b5','#d3e0ef'],same:['#d5721a','#f6ead2']}; // body, window band
const SP={},DPR=()=>Math.min(2.5,devicePixelRatio||1);
const sprite=(k,w,h,z,f)=>{if(SP[k])return SP[k];const e=document.createElement('canvas');e.width=Math.ceil(w*z);e.height=Math.ceil(h*z);const g=e.getContext('2d');g.scale(z,z);f(g);return SP[k]=e};
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
/* ---------- trains from above ---------- */
const CW=20,CL=50,EL=46,GAP=3,LEN=n=>EL+n*(CL+GAP);
const topCar=(who,eng,v)=>sprite('t'+who+eng+v,CW+10,(eng?EL:CL)+10,DPR()*1.4,g=>{
  const[c,c2]=PAINT[who],h=eng?EL:CL;g.translate(5,5);
  g.shadowColor='#000000a0';g.shadowBlur=9;g.shadowOffsetX=4;g.shadowOffsetY=2;box(g,dk(c,.35),0,0,CW,h,eng?[4,4,7,7]:2.5);g.shadowColor='transparent';
  const across=(a,m,b,x,w)=>{const q=g.createLinearGradient(x,0,x+w,0);q.addColorStop(0,a);q.addColorStop(.32,m);q.addColorStop(1,b);return q};
  g.fillStyle=across(lt(c,.18),c,dk(c,.4),0,CW);g.beginPath();g.roundRect(.4,.4,CW-.8,h-.8,eng?[4,4,7,7]:2.5);g.fill();
  if(eng){
    g.fillStyle=across('#dfe3ea','#ffffff','#a4abb8',2.6,CW-5.2);g.beginPath();g.roundRect(2.6,1.5,CW-5.2,h-6,[3,3,6,6]);g.fill();
    g.fillStyle=c;g.fillRect(2.6,h-17,CW-5.2,3);
    g.fillStyle='#141c2e';g.beginPath();g.moveTo(3.6,h-10.6);g.lineTo(CW-3.6,h-10.6);g.lineTo(CW-5,h-4.4);g.quadraticCurveTo(CW/2,h-2.8,5,h-4.4);g.fill();g.fillStyle='#7ea8d688';g.beginPath();g.moveTo(5,h-10);g.lineTo(9,h-10);g.lineTo(7.4,h-4.6);g.lineTo(6,h-4.6);g.fill();
    for(const y of[4,12.6]){box(g,'#59606e',5.6,y,8.8,7,1);for(let i=0;i<5;i++)box(g,'#2c313b',6.4,y+.9+i*1.25,7.2,.6);}
    box(g,'#c9ced8',6,21,8,4,1);g.strokeStyle='#23272f';g.lineWidth=1.1;g.lineJoin='round';g.beginPath();g.moveTo(5,26.4);g.lineTo(10,21.5);g.lineTo(15,26.4);g.moveTo(2,26.4);g.lineTo(CW-2,26.4);g.moveTo(2,28);g.lineTo(CW-2,28);g.stroke();
    for(const x of[3,CW-6])box(g,'#fff7cf',x,h-3,3,1.8,.9);
  }else{
    const r=mix(c,'#b9bfca',.62);g.fillStyle=across(dk(r,.12),lt(r,.42),dk(r,.42),2.4,CW-4.8);g.beginPath();g.roundRect(2.4,1,CW-4.8,h-2,2);g.fill();
    for(let y=3;y<h-2;y+=2){g.fillStyle='#00000024';g.fillRect(2.6,y,CW-5.2,.7);g.fillStyle='#ffffff30';g.fillRect(2.6,y+.7,CW-5.2,.4)}
    for(const y of[5,h-14]){box(g,'#00000055',5.4,y+1,10.4,9,1.3);box(g,lt(r,.5),4.8,y,10.4,8.6,1.3);for(const x of[7.5,12.5]){g.fillStyle='#4b525f';g.beginPath();g.arc(x,y+4.3,2,0,7);g.fill();g.strokeStyle='#8d95a3';g.lineWidth=.5;g.beginPath();g.moveTo(x-1.6,y+4.3);g.lineTo(x+1.6,y+4.3);g.moveTo(x,y+2.7);g.lineTo(x,y+5.9);g.stroke()}}
    for(const y of[19,24.5,30])box(g,dk(r,.4),8.6,y+(v?.8:0),2.8,1.9,.7);
    box(g,'#15181e',6,-1.8,8,2,.5);box(g,'#15181e',6,h-.2,8,2,.5);
  }
});
// nose = where the front is; flow = how far the ground has rolled past, for the shadows running down the roof
function topTrain(g,nose,dir,who,n,x,ts,flow,D){
  const car=(eng,c,k)=>{const h=(eng?EL:CL)+10,q=STILL||!flow?0:Math.sin(ts*.009+k*1.7)*.35;g.save();g.translate(x+q,c);if(dir<0)g.rotate(Math.PI);g.drawImage(topCar(who,eng,k&1),-CW/2-5,-h/2,CW+10,h);g.restore()};
  const q=g.createLinearGradient(0,nose,0,nose+dir*80);q.addColorStop(0,D?'#fff0ac88':'#fff3b8cc');q.addColorStop(1,'#fff3b800');g.fillStyle=q;g.beginPath();g.moveTo(x-6,nose);g.lineTo(x-14,nose+dir*80);g.lineTo(x+14,nose+dir*80);g.lineTo(x+6,nose);g.fill();
  for(let i=n;i--;)car(0,nose-dir*(EL+GAP+CL/2+i*(CL+GAP)),i+1);car(1,nose-dir*EL/2,0);
  // shadows of masts and trees sweeping back along the roof
  if(!D){const L=LEN(n),a=dir>0?nose-L:nose,P=118;g.save();g.beginPath();g.rect(x-CW/2,a,CW,L);g.clip();for(let y=a-((a-flow)%P+P)%P-P;y<a+L+P;y+=P){g.fillStyle='#0000003a';g.beginPath();g.moveTo(x-11,y);g.lineTo(x+11,y+7);g.lineTo(x+11,y+11);g.lineTo(x-11,y+4);g.fill();g.fillStyle='#0000001e';g.beginPath();g.ellipse(x-5,y+44,9,15,.3,0,7);g.ellipse(x+5,y+66,8,11,-.2,0,7);g.fill()}g.restore()}
}
/* ---------- trains from the side ---------- */
const SL=196,LO=168,SH=36;
const lettering=(g,flip,s,x,y)=>{g.save();g.textAlign='center';g.translate(x,y);if(flip)g.scale(-1,1);g.fillText(s,0,0);g.restore()};
const sideCoach=(who,night,v,flip)=>sprite('s'+who+night+v+flip,SL,SH+4,DPR()*1.3,g=>{
  const[c,c2]=PAINT[who],T=5,B=SH+3,rf='#a9afba',V=(a,b,...s)=>{const q=g.createLinearGradient(0,a,0,b);s.forEach(([o,k])=>q.addColorStop(o,k));return q};
  for(const x of[22,SL-60]){box(g,'#7c838f',x,2,38,5,1.5);box(g,'#959ca9',x+1,2,36,1.4,.7)}
  g.fillStyle=V(T,B,[0,lt(rf,.35)],[.1,rf],[.17,dk(rf,.35)],[.175,lt(c,.35)],[.27,c],[.72,c],[.86,dk(c,.18)],[1,dk(c,.5)]);g.beginPath();g.roundRect(.5,T,SL-1,B-T,[5,5,1,1]);g.fill();
  g.fillStyle='#00000018';for(let x=5;x<SL-4;x+=3)g.fillRect(x,T+.6,.7,4.2);
  g.fillStyle=V(12,24.5,[0,lt(c2,.5)],[.5,c2],[1,dk(c2,.14)]);g.fillRect(.5,12,SL-1,12.4);
  g.fillStyle=lt(c,.4);g.fillRect(.5,24.8,SL-1,.5);g.fillStyle=c2;g.fillRect(.5,30,SL-1,1);
  g.fillStyle='#ffffff22';g.fillRect(.5,26,SL-1,1.6);
  for(const x of[5,SL-15]){box(g,dk(c,.5),x-.8,9.8,11.6,27.6,1.2);g.fillStyle=V(10,37,[0,lt(c,.12)],[1,dk(c,.22)]);g.beginPath();g.roundRect(x,10.4,10,26.6,.8);g.fill();box(g,night?'#ffe3a0':'#1a2438',x+2.8,13,4.4,8.4,1.4);if(!night){g.fillStyle='#9fc0e455';g.fillRect(x+3.2,13.4,1.4,7.4)}box(g,'#e8edf4',x-1.8,18,.8,14,.4);box(g,'#e8edf4',x+11,18,.8,14,.4)}
  const n=11,w=(SL-52)/n;for(let i=0;i<n;i++){const x=26+i*w;box(g,'#0b101b',x-.9,13.2,w-2.2,10,2);
    g.fillStyle=night?V(14,22.4,[0,'#fff4cb'],[1,'#eeb759']):V(14,22.4,[0,'#84a5c9'],[.4,'#2a3b57'],[1,'#121a2b']);g.beginPath();g.roundRect(x,14,w-4,8.4,1.4);g.fill();
    const k=(i*7+v*5)%6;if(k<4){g.fillStyle=night?'#5d3a1fc0':'#04070ec0';g.beginPath();g.arc(x+3+k%3,18,1.5,0,7);g.fill();g.beginPath();g.ellipse(x+3+k%3,21.8,2.5,2.4,0,Math.PI,0);g.fill()}
    if(k===5){g.fillStyle='#8c9bb3aa';g.fillRect(x,14,w-4,4)}
    if(!night){g.save();g.beginPath();g.roundRect(x,14,w-4,8.4,1.4);g.clip();g.fillStyle='#ffffff2c';g.beginPath();g.moveTo(x+1,23);g.lineTo(x+5,13);g.lineTo(x+7.4,13);g.lineTo(x+3.4,23);g.fill();g.restore()}}
  g.fillStyle=c2;g.font='600 4px sans-serif';lettering(g,flip,['B2','A1','S4'][v],22,29);lettering(g,flip,'INDIAN RAILWAYS',SL/2,29);
  g.fillStyle='#00000030';g.fillRect(.5,B-1.6,SL-1,1.6);
});
const sideLoco=(who,night,flip)=>sprite('l'+who+night+flip,LO,SH+4,DPR()*1.3,g=>{
  const[c]=PAINT[who],T=6,B=SH+3,a='#eef0f4',V=(p,q,...s)=>{const r=g.createLinearGradient(0,p,0,q);s.forEach(([o,k])=>r.addColorStop(o,k));return r};
  const body=()=>{g.beginPath();g.moveTo(2,B);g.lineTo(.8,24);g.lineTo(5,10);g.quadraticCurveTo(6,T,10,T);g.lineTo(LO-13,T);g.quadraticCurveTo(LO-9,T,LO-7,10);g.lineTo(LO-1.4,24);g.quadraticCurveTo(LO-.4,27,LO-.6,30);g.lineTo(LO-1.6,B);g.closePath()};
  body();g.fillStyle=V(T,B,[0,'#ffffff'],[.14,a],[.66,dk(a,.07)],[1,dk(a,.34)]);g.fill();g.save();body();g.clip();
  g.fillStyle=V(22.5,30,[0,lt(c,.18)],[.4,c],[1,dk(c,.25)]);g.fillRect(0,22.5,LO,7);g.fillStyle=dk(c,.12);g.fillRect(0,34.4,LO,6);g.fillStyle='#0000001c';g.fillRect(0,T,LO,1.4);
  for(let i=0;i<8;i++){const x=34+i*12.4;box(g,'#8a92a0',x,10.4,10.4,9.6,1);g.fillStyle='#434a57';for(let y=0;y<6;y++)g.fillRect(x+.9,11.3+y*1.45,8.6,.75)}
  for(const x of[23,LO-31]){box(g,dk(a,.4),x-.5,9.5,8.4,26,1);g.fillStyle=V(10,35,[0,'#f7f8fa'],[1,dk(a,.2)]);g.fillRect(x,10,7.4,25);box(g,night?'#ffe3a0':'#1a2438',x+1.6,11.8,4.2,6.4,1);box(g,'#c9d0db',x-1.8,16,.8,16,.4);box(g,'#c9d0db',x+8.4,16,.8,16,.4)}
  g.fillStyle='#121a2c';g.beginPath();g.moveTo(LO-19,9.4);g.lineTo(LO-9.4,9.4);g.lineTo(LO-3.6,19.4);g.lineTo(LO-19,19.4);g.fill();g.beginPath();g.moveTo(18,9.4);g.lineTo(8,9.4);g.lineTo(4,19.4);g.lineTo(18,19.4);g.fill();
  g.fillStyle='#a9cbee70';g.beginPath();g.moveTo(LO-15,18.6);g.lineTo(LO-12,10);g.lineTo(LO-9.8,10);g.lineTo(LO-12,18.6);g.fill();
  g.fillStyle='#ffffff';g.font='700 5px sans-serif';lettering(g,flip,'INDIAN RAILWAYS',LO/2,27.8);g.restore();
  box(g,'#fffbe0',LO-5,20.6,3.4,2.8,1.3);box(g,'#ff5b4a',LO-3,31,2,1.8,.8);box(g,'#23272f',LO-1.6,33,1.6,3.6,.5);
  box(g,'#b9bfca',44,3.6,26,3,1);box(g,'#b9bfca',88,3.6,34,3,1);for(const x of[36,130]){box(g,'#7b4a34',x,2.8,1.6,3.6,.5);box(g,'#7b4a34',x+7,2.8,1.6,3.6,.5)}
});
const wheel=r=>sprite('w'+r,r*2+2,r*2+2,DPR()*1.6,g=>{g.translate(r+1,r+1);const c=(k,f)=>{g.fillStyle=f;g.beginPath();g.arc(0,0,r*k,0,7);g.fill()};c(1,'#a4abb8');c(.88,'#3b414d');c(.74,'#5b6371');c(.3,'#9aa2b0');c(.14,'#20242c');g.fillStyle='#2a2f39';for(let k=0;k<5;k++){const a=k*1.257;g.beginPath();g.arc(Math.cos(a)*r*.52,Math.sin(a)*r*.52,r*.12,0,7);g.fill()}});
function sideTrain(g,W,x,y,dir,who,s,night,n,roll){
  const b=y-7*s,G=4*s,X=i=>dir>0?x-i:x+i,total=LO*s+n*(SL*s+G),wh=wheel(4.4);
  const sh=g.createLinearGradient(0,y-2*s,0,y+7*s);sh.addColorStop(0,'#00000070');sh.addColorStop(1,'#00000000');g.fillStyle=sh;g.fillRect(Math.min(x,X(total)),y-2*s,total,9*s);
  if(night){const q=g.createLinearGradient(X(0),0,X(-230*s),0);q.addColorStop(0,'#fff0b0a0');q.addColorStop(1,'#fff0b000');g.fillStyle=q;g.beginPath();g.moveTo(X(3*s),b-15*s);g.lineTo(X(-230*s),b-42*s);g.lineTo(X(-230*s),y+7*s);g.lineTo(X(3*s),b-11*s);g.fill()}
  for(let k=0,a=0;k<=n;k++){const L=(k?SL:LO)*s,at=a;a+=L+G;const l=Math.min(X(at),X(at+L));if(l>W+20||l+L<-20)continue;
    const bob=STILL?0:(Math.sin(roll*.023+k*1.9)*.4+Math.sin(roll*.061+k)*.18)*s,R=(o,w)=>Math.min(X(at+o*s),X(at+(o+w)*s)),len=k?SL:LO;
    if(k){box(g,'#14171d',Math.min(X(at-G),X(at+1*s)),b-27*s,G+1*s,25*s);box(g,'#30353f',R(58,34),b-1*s,34*s,6*s,1.2*s);box(g,'#22262e',R(104,30),b-1*s,30*s,7*s,1.2*s);box(g,'#474e5b',R(60,12),b,12*s,3*s,.6*s)}else box(g,'#2a2f39',R(66,36),b-1*s,36*s,6.4*s,1.4*s);
    for(const c of k?[26,len-26]:[32,len-32]){const W2=k?17:25;
      for(const w of k?[-11,11]:[-17,0,17]){const cx=X(at+(c+w)*s);g.save();g.translate(cx,y-4.4*s);g.rotate(dir*roll/(4.4*s));g.drawImage(wh,-5.4*s,-5.4*s,10.8*s,10.8*s);g.restore()}
      box(g,'#1b1f27',R(c-W2,W2*2),b-.6*s,W2*2*s,3.4*s,1.4*s);box(g,'#59606d',R(c-W2+1,W2*2-2),b-.4*s,(W2*2-2)*s,.8*s,.4*s);box(g,'#6e7684',R(c-3,6),b+.6*s,6*s,4*s,1*s);for(const w of k?[-11,11]:[-17,0,17]){box(g,'#343a46',R(c+w-2.4,4.8),b+.8*s,4.8*s,3.6*s,.8*s);box(g,'#818a99',R(c+w-1,2),b+1.6*s,2*s,2*s,1*s)}}
    if(!k){const p=(o,h)=>[X(at+o*s),b-h*s];g.strokeStyle=night?'#9aa3b8':'#333945';g.lineWidth=1.3*s;g.lineJoin='round';g.beginPath();g.moveTo(...p(124,SH+1));g.lineTo(...p(136,SH+10));g.lineTo(...p(122,SH+20));g.moveTo(...p(113,SH+20));g.lineTo(...p(131,SH+20));g.moveTo(...p(48,SH+2.5));g.lineTo(...p(28,SH+2.5));g.stroke()}
    g.save();g.translate(X(at),b-(SH+3)*s+bob);g.scale(dir>0?1:-1,1);g.drawImage(k?sideCoach(who,night,k%3,dir<0):sideLoco(who,night,dir<0),-L,0,L,(SH+4)*s);g.restore()}
}
/* ---------- countryside, painted once per half hour of the day and rolled past in layers ---------- */
// hour, sky top, sky low, far hill, near hill, field
const SKY=[[0,'#0f1638','#2a3468','#1f2a55','#1a2446','#18283a'],[4.7,'#1c2456','#7a5a86','#3a3f70','#2c335c','#25354a'],[6.2,'#5b8fd0','#ffd3a8','#b5a3b8','#8a9a86','#86a860'],[8,'#4aa3e0','#cfeefa','#a3cbd8','#83b596','#8fc065'],[16.4,'#4aa3e0','#d9f0f2','#a3cbd8','#83b596','#8fc065'],[18.1,'#4a62b8','#ffb27a','#a97f98','#7c7b80','#7f9455'],[19.4,'#1c2456','#7a5a86','#3a3f70','#2c335c','#25354a'],[24,'#0f1638','#2a3468','#1f2a55','#1a2446','#18283a']];
const LW=1500;let land={};
const pal=t=>{const h=((t%1440)+1440)%1440/60;let i=0;while(SKY[i+1][0]<h)i++;const A=SKY[i],B=SKY[i+1],f=(h-A[0])/(B[0]-A[0]||1);return{h,c:k=>mix(A[k],B[k],f),n:h<5||h>19.4?1:h<6.6?(6.6-h)/1.6:h>17.8?(h-17.8)/1.6:0}};
function scenery(H,t){
  const key=Math.floor(t/30)%48+'|'+Math.round(H);if(land.key===key)return land;const p=pal(t),z=Math.min(1.5,DPR()),night=p.n>.75,N=(c,f=.8)=>mix(c,'#0d1830',p.n*f),y0=H*.52,mk=(h,f)=>{const e=document.createElement('canvas');e.width=LW*z;e.height=Math.ceil(h*z);const g=e.getContext('2d');g.scale(z,z);f(g,rnd(Math.round(h*7)+11));return e};
  const wrap=(x,r,f)=>{for(const o of[0,-LW,LW])if(x+o>-r&&x+o<LW+r)f(x+o)};
  const crown=(g,R,x,y,r,c)=>wrap(x,r*2,X=>{const n=Math.min(130,18+r*5);for(let i=0;i<n;i++){const a=R()*6.3,d=Math.sqrt(R())*r,bx=X+Math.cos(a)*d*1.15,by=y+Math.sin(a)*d*.8,l=(-(by-y)/r-(bx-X)/r*.5)*.32+(R()-.5)*.2;g.fillStyle=l>0?mix(c,'#d8ec8e',l):mix(c,'#10261c',-l*1.3);g.beginPath();g.ellipse(bx,by,r*(.12+R()*.13),r*(.09+R()*.1),a,0,7);g.fill()}});
  const tree=(g,R,x,y,r,c)=>{wrap(x,r*2,X=>{g.fillStyle=N('#4c3a2a');g.beginPath();g.moveTo(X-r*.09,y);g.lineTo(X-r*.05,y-r*1.1);g.lineTo(X+r*.05,y-r*1.1);g.lineTo(X+r*.1,y);g.fill();g.fillStyle='#00000026';g.beginPath();g.ellipse(X+r*.2,y,r*.9,r*.12,0,0,7);g.fill()});crown(g,R,x,y-r*1.25,r*.8,c)};
  const palm=(g,R,x,y,h,c)=>{const b=(R()-.5)*h*.25;wrap(x,h,X=>{g.strokeStyle=N('#6b5640');g.lineCap='round';g.lineWidth=h*.045;g.beginPath();g.moveTo(X,y);g.quadraticCurveTo(X+b*.2,y-h*.5,X+b,y-h);g.stroke();for(let k=0;k<11;k++){const a=-Math.PI/2+(k-5)*.52,l=h*.42,ex=X+b+Math.cos(a)*l,ey=y-h+Math.sin(a)*l*.5+l*.34;g.strokeStyle=mix(c,k%2?'#0f2a1c':'#bcd36a',.25);g.lineWidth=h*.012;for(let q=0;q<=14;q++){const f=q/14,mx=X+b+(ex-X-b)*f,my=y-h+(ey-y+h)*f-Math.sin(f*Math.PI)*l*.28;g.beginPath();g.moveTo(mx,my);g.lineTo(mx-Math.cos(a)*2,my+h*.085*(1-f*.6));g.stroke()}}})};
  const sky=mk(y0+6,(g,R)=>{const q=g.createLinearGradient(0,0,0,y0);q.addColorStop(0,p.c(1));q.addColorStop(1,p.c(2));g.fillStyle=q;g.fillRect(0,0,LW,y0+6);
    if(night){for(let i=0;i<150;i++){g.globalAlpha=.3+R()*.6;g.fillStyle='#fff';g.fillRect(R()*LW,R()*y0*.8,1.2,1.2)}g.globalAlpha=1}
    for(let i=0;i<9;i++){const x=R()*LW,y=y0*(.12+R()*.42),w=60+R()*90;for(let k=0;k<26;k++){const dx=(R()-.5)*w*2,r=w*.12+R()*w*.2*(1-Math.abs(dx)/w/1.2);const dy=(R()-.6)*r*.4;wrap(x+dx,60,X=>{const c=g.createRadialGradient(0,0,0,0,0,Math.max(1,r));c.addColorStop(0,night?'#8fa0c814':'#ffffff55');c.addColorStop(1,'#ffffff00');g.save();g.translate(X,y+dy);g.scale(1,.42);g.fillStyle=c;g.fillRect(-r,-r,r*2,r*2);g.restore()})}}});
  const far=mk(y0+8,(g,R)=>{for(const[k,a,w,base]of[[3,.13,5,.12],[3,.09,8,.05]]){const c=mix(p.c(k),p.c(2),.45-base);g.fillStyle=c;g.beginPath();g.moveTo(0,y0+8);for(let x=0;x<=LW;x+=6){const f=x/LW*Math.PI*2;g.lineTo(x,y0-H*base-(Math.sin(f*w)+Math.sin(f*(w*2+1)+1)*.5+Math.sin(f*(w*5+2))*.12)*H*a*.4)}g.lineTo(LW,y0+8);g.fill()}
    for(let i=0;i<240;i++)crown(g,R,R()*LW,y0-1-R()*4,4+R()*6,mix(N('#5d8a57',.75),p.c(2),.36))});
  const mid=mk(H*.34,(g,R)=>{const h=H*.34,q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,mix(p.c(5),p.c(2),.28));q.addColorStop(.35,p.c(5));q.addColorStop(1,dk(p.c(5),.16));g.fillStyle=q;g.fillRect(0,0,LW,h);
    for(let i=0;i<10;i++){const y=h*(.02+i*i*.0075),c=['#c7b450','#7fae48','#a7c05a','#8d9b4a'][i%4],x=R()*LW,w=160+R()*320;wrap(x,w,X=>{g.fillStyle=N(c)+'66';g.beginPath();g.ellipse(X,y+3,w/2,2+i*.9,0,0,7);g.fill()})}
    for(let i=0;i<5200;i++){const y=Math.pow(R(),.8)*h,l=1+y/h*5;g.strokeStyle=N(['#5f8f35','#8fb552','#b3c765','#48752c'][i&3])+'77';g.lineWidth=.6+y/h*.6;const x=R()*LW;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*2,y-l);g.stroke()}});
  const trees=mk(y0+H*.14,(g,R)=>{const y=y0+H*.02;for(let i=0;i<17;i++){const x=i*LW/17+R()*50,r=H*(.07+R()*.075),yy=y+R()*H*.05,c=N(['#3f7a3a','#4e8a3c','#2f6b3f','#6c9440'][i%4]);if(i%5===2)palm(g,R,x,yy,r*2.9,N('#4f8a3d'));else if(i%7===4){const w=r*1.9;wrap(x,w,X=>{box(g,N('#c98f63'),X,yy-r*.75,w,r*.75);g.fillStyle=N('#8d4a35');g.beginPath();g.moveTo(X-4,yy-r*.7);g.lineTo(X+w*.16,yy-r*1.15);g.lineTo(X+w*.86,yy-r*1.15);g.lineTo(X+w+4,yy-r*.7);g.fill();box(g,night?'#ffd98a':N('#3c2a20'),X+w*.16,yy-r*.5,r*.3,r*.5);box(g,night?'#ffd98a':N('#3c2a20'),X+w*.58,yy-r*.52,r*.34,r*.24)});tree(g,R,x+w+r*.4,yy+1,r*.8,c)}else{tree(g,R,x,yy,r,c);if(i%3===0)crown(g,R,x+r*1.1,yy-2,r*.28,c)}}});
  const s=scl(H),bed=mk(H*.48,(g,R)=>{const top=H*.52;for(const f of TY){const y=H*f-top,k=1+(f-.66)*.5;const a=g.createLinearGradient(0,y-3,0,y+15*s*k);a.addColorStop(0,N('#a69a8c'));a.addColorStop(1,N('#80766b'));g.fillStyle=a;g.beginPath();g.rect(0,y-1,LW,14*s*k);g.fill();
      for(let i=0;i<2600;i++){g.fillStyle=N(['#c9bfb1','#6d645a','#948a7e','#ddd5c8'][i&3])+'cc';g.fillRect(R()*LW,y-1+R()*14*s*k,1+R()*1.6,.8+R()*1.1)}
      const d=LW/Math.round(LW/(13.5*s*k));for(let x=0;x<LW;x+=d){box(g,N('#5f574e'),x+1,y+4.4*s*k,8*s*k,1.5*s*k);box(g,N('#c4beb4'),x,y+1.4*s*k,8*s*k,3.2*s*k,.6)}
      box(g,N('#3e352f'),0,y+.6*s*k,LW,1.6*s*k);box(g,N('#8a7160'),0,y-.6*s*k,LW,1.4*s*k);box(g,mix('#e6ebf2','#8a96b2',p.n),0,y-1.3*s*k,LW,.9*s*k)}});
  const tuft=mk(H*.1,(g,R)=>{for(let i=0;i<900;i++){const x=R()*LW,h=H*(.02+R()*.07);wrap(x,8,X=>{g.strokeStyle=N(['#4b7a2c','#6f9c3f','#35601f'][i%3]);g.lineWidth=1.3;g.beginPath();g.moveTo(X,H*.1);g.quadraticCurveTo(X-1,H*.1-h*.6,X-5-R()*4,H*.1-h);g.stroke()})}});
  return land={key,H,y0,sky,far,mid,trees,bed,tuft,p,night};
}
const TY=[.665,.8,.94],scl=H=>clamp(H/205,.85,1.3); // the three tracks: oncoming, mine, overtaking
function world(g,W,H,t,o){
  const L=scenery(H,t),{y0,p}=L,lay=(e,v,y,h)=>{const w=Math.max(LW,1),x=-(((o*v)%w)+w)%w;g.drawImage(e,x,y,w,h);if(x+w<W)g.drawImage(e,x+w,y,w,h);if(x+2*w<W)g.drawImage(e,x+2*w,y,w,h)};
  lay(L.sky,.01,0,y0+6);
  if(L.night){g.fillStyle='#fff6d8';g.shadowColor='#fff6d8';g.shadowBlur=24;g.beginPath();g.arc(W*.8,y0*.36,13,0,7);g.fill();g.shadowBlur=0}
  else{const d=clamp((p.h-5.5)/13.4,0,1),x=W*(.12+.76*d),y=y0*(.92-Math.sin(d*Math.PI)*.62),q=g.createRadialGradient(x,y,4,x,y,80);q.addColorStop(0,'#fffbe6');q.addColorStop(.14,'#fff4c8dd');q.addColorStop(.3,'#ffedb544');q.addColorStop(1,'#ffedb500');g.fillStyle=q;g.fillRect(0,0,W,y0+6)}
  lay(L.far,.05,0,y0+8);lay(L.mid,.3,y0,H*.34);g.fillStyle=dk(p.c(5),.16);g.fillRect(0,y0+H*.33,W,H);lay(L.trees,.34,0,y0+H*.14);
  // masts and wire
  const s=scl(H),y=H*TY[0],m=L.night?'#6f7a94':'#69717f',P=250*s;g.strokeStyle=m;g.lineWidth=.9;g.beginPath();g.moveTo(0,y-62*s);g.lineTo(W,y-62*s);g.stroke();
  for(let x=P-((o*.97)%P)-P;x<W+P;x+=P){g.lineWidth=.8;g.beginPath();g.moveTo(x-P,y-74*s);g.quadraticCurveTo(x-P/2,y-64*s,x,y-74*s);g.stroke();box(g,m,x-1.8*s,y-84*s,3.6*s,86*s);box(g,'#ffffff40',x-1.8*s,y-84*s,1*s,86*s);g.lineWidth=2*s;g.beginPath();g.moveTo(x,y-78*s);g.lineTo(x-26*s,y-74*s);g.moveTo(x,y-62*s);g.lineTo(x-26*s,y-74*s);g.stroke();box(g,'#7b4a34',x-7*s,y-78*s,5*s,2.4*s,1)}
  lay(L.bed,1,H*.52,H*.48);
  return{L,s,front:()=>lay(L.tuft,1.35,H*.92,H*.1)};
}
