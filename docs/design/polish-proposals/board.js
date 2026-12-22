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
  s.stars=Array.from({length:W*H/330|0},()=>[R()*W|0,R()*hz*.86|0,R()]);s.sc=sc;s.hz=hz;return c}
function draw(s,t){const {cv,o,g}=s;const cw=cv.clientWidth,ch=cv.clientHeight;if(!cw)return;const W=o.w?o.w:Math.round(cw/(cw<700?3:4)),H=Math.round(W*ch/cw);
  const key=[W,H,o.dawn,o.blood,o.base].join();if(key!==s.key){cv.width=W;cv.height=H;s.bg=still(s,W,H);s.key=key}
  if(calm)t=0;g.imageSmoothingEnabled=false;g.drawImage(s.bg,0,0);
  const fade=1-(o.dawn||0);for(const [x,y,r] of s.stars){if(r>fade)continue;const b=Math.sin(t/600+r*40)>.6-r*.5;g.fillStyle=b?(r<.3?'#ffd98a':'#efe6d2'):'#6d64a4';g.fillRect(x,y,1,1);if(b&&r<.06)g.fillRect(x-1,y,3,1),g.fillRect(x,y-1,1,3)}
  const n=o.lamps??8;if(n){const z=s.sc,A=W*(o.span||1);g.fillStyle='#5b4c8c';for(let x=0;x<A;x++){const u=(x/A*2)%1;g.fillRect(x,3*z+H*.13*4*u*(1-u)|0,1,1)}
    for(let i=0;i<n;i++){const u=(i+.5)/n,v=(u*2)%1,sw=Math.round(Math.sin(t/900+i*1.7)*1.2),x=(u*A|0)+sw,y=3*z+H*.13*4*v*(1-v)|0,lit=i<(o.lit??n)&&!(o.dawn>.6);
      if(lit){for(const [r,a] of [[17,.06],[11,.09]]){g.fillStyle=`rgba(255,150,70,${a})`;g.beginPath();g.arc(x,y+6*z,r*z*.8,0,7);g.fill()}}
      g.fillStyle=lit?'#e8b04a':'#4a3f6b';g.fillRect(x-2*z,y,4*z,z);g.fillRect(x-2*z,y+10*z,4*z,z);g.fillRect(x-(z>>1),y+11*z,z,3*z);
      g.fillStyle=lit?'#a3301f':'#2b2447';g.fillRect(x-4*z,y+z,8*z,9*z);g.fillStyle=lit?'#d65434':'#393061';g.fillRect(x-3*z,y+2*z,z,7*z);if(lit){g.fillStyle='#ffc460';g.fillRect(x-z,y+3*z,2*z,5*z)}}}
  const m=o.moon;if(m){const i=load('moon-'+m.f),d=m.d,x=Math.round(m.x*W),y=Math.round(m.y*H+Math.sin(t/1400)*2);
    for(const [k,a] of [[1.5,.05],[1.26,.07],[1.08,.1]]){g.fillStyle=`rgba(255,${o.blood?90:214},${o.blood?60:150},${a})`;g.beginPath();g.arc(x,y,d*k/2+3,0,7);g.fill()}
    if(i.complete)g.drawImage(i,x-(d>>1),y-(d>>1),d,d);
  }
  g.drawImage(s.rf,0,0);
  for(const [x,y,z,r] of s.win){if(r<(o.dark||0))continue;g.fillStyle=Math.sin(t/900+r*60)>-.9?'#ffbe5a':'#c98236';g.fillRect(x,y,z,z)}
}
let last=0;(function loop(t){if(t-last>=FR){last=t;for(const s of scenes)if(s.on&&s.cv.isConnected)draw(s,t)}if(!calm)requestAnimationFrame(loop)})(1e3);
const redraw=s=>draw(s,performance.now());
const bg=(id,o)=>{const s=sky($('#s-'+id+' canvas.bg'),{w:360,...o});redraw(s);return s};
const CV='<canvas class="bg" aria-hidden="true"></canvas>';
for(const f of ['grin','smug','greedy','impatient','stunned','laugh','paid','furious']){const i=load('moon-'+f);i.addEventListener('load',()=>calm&&scenes.forEach(redraw))}

/* ---- title ---- */
const small=()=>innerWidth<760,H=sky($('#hero'),{moon:{x:.72,y:.43,d:180,f:'grin'},lit:5,seed:11,quiet:.34});
const size=()=>{const c=$('#hero'),hi=Math.round(c.clientHeight/(c.clientWidth<700?3:4));Object.assign(H.o.moon,small()?{x:.5,y:.25,d:90}:{x:.72,y:.45,d:hi>175&&innerWidth>1000?135:90});redraw(H)};size();addEventListener('resize',size);
const pick=b=>{H.o.moon.f=b.dataset.f;$('#menu i').style.transform=`translateY(${b.offsetTop+b.offsetHeight/2-6}px)`;redraw(H)};
$$('#menu button').forEach(b=>{b.onmouseenter=b.onfocus=b.onclick=()=>pick(b)});pick($('#menu button'));
fresh('title',CV+`<img class="a" src="img/title.png" alt="" style="${at(96,232,620)}image-rendering:auto"><div class="a" id="tm" style="${at(96,372)}display:grid;justify-items:start;gap:calc(var(--p)*12)">`+['New Run','Daily Moon','Endless Week','Training','Collection','Records'].map((n,i)=>`<button class="hit fz" data-f="${['grin','smug','greedy','impatient','stunned','laugh'][i]}" style="${i?fs(34)+'text-shadow:0 2px 0 #06040e':fs(46)+'background:var(--red);padding:.3em .8em;box-shadow:inset 0 .06em 0 #ef6a4a,0 .16em 0 #5b160d;margin-bottom:.4em'}">${n}</button>`).join('')+`</div><div class="a num" style="${at(96,846)+fs(18)}color:var(--mut)">Best: Night 5 of 8</div>`);
const T=bg('title',{moon:{x:.72,y:.5,d:135,f:'grin'},lit:5,seed:11,quiet:.3});
$$('#tm button').forEach(b=>b.onmouseenter=b.onfocus=b.onclick=()=>{T.o.moon.f=b.dataset.f;$$('#tm button').forEach(x=>x.style.color=x===b&&x.previousElementSibling?'var(--g2)':'');redraw(T)});

/* ---- satchels ---- */
const SA=[['plain','Plain Satchel','Coins, Moons and Knots, 1 to 9. The honest way to owe the Moon.'],['lantern','Lantern Satchel','Start with a random common Spirit Tile and +1 Spirit slot.'],['tide','Tide Satchel','No Knots. Two of every Moon. Threads, Chains and Echoes come easily.'],['merchant','Merchant’s Purse','Start with $14, but every tithe is $3 higher.'],['gambler','Gambler’s Pouch','Reach Night 5 to open it.'],['ascetic','Ascetic’s Bowl','Win a run to open it.'],['scribe','Scribe’s Case','Win on Debt 2 or higher to open it.'],['festival','Festival Satchel','Win with the Plain Satchel to open it.'],['pearl','Pearl Satchel','Win with the Lantern Satchel to open it.']];
function satch(k){const s=SA[k],lock=k>3;
 $('#sat').innerHTML=pic('satchel-'+s[0],560,300,320,320,lock?'sil':'')+`<div class="a" style="${at(300,622,840)}text-align:center"><div class="fz" style="${fs(50)}color:var(--g2)">${s[1]}</div><div style="${fs(25)}margin-top:.3em">${s[2]}</div></div>`;
 $$('#rail button').forEach((b,i)=>b.setAttribute('aria-pressed',i===k))}
fresh('setup',CV+`<div class="a" style="${at(0,64,1440,14)}background:#5a2f22;box-shadow:0 calc(var(--p)*5) 0 #2b1512"></div><div id="rail">`+SA.map((s,i)=>`<button class="hit a" aria-label="${s[1]}" style="${at(54+i*150,70,132,190)}"><span class="a" style="left:50%;top:0;width:calc(var(--p)*4);height:calc(var(--p)*${48+i%3*18});background:#8a6a4a"></span><img src="${I('satchel-'+s[0])}" alt="" class="${i>3?'sil':''}" style="position:absolute;left:0;top:calc(var(--p)*${40+i%3*18});width:100%"></button>`).join('')+`</div><div class="a" style="${at(500,270,440,370)}background:radial-gradient(closest-side,#ffd98a40 0 38%,#ffd98a24 38% 62%,#ffd98a12 62% 98%,#0000 98%)"></div><div id="sat"></div><div class="a" style="${at(330,772)}display:flex;gap:calc(var(--p)*12);align-items:center"><span class="fz" style="${fs(26)}margin-right:.4em">Debt</span>`+[1,2,3,4,5,6,7,8].map(n=>`<span class="num" style="${fs(28)}width:calc(var(--p)*58);height:calc(var(--p)*58);display:grid;place-items:center;background:${n<2?'var(--red)':'#17142c'};color:${n<2?'#fff':'#8d86ad'};box-shadow:0 0 0 calc(var(--p)*3) ${n<2?'#ffd98a':'#3b3466'}">${n}</span>`).join('')+`</div><div class="a fz" style="${at(1010,768)+fs(32)}background:var(--red);padding:.45em 1em;box-shadow:0 calc(var(--p)*7) 0 #5b160d">Begin the Night</div>`);
bg('setup',{base:.96,lamps:0,seed:3});$$('#rail button').forEach((b,i)=>b.onclick=()=>satch(i));satch(0);

/* ---- stall ---- */
const X=328,Y=187;
fresh('stall',`<img class="shot a" src="${I('now-shop')}" alt="" style="${at(0,0,1440,900)}"><div class="a" style="${at(X+4,Y+3,624,634)}overflow:hidden;background:linear-gradient(#2a1a44 0 30%,#241640 30% 55%,#1c1232 55%)">
<div class="a" style="${at(0,0,624,86)}background:repeating-linear-gradient(90deg,#b8341f 0 calc(var(--p)*52),#efe6d2 calc(var(--p)*52) calc(var(--p)*104))"></div>`+Array.from({length:12},(_,i)=>`<div class="a" style="${at(i*52,86,52,24)}background:${i%2?'#cfc3a5':'#8f2616'};clip-path:polygon(0 0,100% 0,100% 50%,80% 50%,80% 100%,20% 100%,20% 50%,0 50%)"></div>`).join('')+
[70,545].map(x=>`<div class="a" style="${at(x-70,120,150,150)}background:radial-gradient(closest-side,#ff964655 0 35%,#ff96462e 35% 65%,#ff964614 65% 98%,#0000 98%)"></div><div class="a" style="${at(x-17,150,42,56)}background:linear-gradient(90deg,#a3301f 0 20%,#d65434 20% 38%,#ffc460 38% 62%,#a3301f 62%);box-shadow:0 calc(var(--p)*-9) 0 calc(var(--p)*-6) #e8b04a,0 calc(var(--p)*9) 0 calc(var(--p)*-6) #e8b04a"></div>`).join('')+
`<button class="hit a" id="wil" aria-label="Poke Wilbur" style="${at(152,118,320,320)}"><img src="${I('wilbur')}" alt="" style="width:100%"></button>
<div class="a" style="${at(0,424,624,30)}background:#9a5b36;box-shadow:inset 0 calc(var(--p)*5) 0 #c98050"></div><div class="a" style="${at(0,454,624,190)}background:repeating-linear-gradient(90deg,#5a2f22 0 calc(var(--p)*100),#4a251b calc(var(--p)*100) calc(var(--p)*104))"></div>
<div id="wares">`+[['t-jade_frog','Jade Frog','+3 Mult for each scoring line that contains a Coin.',8,20],['t-lucky_envelope','Lucky Red Envelope','At the end of each Night, create a random Fortune.',9,424]].map(([n,t,d,c,x])=>`<button class="hit a ware" data-t="${t}" data-d="${d}" aria-label="${t}" style="${at(x,272,176,176)}"><img src="${I(n)}" alt="" style="width:100%"><span class="tag" style="left:50%;bottom:calc(var(--p)*-46)">$${c}</span></button>`).join('')+`</div><div class="a" id="wtx" style="${at(20,508,584,112)}background:#1a1030;box-shadow:0 0 0 calc(var(--p)*3) #c98050;padding:calc(var(--p)*12) calc(var(--p)*18)"></div></div>`);
const wtx=(t,d)=>$('#wtx').innerHTML=`<div class="fz" style="${fs(28)}color:var(--g2)">${t}</div><div style="${fs(21)}line-height:1.3">${d}</div>`;
wtx('On the counter tonight','Pick something up. Reroll swaps both.');
$$('.ware').forEach(b=>b.onclick=()=>{$$('.ware img').forEach(i=>i.style.transform='');$('img',b).style.transform='translateY(-9%)';$('#wil img').src=I('wilbur-glad');wtx(b.dataset.t,b.dataset.d)});
$('#wil').onclick=()=>{$('#wil img').src=I('wilbur');wtx('Wilbur','(His line for tonight goes here, once per market, as now.)')};

/* ---- endings ---- */
fresh('end',CV+'<div id="endt"></div>');const E=bg('end',{moon:{x:.7,y:.4,d:90,f:'paid'},dawn:.85,seed:11,quiet:.36});
$('#x-end').innerHTML='<button data-e="1" aria-pressed="true">Debt paid</button><button data-e="0" aria-pressed="false">Debt unpaid</button>';
const ends=[{h:'The Moon Collects',q:'That was a first attempt. I have framed worse. Not many, but some.',r:[['Nights settled','3 of 8'],['The Spider wanted','17,400'],['Still owed','17,400']],s:'UNPAID',c:'#b8341f',b:'New Run',now:'lose'},{h:'Dawn, Debt-Free',q:'The books balance. I may need a moment.',r:[['Nights settled','8 of 8'],['Tithes paid','$81'],['Still owed','0']],s:'PAID IN FULL',c:'#16805f',b:'Keep Weaving',now:'win'}];
function ending(k){const e=ends[k];Object.assign(E.o,k?{dawn:.85,blood:0,dark:0,moon:{x:.74,y:.36,d:90,f:'paid'}}:{dawn:0,blood:.8,dark:.86,lit:0,moon:{x:.74,y:.47,d:180,f:'laugh'}});if(k)delete E.o.lit;redraw(E);
 $('#s-end .now img').src=I('now-'+e.now);$$('#x-end button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.e===k));
 $('#endt').innerHTML=`<div class="a" style="${at(80,226,640)}"><div class="fz" style="${fs(74)}text-shadow:0 .06em 0 #06040e">${e.h}</div><div style="${fs(27)}font-style:italic;margin:.5em 0 1em;text-shadow:0 1px 0 #06040e">“${e.q}”</div><div style="background:#f6eedc;color:#1a1433;padding:calc(var(--p)*26) calc(var(--p)*30);width:calc(var(--p)*480);position:relative" class="num">${e.r.map(r=>`<div style="display:flex;justify-content:space-between;${fs(22)}line-height:1.8"><span>${r[0]}</span><span>${r[1]}</span></div>`).join('')}<div style="${fs(30)}color:${e.c};border:calc(var(--p)*4) solid;display:inline-block;padding:0 .5em;transform:rotate(-5deg);margin-top:.5em">${e.s}</div></div><div class="fz" style="${fs(32)}display:inline-block;background:var(--red);padding:.45em 1em;box-shadow:0 .2em 0 #5b160d;margin-top:1em">${e.b}</div></div>`}
$$('#x-end button').forEach(b=>b.onclick=()=>ending(+b.dataset.e));ending(1);

/* ---- the round: real screenshot parts over the new sky ---- */
const round=(boss,o='')=>{const p=boss?'b':'p';return CV+`<div class="a" id="${o}pal" style="inset:0"></div>`+[['p-rack',14,10,686,64],['p-btn',1200,20,226,44],[p+'-left',14,80,320,642],['p-hand',14,730,1412,160]].map(r=>pic(...r,'shot pan')).join('')+`<div class="a pan" style="${at(1116,80,310,boss?374:414)}overflow:hidden;box-shadow:0 calc(var(--p)*4) 0 var(--line)"><img class="shot" src="${I(p+'-right')}" alt="" style="width:100%"></div>`+pic(p+'-loom',463,185,525,433,'shot loom')};
fresh('moon',round()+`<img class="a" id="mf" src="${I('moon-smug')}" alt="" style="${at(1181,510,180)}"><div class="a num" id="md" style="${at(40,366,270,36)}background:#120f24;text-align:center;${fs(25)}"></div>`);
const M=bg('moon',{lamps:0,base:.98,seed:5});
$('#x-moon').innerHTML='<label for="paid">Debt paid <input type="range" id="paid" min="0" max="110" value="20"></label><label for="used">Tallies spent <input type="range" id="used" min="0" max="3" value="0"></label>';
const moon=()=>{const p=+$('#paid').value,u=+$('#used').value;$('#mf').src=I('moon-'+(p>=100?'paid':u>2?'laugh':p>74?'stunned':p>40?'impatient':'smug'));$('#mf').style.top=`calc(var(--p)*${505+u*14})`;M.o.dawn=u*.24;$('#md').innerHTML=`${(p*300).toLocaleString('en-US')} <span style="color:#ff8a70">/ 30,000</span>`;redraw(M)};
$('#paid').oninput=$('#used').oninput=moon;moon();

/* ---- collectors ---- */
const CO=[['spider','The Spider','Only the four lines through the center score.','#463935'],['carousel','The Carousel','The eight outer tiles ride one step clockwise before the Loom is read.','#5a1626'],['star_eater','The Star Eater','Your highest-level pattern scores at level 1.','#4a1f50'],['ox','The Ox','One fewer Tally this round.','#4f3226'],['moon_herself','The Moon Herself','Lines that scored in your last Tally rest for the next one.','#6e5a34']];
let bt=0;async function enter(k){const me=++bt,[id,n,r,c]=CO[k],e=$('#ent'),ok=()=>me===bt;$$('#x-boss button').forEach((b,i)=>b.setAttribute('aria-pressed',i===k));
 $('#bcorner').hidden=true;$('#blab').innerHTML=pic('c-'+id,30,104,30,30)+`<span class="a fz" style="${at(74,108)+fs(16)}">${n}</span><span class="a" style="${at(38,136,280)+fs(13.5)}line-height:1.25;color:#b4adcf">${r}</span>`;
 e.hidden=false;e.style.background='#06040e';e.innerHTML=`<div class="a" id="ray" style="inset:0;opacity:0;background:repeating-conic-gradient(from 0deg at 50% 44%,${c} 0 9deg,#140d1e 9deg 18deg)"></div><img class="a" id="big" src="${I('c-'+id)}" alt="" style="${at(464,120,512)}filter:brightness(0)"><div class="a" id="nm" hidden style="${at(0,610,1440)}background:#06040e;text-align:center;padding:calc(var(--p)*18) 0 calc(var(--p)*24);border-block:calc(var(--p)*5) solid var(--red)"><div class="fz" style="${fs(84)}color:var(--g2)">${n}</div><div style="${fs(29)}">${r}</div></div>`;
 await wait(280);if(!ok())return;$('#ray').style.opacity=1;await wait(520);for(const b of [.3,.6,1]){if(!ok())return;$('#big').style.filter=`brightness(${b})`;await wait(110)}
 if(!ok())return;$('#nm').hidden=false;if(!calm)$('#nm').animate([{transform:'translateX(-100%)'},{transform:'translateX(3%)'},{transform:'none'}],{duration:240,easing:'steps(5)'});await wait(calm?1200:1350);if(!ok())return;settle(id)}
function settle(id){const c=$('#bcorner');$('#ent').hidden=true;c.src=I('c-'+id);c.hidden=false}
fresh('boss',round(1)+`<div class="a" style="${at(28,96,304,108)}background:#2e0d1c"></div><div id="blab"></div><img class="a" id="bcorner" alt="" style="${at(1150,476,240)}"><div class="a" id="ent" style="inset:0"></div>`);
bg('boss',{lamps:0,base:.98,blood:.55,seed:9});$('#x-boss').innerHTML=CO.map(c=>`<button aria-pressed="false">${c[1]}</button>`).join('');
$$('#x-boss button').forEach((b,i)=>b.onclick=()=>enter(i));let cur=0;$('#ent').onclick=()=>{bt++;settle(CO[cur][0])};$$('#x-boss button').forEach((b,i)=>b.addEventListener('click',()=>cur=i));
$('#blab').innerHTML=`<span class="a fz" style="${at(40,108)+fs(16)}">The Spider</span><span class="a" style="${at(38,136,280)+fs(13.5)}line-height:1.25;color:#b4adcf">${CO[0][2]}</span>`;settle('spider');
let seen=0;new IntersectionObserver(e=>{if(e[0].isIntersecting&&!seen&&!calm){seen=1;enter(0)}},{threshold:.6}).observe($('#s-boss'));

/* ---- the count at the Loom ---- */
const plates=y=>`<div class="a num" id="pl" hidden style="${at(463,y,525,92)}display:flex;gap:calc(var(--p)*14);align-items:center"><span id="ch" style="flex:1;height:100%;display:grid;place-items:center;background:#10332a;color:var(--chips);${fs(52)}box-shadow:inset 0 calc(var(--p)*-6) 0 var(--chips),0 0 0 calc(var(--p)*4) #06040e">0</span><span style="${fs(34)}">×</span><span id="mu" style="flex:1;height:100%;display:grid;place-items:center;background:#2c1a40;color:var(--mult);${fs(52)}box-shadow:inset 0 calc(var(--p)*-6) 0 var(--mult),0 0 0 calc(var(--p)*4) #06040e">0</span></div>`;
fresh('tally',round()+`<div id="cells"></div>`+plates(626)+`<div class="a fz" id="lab" style="${at(463,120,525)}text-align:center;${fs(36)}color:var(--g2);text-shadow:0 2px 0 #06040e"></div><div class="a" id="tk" hidden style="${at(338,250,122)}text-align:center"><img alt="" style="width:100%"><b style="${fs(19)}display:block;line-height:1.1"></b><b class="num" style="${fs(20)}color:var(--mult)"></b></div><div class="a num" id="prod" hidden style="${at(445,330,561)}text-align:center;${fs(116)}line-height:1.3;color:var(--g2);background:#06040e;box-shadow:0 0 0 calc(var(--p)*5) var(--gold)"></div><div class="a num" id="own" style="${at(40,366,270,36)}background:#120f24;text-align:center;${fs(25)}">0 <span style="color:#ff8a70">/ 30,000</span></div>`);
const TS=bg('tally',{lamps:0,base:.98,seed:5});
const LN=[[0,1,2,'Chain',41,7],[3,4,5,'Chain',91,15],[6,7,8,'Chain',126,19],[0,3,6,'Prism',167,23],[1,4,7,'Prism',192,32],[2,5,8,'Prism',215,36],[0,4,8,'Prism',235,44],[2,4,6,'Prism',250,48]];
$('#x-tally').innerHTML='<button id="play">Play the Tally</button>';let tt=0;
const pulse=(e,k=1.1)=>!calm&&e.animate([{transform:`scale(${k})`},{transform:'scale(.98)'},{transform:'none'}],{duration:220,easing:'steps(4)'});
async function tally(){const me=++tt,st=$('#s-tally .new'),ok=()=>me===tt,pans=$$('.pan',st);$('#prod').hidden=$('#tk').hidden=true;$('#own').firstChild.data='0 ';$('#own').style.opacity=1;
 pans.forEach(p=>p.classList.add('dim'));$('#own').style.opacity=.22;$('#pl').hidden=false;$('#ch').textContent=$('#mu').textContent='0';if(!calm)$('#pl').animate([{transform:'translateY(-40%)',opacity:0},{transform:'translateY(6%)',opacity:1},{transform:'none'}],{duration:260,easing:'steps(5)'});await wait(420);
 let i=0;for(const [a,b,c,n,ch,mu] of LN){if(!ok())return;const d=Math.max(210,480-i++*42);$('#cells').innerHTML=[a,b,c].map(k=>`<div class="a" style="${at(567+k%3*109,272+(k/3|0)*109,99,101)}box-shadow:0 0 0 calc(var(--p)*6) var(--g2)"></div>`).join('');$('#lab').textContent=n;$('#ch').textContent=ch;$('#mu').textContent=mu;pulse($('#ch'),1.04+i*.012);pulse($('#mu'),1.04+i*.012);await wait(d)}
 $('#cells').innerHTML='';$('#lab').textContent='';
 for(const [t,n,v,ch,mu] of [['shard_lamp','Shard Lamp','×2.55 Mult',250,122.4],['snowball','Snowball','+40 Chips',290,122.4],['snowball','Snowball','+13 Mult',290,135.4]]){if(!ok())return;const k=$('#tk');k.hidden=false;$('img',k).src=I('t-'+t);$$('b',k)[0].textContent=n;$$('b',k)[1].textContent=v;if(!calm)k.animate([{transform:'translateY(-60%)',opacity:0},{transform:'translateY(5%)',opacity:1},{transform:'none'}],{duration:200,easing:'steps(4)'});await wait(260);if(!ok())return;$('#ch').textContent=ch;$('#mu').textContent=mu;pulse($('#pl'),v[0]==='×'?1.16:1.06);await wait(560)}
 if(!ok())return;$('#tk').hidden=true;if(!calm){$('#ch').animate([{transform:'none'},{transform:'translateX(-8%)'},{transform:'translateX(12%)'}],{duration:300,easing:'steps(5)'});await $('#mu').animate([{transform:'none'},{transform:'translateX(8%)'},{transform:'translateX(-12%)'}],{duration:300,easing:'steps(5)'}).finished}
 if(!ok())return;$('#pl').hidden=true;const p=$('#prod');p.textContent='39,266';p.hidden=false;pulse(p,1.35);await wait(900);if(!ok())return;
 if(!calm)await p.animate([{transform:'none'},{transform:'translate(-76%,8%) scale(.2)'}],{duration:380,easing:'steps(8)'}).finished;if(!ok())return;p.hidden=true;pans.forEach(x=>x.classList.remove('dim'));const o=$('#own');o.style.opacity=1;o.firstChild.data='39,266 ';pulse(o,1.3)}
$('#play').onclick=()=>{show($('#tally'),'new');tally()};let s2=0;new IntersectionObserver(e=>{if(e[0].isIntersecting&&!s2&&!calm){s2=1;tally()}},{threshold:.6}).observe($('#s-tally'));
let rf=0;setInterval(()=>{const r=$('#reel');if(r.offsetParent===null||calm)return;rf=(rf+1)%42;const f=Math.min(35,rf);r.style.backgroundPosition=`${f%6*20}% ${(f/6|0)*20}%`},240);

/* ---- impact steps ---- */
fresh('loud',`<div id="lq" class="a" style="inset:0">`+round('', 'l')+`<div class="a num" id="lm" style="${at(560,624,330,96)}display:grid;place-items:center;background:#2c1a40;color:var(--mult);${fs(56)}box-shadow:inset 0 calc(var(--p)*-6) 0 var(--mult),0 0 0 calc(var(--p)*4) #06040e">48</div></div><div class="a" id="lw" style="inset:0;pointer-events:none"></div>`);
const L=bg('loud',{lamps:0,base:.98,seed:5});const ST=[['A nudge','+3 Mult','51'],['A knock','×1.5 Mult','72'],['A blow','×4 Mult','192'],['Debt paid','','PAID']];
$('#x-loud').innerHTML=ST.map((s,i)=>`<button>${s[0]}${s[1]?` · ${s[1]}`:''}</button>`).join('');
$$('#x-loud button').forEach((b,i)=>b.onclick=()=>{show($('#loud'),'new');const m=$('#lm'),w=$('#lw');m.textContent=ST[i][2];m.style.color=i>2?'var(--g2)':'';pulse(m,[1.06,1.16,1.34,1.4][i]);w.innerHTML='';if(calm)return;
 const n=[0,8,20,46][i],S=$('#s-loud').clientWidth/1440;for(let k=0;k<n;k++){const p=document.createElement('i'),a=k/n*6.283,r=(i>2?420+k%5*90:130+i*70+k%3*30)*S,z=[0,8,10,14][i]*S;p.style.cssText=`position:absolute;left:50%;top:${i>2?50:75}%;width:${z}px;height:${z}px;background:${i>2?['#ffd98a','#e8b04a','#fff3cf'][k%3]:['#c98cf2','#efd6ff'][k%2]}`;w.append(p);p.animate([{transform:'none'},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r*.7}px)`,opacity:1},{transform:`translate(${Math.cos(a)*r*1.1}px,${Math.sin(a)*r*.7+60*S}px)`,opacity:0}],{duration:520+i*180,easing:'steps(9)',fill:'forwards'}).onfinish=()=>p.remove()}
 if(i>1){const q=i>2?9*S:5*S;(i>2?$('#lq'):$('#lq .loom')).animate([{transform:'none'},{transform:`translate(${q}px,${-q}px)`},{transform:`translate(${-q}px,${q}px)`},{transform:`translate(${q/2}px,0)`},{transform:'none'}],{duration:280,easing:'steps(5)'})}
 if(i>2)w.animate([{boxShadow:`inset 0 0 0 ${46*S}px #e8b04a`},{boxShadow:`inset 0 0 0 ${20*S}px #e8b04a`},{boxShadow:'inset 0 0 0 0 #e8b04a'}],{duration:620,easing:'steps(6)'})});

/* ---- cloth ---- */
const DY={c:'#e8b04a',m:'#4a6fd0',k:'#c8402a',i:'#f0e4c6'},MO=[(x,y)=>(x+y)%6<3,(x,y)=>x%8<4,(x,y)=>((x>>1)+y)%4<2,(x,y)=>x%4<2&&y%4<2||y%4>2,(x,y)=>Math.abs(x%12-6)+Math.abs(y-3)<4,(x,y)=>(x>>2)%3,(x,y)=>(x-y+60)%6<3];
function cloth(seed,win){const R=rng(seed),W=72,rounds=win?24:4+(R()*17|0),rows=[],D=Object.keys(DY);const fav=D[(seed+(R()*2|0))%3];
 for(let r=0;r<rounds;r++){const boss=r%3===2,h=boss?9:5+(R()*3|0),f=boss?MO[4]:MO[[0,1,2,3,5,6][R()*6|0]],a=boss?(R()<.6?DY.c:DY.i):DY[R()<.5?fav:D[R()*3|0]],b=boss?['#8f2616','#1d2c5e','#4a1a3a','#0f4a3c'][R()*4|0]:R()<.6?DY.i:DY[D[R()*3|0]],e=a===b?'#1d2c5e':b;
  if(boss)rows.push(()=>DY.c);for(let y=0;y<h;y++)rows.push(x=>{const v=f(x,y);return v===2?DY.k:v?a:e});rows.push(boss?()=>DY.c:x=>x%2?'#2a2150':'#3b3466')}
 if(win)for(let i=0;i<5;i++)rows.push(x=>i%4?DY.c:(x%4<2?DY.i:DY.c));
 const pad=16,c=document.createElement('canvas');c.width=W;c.height=rows.length+pad;const g=c.getContext('2d'),put=(x,y,k)=>{g.fillStyle=k;g.fillRect(x,y,1,1);if((x+y)%2){g.fillStyle='#0000001f';g.fillRect(x,y,1,1)}};
 rows.forEach((f,y)=>{for(let x=0;x<W;x++)put(x,y,x<2||x>W-3?'#241c49':f(x))});for(let x=1;x<W;x+=2){const n=win?8:2+R()*13;for(let y=0;y<n;y++)put(x+(!win&&R()<.18?1:0),rows.length+y,win?DY.c:[DY.i,DY.k,DY.c,DY.m][x%4])}
 return {c,h:rows.length+pad}}
fresh('cloth',`<div class="a" style="inset:0;background:linear-gradient(#2a1d4d 0 40%,#231742 40% 70%,#1a1133 70%)"></div><div class="a" style="${at(0,66,1440,16)}background:#7a4630;box-shadow:0 calc(var(--p)*6) 0 #3a1d18"></div><canvas class="a" id="clo" style="${at(504,74,432,810)}" width="72" height="135"></canvas><div id="wall"></div>`);
let cs=21,ct=0;const hist=[[5,1],[12,0],[33,1],[48,0]];
const wall=()=>{$('#wall').innerHTML='';hist.slice(-4).forEach(([s,w],i)=>{const k=cloth(s,w).c;k.className='a';k.style.cssText=at([70,290,1002,1222][i],74,144,k.height*2);$('#wall').append(k)})};wall();
function weave(win){const me=++ct,k=cloth(++cs,win),g=$('#clo').getContext('2d'),cv=$('#clo');cv.height=k.h;cv.style.height=`calc(var(--p)*${Math.min(6,800/k.h)*k.h})`;cv.style.width=`calc(var(--p)*${Math.min(6,800/k.h)*72})`;cv.style.left=`calc(var(--p)*${720-Math.min(6,800/k.h)*36})`;let y=calm?k.h:0;
 (function step(){if(me!==ct)return;y+=2;g.clearRect(0,0,72,k.h);g.drawImage(k.c,0,0,72,Math.min(y,k.h),0,0,72,Math.min(y,k.h));if(y<k.h){g.fillStyle='#ffd98a';g.fillRect((y*9)%62,y,10,2);setTimeout(step,28)}else hist.push([cs,win])})()}
$('#x-cloth').innerHTML='<button>Weave a win</button><button>Weave a loss</button>';$$('#x-cloth button').forEach((b,i)=>b.onclick=()=>{wall();weave(i?0:1)});weave(1);

/* ---- left panel, type, cabinet ---- */
fresh('left',`<div class="panels"><figure><figcaption>Today, at 1440×900</figcaption><img class="shot" src="${I('ferry-left')}" alt="Left panel today: the Fortune slots are cut off below its edge"></figure><figure><figcaption>Proposed, same height</figcaption><div class="lp"><div class="who"><img src="${I('c-ferryman')}" alt="" width="72"><div><span style="font-size:15px;color:var(--mut)">Night 5 of 8</span><div class="fz" style="font-size:24px;color:var(--g2)">The Ferryman</div></div><p>Takes your 7 of Knots, bottom left. It scores nothing and its lines stay open.</p></div><div style="background:#120f24;display:grid;grid-template-columns:112px 1fr;align-items:center;gap:8px;padding:6px 12px 6px 6px"><img src="${I('scale')}" alt="" width="112"><div style="text-align:right"><div class="num" style="font-size:36px;line-height:1.1">0</div><div class="num" style="font-size:18px;color:#ff8a70">of 36,300</div></div></div><div><div class="row"><span>Tallies</span><b class="num" style="font-size:24px;color:var(--chips)">3</b></div><div class="row"><span>Burns</span><b class="num" style="font-size:24px;color:#ff8a70">2</b></div><div class="row"><span>Purse</span><b class="num" style="font-size:24px;color:var(--g2)">$23</b></div><div class="row"><span>Tithe</span><b class="num" style="font-size:24px">$11</b></div></div><div class="fo"><div><img src="${I('f-ink')}" alt="">Ink Brush</div><div><img src="${I('f-dice')}" alt="">Dice Brush</div></div></div></figure></div>`);
const SZ=[7.2,8.8,9.2,9.6,10,10.1,10.2,10.3,10.8,10.9,11.1,11.2,11.3,11.4,11.5,11.6,11.7,11.8,12.1,12.2,12.3,12.5,12.9,13.1,13.7,14.2,14.4,15.1,15.8,16.5,16.7,18.3,20.9,21.9,23.1];
fresh('type',`<div class="ty"><h4>Today: every size on one round screen, at true scale (under 15 px in red)</h4><div class="o">${SZ.map(s=>`<span class="${s<15?'u':''}" style="font-size:${s}px">${s}</span>`).join('')}</div><h4>Proposed: five</h4><div class="n">${[[13,'Labels'],[15,'Reading'],[18,'Names'],[24,'Numbers'],[36,'Titles']].map(([s,n])=>`<span style="font-size:${s}px">${s}<small>${n}</small></span>`).join('')}</div></div>`);
const CA=[['jade_frog','Jade Frog','+3 Mult for each scoring line that contains a Coin.'],['paper_lantern','Paper Lantern','The center tile scores twice in every line.'],['night_owl','Night Owl','×2 Mult on the last Tally of each round.'],['fox_mask','Fox Mask','Omen tiles give +15 Chips and +2 Mult when scored.'],['prism_moth','Prism Moth','Prisms give +3 Mult.'],['old_ledger','Old Ledger','+1 Mult for every $4 you hold.'],['tin_crown'],['lucky_envelope','Lucky Red Envelope','At the end of each Night, create a random Fortune (needs room).'],['twin_koi','Twin Koi','Pairs give +15 Chips and +2 Mult.'],['loaded_die'],['iron_bell','Iron Bell','Tiles numbered 1, 2 or 3 score twice.'],['full_moon','Full Moon','×3 Mult if all 8 lines score.'],['stray_cat','Stray Cat','1 in 3 chance of ×2 Mult each Tally.'],['hourglass'],['abacus','Abacus','+2 Mult for each scoring line.']];
fresh('shelf',CV+`<div class="a fz" style="${at(60,34)+fs(46)}color:var(--g2)">Trinkets</div><div class="a num" style="${at(300,54)+fs(24)}color:var(--mut)">12 of 76 found</div>`+[0,1,2].map(r=>`<div class="a" style="${at(50,110+r*250,860,226)}background:#1a1030;box-shadow:0 0 0 calc(var(--p)*6) #5a2f22"></div><div class="a" style="${at(44,322+r*250,872,22)}background:#9a5b36;box-shadow:inset 0 calc(var(--p)*5) 0 #c98050,0 calc(var(--p)*6) 0 #3a1d18"></div>`).join('')+CA.map((c,i)=>`<button class="hit a sh" aria-label="${c[1]||'Not found yet'}" style="${at(66+i%5*168,126+(i/5|0)*250,156,196)}${c[1]?'background:linear-gradient(#ffd98a2e,#ffd98a0a 70%,#0000);clip-path:polygon(28% 0,72% 0,100% 100%,0 100%)':''}"><img src="${I('t-'+c[0])}" alt="" class="${c[1]?'':'sil'}" style="position:absolute;left:8%;bottom:0;width:84%"></button>`).join('')+`<div class="a card" id="det" style="${at(970,110,410,726)}text-align:center;padding:calc(var(--p)*34) calc(var(--p)*30)"></div>`);
bg('shelf',{base:.97,seed:17,lamps:0});
const det=i=>{const c=CA[i];$('#det').innerHTML=`<img src="${I('t-'+c[0])}" alt="" class="${c[1]?'':'sil'}" style="width:calc(var(--p)*320);margin:0 auto;background:radial-gradient(closest-side,#ffd98a3d 0 45%,#ffd98a1f 45% 75%,#ffd98a0f 75% 98%,#0000 98%)"><div class="fz" style="${fs(42)}color:var(--g2);margin:.5em 0 .4em">${c[1]||'Not found yet'}</div><div style="${fs(26)}line-height:1.35">${c[2]||'Come across it in a run to add it here.'}</div>`};
$$('.sh').forEach((b,i)=>b.onclick=()=>det(i));det(2);

/* ---- compare, votes ---- */
function show(sec,v){$$('.seg button',sec).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('.now',sec).hidden=v!=='now';$('.new',sec).hidden=v==='now'}
$$('.seg button').forEach(b=>b.onclick=()=>show(b.closest('section'),b.dataset.v));
/* Feedback: one database document per item, so Claude can read it and it follows the owner between devices.
   This browser keeps a copy too: `dirty` marks what the database has not confirmed yet. */
const KEY='dttm.polish.feedback',items={};
$$('.note textarea').forEach(t=>items[t.dataset.id]={t,title:t.dataset.t,radios:$$(`input[name="v-${t.dataset.id}"]`),vote:'',note:'',dirty:false});
const all=Object.entries(items),say=t=>{if($('#sv').textContent!==t)$('#sv').textContent=t};
try{const old=JSON.parse(localStorage.getItem('dttm.polish.votes'))||{},mine=JSON.parse(localStorage.getItem(KEY));
 for(const[id,o]of all){const m=mine?mine[id]:old[id]&&{vote:old[id],note:'',dirty:true};if(m)Object.assign(o,{vote:m.vote||'',note:m.note||'',dirty:!!m.dirty})}}catch{}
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
 const t='Polish proposals, my feedback\n'+all.filter(([,o])=>o.radios.length||o.note.trim()).map(line).join('\n');
 try{await navigator.clipboard.writeText(t);$('#copy').textContent='Copied';setTimeout(()=>$('#copy').textContent='Copy my feedback',1600)}catch{$('#fallback').hidden=false;$('#picks').value=t;$('#picks').select()}};
}
