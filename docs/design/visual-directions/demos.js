// The twelve proposals: each has a build(box, controls) that draws a live demo. Everything ticks at 12 frames a second, like the game.
const scenes=new Set(),B4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16);
const seen=new IntersectionObserver(es=>es.forEach(e=>{e.target._on=e.isIntersecting}),{rootMargin:'80px'});
let tick=0;setInterval(()=>{tick++;for(const s of scenes)if(s.c._on&&(!RM||s.dirty)){s.dirty=false;s.draw(s.g,tick)}},1000/12);
function canvas(box,w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;c.setAttribute('aria-hidden','true');box.append(c);const s={c,g:c.getContext('2d',{willReadFrequently:true}),draw,dirty:true};s.g.imageSmoothingEnabled=false;scenes.add(s);seen.observe(c);return s}
const img=(box,src,css='')=>{const i=new Image();i.src='img/'+src;i.alt='';i.className='fill';i.style.cssText=css;box.append(i);return i};
const btn=(ctl,t,f)=>{const b=document.createElement('button');b.className='go';b.textContent=t;b.onclick=()=>f(b);ctl.append(b);return b};
const once=(f)=>{let busy=false;return async b=>{if(busy)return;busy=true;b.disabled=true;try{await f()}finally{busy=false;b.disabled=false}}};
function seg(ctl,names,f,at=0){const d=document.createElement('div');d.className='seg';d.innerHTML=names.map((n,i)=>`<button aria-pressed="${i===at}">${n}</button>`).join('');$$('button',d).forEach((b,i)=>b.onclick=()=>{$$('button',d).forEach(x=>x.setAttribute('aria-pressed',x===b));f(i)});ctl.append(d);return d}
const point=(box,f)=>{const g=e=>{const r=box.getBoundingClientRect();f((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)};box.addEventListener('pointermove',g);box.addEventListener('pointerdown',g)};
const put=(g,code,x,y)=>g.drawImage(SHEET,spriteX(code[0],+code[1]),0,28,30,Math.round(x),Math.round(y),28,30);
const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const rnd=(i,k=1)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
const lantern=(g,x,y,lit=true)=>{R(g,'#8a7a5a',x,y-8,1,8);R(g,'#e8b04a',x-3,y,7,2);R(g,lit?'#c8402a':'#4d1a1c',x-6,y+2,13,11);R(g,lit?'#ff8a52':'#702a24',x-4,y+2,9,11);if(lit)R(g,'#ffe0a0',x-2,y+4,5,7);R(g,'#e8b04a',x-3,y+13,7,2);R(g,'#c8402a',x,y+15,1,4)};

const PROPS=[
{id:'lamp',t:'Lanterns that really light things',s:'Medium',
 why:'The game talks about lantern light, but nothing on screen is lit. Here the light falls off in dithered steps, so tiles near a lantern go warm and the corners fall into indigo.',
 use:'Try it on the Loom first: one lamp overhead that brightens when a line scores.',hint:'Move your pointer to carry the lantern.',
 build(box){let lx=190,ly=50,held=0;const base=document.createElement('canvas');base.width=320;base.height=180;const b=base.getContext('2d');
  point(box,(x,y)=>{lx=x*320;ly=y*180;held=30;s.dirty=true});
  const s=canvas(box,320,180,(g,t)=>{if(held>0)held--;else if(!RM){lx=160+Math.sin(t/22)*90;ly=52+Math.cos(t/15)*12}
   R(b,'#4a2a22',0,0,320,180);for(let y=0;y<180;y+=20)R(b,'#38201c',0,y,320,2);for(let i=0;i<26;i++)R(b,'#5a362a',rnd(i)*300,rnd(i,2)*178,12+rnd(i,3)*20,1);
   R(b,'#a3301f',100,20,120,132);R(b,'#1f1733',106,26,108,120);BOARD.forEach((c,i)=>put(b,c,112+(i%3)*34,33+Math.floor(i/3)*37));HAND.slice(0,2).forEach((c,i)=>put(b,c,26,46+i*42));HAND.slice(2,4).forEach((c,i)=>put(b,c,266,46+i*42));
   const d=b.getImageData(0,0,320,180),p=d.data,fl=RM?1:1+Math.sin(t*1.7)*.02;
   for(let y=0;y<180;y++)for(let x=0;x<320;x++){const dx=x-lx,dy=(y-ly)*1.15,v=Math.max(0,1.12-Math.sqrt(dx*dx+dy*dy)/(150*fl)),q=Math.min(5,Math.floor(v*5+B4[(y&3)*4+(x&3)]))/5,i=(y*320+x)*4;p[i]=p[i]*(.24+q*.92);p[i+1]=p[i+1]*(.22+q*.74);p[i+2]=p[i+2]*(.46+q*.34)}
   g.putImageData(d,0,0);lantern(g,Math.round(lx),Math.round(ly)-8)})}},
{id:'night',t:'The night gets later as you play',s:'Small',
 why:'Dusk, Midnight and the Collector look almost the same today. One grade over each round gives them their own hour: copper at Dusk, cold blue at Midnight, red when the Collector comes.',
 use:'It tells you where you are in the night without reading the round card.',hint:'Drag through one night.',
 build(box,ctl){img(box,'bg-light.webp','image-rendering:auto');const mk=c=>{const d=document.createElement('div');d.style.cssText='position:absolute;inset:0;background:'+c;box.append(d);return d};
  const dusk=mk('linear-gradient(#e0703499,#f0a04a77 60%,#7a2a3a88)'),midn=mk('linear-gradient(#050b2ee0,#0a1a4acc 60%,#050818e6)'),col=mk('linear-gradient(#4a0410cc,#9a1c14aa 55%,#1c0408e0)');let v=0;
  const s=canvas(box,320,180,(g,t)=>{g.clearRect(0,0,320,180);R(g,'#8a7a5a',70,22,180,1);[0,1,2].forEach(i=>{const on=i===Math.min(2,Math.round(v*2));lantern(g,100+i*60,30+(on&&!RM?[0,0,1,1][(t>>2)&3]:0),on)});
   const m=1-Math.abs(v-.5)*2;if(m>.1){g.fillStyle='#e8ecff';for(let y=-13;y<=13;y++){const w=Math.floor(Math.sqrt(169-y*y));g.fillRect(284-w,Math.round(66-m*28)+y,w*2,1)}}
   ['m5','c8','k3','c4','m9'].forEach((c,i)=>put(g,c,82+i*34,142))});
  const l=document.createElement('label');l.innerHTML='<span>Dusk</span><input type="range" id="hour" min="0" max="100" value="0">';ctl.append(l);const set=()=>{v=$('input',l).value/100;dusk.style.opacity=Math.max(0,1-v*2.2);midn.style.opacity=Math.max(0,1-Math.abs(v-.5)*2.4);col.style.opacity=Math.max(0,v*2.2-1.2);$('span',l).textContent=['Dusk','Midnight','The Collector'][Math.round(v*2)];s.dirty=true};$('input',l).oninput=set;set()}},
{id:'weather',t:'Weather that changes each Night',s:'Medium',
 why:'A run lasts eight Nights, and the backdrop only deepens. Weather gives each Night something to remember: “I died in the snow on Night 7.”',
 use:'It stays behind the panels, at the edges, and stops with Reduced motion.',hint:'Pick a Night.',
 build(box,ctl){img(box,'bg-light.webp','image-rendering:auto');const W=['Fireflies','Drizzle','Petals','Wish lanterns','Fog','Hard rain','Snow','Ash'];let n=0;
  const veil=document.createElement('div');veil.style.cssText='position:absolute;inset:0';box.append(veil);const V=['#1208281a','#0a123a66','#2a0a2a33','#05062455','#6a5a9a40','#040a2a99','#2a3a6a55','#4a0a0888'];
  const s=canvas(box,336,192,(g,t)=>{g.clearRect(0,0,336,192);const N=[34,70,46,16,14,170,120,90][n];for(let i=0;i<N;i++){const a=rnd(i,n+1),b=rnd(i,n+9),z=1+(i%3);
   if(n===0){const x=a*336+Math.sin(t/9+i)*9,y=70+b*110+Math.cos(t/11+i*2)*6;if((t+i*7)%24<14){R(g,'#d8f07a44',x-1,y-1,4,4);R(g,'#f4ffb0',x,y,2,2)}}
   else if(n===1||n===5){const sp=n===1?6:11,x=(a*400+t*(n===1?-1:-4)*1)%380,y=(b*192+t*sp)%200;R(g,n===1?'#9ab0e055':'#b8c8f088',(x+380)%380-20,y,1,n===1?5:10);if(n===5&&i%5===0&&(t+i)%4===0)R(g,'#d8e4ff99',a*336,158+b*30,3,1)}
   else if(n===2){R(g,i%2?'#ff9ab0':'#ffd0d8',(a*360+t*z*.7+Math.sin(t/8+i)*8)%350-6,(b*192+t*z*.6)%196,(t+i)%8<4?3:2,2)}
   else if(n===3){const x=a*336+Math.sin(t/20+i)*6,y=200-((b*220+t*(.4+a*.5))%220),q=4+(i%3)*2;R(g,'#ff9a4a33',x-3,y-3,q+6,q+8);R(g,'#ffb050',x,y,q,q+2);R(g,'#ffe6a0',x+1,y+q-2,q-2,3)}
   else if(n===4){const x=(a*460+t*(.3+b*.5))%460-110,y=100+b*80;for(let k=0;k<4;k++)R(g,'#b8a8d816',x+k*10,y+k*5,110-k*20,16-k*3)}
   else if(n===6){R(g,z===3?'#ffffff':'#c8d4f4',(a*350+Math.sin(t/12+i)*7+t*.3)%344,(b*192+t*z*.7)%196,z>1?2:1,z>1?2:1)}
   else R(g,(t+i*3)%9<4?'#ff7a3a':'#8a7a80',(a*350+Math.sin(t/7+i)*5)%340,196-(b*196+t*z*.8)%196,z>2?2:1,z>2?2:1)}
   if(n===6)R(g,'#dfe8ff55',0,176,336,16)});
  seg(ctl,W.map((w,i)=>`${i+1}. ${w}`),i=>{n=i;veil.style.background=V[i];s.dirty=true});veil.style.background=V[0]}},
{id:'loom',t:'Make the Loom look like a loom',s:'Medium',
 why:'The Loom is the heart of the game, and it is drawn as a red picture frame around nine empty boxes. A timber loom strung with warp threads explains the name, and it can weave something: each Tally adds a band of cloth.',
 use:'When the debt is paid, the finished cloth is cut and drops off the beam. It builds on the keepsake cloth you already ship.',hint:'Weave three Tallies to pay the debt.',
 build(box,ctl){const now=img(box,'today-round.webp','object-fit:none;object-position:50% 36%;image-rendering:auto;z-index:2');now.hidden=true;let rows=0,want=0,fall=-1,pl=0,line=0;const cols=['#3b63c4','#e8b04a','#d23a26','#4cc7a0'];
  const s=canvas(box,320,180,(g,t)=>{R(g,'#140f26',0,0,320,180);for(let i=0;i<40;i++)R(g,'#2a2146',rnd(i)*320,rnd(i,4)*180,1,1);
   if(rows<want)rows++;if(pl>0)pl--;
   for(let i=0;i<31;i++){const x=100+i*4,am=pl?Math.sin(t*2.6+i)*pl/9:0;R(g,i%2?'#cbb98f':'#8f7d5c',x+am,18,1,138)}
   const y0=150;if(fall<0)for(let y=0;y<rows;y++){const c=cols[Math.floor(y/9)%4];for(let x=0;x<124;x+=2)R(g,((x>>1)+y)%4<2?c:'#efe0bc',98+x,y0-y,2,1)}
   BOARD.forEach((c,i)=>{const h=line===Math.floor(i/3)&&pl>5?-2:0;put(g,c,111+(i%3)*35,26+Math.floor(i/3)*34+h)});
   [[82,8,12,164],[226,8,12,164]].forEach(([x,y,w,h])=>{R(g,'#120a0c',x-1,y-1,w+2,h+2);R(g,'#7a4526',x,y,w,h);R(g,'#b0713c',x,y,3,h);R(g,'#4a2718',x+w-3,y,3,h);for(let k=0;k<7;k++)R(g,'#5c3220',x+4,y+10+k*22,3,9)});
   [[72,10,176,12],[72,148,176,13]].forEach(([x,y,w,h])=>{R(g,'#120a0c',x-1,y-1,w+2,h+2);R(g,'#8a5230',x,y,w,h);R(g,'#c4824a',x,y,w,3);R(g,'#4a2718',x,y+h-3,w,3);R(g,'#e8b04a',x+3,y+4,5,5);R(g,'#e8b04a',x+w-8,y+4,5,5)});
   for(let i=0;i<30;i++)R(g,cols[(i>>2)%4],101+i*4,11,3,9);
   if(fall>=0){fall+=1;const dy=fall*fall*.9;for(let y=0;y<27;y++){const c=cols[Math.floor(y/9)%4];for(let x=0;x<124;x+=2)R(g,((x>>1)+y)%4<2?c:'#efe0bc',98+x+Math.sin(fall/2+y/5)*3,y0-y+dy,2,1)}for(let i=0;i<18;i++)R(g,'#ffd98a',110+rnd(i,fall>>1)*110,110+rnd(i,3)*40-fall*2,2,2);if(dy>70){fall=-1;rows=want=0}}
   lantern(g,40,24+[0,0,1,1][(t>>2)&3]);lantern(g,280,24+[1,0,0,1][(t>>2)&3])});
  seg(ctl,['Today','Proposed'],i=>{now.hidden=i===1;b.disabled=i===0},1);
  const b=btn(ctl,'Weave a Tally',once(async()=>{for(let k=0;k<3;k++){line=k;pl=9;s.dirty=true;await wait(RM?20:330)}want+=9;if(RM)rows=want;s.dirty=true;await wait(RM?50:850);if(want>=27){if(RM){rows=want=0}else{fall=0;await wait(1000)}s.dirty=true}}))}},
{id:'thread',t:'A better scoring line',s:'Small',pick:['Shuttle','Plucked string','Two-colour cord'],
 why:'A scoring line is still a soft glowing stroke, one of the last effects left from the old look. Three woven replacements, each in hard pixels.',
 use:'My choice is the shuttle: it has a direction, so your eye follows the line, and it is what a loom does.',hint:'Choose one. It scores on a loop.',
 build(box,ctl){let k=0;const L=[[0,2],[3,5],[6,8],[0,6],[2,4,6],[0,8]];const s=canvas(box,256,144,(g,t)=>{R(g,'#120e24',0,0,256,144);for(let i=0;i<36;i++)R(g,'#2a2247',56+i*4,0,1,144);
   const l=L[Math.floor(t/22)%L.length],f=RM?.8:(t%22)/12,c=i=>[93+(i%3)*36+0,24+Math.floor(i/3)*42+6],a=c(l[0]),b=c(l[l.length-1]),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,E=26,A=[a[0]-ux*E,a[1]-uy*E],D=len+2*E,u=Math.min(1,f);
   BOARD.forEach((q,i)=>{const on=(l[0]+l[l.length-1])/2===i||i===l[0]||i===l[l.length-1],[x,y]=c(i),at=((x-A[0])*ux+(y-A[1])*uy)/D;put(g,q,x-14,y-15-(on&&Math.abs(u-at)<.13&&f<1?3:0))});
   for(const pass of[0,1])for(let p=0;p<D*u;p++){const x=A[0]+ux*p,y=A[1]+uy*p;
    if(k===0){const under=Math.floor((p+4)/12)%3===2;if(!under){if(!pass)R(g,'#3a2306',x-2,y-2,5,5);else{R(g,'#c98a1c',x-1,y-1,3,3);R(g,'#ffd98a',x-1,y-1,2,2)}}}
    else if(k===1){const w=f>1?Math.sin(p/D*Math.PI)*Math.sin(t*2.7)*Math.max(0,1.8-f)*9:0;if(!pass)R(g,'#3a2306',x-uy*w-1,y+ux*w-1,4,4);else R(g,'#fff0b8',x-uy*w,y+ux*w,2,2)}
    else{const w=Math.sin(p/5)*3;if(!pass){for(const z of[w,-w])R(g,'#120e24',x-uy*z-1,y+ux*z-1,4,4);continue}R(g,Math.cos(p/5)>0?'#4cc7a0':'#c98cf2',x-uy*w,y+ux*w,2,2);R(g,Math.cos(p/5)>0?'#c98cf2':'#4cc7a0',x+uy*w,y-ux*w,2,2)}}
   if(k===0&&f<1){const x=A[0]+ux*D*u,y=A[1]+uy*D*u;for(let i=-11;i<=11;i++){const h=Math.round(5*Math.sqrt(1-(i/12)**2));for(let j=-h;j<=h;j++)R(g,Math.abs(j)===h?'#1a0c08':j<0?'#b0713c':'#7a4526',x+ux*i-uy*j,y+uy*i+ux*j,1.6,1.6)}R(g,'#ffd98a',x-3,y-2,6,4)}});
  seg(ctl,this.pick,i=>{k=i;s.dirty=true;setPick('thread',i)},getPick('thread'));k=getPick('thread');s.onpick=i=>{k=i}}},
{id:'pegs',t:'Hang the trinkets up',s:'Small',
 why:'Early in a run the top bar is ten empty boxes. A wooden rail with pegs looks right when it is empty, and trinkets that hang can swing. A firing trinket then moves in its own place.',
 use:'The rarity ledge becomes the colour of the cord.',hint:'Brush across them, or ring one.',
 build(box,ctl){box.style.background='linear-gradient(#1c1638,#0e0c1d)';const s=canvas(box,320,180,(g)=>{g.clearRect(0,0,320,180);R(g,'#120a0c',14,33,292,18);R(g,'#7a4526',15,34,290,16);R(g,'#b0713c',15,34,290,3);R(g,'#4a2718',15,47,290,3);for(let i=0;i<5;i++){const x=47+i*56;R(g,'#120a0c',x-4,41,9,13);R(g,'#e8b04a',x-3,42,7,11);R(g,'#ffe0a0',x-3,42,3,4)}});
  const P=['#8d9bb5','#47b89c','#e8b04a'].map((c,i)=>{const d=document.createElement('div');d.style.cssText=`position:absolute;left:${(47+i*56)/3.2}%;top:28%;width:19%;margin-left:-9.5%;transform-origin:50% 0`;d.innerHTML=`<div style="width:4px;height:clamp(20px,4vw,44px);margin:auto;background:${c}"></div><img alt="" src="img/t${i}-light.webp" style="width:100%;image-rendering:pixelated;margin-top:-12%">`;box.append(d);return{d,a:0,v:0,n:0}});
  let px=null;point(box,x=>{const v=px===null?0:x-px;px=x;P.forEach((p,i)=>{if(Math.abs(x-(47+i*56)/320)<.09)p.v+=Math.max(-7,Math.min(7,v*-420))})});box.addEventListener('pointerleave',()=>px=null);
  const base=s.draw;s.draw=(g,t)=>{base(g);P.forEach((p,i)=>{if(!RM)p.v+=Math.sin(t/14+i*2)*.12;p.v+=-p.a*.32;p.v*=.88;p.a+=p.v;p.d.style.transform=`rotate(${Math.round(p.a)}deg)`})};
  let n=0;btn(ctl,'Ring the next trinket',()=>{P[n].v=17;n=(n+1)%3})}},
{id:'calm',t:'Fewer boxes, bigger tiles',s:'Large',full:1,
 why:'I count more than a dozen outlined boxes around the Loom, all the same weight and colour, and the board you play on takes about a sixth of the screen. Here the side panels have no inner boxes and the Loom’s tiles grow by a third.',
 use:'Tiles are drawn at 3 screen pixels per art pixel today. This is 4, so they stay perfectly crisp.',hint:'Compare the real screen with the mock-up.',
 build(box,ctl){const show=i=>mock(box,i?'quiet':'today');show(1);seg(ctl,['Today','Proposed'],show,1)}},
{id:'gems',t:'Special tiles that catch the light',s:'Medium',
 why:'Gilded, Glass, Ember, Lucky, Iron and Inked tiles are colour swaps with a small mark. Each could answer light the way its material would: gold sweeps, glass throws a glint, embers breathe, wet ink shines.',
 use:'They react to the pointer, and to the lantern when a line scores.',hint:'Move your pointer from side to side.',
 build(box){let lx=.2,held=0;point(box,x=>{lx=x;held=24;s.dirty=true});const s=canvas(box,224,126,(g,t)=>{if(held>0)held--;else if(!RM)lx=.5+Math.sin(t/16)*.6;R(g,'#1c1430',0,0,224,126);for(let y=0;y<126;y+=9)R(g,'#241a3c',0,y,224,1);
   const gx=lx*224;for(let i=0;i<9;i++)R(g,'#ffb25a0c',gx-60+i*6,0,120-i*12,126);
   EN.forEach((e,i)=>{const X=26+(i%3)*72,Y=16+Math.floor(i/3)*56;R(g,'#0a0716',X+(X+14-gx)*.05,Y+4,28,29);g.drawImage(SHEET,enhX(e),0,28,30,X,Y,28,30);const o=Math.round((gx-X)*.55);
    const inT=(x,y)=>x>1&&x<26&&y>1&&y<24;
    if(e==='gilded')for(let y=2;y<24;y++)for(let k=0;k<5;k++){const x=o+12-y/2+k;if(inT(x,y)&&B4[(y&3)*4+(k&3)]>.2)R(g,k===2?'#ffffff':'#fff3c4',X+x,Y+y,1,1)}
    if(e==='glass'){for(let y=2;y<24;y++)for(const k of[0,1,5]){const x=26-o*.6-y*.7+k;if(inT(x,y))R(g,'#ffffffcc',X+x,Y+y,1,1)}for(let k=0;k<16;k++)R(g,['#ff9a9a66','#ffe08a66','#9affc866','#9ac8ff66'][k>>2],X+6+k+(X-gx)*.12,Y+32+(k%2),1,3)}
    if(e==='ember')for(let k=0;k<20;k++){const q=(t+k*5)%26;R(g,q<9?'#ffd98a':q<17?'#ff7a3a':'#7a2a1a',X+2+rnd(k)*24+Math.sin(q/3),Y+24-q*(.6+rnd(k,2)*.9),q<9?2:1,1)}
    if(e==='lucky'){const w=Math.sin(t/4)>0?1:0;R(g,'#9fe0a8',X+18+w,Y+17,2,2);R(g,'#dfffd8',X+22-w,Y+21,2,1);if(Math.abs(o-14)<7){R(g,'#fff',X+21,Y+14,1,5);R(g,'#fff',X+19,Y+16,5,1)}}
    if(e==='iron'){for(let y=2;y<24;y++){const x=o<14?1:25;R(g,'#ffffff',X+x,Y+y,1,1)}for(let k=0;k<3;k++)for(let x=3;x<25;x++)if((x+k)%3)R(g,'#f4f6fa88',X+x,Y+Math.max(3,Math.min(21,10+Math.round((o-14)*.4)+k*3)),1,1)}
    if(e==='inked'){R(g,'#7a86c8',X+17+Math.max(0,Math.min(6,o*.3)),Y+23,3,1);R(g,'#ffffff',X+18+Math.max(0,Math.min(6,o*.3)),Y+23,1,1);const q=t%30;if(q<14)R(g,'#1d1a2d',X+20,Y+27+q*.8,2,3)}})})}},
{id:'street',t:'Put the stall in a street',s:'Medium',full:1,
 why:'Wilbur’s stall floats on a teal and purple swirl that belongs to another game. A lit street behind it makes it a night market, and other customers can wander past in front.',
 use:'The street only shows at the edges, so almost nothing you read sits on top of it. That was the trouble with the painted menu.',hint:'Compare the real screen with the proposal. The hats move.',
 build(box,ctl){box.innerHTML='<div class="scr" id="mk"></div>';const m=$('.scr',box),cut=(x,y,w,h)=>`<div style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:url(img/today-market.webp) -${x}px -${y}px/1440px 900px"></div>`;
  m.innerHTML=`<img class="bg" alt="" src="img/bg-light.webp"><div style="inset:0;background:radial-gradient(circle at 646px 470px,#ffb25a33,transparent 620px)"></div>${cut(14,10,326,64)}${cut(1200,20,228,48)}<div style="left:126px;top:92px;font-size:38px;font-weight:800;text-shadow:0 3px 0 #0a0616">The Night Market</div><div style="left:128px;top:146px;color:#f4ecff;background:#170f2b;padding:2px 10px 4px;margin-left:-10px">Click anything for details. Everything has a price.</div>${cut(126,188,192,289)}${cut(328,186,634,630)}${cut(960,86,246,96)}${cut(1212,116,104,66)}${cut(969,186,347,630)}<div id="hats" style="inset:0"></div><img class="bg" alt="Today's market screen, a real screenshot" src="img/today-market.webp" id="mkNow" hidden>`;fit(box);fitter.observe(box);
  const h=$('#hats',m);const s=canvas(h,360,225,(g,t)=>{g.clearRect(0,0,360,225);for(let i=0;i<4;i++){const sp=[.8,-.6,1.1,-.9][i],x=((i*130+t*sp)%460+460)%460-50,y=207+[0,5,2,7][i]+((t>>2)+i)%2,c=['#2b1846','#3a2050','#24143c','#43264e'][i];
   for(let k=0;k<9;k++)R(g,c,x-2-k*1.7,y-9+k,4+k*3.4,1);R(g,c,x-6,y,12,7);R(g,c,x-14,y+6,28,30);R(g,'#ffb25a',x-2-(sp>0?8:-8),y-2,5,1);if(i%2===0){R(g,c,x+17,y-14,1,30);lantern(g,Math.round(x+18),y-12)}}});s.c.style.cssText='left:0;top:0;width:1440px;height:900px';
  seg(ctl,['Today','Proposed'],i=>{$('#mkNow',m).hidden=i===1},1)}},
{id:'shadow',t:'Collectors arrive as shadow puppets',s:'Medium',
 why:'You see a huge shape behind the paper before you know who it is. Then the lamp swings round, and the portrait you already have steps out in colour. It uses the current art, so all 31 Collectors get it for free.',
 use:'It would replace the opening beat of the current entrances and keep the name, rule and debt that follow.',hint:'Send in the Ox.',
 build(box,ctl){box.style.background='#0a0503';box.innerHTML=`<div data-s style="position:absolute;inset:0;background:radial-gradient(circle at 50% 62%,#ffe2a0,#f09a3c 38%,#8a3a10 75%,#2a0f05)"></div><div data-r style="position:absolute;inset:0;opacity:0;background:linear-gradient(#14203c,#0a1020)"></div><div data-p style="position:absolute;inset:0;filter:brightness(0);transform-origin:50% 100%"><i style="position:absolute;left:calc(50% - 5px);width:10px;top:70%;bottom:-10%;background:#5c3220"></i><img alt="The Ox" src="img/ox.webp" style="position:absolute;left:50%;top:12%;height:76%;transform:translateX(-50%);image-rendering:pixelated"></div>
   ${['left','right'].map(d=>`<div style="position:absolute;top:0;bottom:0;${d}:0;width:15%;background:#0a0503;clip-path:polygon(${d==='left'?'0 0,100% 0,72% 14%,100% 28%,72% 42%,100% 56%,72% 70%,100% 84%,72% 100%,0 100%':'100% 0,0 0,28% 14%,0 28%,28% 42%,0 56%,28% 70%,0 84%,28% 100%,100% 100%'})"></div>`).join('')}<div style="position:absolute;inset:0 0 auto;height:9%;background:#0a0503"></div>
   <div data-n style="position:absolute;left:0;right:0;bottom:7%;text-align:center;opacity:0"><b style="display:inline-block;background:#0a0503;color:#ffd98a;font-size:clamp(22px,3vw,38px);padding:4px 20px">The Ox</b></div>`;
  const q=k=>$(`[data-${k}]`,box),p=q('p');seen.observe(box);const play=async()=>{p.style.filter='brightness(0)';$('i',p).hidden=false;q('r').style.opacity=0;q('n').style.opacity=0;if(!RM){const a=[];for(let i=0;i<=14;i++)a.push({transform:`translate(${Math.round(26-i*1.86)}%,${Math.abs(i%4-2)}%) scale(${(1.7-i*.045).toFixed(2)}) rotate(${i%4<2?-2:2}deg)`,easing:'steps(1)'});await p.animate(a,{duration:2100}).finished;p.style.transform='scale(1.07)';await wait(260);const f=q('s').animate([{opacity:1},{opacity:.2},{opacity:1},{opacity:0},{opacity:.7},{opacity:0}],{duration:520,easing:'steps(1)'});await f.finished}
   p.style.transform='';p.style.filter='';$('i',p).hidden=true;q('r').style.opacity=1;q('n').style.opacity=1;if(!RM)p.animate([{transform:'scale(1.12)'},{transform:'scale(.98)'},{transform:'none'}],{duration:240,easing:'steps(3)'});await wait(1100)};
  btn(ctl,'Send in the Ox',once(play))}},
{id:'cut',t:'Scene changes made of cloth and paper',s:'Small',full:1,pick:['Cloth curtain','Paper screens','Lantern snuffed'],
 why:'Going from the Loom to the market is a plain indigo dither. Each of these belongs to the world and takes no longer.',
 use:'Use one everywhere, or keep the lantern for the Collector.',hint:'Choose one and play it.',
 build(box,ctl){const a=img(box,'today-round.webp','image-rendering:auto'),b=img(box,'today-market.webp','image-rendering:auto');b.hidden=true;let k=getPick('cut'),at=0;const s=canvas(box,288,180,()=>{}),g=s.g;
  const draw=f=>{g.clearRect(0,0,288,180);if(k===0)for(let c=0;c<12;c++){const h=Math.max(0,Math.min(1,f*1.6-((c*5)%12)/20))*184;for(let y=0;y<h;y+=2)for(let x=0;x<24;x+=2){const st=Math.floor((y-h+400)/10)%4;R(g,(x+y)%4?['#a3301f','#8a2418','#a3301f','#e8b04a'][st]:'#5a160e',c*24+x,y,2,2)}if(h>0)for(let x=1;x<24;x+=4)R(g,'#ffd98a',c*24+x,h,1,4)}
   else if(k===1)for(const d of[0,1]){const w=144*Math.min(1,f*1.15),x0=d?288-w:w-144;R(g,'#f3e6c4',x0,0,144,180);for(let i=0;i<=4;i++)R(g,'#3a1c10',x0+i*35,0,3,180);for(let i=0;i<=5;i++)R(g,'#3a1c10',x0,i*35,144,3);for(let y=3;y<180;y+=2)for(let i=0;i<6;i++)R(g,'#e6d3a4',x0+rnd(i,y)*140,y,3,1)}
   else{const r=260*(1-Math.min(1,f*1.1)),im=g.createImageData(288,180);for(let y=0;y<180;y++)for(let x=0;x<288;x++){const q=Math.hypot(x-144,y-82),e=q-r+B4[(y&3)*4+(x&3)]*26-13,i=(y*288+x)*4;if(e>0){im.data[i]=q<r+34?90:10;im.data[i+1]=q<r+34?36:6;im.data[i+2]=q<r+34?20:18;im.data[i+3]=255}}g.putImageData(im,0,0);if(f>.25)lantern(g,144,74,f<.98)}};
  const p=seg(ctl,this.pick,i=>{k=i;setPick('cut',i)},k);
  btn(ctl,'Change scene',once(async()=>{if(!RM)for(let i=0;i<=9;i++){draw(i/9);await wait(48)}at^=1;a.hidden=!!at;b.hidden=!at;if(!RM){await wait(140);for(let i=9;i>=0;i--){draw(i/9);await wait(48)}}g.clearRect(0,0,288,180)}))}},
{id:'print',t:'Finish a run with a woodblock print',s:'Medium',
 why:'The Tally card is the picture people share. Pull it as a print, one colour at a time: blue, then red, then the black key block that makes the face appear.',
 use:'Each Moon mood or finale Collector could have its own print, and Records becomes a wall of them.',hint:'Pull a print.',
 build(box,ctl){box.style.background='#2a1a14';box.innerHTML=`<div data-c style="position:absolute;left:50%;top:5%;height:90%;aspect-ratio:3/4;transform:translateX(-50%);background:#f0e4c8;box-shadow:0 8px 0 #120a08"><div style="position:absolute;inset:4% 4% auto;aspect-ratio:1">${['blue','red','ink'].map(c=>`<img data-l alt="" src="img/print-${c}.webp" style="position:absolute;inset:0;width:100%;height:100%">`).join('')}</div><div data-t style="position:absolute;left:7%;right:7%;bottom:4%;color:#17151a;font-weight:800;font-size:clamp(17px,2.3vw,30px);line-height:1.1;display:flex;justify-content:space-between;align-items:end"><span>Paid in full</span><span style="font-family:var(--mono);color:#c23a1e">4,488</span></div></div><div data-b style="position:absolute;left:50%;width:58%;height:11%;transform:translateX(-50%);top:-14%;background:#17151a;border-block:4px solid #6b3a22"></div>`;
  const L=$$('[data-l]',box),bar=$('[data-b]',box),tx=$('[data-t]',box);btn(ctl,'Pull a print',once(async()=>{if(RM)return;L.forEach(l=>l.style.clipPath='inset(0 0 100% 0)');tx.style.opacity=0;await wait(250);for(let i=0;i<3;i++){bar.style.background=['#1662a8','#d2401f','#17151a'][i];L[i].style.transform=`translate(${[7,-6,0][i]}px,${[-4,5,0][i]}px)`;for(let k=0;k<=12;k++){bar.style.top=(-12+k*9.4)+'%';L[i].style.clipPath=`inset(0 0 ${Math.max(0,100-(k*9.4-6)*1.25)}% 0)`;await wait(42)}bar.style.top='-14%';L[i].style.clipPath='';await wait(170);L[i].style.transform=''}tx.style.opacity=1;tx.animate([{transform:'scale(1.15)'},{transform:'none'}],{duration:160,easing:'steps(2)'})}))}}
];
