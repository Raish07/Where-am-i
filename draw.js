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
// one whole train on its own small canvas, drawn once; the page then only moves it
function trainPic(who,dir,n){
  const z=DPR(),W=48,L=LEN(n),H=L+100,nose=dir>0?L+10:90,x=W/2,e=document.createElement('canvas');e.width=W*z;e.height=H*z;e.style.cssText=`width:${W}px;height:${H}px;top:${-nose}px;left:${LANE[who]-x}px`;
  const g=e.getContext('2d');g.scale(z,z);const q=g.createLinearGradient(0,nose,0,nose+dir*80);q.addColorStop(0,dark()?'#fff0ac88':'#fff3b8cc');q.addColorStop(1,'#fff3b800');g.fillStyle=q;g.beginPath();g.moveTo(x-6,nose);g.lineTo(x-14,nose+dir*80);g.lineTo(x+14,nose+dir*80);g.lineTo(x+6,nose);g.fill();
  const car=(eng,c,k)=>{const h=(eng?EL:CL)+10;g.save();g.translate(x,c);if(dir<0)g.rotate(Math.PI);g.drawImage(topCar(who,eng,k&1),-CW/2-5,-h/2,CW+10,h);g.restore()};
  for(let i=n;i--;)car(0,nose-dir*(EL+GAP+CL/2+i*(CL+GAP)),i+1);car(1,nose-dir*EL/2,0);return e;
}
