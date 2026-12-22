{
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const FR=1000/12,wait=ms=>new Promise(r=>setTimeout(r,calm?Math.min(ms,30):ms));
const I=n=>`img/${n}.webp`,imgs={};
const load=n=>imgs[n]??=(()=>{const i=new Image();i.src=I(n);return i})();
const at=(x,y,w,h)=>`left:calc(var(--p)*${x});top:calc(var(--p)*${y});`+(w?`width:calc(var(--p)*${w});`:'')+(h?`height:calc(var(--p)*${h});`:'');
const fs=n=>`font-size:calc(var(--p)*${n});`;
const pic=(n,x,y,w,h,c='',s='')=>`<img class="a ${c}" src="${I(n)}" alt="" style="${at(x,y,w,h)}${s}">`;
const fresh=(id,h)=>{const e=$('#s-'+id+' .new');e.innerHTML=h;return e};
const rng=s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/4294967296;

/* ---- the sky: one low-res pixel scene behind everything (port of art/steam/make_steam.py) ---- */
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t|0),rgb=c=>`rgb(${c})`;
const NIGHT=[[34,26,78],[16,13,34],[92,44,96]],DAWN=[[74,62,132],[226,122,96],[255,202,128]],BLOOD=[[48,10,26],[20,6,16],[132,32,34]];
const scenes=[];
function sky(cv,o){ // o: w, base, dawn, blood, moon{x,y,d,f}, lit, lamps, dark, roofs
  const s={cv,o,g:cv.getContext('2d'),on:true,key:''};
  new IntersectionObserver(e=>{s.on=e[0].isIntersecting;if(s.on)draw(s,performance.now())}).observe(cv);
  scenes.push(s);return s}
function still(s,W,H){const {o}=s,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),R=rng(o.seed||7);
  let P=NIGHT.map((c,i)=>mix(c,DAWN[i],o.dawn||0));P=P.map((c,i)=>mix(c,BLOOD[i],o.blood||0));
  const hz=H*(o.base||.84),bands=26;for(let i=0;i<bands;i++){const t=i/bands;g.fillStyle=rgb(t<.6?mix(P[0],P[1],t/.6):mix(P[1],P[2],(t-.6)/.4));g.fillRect(0,Math.floor(t*hz),W,Math.ceil(hz/bands)+1)}
  const sc=Math.max(1,Math.round(Math.min(H/150,W/220))),rf=document.createElement('canvas');rf.width=W;rf.height=H;const f=rf.getContext('2d');s.rf=rf;let x=-6;s.win=[];const roof=mix(mix([10,8,24],[58,34,66],o.dawn||0),[14,4,10],o.blood||0);
  for(const [lift,tone] of [[14,mix(roof,P[2],.16)],[0,roof]]){x=-(R()*12|0);while(x<W){const bw=(14+R()*22)*sc|0,top=hz-(6+R()*15)*sc-lift*sc|0;const G=lift?g:f;G.fillStyle=rgb(tone);G.fillRect(x,top,bw,H-top);for(let k=0;k<4*sc;k++)G.fillRect(x-3*sc+k,top-k,bw+6*sc-2*k,1);
    if(!lift)for(let k=0;k<2;k++)if(R()<.6&&x>W*(o.quiet||0))s.win.push([x+3*sc+(R()*(bw-7*sc)|0),top+(4+k*7)*sc,sc*2,R()]);x+=bw+(R()*4*sc|0)}}
  f.fillStyle=rgb(roof);f.fillRect(0,hz+6*sc,W,H);
  s.stars=Array.from({length:W*H/330*(o.stars||1)|0},()=>[R()*W|0,R()*hz*.86|0,R()]);s.sc=sc;s.hz=hz;return c}
function draw(s,t){const {cv,o,g}=s;const cw=cv.clientWidth,ch=cv.clientHeight;if(!cw)return;const W=o.w?o.w:Math.round(cw/(cw<700?3:4)),H=Math.round(W*ch/cw);
  const key=[W,H,o.dawn,o.blood,o.base].join();if(key!==s.key){cv.width=W;cv.height=H;s.bg=still(s,W,H);s.key=key}
  if(calm)t=0;g.imageSmoothingEnabled=false;g.drawImage(s.bg,0,0);
  const fade=1-(o.dawn||0);for(const [x,y,r] of s.stars){if(r>fade)continue;const b=Math.sin(t/600+r*40)>.6-r*.5;g.fillStyle=b?(r<.3?'#ffd98a':'#efe6d2'):'#6d64a4';g.fillRect(x,y,1,1);if(b&&r<.06)g.fillRect(x-1,y,3,1),g.fillRect(x,y-1,1,3)}
  const n=o.lamps??8;if(n){const z=s.sc,A=W*(o.span||1);g.fillStyle='#5b4c8c';for(let x=0;x<A;x++){const u=(x/A*2)%1;g.fillRect(x,3*z+H*(o.sag??.13)*4*u*(1-u)|0,1,1)}
    for(let i=0;i<n;i++){const u=(i+.5)/n,v=(u*2)%1,sw=Math.round(Math.sin(t/900+i*1.7)*1.2),x=(u*A|0)+sw,y=3*z+H*(o.sag??.13)*4*v*(1-v)|0,lit=i<(o.lit??n)&&!(o.dawn>.6);
      if(lit){for(const [r,a] of [[17,.06],[11,.09]]){g.fillStyle=`rgba(255,150,70,${a})`;g.beginPath();g.arc(x,y+6*z,r*z*.8,0,7);g.fill()}}
      g.fillStyle=lit?'#e8b04a':'#4a3f6b';g.fillRect(x-2*z,y,4*z,z);g.fillRect(x-2*z,y+10*z,4*z,z);g.fillRect(x-(z>>1),y+11*z,z,3*z);
      g.fillStyle=lit?'#a3301f':'#2b2447';g.fillRect(x-4*z,y+z,8*z,9*z);g.fillStyle=lit?'#d65434':'#393061';g.fillRect(x-3*z,y+2*z,z,7*z);if(lit){g.fillStyle='#ffc460';g.fillRect(x-z,y+3*z,2*z,5*z)}}}
  if(o.halo){const q=o.halo,x=q.x*W|0,y=q.y*H|0;for(const[k,a]of[[1.5,.05],[1.26,.07],[1.08,.1]]){g.fillStyle=`rgba(255,214,150,${a})`;g.beginPath();g.arc(x,y,q.d*k/2+3,0,7);g.fill()}}
  const m=o.moon;if(m){const i=load('moon-'+m.f),d=m.d,x=Math.round(m.x*W),y=Math.round(m.y*H+Math.sin(t/1400)*2);
    for(const [k,a] of [[1.5,.05],[1.26,.07],[1.08,.1]]){g.fillStyle=`rgba(255,${o.blood?90:214},${o.blood?60:150},${a})`;g.beginPath();g.arc(x,y,d*k/2+3,0,7);g.fill()}
    if(i.complete)g.drawImage(i,x-(d>>1),y-(d>>1),d,d);
  }
  let f=g;if(o.front){const c=o.front;if(c.width!==W||c.height!==H){c.width=W;c.height=H}f=c.getContext('2d');f.clearRect(0,0,W,H)}
  f.drawImage(s.rf,0,0);
  for(const [x,y,z,r] of s.win){if(r<(o.dark||0))continue;f.fillStyle=Math.sin(t/900+r*60)>-.9?'#ffbe5a':'#c98236';f.fillRect(x,y,z,z)}
  if(o.paint){if(s.pv!==o.v){s.pv=o.v;s.pc=document.createElement('canvas');s.pc.width=W;s.pc.height=H;o.paint(s.pc.getContext('2d'),W,H)}g.drawImage(s.pc,0,0)}
}
let last=0;(function loop(t){if(t-last>=FR){last=t;for(const s of scenes)if(s.on&&s.cv.isConnected)draw(s,t)}if(!calm)requestAnimationFrame(loop)})(1e3);
const redraw=s=>draw(s,performance.now());
const bg=(id,o)=>{const s=sky($('#s-'+id+' canvas.bg'),{w:360,...o});redraw(s);return s};
const CV='<canvas class="bg" aria-hidden="true"></canvas>';

const pulse=(e,k=1.1)=>!calm&&e.animate([{transform:`scale(${k})`},{transform:'scale(.98)'},{transform:'none'}],{duration:220,easing:'steps(4)'});
/* ---- live Loom scenes: the game's own renderer (src/ui/loom-scenes.ts, bundled to scenes.js) ---- */
const lives=[];
function live(cv,id,night=5){const W=320,H=200,g=cv.getContext('2d');cv.width=W;cv.height=H;const im=g.createImageData(W,H),b=new Uint32Array(im.data.buffer),s={cv,on:false,r:null,
  set(id,n=5){s.r=SC.makeRenderer(SC.sceneFor(id,n),W,H);s.draw(performance.now())},draw(t){s.r.draw(b,2000+(calm?0:t/1000));g.putImageData(im,0,0)}};
  s.set(id,night);new IntersectionObserver(e=>s.on=e[0].isIntersecting).observe(cv);lives.push(s);return s}
let lt=0;(function tick(t){if(t-lt>=FR){lt=t;for(const s of lives)if(s.on)s.draw(t)}if(!calm)requestAnimationFrame(tick)})(1e3);
const Q=id=>$('#s-'+id+' .new');
const press=(box,i)=>$$('button',box).forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
const opts=(id,label,names,f,first=0)=>{const d=document.createElement('div');d.className='seg';d.setAttribute('role','group');d.setAttribute('aria-label',label);d.innerHTML=`<span class="lbl">${label}</span>`+names.map(n=>`<button>${n}</button>`).join('');$('#x-'+id).append(d);
  const go=i=>{press(d,i);f(i)};$$('button',d).forEach((b,i)=>b.onclick=()=>{if($('#'+id+' .seg [data-v]'))show($('#'+id),'new');go(i)});go(first);return go};
const anim=(e,k,ms,n=6,o={})=>calm?{finished:Promise.resolve()}:e.animate(k,{duration:ms,easing:`steps(${n})`,...o});
const bubble=(who,x,y,w,cls='')=>`<div class="a bub ${cls}" style="${at(x,y,w)}"><b>${who}</b><p></p></div>`;

/* ---- title ---- */
const MENU=[['New Run','Welcome to my night market. Everything in it is lovely, and nearly all of it is on credit.'],['Daily Moon','Everyone gets the same bad deal today. How fair of me.'],['Endless Week','Only one Tally counts here. Make it obscene.'],['Challenges','reach Night 4 to unlock'],['Training','Eight lessons, ten minutes, a lot of regret avoided.'],['Collection','Admire it. Touch nothing I haven’t priced.'],['Records','Numbers don’t lie. I do, but numbers don’t.'],['Rules','I am the Moon. I lend, you owe, and between us there is a very polite sort of arithmetic.']];
fresh('title',CV+`<img class="a" id="tmoon" alt="The Moon, grinning" style="image-rendering:auto"><canvas class="fg" aria-hidden="true"></canvas><img class="a" src="img/title.png" alt="" style="${at(92,196,560)}image-rendering:auto"><div class="a" id="tm" style="${at(92,312)}">`+MENU.map(([n],i)=>`<button class="hit fz m${i}${i===3?' off':''}">${n}</button>`).join('')+`</div>`+bubble('The Moon',560,650,470,'tail-ur')+`<div class="a num" style="${at(92,850)+fs(16)}color:var(--mut)">v0.22.6 · Settings</div>`);
const T=sky($('#s-title canvas.bg'),{w:360,front:$('#s-title canvas.fg'),lit:5,sag:.045,seed:11,quiet:.36,halo:{x:.72,y:.42,d:135}});redraw(T);
let bt0=0;const says=i=>{const b=$('#s-title .bub');$('p',b).textContent=i===3?'Locked. Reach Night 4 and we may discuss it.':MENU[i][1];b.classList.remove('gone');clearTimeout(bt0);bt0=setTimeout(()=>b.classList.add('gone'),5200)};
$$('#tm button').forEach((b,i)=>{b.onmouseenter=b.onfocus=b.onclick=()=>says(i)});$('#s-title').onmouseenter=()=>clearTimeout(bt0);says(0);clearTimeout(bt0);
opts('title','Moon',['Large, double detail','Medium, today’s drawing'],i=>{const d=i?360:540;$('#tmoon').src=I(i?'moon-a':'moon-b');$('#tmoon').style.cssText=at(1040-d/2,385-d/2,d,d)+'image-rendering:auto';T.o.halo.d=d/4;redraw(T)});

/* ---- satchels: three stalls to hang them in ---- */
const SA=[["plain", "Plain Satchel", "Coins, Moons and Knots, 1 to 9. The honest way to owe the Moon."], ["lantern", "Lantern Satchel", "Start with a random common Spirit Tile and +1 Spirit slot."], ["tide", "Tide Satchel", "No Knots. Two of every Moon. Threads, Chains and Echoes come easily."], ["merchant", "Merchant’s Purse", "Start with $14, but every tithe is $3 higher."], ["gambler", "Gambler’s Pouch", "Reach Night 5 to open it."], ["ascetic", "Ascetic’s Bowl", "Win a run to open it."], ["eclipse", "Eclipse Satchel", "Win on Debt 2 or higher to open it."], ["scribe", "Scribe’s Case", "Win with the Plain Satchel to open it."], ["festival", "Festival Satchel", "Win with the Lantern Satchel to open it."], ["pearl", "Pearl Satchel", "Win with the Tide Satchel to open it."], ["pawn", "Pawnbroker’s Chest", "Win with the Merchant’s Purse to open it."], ["fool", "Fool’s Cup", "Win with the Gambler’s Pouch to open it."], ["collector", "Collector’s Box", "Win on Debt 4 or higher to open it."]];
const px=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w|0,h|0)};
const lamp=(g,x,y)=>{for(const[r,a]of[[17,.07],[11,.11]]){g.fillStyle=`rgba(255,150,70,${a})`;g.beginPath();g.arc(x,y+7,r,0,7);g.fill()}px(g,'#3a1d18',x,y-5,1,5);px(g,'#e8b04a',x-3,y,6,1);px(g,'#a3301f',x-5,y+1,10,11);px(g,'#d65434',x-4,y+2,2,9);px(g,'#ffc460',x-1,y+3,3,7);px(g,'#e8b04a',x-3,y+12,6,1);px(g,'#e8b04a',x,y+13,1,4)};
const plank=(g,x,y,w,h,s=7)=>{px(g,'#6b3a28',x,y,w,h);const R=rng(s+y);px(g,'#9a5b36',x,y,w,1);px(g,'#3a1d18',x,y+h-1,w,1);for(let i=0;i<w/14;i++)px(g,i%2?'#7d4730':'#5a2f22',x+R()*w*.9,y+2+R()*(h-4),5+R()*14,1)};
const roofTiles=(g,W,y)=>{px(g,'#1d2440',0,0,W,y+7);for(let r=0;r<Math.ceil((y+7)/7);r++)for(let x=-(r%2)*6;x<W;x+=12){const yy=y-r*7;px(g,'#2c3866',x,yy,11,6);px(g,'#46568f',x+1,yy,4,5);px(g,'#141a30',x+11,yy,1,6);px(g,'#6d7fbd',x+2,yy,2,1)}
  for(let x=0;x<W;x+=12){px(g,'#46568f',x+1,y+6,9,4);px(g,'#6d7fbd',x+3,y+7,5,2);px(g,'#141a30',x+5,y+8,1,1)}};
const STALLS=[
{ // niches
 paint(g,W,H){plank(g,14,12,176,190);px(g,'#3a1d18',18,16,168,182);for(let i=0;i<16;i++){const x=20+i%4*42,y=18+(i>>2)*45,on=i<4;if(i>12){plank(g,x,y,40,42,i);px(g,'#3a1d18',x+3,y+3,34,1);px(g,'#3a1d18',x+3,y+38,34,1);px(g,'#e8b04a',x+17,y+19,6,3);px(g,'#8a5a12',x+18,y+22,4,1);continue}
   px(g,on?'#4a2417':'#150f26',x,y,40,42);if(on){px(g,'#7a3d1c',x+5,y+3,30,36);px(g,'#a85a25',x+10,y+3,20,30);px(g,'#ffc460',x+17,y,6,2)}else px(g,'#1d1634',x+4,y+4,32,34);px(g,'#9a5b36',x,y+40,40,2);px(g,'#c98050',x,y+40,40,1)}
  roofTiles(g,W,2);lamp(g,204,18);lamp(g,346,18);
  plank(g,206,150,138,9);px(g,'#4a251b',212,159,126,50);for(let x=212;x<338;x+=18)px(g,'#3a1d18',x,159,1,50);px(g,'#8f2616',236,150,78,3);px(g,'#b8341f',236,153,78,13);for(let x=236;x<314;x+=6)px(g,'#e8b04a',x,166,3,2)},
 spot:i=>[80+i%4*168+8,72+(i>>2)*180+10,144],big:[922,262,356],text:[850,120,500],debt:[846,694],go:[966,790],hide:1},
{ // eaves
 paint(g,W,H){for(let x=0;x<W;x+=30){px(g,'#1d2c5e',x+1,30,28,22);px(g,'#26397a',x+1,30,3,20);for(let v=-5;v<6;v++)for(let u=-5;u<6;u++)if(u*u+v*v<27&&(u-3)**2+(v+1)**2>17)px(g,'#e8e0c8',x+15+u,41+v,1,1);px(g,'#0e0c1d',x+29,30,1,22)}
  roofTiles(g,W,12);plank(g,0,23,W,9);for(const x of[2,120,238,350])plank(g,x,32,8,5,x);for(let i=0;i<13;i++){const x=14+i*27.6|0;px(g,'#b9b2cc',x-1,30,3,2);px(g,'#6d64a4',x+1,32,1,3);for(let y=33;y<43+i%2*8;y++)px(g,(y>>1)%2?'#c98050':'#7a4630',x-1,y,3,1);px(g,'#e8b04a',x-2,42+i%2*8,5,2)}
  for(let k=0;k<4;k++)px(g,['#2a1a44','#241640','#1f1338','#1a1030'][k],0,186+k*3,W,H);px(g,'#e8b04a',140,150,80,1);px(g,'#8f2616',138,151,84,8);for(let x=138;x<222;x+=6)px(g,'#e8b04a',x,159,3,2);plank(g,128,161,104,6)},
 spot:i=>[56+i*110.4-52,168+i%2*32,104],big:[560,294,312],text:[300,676,840],debt:[330,790],go:[1010,786]},
{ // counter
 paint(g,W,H){for(let x=0;x<W;x+=18){px(g,(x/18)%2?'#efe6d2':'#b8341f',x,0,18,20);px(g,(x/18)%2?'#cfc3a5':'#8f2616',x,20,18,3);px(g,(x/18)%2?'#cfc3a5':'#8f2616',x+3,23,12,2)}lamp(g,30,32);lamp(g,330,32);
  plank(g,20,150,320,7);px(g,'#4a251b',20,157,320,28);plank(g,6,185,348,7);px(g,'#3a1d18',6,192,348,40);for(let x=6;x<354;x+=24)px(g,'#2b1512',x,192,1,40);},
 spot:i=>i<7?[108+i*178-30,480,132]:[190+(i-7)*178-24,622,132],big:[556,176,328],text:[980,190,400],debt:[330,806],go:[1010,802],left:1}];
let sw=0,sk=0;fresh('setup',CV+'<div id="srow"></div><div id="sat"></div>');const SS=sky($('#s-setup canvas.bg'),{w:360,base:.96,lamps:0,stars:.3,seed:3,paint:(g,W,H)=>STALLS[sw].paint(g,W,H),v:0});
function satch(){const v=STALLS[sw],s=SA[sk],[bx,by,bw]=v.big,[tx,ty,tw]=v.text;
 $('#srow').innerHTML=SA.map((q,i)=>{const[x,y,w]=v.spot(i);return`<button class="hit a sa" aria-pressed="${i===sk}" aria-label="${q[1]}${i>3?', locked':''}" style="${at(x,y,w,w)}">${v.hide&&i===sk?'':`<img src="${I('satchel-'+q[0])}" alt="" class="${i>3?'sil':''}" style="width:100%">`}</button>`}).join('');
 $('#sat').innerHTML=`<div class="a glow" style="${at(bx-40,by-30,bw+80,bw+60)}"></div>`+pic('satchel-'+s[0],bx,by,bw,bw,sk>3?'sil':'')+`<div class="a" style="${at(tx,ty,tw)}text-align:${v.left?'left':'center'};text-shadow:0 .08em 0 #06040e"><div class="fz" style="${fs(42)}color:var(--g2)">${s[1]}</div><div style="${fs(22)}margin-top:.25em;line-height:1.3">${s[2]}</div></div><div class="a dbt" style="${at(...v.debt)}"><span class="fz">Debt</span>${[1,2,3,4,5,6,7,8].map(n=>`<i class="num${n<2?' on':''}">${n}</i>`).join('')}</div><div class="a fz go" style="${at(...v.go)}">Begin the Night</div>`;
 $$('#srow button').forEach((b,i)=>b.onclick=()=>{sk=i;satch()});const g=$('#sat img');anim(g,[{transform:'translateY(-12%)'},{transform:'translateY(3%)'},{transform:'none'}],200,4)}
opts('setup','Stall',['Lit niches','Under the eaves','On the counter'],i=>{sw=i;SS.o.v=i;redraw(SS);satch()});

/* ---- Wilbur's stall ---- */
const SX=330,SY=188,WL=['Welcome back! I have rearranged the stock since you were last here. It looks the same. It is not.','Do not poke the stallkeeper. It is rude. Do it again, I like the company.','Never trust a lantern that does not flicker. They are hiding something. Mine flickers. I checked.','Between us, the tithe is a bit steep. I pay mine in antiques.'];
const WA=[['t-jade_frog','Jade Frog','Trinket','+3 Mult for each scoring line that contains a Coin.',8,'#e8b04a'],['s-rabbit','Moon Rabbit','Spirit Tile','Stairs and Chains it is part of give ×2 Mult.',5,'#c98cf2'],['t-lucky_envelope','Lucky Red Envelope','Trinket','At the end of each Night, create a random Fortune.',9,'#e8b04a'],['st-chain','Chain star','Constellation','Raises Chain by one level.',5,'#7f9cff']];
const PK=[['star','Big Star Pack','Pick 2 of 5','$6'],['tile','Big Tile Pack','Pick 2 of 6','$6'],['spirit','Spirit Pack','Pick 1 of 2','Free'],['spirit','Spirit Pack','Pick 1 of 2','Free']];
fresh('stall',`<img class="shot a" src="${I('ui-shop')}" alt="" style="${at(0,0,1440,900)}"><div class="a" style="${at(SX+4,SY+3,620,626)}overflow:hidden;background:linear-gradient(#2a1a44 0 30%,#241640 30% 55%,#1c1232 55%)">
<div class="a" style="${at(0,0,624,70)}background:repeating-linear-gradient(90deg,#b8341f 0 calc(var(--p)*52),#efe6d2 calc(var(--p)*52) calc(var(--p)*104))"></div>`+Array.from({length:12},(_,i)=>`<div class="a" style="${at(i*52,70,52,22)}background:${i%2?'#cfc3a5':'#8f2616'};clip-path:polygon(0 0,100% 0,100% 50%,80% 50%,80% 100%,20% 100%,20% 50%,0 50%)"></div>`).join('')+
`<div class="a glow" style="${at(0,80,330,300)}"></div><button class="hit a" id="wil" aria-label="Poke Wilbur" style="${at(20,82,290,290)}"><img src="${I('wilbur')}" alt="" style="width:100%"></button>`+bubble('Wilbur',318,112,280,'tail-l')+`<button class="hit a" id="wring" aria-label="Wilbur has something to say" style="${at(296,140,46,46)}"></button>
<div id="wares"></div><div class="a" style="${at(0,462,624,30)}background:#9a5b36;box-shadow:inset 0 calc(var(--p)*5) 0 #c98050"></div><div class="a" style="${at(0,492,624,140)}background:repeating-linear-gradient(90deg,#5a2f22 0 calc(var(--p)*100),#4a251b calc(var(--p)*100) calc(var(--p)*104))"></div><div id="wtags"></div><div class="a" id="wtx" style="${at(16,540,588,74)}"></div></div><div id="packs"></div>`);
const wtx=(t,k,d)=>$('#wtx').innerHTML=`<b class="fz" style="${fs(22)}color:var(--g2)">${t}</b> <span style="${fs(15)}color:var(--mut)">${k}</span><div style="${fs(18)}line-height:1.25">${d}</div>`;
let wn=2,wl=-1;const wb=$('#s-stall .bub');
const talk=k=>{wl=k;wb.hidden=k<0;$('#wring').hidden=k>=0;if(k>=0)$('p',wb).textContent=WL[k];$('#wil img').src=I('wilbur')};
$('#wil').onclick=$('#wring').onclick=()=>{talk(wl>=WL.length-1?-1:wl+1);if(wl>=0)anim($('#wil img'),[{transform:'translateY(-4%)'},{transform:'none'}],160,3)};
function wares(n){wn=n;const w=[0,0,158,152,138][n],gap=(620-w*n)/(n+1);wtx('On the counter','','Pick something up to read it. Reroll swaps everything here.');
 $('#wares').innerHTML=WA.slice(0,n).map((a,i)=>`<button class="hit a ware" aria-label="${a[1]}, ${a[2]}, $${a[4]}" style="${at(gap+i*(w+gap),470-w,w,w)}"><img src="${I(a[0])}" alt="" style="width:100%"></button>`).join('');
 $('#wtags').innerHTML=WA.slice(0,n).map((a,i)=>`<div class="a wt" style="${at(gap+i*(w+gap)-6,470,w+12)}"><b class="num">$${a[4]}</b><i style="background:${a[5]}">${a[2]}</i></div>`).join('');
 $$('#wares button').forEach((b,i)=>b.onclick=()=>{$$('#wares img').forEach(x=>x.style.transform='');$('img',b).style.transform='translateY(-9%)';$('#wil img').src=I('wilbur-glad');wtx(WA[i][1],WA[i][2],WA[i][3])})}
function packs(n){const X=984,Y=508,W=316,H=300;$('#packs').innerHTML=PK.slice(0,n).map((p,i)=>{const h=(H-8*(n-1))/n;return n<3?`<div class="a pkc" style="${at(X+i*162,Y+6,154,288)}"><img src="${I('pk-'+p[0])}" alt="" style="width:94%;margin:calc(var(--p)*26) auto 0"><b class="fz" style="${fs(17)}">${p[1]}</b><span style="${fs(14)}">${p[2]}</span><i class="num pr">${p[3]}</i></div>`:`<div class="a pkr" style="${at(X,Y+i*(h+8),W,h)}"><img src="${I('pk-'+p[0])}" alt="" style="height:calc(var(--p)*${h-6})"><span><b class="fz" style="${fs(18)}">${p[1]}</b><span style="${fs(15)}">${p[2]}</span></span><i class="num pr">${p[3]}</i></div>`}).join('')}
talk(0);opts('stall','Goods',['2','3','4'],i=>wares(i+2));opts('stall','Packs',['2','3','4'],i=>packs(i+2));

/* ---- the round, from real transparent layers over a live scene ---- */
const PARTS={rack:[14,6,900,70],btn:[1190,14,240,56],left:[14,80,322,644],right:[1114,80,314,644],hand:[14,728,1414,164],loom:[449,171,553,461]};
const ui=skip=>Object.entries(PARTS).filter(([k])=>k!==skip).map(([k,[x,y,w,h]])=>`<div class="a ui ${k}" style="${at(x,y,w,h)}background-position:calc(var(--p)*${-x}) calc(var(--p)*${-y})"></div>`).join('');
const setUi=(id,n)=>Q(id).style.setProperty('--ui',`url(${I('ui-'+n)})`);
const LV='<canvas class="bg" aria-hidden="true"></canvas>';

/* ---- collectors ---- */
const CO=[['spider','The Spider','Only the four lines through the center score.',127],['carousel','The Carousel','The eight outer tiles ride one step clockwise before the Loom is read.',170],['star_eater','The Star Eater','Your highest-level pattern scores at level 1.',127],['ox','The Ox','One fewer Tally this round.',115],['moon_herself','The Moon Herself','Lines that scored in your last Tally rest for the next one.',145]];
fresh('boss',LV+ui()+'<div class="a" id="veil" style="inset:0;background:#06040e;opacity:0;pointer-events:none"></div><div id="ent" class="a" style="inset:0" hidden></div>');
const BL=live($('#s-boss canvas.bg'),'spider');let bt=0,cur=0;
const BP=()=>['left','right','rack','btn','hand','loom'].map(k=>$('#s-boss .'+k));
function settle(){$('#ent').hidden=true;$('#veil').getAnimations().forEach(a=>a.cancel());$('#veil').style.opacity=0;BP().forEach(e=>{e.getAnimations().forEach(a=>a.cancel());e.style.visibility=''})}
async function enter(k){const me=++bt,[id,n,r,ch]=CO[k],e=$('#ent'),ok=()=>me===bt;cur=k;settle();setUi('boss',id);BL.set(id);if(calm)return;
 const S=()=>$('#s-boss').clientWidth/1440;BP().forEach(x=>x.style.visibility='hidden');$('#veil').style.opacity=.82;e.hidden=false;
 e.innerHTML=`<img class="a" id="big" src="${I('c-'+id)}" alt="" style="${at(464,96,512)}filter:brightness(0)"><div class="a" id="nm" hidden style="${at(0,610,1440,186)}"><div class="fz" style="${fs(80)}color:var(--g2)">${n}</div><div style="${fs(28)}">${r}</div></div>`;
 const big=$('#big'),nm=$('#nm'),veil=$('#veil');
 await wait(420);for(const[b,v]of[[.3,.62],[.6,.44],[1,.28]]){if(!ok())return;big.style.filter=`brightness(${b})`;veil.style.opacity=v;await wait(120)}
 if(!ok())return;nm.hidden=false;anim(nm,[{transform:'translateX(-100%)'},{transform:'translateX(3%)'},{transform:'none'}],240,5);await wait(1250);if(!ok())return;
 // hand-off: the portrait and the plate fly into the Collector card while the room is built around them
 const s=S();veil.style.opacity=0;anim(veil,[{opacity:.28},{opacity:0}],420,4);
 const card=[28,94,292,ch],ic=[40,150,30];
 anim(nm,[{transform:'none'},{transform:`translate(${(card[0]+card[2]/2-720)*s*.6}px,${-300*s}px) scale(.45,.7)`,opacity:1},{transform:`translate(${(card[0]+card[2]/2-720)*s}px,${(card[1]+card[3]/2-703)*s}px) scale(.203,${ch/186})`,opacity:.9}],460,8,{fill:'forwards'});
 anim(big,[{transform:'none'},{transform:`translate(${-300*s}px,${-150*s}px) scale(.5)`},{transform:`translate(${(ic[0]+15-720)*s}px,${(ic[1]+15-352)*s}px) scale(.06)`}],520,9,{fill:'forwards'});
 const inn=(k,from,d)=>{const x=$('#s-boss .'+k);setTimeout(()=>{if(!ok())return;x.style.visibility='';anim(x,[{transform:from,opacity:0},{transform:'none',opacity:1}],300,6)},d)};
 inn('left','translateX(-60%)',180);inn('loom','translateY(-26%)',300);inn('right','translateX(60%)',380);inn('hand','translateY(70%)',460);inn('rack','translateY(-100%)',520);inn('btn','translateY(-100%)',520);
 await wait(540);if(!ok())return;e.innerHTML=`<div class="a" style="${at(...card)}background:#ffd98a"></div>`;await wait(90);if(!ok())return;e.innerHTML=`<div class="a" style="${at(...card)}box-shadow:0 0 0 calc(var(--p)*5) #ffd98a"></div>`;await wait(330);if(ok())settle()}
$('#ent').onclick=()=>{bt++;settle()};setUi('boss','spider');
let bootB=0;const goB=opts('boss','Replay',CO.map(c=>c[1]),i=>{if(bootB)enter(i)});bootB=1;
const once=(id,f)=>{let d=0;new IntersectionObserver(e=>{if(e[0].isIntersecting&&!d&&!calm){d=1;f()}},{threshold:.6}).observe($('#s-'+id))};once('boss',()=>enter(0));

/* ---- the count: one engine for the three round boards ---- */
const pile=i=>{let r=0,n=6,k=i;while(k>=n&&n>1){k-=n;n--;r++}return[(k-(n-1)/2)*3.2-2,30-2*(r+1)]};
const scale=u=>`<span class="psc" style="--u:calc(var(--p)*${u})"><img class="po" src="${I('sc-post')}" alt=""><span class="ar"><img class="be" src="${I('sc-beam')}" alt=""><span class="pn l"><span class="pl0">${Array.from({length:21},(_,i)=>{const[x,y]=pile(i);return`<i style="--x:${x};--y:${y}" hidden></i>`}).join('')}</span><img src="${I('sc-pan')}" alt=""></span><span class="pn r"><img class="wg" src="${I('sc-weight')}" alt=""><img src="${I('sc-pan')}" alt=""></span></span></span>`;
const F=n=>Math.round(n).toLocaleString('en-US');
const plate=(x,y,w,h,f)=>`<div class="a num pt c" style="${at(x,y,w,h)+fs(f)}">0</div><div class="a num pt m" style="${at(x+w+h*.5,y,w,h)+fs(f)}">0</div>`;
const oldLeft=`<div class="a" style="${at(96,230)}">${scale(1.5)}</div><div class="a num sco" style="${at(28,372,292)}text-align:center"><b style="${fs(22)}"></b> <span style="${fs(16)}color:#ff8a70"></span></div><div class="lpl">${plate(28,424,134,45,20)}</div>`;
const LN=[[0,1,2,'Chain',41,7],[3,4,5,'Chain',91,15],[6,7,8,'Chain',126,19],[0,3,6,'Prism',167,23],[1,4,7,'Prism',192,32],[2,5,8,'Prism',215,36],[0,4,8,'Prism',235,44],[2,4,6,'Prism',250,48]];
const AD=[['shard_lamp','Shard Lamp','×2.55 Mult',250,122.4],['snowball','Snowball','+40 Chips',290,122.4],['snowball','Snowball','+13 Mult',290,135.4]];
const LV_NAME=['Nudge','Knock','Blow','Debt paid'];
function rig(id,o){const R=Q(id);let me=0;
 R.insertAdjacentHTML('beforeend',`<div class="cells"></div><div class="big">${plate(463,632,245,88,50)}</div><div class="a fz lab" style="${at(463,128,525)+fs(34)}"></div><div class="a tk" hidden style="${at(344,250,112)}"><img alt=""><b style="${fs(18)}"></b><b class="num" style="${fs(20)}color:var(--mult)"></b></div><div class="a num prod" hidden style="${at(463,340,525)+fs(104)}"></div><div class="a cap" hidden style="${at(463,94,525)}"></div><div class="a fx" style="inset:0"></div>`);
 const q=s=>$(s,R),big=q('.big');big.hidden=true;let score=0;
 const own=(v,ch,mu,hop)=>{score=v;const f=Math.min(1,v/o.target),paid=v>=o.target,a=paid?-5:(1-f)*13;q('.sco b').textContent=F(v);q('.sco span').textContent=`/ ${F(o.target)}`;q('.psc').style.setProperty('--a',a+'deg');$$('.pl0 i',R).forEach((c,i)=>c.hidden=i>=(f<=.004?0:Math.ceil(f*21)));q('.psc').classList.toggle('paid',paid);
  for(const[p,x]of[['.lpl .c',ch],['.lpl .m',mu],['.big .c',ch],['.big .m',mu]]){const e=q(p);if(e&&e.textContent!==String(x)){e.textContent=x;if(hop)pulse(e,hop)}}};
 const hit=(gain,el,gold)=>{if(!o.impact)return pulse(el,1.08);const w=gain/o.target,l=gold?3:w<.04?0:w<.25?1:2,S=R.clientWidth/1440,fx=q('.fx'),cap=q('.cap');pulse(el,[1.06,1.16,1.34,1.4][l]);
  cap.hidden=false;cap.innerHTML=`<b>${LV_NAME[l]}</b> ${gold?'the whole screen, in gold':`${w<.01?'under 1':Math.round(w*100)}% of the debt`}`;if(calm)return;
  const n=[0,8,22,60][l],r0=el.getBoundingClientRect(),b0=R.getBoundingClientRect(),cx=r0.x+r0.width/2-b0.x,cy=r0.y+r0.height/2-b0.y;
  for(let k=0;k<n;k++){const p=document.createElement('i'),a=k/n*6.283,r=(l>2?380+k%5*90:120+l*70+k%3*30)*S,z=[0,8,11,14][l]*S;p.style.cssText=`position:absolute;left:${cx}px;top:${cy}px;width:${z}px;height:${z}px;background:${l>2?['#ffd98a','#e8b04a','#fff3cf'][k%3]:['#c98cf2','#efd6ff'][k%2]}`;fx.append(p);p.animate([{transform:'none'},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r*.7}px)`,opacity:1},{transform:`translate(${Math.cos(a)*r*1.1}px,${Math.sin(a)*r*.7+60*S}px)`,opacity:0}],{duration:520+l*170,easing:'steps(9)',fill:'forwards'}).onfinish=()=>p.remove()}
  if(l>1){const k=l>2?9*S:5*S;anim(l>2?R:q('.loom'),[{transform:'none'},{transform:`translate(${k}px,${-k}px)`},{transform:`translate(${-k}px,${k}px)`},{transform:`translate(${k/2}px,0)`},{transform:'none'}],280,5)}
  if(l>2)anim(fx,[{boxShadow:`inset 0 0 0 ${46*S}px #e8b04a`},{boxShadow:`inset 0 0 0 ${20*S}px #e8b04a`},{boxShadow:'inset 0 0 0 0 #e8b04a'}],620,6)};
 const clear=()=>{q('.cells').innerHTML='';q('.lab').textContent='';for(const s of['.tk','.prod','.cap'])q(s).hidden=true;big.hidden=true;q('.fx').innerHTML='';R.classList.remove('counting')};
 const reset=()=>{me++;clear();own(0,'0','0')};
 async function play(){reset();const my=me,ok=()=>my===me;R.classList.add('counting');big.hidden=false;anim(big,[{transform:'translateY(-7%)',opacity:0},{transform:'translateY(1%)',opacity:1},{transform:'none'}],260,5);await wait(480);
  let i=0,v=0;const L=o.lines||LN;for(const[a,b,c,n,ch,mu]of L){if(!ok())return;q('.cells').innerHTML=[a,b,c].map(k=>`<div class="a" style="${at(567+k%3*109,272+(k/3|0)*109,99,101)}box-shadow:0 0 0 calc(var(--p)*6) var(--g2)"></div>`).join('');q('.lab').textContent=n;const g=ch*mu-v;v=ch*mu;own(v,ch,mu,1.05+i*.012);if(o.impact)hit(g,q('.big .m'));await wait(Math.max(230,500-i++*42))}
  q('.cells').innerHTML='';q('.lab').textContent='';
  for(const[t,n,x,ch,mu]of o.adds||AD){if(!ok())return;const k=q('.tk');k.hidden=false;$('img',k).src=I('t-'+t);$$('b',k)[0].textContent=n;$$('b',k)[1].textContent=x;anim(k,[{transform:'translateY(-60%)',opacity:0},{transform:'translateY(5%)',opacity:1},{transform:'none'}],200,4);await wait(280);if(!ok())return;const g=ch*mu-v;v=ch*mu;own(v,ch,mu,1.06);hit(g,q('.big .m'));await wait(620)}
  if(!ok())return;q('.tk').hidden=true;q('.cap').hidden=true;await Promise.all([anim(q('.big .c'),[{transform:'none'},{transform:'translateX(-8%)'},{transform:'translateX(56%)'}],300,5).finished,anim(q('.big .m'),[{transform:'none'},{transform:'translateX(8%)'},{transform:'translateX(-56%)'}],300,5).finished]);
  if(!ok())return;big.hidden=true;const p=q('.prod');p.textContent=F(v);p.hidden=false;pulse(p,1.3);await wait(850);if(!ok())return;
  const S=R.clientWidth/1440;await anim(p,[{transform:'none'},{transform:`translate(${(174-725)*S}px,${(384-410)*S}px) scale(.2)`}],360,8).finished;if(!ok())return;p.hidden=true;R.classList.remove('counting');pulse(q('.sco'),1.25);if(v>=o.target){pulse(q('.psc'),1.12);if(o.impact)hit(v,q('.psc'),true)}await wait(1900);if(ok())q('.cap').hidden=true}
 own(0,'0','0');return{play,reset,o}}
const playBtn=(id,f)=>{const b=document.createElement('button');b.textContent='Play the Tally';b.className='pb';b.onclick=()=>{show($('#'+id),'new');f()};$('#x-'+id).append(b)};

fresh('tally',LV+ui()+oldLeft);setUi('tally','dusk');live($('#s-tally canvas.bg'),null);const R1=rig('tally',{target:30000});playBtn('tally',R1.play);once('tally',R1.play);
let rf=0;setInterval(()=>{const r=$('#reel');if(r.offsetParent===null||calm)return;rf=(rf+1)%42;const f=Math.min(35,rf);r.style.backgroundPosition=`${f%6*20}% ${(f/6|0)*20}%`},240);

fresh('loud',LV+ui()+oldLeft+`<div class="a num" id="tn" style="${at(1330,264,78,20)}"></div>`);setUi('loud','dusk');live($('#s-loud canvas.bg'),null);const R2=rig('loud',{target:30000,impact:1});
let bootL=0;opts('loud','Same Tally, owing',['600,000','120,000','30,000'],i=>{R2.o.target=[6e5,12e4,3e4][i];R2.reset();$('#tn').textContent=F(R2.o.target);if(bootL)R2.play()},2);bootL=1;playBtn('loud',R2.play);

/* ---- the left panel with everything above ---- */
const FE=[[0,1,2,'Chain',46,7],[3,4,5,'Chain',98,15],[0,3,6,'Prism',142,23],[1,4,7,'Prism',181,32],[2,4,6,'Prism',214,41]],FA=[['shard_lamp','Shard Lamp','×2.55 Mult',214,104.6],['snowball','Snowball','+40 Chips',254,104.6],['snowball','Snowball','+13 Mult',254,117.6]];
const tick=(n,c)=>`<span class="tks">${`<i style="background:${c}"></i>`.repeat(n)}</span>`;
/* The round's three lanterns, drawn pixel by pixel: Dusk and Midnight in amber paper, the Collector's larger and red.
   hour = the round being played: earlier lanterns have burnt out, that one is lit, later ones wait dark. */
const lanterns=hour=>{const out=[],P=(x,y,w,h,c)=>out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
 for(let x=0;x<50;x++)P(x,(1+1.6*Math.sin(x/49*Math.PI))|0,1,1,'#8a7a5a');
 [[8,7,0],[22,7,1],[39,9,2]].forEach(([cx,h,i])=>{const st=i<hour?0:i===hour?1:2,big=i>1,hw=big?[3,4,5,5,5,5,5,4,3]:[2,3,4,4,4,3,2],top=5;
  const [edge,rib,body,hi]=st===2?['#2f2950','#241f40','#2a2449','#3a3362']:big?(st?['#a3231a','#c8402a','#e85a38','#ff8a52']:['#4d1a1c','#5e2220','#702a24','#84372c']):st?['#b8661c','#dc8a2c','#f5ab45','#ffcf78']:['#54331f','#633d24','#74492b','#875834'];
  const cap=st===2?'#4d4568':st?'#ffd98a':'#8a7a5a';
  out.push(`<g class="ln${st===1?' on':''}" style="transform-origin:${cx+.5}px 3px">`);
  if(st===1)out.push(`<circle cx="${cx+.5}" cy="${top+h/2}" r="${h+3}" fill="${big?'#ff6a3a':'#ffb45a'}" opacity=".16"/><circle cx="${cx+.5}" cy="${top+h/2}" r="${h}" fill="${big?'#ff6a3a':'#ffb45a'}" opacity=".2"/>`);
  P(cx,2,1,2,'#8a7a5a');P(cx-1-(big?1:0),top-1,3+(big?2:0),1,cap);
  hw.forEach((w,y)=>{const Y=top+y;P(cx-w,Y,w*2+1,1,y%2?rib:body);P(cx-w,Y,1,1,edge);P(cx+w,Y,1,1,edge);if(y%2===0)P(cx-w+1,Y,1,1,hi)});
  if(st===1){P(cx-1,top+2,3,h-3,'#ffe39a');P(cx,top+1,1,h-2,'#fff6d2')}
  P(cx-1-(big?1:0),top+h,3+(big?2:0),1,cap);P(cx,top+h+1,1,big?4:3,st===2?'#4d4568':big?'#c8402a':'#b0662a');if(big&&st!==2){P(cx-1,top+h+3,1,2,'#8f2616');P(cx+1,top+h+3,1,2,'#8f2616')}
  out.push('</g>')});
 return`<svg class="lans" viewBox="0 0 50 20" shape-rendering="crispEdges" role="img" aria-label="Round ${hour+1} of 3">${out.join('')}</svg>`};
const newLeft=`<div class="a nl" style="${at(16,82,316,638)}"><div class="who"></div><div class="led">${scale(.86)}<div class="sco num"><b></b><span></span></div></div><div class="lpl">${plate(0,0,132,44,24)}</div><div class="cnt"><div>Tallies ${tick(3,'#4cc7a0')}<b class="num" style="color:var(--chips)">3</b></div><div>Burns ${tick(2,'#ff8a70')}<b class="num" style="color:#ff8a70">2</b></div><div>Purse<b class="num" style="color:var(--g2)">$23</b></div><div>Tithe<b class="num">$11</b></div></div><div class="fo"><div><img src="${I('f-ink')}" alt="">Ink Brush</div><div><img src="${I('f-dice')}" alt="">Dice Brush</div></div></div>`;
fresh('left',LV+ui('left')+newLeft);const LL=live($('#s-left canvas.bg'),'ferryman'),R3=rig('left',{target:36300,impact:1});
const LW=[['ferryman','ferryman',`${lanterns(2)}<div class="hd">Night 5 <span>/ 8</span></div><div class="fz t">The Collector</div><div class="nm"><img src="${I('c-ferryman')}" alt=""><b>The Ferryman</b></div><p>Before each Tally he takes the highest-numbered tile on the Loom as his fare: it scores nothing, and its lines stay open. Asks for 40% less.</p><p class="nw">This Tally: your 9 of Moons, bottom right.</p>`,36300,FE,FA],['dusk',null,`${lanterns(0)}<div class="hd">Night 5 <span>/ 8</span></div><div class="fz t">Dusk</div><div class="nm"><img src="${I('c-spider')}" alt=""><span>Collector: <b>The Spider</b></span></div><div class="sk">Skip Dusk for a <b>Leaf Tag</b></div>`,30000,LN,AD],['dusk',null,`${lanterns(1)}<div class="hd">Night 5 <span>/ 8</span></div><div class="fz t">Midnight</div><div class="nm"><img src="${I('c-spider')}" alt=""><span>Collector: <b>The Spider</b></span></div><div class="sk">Skip Midnight for a <b>Leaf Tag</b></div>`,52900,LN,AD]];
let bootF=0;opts('left','Round',['Collector','Dusk','Midnight'],i=>{const[u,s,h,t,l,a]=LW[i];setUi('left',u);LL.set(s);$('#s-left .who').innerHTML=h;$('#s-left .who').classList.toggle('boss',!i);Object.assign(R3.o,{target:t,lines:l,adds:a});R3.reset();if(bootF)R3.play()});bootF=1;playBtn('left',R3.play);

/* ---- cloth ---- */
const DY={Coins:'#e8b04a',Moons:'#4a6fd0',Knots:'#c8402a'},IV='#f0e4c6',SU=Object.keys(DY),HR=['Dusk','Midnight','Collector'];
const MO=[['Chain',(x,y)=>(x+y)%6<3],['Pair',(x,y)=>x%8<4],['Stair',(x,y)=>((x>>1)+y)%4<2],['Echo',(x,y)=>x%4<2&&y%4<2||y%4>2],['Triad',(x,y)=>(x>>2)%3],['Prism',(x,y)=>(x-y+60)%6<3]],DIA=(x,y)=>Math.abs(x%12-6)+Math.abs(y-3)<4;
function cloth(seed,n,end){const R=rng(seed),W=72,rows=[],bands=[],fav=SU[seed%3];
 for(let r=0;r<n;r++){const boss=r%3===2,m=MO[R()*6|0],s=R()<.5?fav:SU[R()*3|0],h=boss?9:5+(R()*3|0),a=DY[s],b=boss?['#8f2616','#1d2c5e','#4a1a3a','#0f4a3c'][R()*4|0]:R()<.6?IV:'#1d2c5e',f=boss?DIA:m[1],from=rows.length;
  if(boss)rows.push(()=>'#e8b04a');for(let y=0;y<h;y++)rows.push(x=>{const v=f(x,y);return v===2?IV:v?a:b});rows.push(boss?()=>'#e8b04a':x=>x%2?'#2a2150':'#3b3466');bands.push({y:from,h:rows.length-from,t:`Night ${1+(r/3|0)}, ${HR[r%3]}: ${m[0]} in ${s}`})}
 if(end===1)for(let i=0;i<5;i++)rows.push(x=>i%4?'#e8b04a':(x%4<2?IV:'#e8b04a'));
 const pad=14,c=document.createElement('canvas');c.width=W;c.height=rows.length+pad;const g=c.getContext('2d'),put=(x,y,k)=>{g.fillStyle=k;g.fillRect(x,y,1,1);if((x+y)%2){g.fillStyle='#0000001f';g.fillRect(x,y,1,1)}};
 rows.forEach((f,y)=>{for(let x=0;x<W;x++)put(x,y,x<2||x>W-3?'#241c49':f(x))});for(let x=1;x<W;x+=2){const k=end===1?8:end===0?2+R()*12:14;for(let y=0;y<k;y++)put(x+(end===0&&R()<.18?1:0),rows.length+y,end===1?'#e8b04a':end===0?[IV,'#c8402a','#e8b04a','#4a6fd0'][x%4]:'#8a80b8')}
 return{c,h:c.height,bands,seed,n,end}}
const roller=(x,y,w)=>`<div class="a rol" style="${at(x,y,w,20)}"></div>`;
const put=(k,x,y,s,clip)=>{const d=document.createElement('div');d.className='a clo';const H=clip?Math.min(clip,k.h*s):k.h*s;d.style.cssText=at(x,y,72*s,H);k.c.style.cssText=`position:absolute;left:0;bottom:0;width:100%;height:calc(var(--p)*${k.h*s})`;d.append(k.c);return d};
fresh('cloth','<div id="cb" class="a" style="inset:0"></div>');let ct=0;const RUNS=[[5,24,1],[12,11,0],[33,24,1],[48,7,0],[61,17,0],[77,24,1],[83,5,0]];
async function grow(box,seed,n,end,x,y,s,clip){const me=++ct,a=cloth(seed,n-1),b=cloth(seed,n,end),ok=()=>me===ct,host=$('.host',box);host.innerHTML='';const da=put(a,x,y,s,clip);host.append(da);await wait(700);if(!ok())return;
 host.innerHTML='';const db=put(b,x,y,s,clip);host.append(db);const cut=b.h-b.bands[n-1].y;if(calm)return;const sh=document.createElement('i');sh.className='sh';db.append(sh);
 for(let k=cut;k>0;k-=1){if(!ok())return;b.c.style.clipPath=`inset(0 0 ${k/b.h*100}% 0)`;sh.style.cssText=`bottom:calc(var(--p)*${k*s});left:${(cut-k)*17%80}%`;await wait(42)}b.c.style.clipPath='';sh.remove()}
const shotOf=n=>`<img class="a shot" src="${I(n)}" alt="" style="${at(0,0,1440,900)}">`;
const note=(x,y,w,t)=>`<div class="a cn" style="${at(x,y,w)}">${t}</div>`;
const CV4=[
()=>{$('#cb').innerHTML=`<div class="a" style="inset:0;--ui:url(${I('ui-dusk')})">${LV+ui()+oldLeft}</div><div class="a fz" style="${at(1134,486)+fs(18)}">Tonight’s cloth</div>${roller(1150,514,244)}<div class="host"></div>`;const s=live($('#cb canvas.bg'),null);cbl=s;$('#cb .sco b').textContent='0';$('#cb .sco span').textContent='/ 30,000';$('#cb .psc').style.setProperty('--a','13deg');$('#cb .host').append(put(cloth(21,12),1164,532,3,176))},
()=>{$('#cb').innerHTML=shotOf('ui-reward')+roller(1052,176,248)+'<div class="host"></div>'+note(1052,646,300,'<b>Night 3, Dusk</b><br>Chain was your best pattern, mostly in Coins.');grow($('#cb'),20,7,undefined,1068,194,3,440)},
()=>{const w=endK;$('#cb').innerHTML=shotOf(w?'now-win':'now-lose')+roller(1186,134,232)+'<div class="host"></div>'+note(1186,w?690:560,232,w?'All 24 rounds, finished with a gold hem.':'Eleven rounds, cut loose where you fell.');grow($('#cb'),w?5:12,w?24:11,w,1212,152,w?2.5:2.5,520)},
()=>{$('#cb').innerHTML=shotOf('ui-records')+`<div class="a" style="${at(0,122,1440,778)}background:#0e0c1d"></div>`+`<div class="a otab" style="${at(158,73,110,36)}">Overview</div><div class="a fz ctab" style="${at(732,72)}">Cloths</div>${roller(150,150,830)}<div class="host"></div><div class="a" id="cdet" style="${at(1010,150,300)}"></div>`;
  RUNS.forEach((r,i)=>{const k=cloth(...r),d=put(k,166+i*116,168,1.4);const b=document.createElement('button');b.className=d.className+' hit';b.style.cssText=d.style.cssText;b.append(k.c);b.setAttribute('aria-label',`Run ${i+1}, ${r[2]?'won':'fell on Night '+(1+((r[1]-1)/3|0))}`);b.onclick=()=>det2(r);$('#cb .host').append(b)});det2(RUNS[0])}];
let cbl=null,endK=1;
function det2(r){const k=cloth(...r),D=$('#cdet'),s=Math.min(3.2,560/k.h);D.innerHTML=`<div class="fz" style="${fs(24)}color:var(--g2)">${r[2]?'Paid in full':'Fell on Night '+(1+((r[1]-1)/3|0))}</div><div class="bd" style="${fs(16)}color:var(--mut);min-height:2.9em">Point at a band to see its round.</div>`;const d=put(k,0,70,s);D.append(d);const f=e=>{const b=d.getBoundingClientRect(),y=(e.clientY-b.y)/b.height*k.h,h=k.bands.find(q=>y>=q.y&&y<q.y+q.h);if(h)$('.bd',D).textContent=h.t};d.onmousemove=f;d.onclick=f}
{const w=document.createElement('div');w.className='seg we';w.hidden=true;w.innerHTML='<span class="lbl">Ending</span><button aria-pressed="true">Won</button><button aria-pressed="false">Lost</button>';$('#x-cloth').append(w);$$('button',w).forEach((b,i)=>b.onclick=()=>{press(w,i);endK=i?0:1;CV4[2]()})}
let cview=0;const wins=opts('cloth','Moment',['In a round','Round settled','Run ends','In Records'],i=>{cview=i;ct++;if(cbl){lives.splice(lives.indexOf(cbl),1);cbl=null}$('#x-cloth .we').hidden=i!==2;CV4[i]()},0);
$('#x-cloth').append($('#x-cloth .we'));

/* ---- compare, votes ---- */
function show(sec,v){$$('.seg [data-v]',sec).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('.now',sec).hidden=v!=='now';$('.new',sec).hidden=v==='now'}
$$('.seg [data-v]').forEach(b=>b.onclick=()=>show(b.closest('section'),b.dataset.v));
/* Feedback: one database document per item and round (r2-title is round two; round one had no prefix), so Claude can read it and it follows the owner between devices.
   This browser keeps a copy too: `dirty` marks what the database has not confirmed yet. */
const KEY='dttm.polish.feedback.r2',items={};
$$('.note textarea').forEach(t=>items[t.dataset.id]={t,title:t.dataset.t,radios:$$(`input[name="v-${t.dataset.id}"]`),vote:'',note:'',dirty:false});
const all=Object.entries(items),say=t=>{if($('#sv').textContent!==t)$('#sv').textContent=t};
try{const mine=JSON.parse(localStorage.getItem(KEY))||{};for(const[id,o]of all){const m=mine[id];if(m)Object.assign(o,{vote:m.vote||'',note:m.note||'',dirty:!!m.dirty})}}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(all.map(([id,o])=>[id,{vote:o.vote,note:o.note,dirty:o.dirty}]))))}catch{}};
const fillIn=o=>{o.radios.forEach(r=>r.checked=r.value===o.vote);if(o.t.value!==o.note)o.t.value=o.note};
const count=()=>{const v=all.filter(([,o])=>o.vote).length,n=all.filter(([,o])=>o.note.trim()).length;$('#cnt').textContent=v||n?`${v} of ${$$('.vote').length} picked, ${n} note${n===1?'':'s'}`:'No picks yet'};
let col=null,ready=false,off=false;
const status=()=>say(!all.some(([,o])=>o.dirty)?(ready&&all.some(([,o])=>o.vote||o.note)?'Saved':''):off?'Kept in this browser only':'Saving…');
async function push(id){const o=items[id];clearTimeout(o.timer);if(!ready||!o.dirty||o.busy)return;
 o.busy=true;const sent={title:o.title,vote:o.vote,note:o.note,at:Date.now()};let ok=true;
 try{await col.doc(id).set(sent);off=false;if(o.vote===sent.vote&&o.note===sent.note)o.dirty=false}catch{ok=false;off=true}
 o.busy=false;keep();status();if(o.dirty)o.timer=setTimeout(()=>push(id),ok?300:8000)}
const edit=(id,wait)=>{const o=items[id];o.dirty=true;keep();count();status();clearTimeout(o.timer);o.timer=setTimeout(()=>push(id),wait)};
for(const[id,o]of all){fillIn(o);o.t.oninput=()=>{o.note=o.t.value;edit(id,700)};o.t.onblur=()=>push(id);o.radios.forEach(r=>r.onchange=()=>{o.vote=r.value;edit(id,0)})}
const flush=()=>all.forEach(([id])=>push(id));addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
count();status();
(async()=>{const wait=setTimeout(()=>{if(!ready){off=true;status()}},10000);
 try{const db=window.claude&&await window.claude.use('db');if(!db)throw 0;col=db.collection('feedback');
  col.onSnapshot(s=>{if(s.metadata&&s.metadata.fromCache&&!ready)return;clearTimeout(wait);off=false;
   s.docs.forEach(d=>{const o=items[d.id],x=d.data();if(!o||o.dirty||o.busy)return;o.vote=String(x.vote||'');o.note=String(x.note||'');fillIn(o)});
   keep();count();if(!ready){ready=true;flush()}status()},()=>{off=true;status()})
 }catch{clearTimeout(wait);off=true;status()}})();
$('#copy').onclick=async()=>{const line=([id,o])=>{const n=o.note.trim();return(o.radios.length?`${o.vote||'(no pick)'}: `:'')+o.title+(n?'\n  '+n.replace(/\n/g,'\n  '):'')};
 const t='Polish proposals, round two, my feedback\n'+all.filter(([,o])=>o.radios.length||o.note.trim()).map(line).join('\n');
 try{await navigator.clipboard.writeText(t);$('#copy').textContent='Copied';setTimeout(()=>$('#copy').textContent='Copy my feedback',1600)}catch{$('#fallback').hidden=false;$('#picks').value=t;$('#picks').select()}};
}
