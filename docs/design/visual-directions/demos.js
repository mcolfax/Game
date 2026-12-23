// Round two: the maybes on real screens. Each stage is the game's 1440 x 900 window; `focus` picks the part that fills it.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,wait=ms=>new Promise(r=>setTimeout(r,ms));
const small=matchMedia('(max-width:700px)').matches,FULL=[0,0,1440,900];
const IM=(n,css='',alt='')=>`<img alt="${alt}" src="img/${n}" style="${css}">`,BG=(n,alt='')=>`<img class="bg" alt="${alt}" src="img/${n}">`;
const D=(x,y,w,h,css='',html='',cls='')=>`<div class="${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css}">${html}</div>`;
const ticks=new Set();let tick=0;setInterval(()=>{tick++;for(const t of ticks)if(t.st._on)t.f(tick)},1000/12);
const seen=new IntersectionObserver(es=>es.forEach(e=>{e.target._on=e.isIntersecting}),{rootMargin:'60px'});
const ro=new ResizeObserver(es=>es.forEach(e=>fit(e.target)));
function fit(st){const[x,y,w,h]=st._f,k=st.clientWidth/w;st.style.height=Math.round(h*k)+'px';$('.scr',st).style.transform=`scale(${k}) translate(${-x}px,${-y}px)`}
function stage(st,focus){st.innerHTML='<div class="scr"></div>';st._f=focus;ro.observe(st);seen.observe(st);fit(st);return $('.scr',st)}
const focusOn=(st,f)=>{st._f=f;fit(st)};
/* a group of buttons, one pressed */
function seg(row,legend,names,f,at=0){const d=document.createElement('fieldset');d.innerHTML=`<legend>${legend}</legend><div class="seg">${names.map((n,i)=>`<button type="button" aria-pressed="${i===at}">${n}</button>`).join('')}</div>`;const bs=$$('button',d);const set=i=>{bs.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));f(i)};bs.forEach((b,i)=>b.onclick=()=>set(i));row.append(d);return set}
function play(row,t,f){const b=document.createElement('button');b.type='button';b.className='go play';b.textContent=t;b.onclick=async()=>{b.disabled=true;try{await f()}finally{b.disabled=false}};row.append(b);return b}
const rnd=(i,k=1)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
/* the eight weathers, on a 360 x 225 canvas (4 screen pixels to one) */
const WX=['Fireflies','Drizzle','Petals','Wish lanterns','Fog','Hard rain','Snow','Ash'],VEIL=['#1208281a','#0a123a66','#2a0a2a33','#05062455','#6a5a9a40','#040a2a99','#2a3a6a55','#4a0a0888'];
function weather(g,t,n){g.clearRect(0,0,360,225);const N=[44,80,56,20,16,190,140,100][n];for(let i=0;i<N;i++){const a=rnd(i,n+1),b=rnd(i,n+9),z=1+i%3;
 if(n===0){const x=a*360+Math.sin(t/9+i)*9,y=40+b*170+Math.cos(t/11+i*2)*6;if((t+i*7)%24<14){R(g,'#d8f07a44',x-1,y-1,4,4);R(g,'#f4ffb0',x,y,2,2)}}
 else if(n===1||n===5){const sp=n===1?6:11,x=(a*400+t*(n===1?-1:-4))%400,y=(b*225+t*sp)%232;R(g,n===1?'#9ab0e066':'#b8c8f088',(x+400)%400-20,y,1,n===1?5:10)}
 else if(n===2)R(g,i%2?'#ff9ab0':'#ffd0d8',(a*380+t*z*.7+Math.sin(t/8+i)*8)%375-8,(b*225+t*z*.6)%229,(t+i)%8<4?3:2,2);
 else if(n===3){const x=a*360+Math.sin(t/20+i)*6,y=232-((b*250+t*(.4+a*.5))%250),q=4+(i%3)*2;R(g,'#ff9a4a33',x-3,y-3,q+6,q+8);R(g,'#ffb050',x,y,q,q+2);R(g,'#ffe6a0',x+1,y+q-2,q-2,3)}
 else if(n===4){const x=(a*490+t*(.3+b*.5))%490-120,y=60+b*150;for(let k=0;k<4;k++)R(g,'#b8a8d816',x+k*10,y+k*5,120-k*20,16-k*3)}
 else if(n===6)R(g,z===3?'#ffffff':'#c8d4f4',(a*375+Math.sin(t/12+i)*7+t*.3)%368,(b*225+t*z*.7)%229,z>1?2:1,z>1?2:1);
 else R(g,(t+i*3)%9<4?'#ff7a3a':'#8a7a80',(a*375+Math.sin(t/7+i)*5)%364,229-(b*229+t*z*.8)%229,z>2?2:1,z>2?2:1)}}
const COLS=[['ox','The Ox'],['fog','The Fog'],['weaver','The Weaver'],['parrot','The Parrot'],['spider','The Spider'],['ink_thief','The Ink Thief'],['juggler','The Juggler'],['moon_herself','The Moon Herself']];
const GRADE=['linear-gradient(#e0703470,#f0a04a55 55%,#7a2a3a77)','linear-gradient(#050b2ed0,#0a1a4ab0 60%,#050818d0)','linear-gradient(#4a0410c0,#9a1c14a0 55%,#1c0408d0)'];

const Q=[
{id:'r2-weather',t:'Weather and Collector backgrounds share each Night',ask:'“Do we lose the collector backgrounds then? Maybe we allow users to toggle on collector backgrounds after a game win as bonus content?”',
 ans:'You lose nothing. A Night has three rounds, and the paintings only ever show on the third. Weather replaces the plain backdrop behind Dusk and Midnight, so each Collector then arrives as a complete change of scene.',
 opts:['Weather, then the painting','Same, plus paintings as a reward','Weather all night, paintings after a win'],
 more:`<div><h3>I would not lock the paintings</h3><p>They are some of the best art in the game and part of what makes a Collector frightening. Our test bot wins about a third of its Debt 1 runs, so if players do no better, most would not see the paintings until several runs in.</p></div><div><h3>Your bonus idea still works</h3><p>Turn it round: beat a Collector and their painting is yours to use as the backdrop for Dusk and Midnight. That gives all 31 a collectable reward from the first run, and it can live in the Collection. My pick is the second option.</p></div>`,
 build(st,row,cap){let n=2,h=0,m=1,own=false;const s=stage(st,small?[336,70,776,650]:FULL);
  s.innerHTML=`${BG('bg-light.webp')}<div class="lay" data-col style="background-size:2880px 2700px;image-rendering:pixelated"></div><div class="lay" data-v></div><div class="lay" data-g></div><canvas width="360" height="225" style="left:0;top:0;width:1440px;height:900px"></canvas><img class="bg" data-ui alt="The play screen" src="img/ui-few.webp"><div data-l style="left:12px;top:80px;width:324px;height:640px"></div><div data-r style="left:1116px;top:80px;width:312px;height:640px"></div>`;
  const q=k=>$(`[data-${k}]`,s),g=$('canvas',s).getContext('2d');const own1=()=>own&&m===1&&h<2;
  const painted=()=>h===2&&m<2||own1();
  const draw=t=>{if(painted()){g.clearRect(0,0,360,225);const k=[0,1,2,3,4,5,4,3,2,1][RM?0:(t>>2)%10];q('col').style.backgroundPosition=`-${(k%2)*1440}px -${(k>>1)*900}px`}else weather(g,RM?60:t,n)};
  const show=()=>{const who=own1()?COLS[0]:COLS[n];q('col').style.backgroundImage=painted()?`url(img/col-${who[0]}.webp)`:'none';q('ui').src=`img/ui-${painted()?'painted':'few'}.webp`;q('v').style.background=painted()?'none':VEIL[n];q('g').style.background=painted()?'none':GRADE[h];
   for(const[k,x]of[['l',0],['r',-326]])q(k).style.background=`url(img/pl-${n+1}-${h}.webp) ${x}px 0`;use.disabled=m!==1||h===2;use.textContent=own?'Back to the weather':'Use The Ox as a backdrop';
   cap.textContent=own1()?`Night ${n+1}, ${['Dusk','Midnight'][h]}. The Ox’s painting, won by beating him, replaces ${WX[n].toLowerCase()} as the backdrop.`:h===2?(m===2?`Night ${n+1}. ${COLS[n][1]} arrives in the same ${WX[n].toLowerCase()}, tinted red. The painting stays locked until the first win.`:`Night ${n+1}. ${COLS[n][1]}’s own painting, exactly as it ships today.`):`Night ${n+1}, ${['Dusk, in copper light','Midnight, in cold blue'][h]}. Weather: ${WX[n].toLowerCase()}.`;draw(tick)};
  ticks.add({st,f:t=>RM||draw(t)});
  const setM=seg(row,'Option',['1. Weather, then painting','2. Plus reward','3. Paintings locked'],i=>{m=i;show()},1);
  const setH=seg(row,'Round',['Dusk','Midnight','Collector'],i=>{h=i;show()});seg(row,'Night',['1','2','3','4','5','6','7','8'],i=>{n=i;show()},2);
  const use=document.createElement('button');use.type='button';use.className='go play';use.onclick=()=>{own=!own;show()};row.append(use);show()}},
{id:'r2-pegs',t:'Trinkets on pegs, in a real round',ask:'“Can I see what this looks like on an in game screen?”',
 ans:'It fits in the top bar without moving anything below it. Seeing it in place changed my mind about how far to go: hanging the art loose looks best, but it throws away the slot, and the slot carries the rarity ledge and the edition rims.',
 opts:['A. Hang the art','B. Pegs for empty slots','Keep today’s boxes'],
 more:`<div><h3>A. Hang the art</h3><p>The cord takes the rarity colour, and an edition becomes an outline round the art. Badges and stickers would need new places.</p></div><div><h3>B. Pegs for empty slots</h3><p>My pick. Trinkets keep their slot and ledge, and a new run opens on a bare rail instead of ten empty boxes. Spirits get a shelf to match, which also settles the “two kinds of empty slot” fix.</p></div>`,
 build(st,row,cap){let m=1,k=1,z=small?1:0,P=[];const s=stage(st,FULL);const N=[[0,0],[3,2],[5,5]],RC=['#8d9bb5','#47b89c','#47b89c','#e8b04a','#8d9bb5'],ED=[0,'#eef3fa',0,0,'#e5533a'];
  const show=()=>{const[a,b]=N[k];s.innerHTML=BG('bg-light.webp')+`<div class="lay" style="background:${GRADE[1]}"></div>`+(m===2?BG('ui-'+['empty','few','full'][k]+'.webp','Today’s trinket rack in a round'):BG('ui-norack.webp','The play screen')+`<div class="rail" style="width:326px"></div>`+
    [0,1,2,3,4].map(i=>`<div class="peg" style="left:${41+i*66}px"></div>`+(i<a?`<div class="hang" data-h style="left:${16+i*66}px">${m===0?`<div class="cord" style="background:${RC[i]}"></div>${IM(`tk${i}.webp`,`left:3px;top:10px;width:52px;height:52px;${ED[i]&&k===2?`filter:drop-shadow(2px 0 0 ${ED[i]}) drop-shadow(-2px 0 0 ${ED[i]}) drop-shadow(0 2px 0 ${ED[i]}) drop-shadow(0 -2px 0 ${ED[i]})`:''}`)}`:`<div class="cord" style="background:#cbb98f"></div>${IM(k===2?`slot${i}.webp`:`slotp${i}.webp`,'left:2px;top:7px;width:54px;height:54px')}`}</div>`:'')).join('')+
    `<div class="cnt" style="left:352px">${a}/5</div><div class="shelf" style="left:398px;width:272px"></div>`+[0,1,2,3,4].map(i=>i<b?IM(`sp${i}.webp`,`left:${403+i*54}px;top:8px;width:48px;height:57px`):`<div class="notch" style="left:${416+i*54}px"></div>`).join('')+`<div class="cnt" style="left:680px">${b}/5</div>`);
   P=$$('[data-h]',s).map(d=>({d,a:0,v:0}));focusOn(st,z?[0,0,720,200]:FULL);b1.disabled=m===2||!a;
   cap.textContent=[['A new run: a rail waiting for trinkets, and a bare shelf for Spirits.','Three trinkets and two Spirits. Cord colours show rarity: grey common, green uncommon.','A full rack. The lantern is Gilt and the koi is Lacquered, shown only by an outline.'],['A new run: a rail waiting for trinkets, and a bare shelf for Spirits.','Three trinkets in their own slots, with the rarity ledge you picked still along the bottom.','A full rack. Gilt and Lacquered keep their full rims, and the hourglass its gold ledge.'],['Today: ten empty boxes in two styles.','Today, with three trinkets and two Spirits.','Today, full.']][m][k]};
  ticks.add({st,f:t=>P.forEach((p,i)=>{if(!RM)p.v+=Math.sin(t/14+i*2)*.05;p.v=(p.v-p.a*.32)*.88;p.a+=p.v;p.d.style.transform=`rotate(${Math.round(p.a)}deg)`})});
  st.addEventListener('pointermove',e=>{if(RM)return;const r=st.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*st._f[2]+st._f[0],y=(e.clientY-r.top)/r.height*st._f[3];if(y<82)P.forEach((p,i)=>{if(Math.abs(x-45-i*66)<22)p.v+=Math.max(-3,Math.min(3,e.movementX*.5))})});
  seg(row,'Option',['A. Hang the art','B. Pegs for empties','Today'],i=>{m=i;show()},1);seg(row,'Rack',['Empty','A few','Full'],i=>{k=i;show()},1);seg(row,'View',['Whole screen','Close up'],i=>{z=i;show()},z);
  const b1=play(row,'Fire the trinkets',async()=>{for(const p of P){p.v=RM?0:9;if(RM)p.d.style.outline='3px solid #ffd98a';await wait(260);p.d.style.outline=''}await wait(500)});show()}},
{id:'r2-tiles',t:'Bigger tiles leave room for a pattern list',ask:'“How are patterns displayed?”',
 ans:'The names stay where they are now, at the end of each line, and get larger with the tiles. Clearing the inner boxes also frees enough of the right panel to keep every pattern’s value on screen, so you stop opening the Patterns sheet to check one.',
 opts:['A. Bigger tiles, names on the lines','B. Bigger tiles and a pattern list','Keep today’s layout'],
 more:`<div><h3>What moves in B</h3><ul><li>The list replaces the Patterns button. Press P or tap it for the full rules and the secret patterns.</li><li>Patterns on the Loom right now are bright. The rest are dim.</li><li>Satchel, debt and seed move to the pause menu.</li><li>Tonight’s cloth stays but shows fewer bands.</li></ul></div><div><h3>My pick is B</h3><p>It answers the question new players ask most: what is this line worth? The tiles go from 3 screen pixels per art pixel to 4, so they stay sharp. On phones and small windows, where there is no room, the Patterns button would stay as it is.</p></div>`,
 build(st,row,cap){let m=1;const s=stage(st,small?[344,82,762,636]:FULL);
  const G={small:{c:[567,272,99,109],k:[[785,208,99,54,'c2'],[567,208,99,54],[894,208,70,54],[894,272,72,99],[894,381,72,99]]},big:{c:[517,222,132,142],k:[0,[517,158,132,54],[943,158,70,54],[943,222,82,132],[943,364,82,132]]}};
  const L=[['Triad',[3,4,5],4,1],['Chain',[0,1,2],3,2],['Prism',[0,3,6],1,6],['Prism',[2,4,6],2,6]];
  const show=()=>{s.innerHTML=BG('bg-light.webp')+`<div class="lay" style="background:${GRADE[1]}"></div>`+BG(['big-a.webp','big-b.webp','ui-few.webp'][m],['Bigger tiles with names on the lines','Bigger tiles with a pattern list on the right','Today’s play screen'][m])+'<div class="lay" data-x></div>';
   cap.textContent=['A. The right panel keeps its Patterns button, without the boxes round each section.','B. All seven patterns with their level, Chips and Mult. Three are on the Loom, so three are bright.','Today. The tiles are 84 pixels wide, against 112 in the proposals.'][m]};
  if(small)seg(row,'View',['The Loom','Right panel'],i=>focusOn(st,i?[1112,76,320,650]:[344,82,762,636]));
  seg(row,'Option',['A. Names on the lines','B. Plus a pattern list','Today'],i=>{m=i;show()},1);
  play(row,'Score it',async()=>{const x=$('[data-x]',s),g=m===2?G.small:G.big,[cx,cy,cw,step]=g.c;for(const[name,cells,k,r]of L){const b=g.k[k];x.innerHTML=cells.map(i=>D(cx+(i%3)*step-3,cy+(i/3|0)*step-3,cw+6,cw+6,'','','lit')).join('')+D(b[0],b[1],b[2],k>2?44:b[3],`font-size:${m===2?14:18}px;${k>2?`top:${b[1]+b[3]/2-22}px;`:''}`,name,'tag')+(m===1?D(1132,126+r*29,278,29,'border-width:3px','','lit'):'');await wait(620)}x.innerHTML=''});show()}},
{id:'r2-print',t:'The print comes last, once per run',ask:'“How does this play with our payout screen and the loom weaving? Also your print moved its placement as it renders.”',
 ans:'It stays out of the way of both. The receipt and the cloth keep doing their job after every round. The print appears once, after a win, and carries the finished cloth down its side, so the weaving ends up on the thing you share.',
 opts:['Add the print after a win','The cloth is enough'],
 more:`<div><h3>The jump is fixed</h3><p>Round one shifted each colour on purpose, like a hand-pulled print, then snapped it into place. That looked like a mistake. Here the paper, Moon and text never move. Only the ink arrives.</p></div><div><h3>It uses your pixels now</h3><p>You passed on the woodblock style, so this is the game’s own Moon in three inks. It would sit behind a “Print this run” button on the win screen, next to the existing Tally card, which still covers single big scores. It is a nice extra, not a need: I would build it after the other three.</p></div>`,
 build(st,row,cap){const s=stage(st,small?[420,60,800,780]:FULL);let i=0,run=0;const X=490,Y=70,W=460,H=760;
  const FO=small?[[420,150,900,600],[260,60,1130,790],[440,40,560,820]]:[FULL,FULL,FULL];
  const press=async()=>{const me=++run;const L=$$('[data-ink]',s),bar=$('.block',s),done=$$('[data-late]',s);if(RM)return;L.forEach(l=>l.style.clipPath='inset(0 0 100% 0)');done.forEach(d=>d.style.opacity=0);await wait(250);
   for(let k=0;k<L.length;k++){bar.style.display='block';bar.style.background=['#e8b04a','#b8341f','#1a1530'][k];for(let f=0;f<=16;f++){if(me!==run)return;const y=f/16;bar.style.top=Y+30+y*420+'px';L[k].style.clipPath=`inset(0 0 ${100-y*100}% 0)`;await wait(48)}bar.style.display='none';await wait(170)}
   for(const d of done){if(me!==run)return;d.style.opacity=1;if(d.dataset.late==='stamp')d.animate([{transform:'rotate(-7deg) scale(1.5)'},{transform:'rotate(-7deg)'}],{duration:180,easing:'steps(3)'});await wait(180)}};
  const show=k=>{i=k;run++;focusOn(st,FO[k]);b.disabled=k!==2;
   s.innerHTML=k===0?BG('payout.webp','The payout screen after a round, with the cloth beside the receipt'):BG('win.webp','The win screen with the finished cloth beside it')+(k===2?`<div class="lay" style="background:#06040ecc"></div><div class="card" style="left:${X}px;top:${Y}px;width:${W}px;height:${H}px"></div>${IM('cloth.png',`left:${X+22}px;top:${Y+40}px;width:72px;height:${H-86}px;image-rendering:pixelated;object-fit:cover;object-position:0 100%`,'')}
     ${[0,1,2].map(n=>`<div data-ink style="left:${X+124}px;top:${Y+44}px;width:315px;height:315px;background:url(img/press.png) ${-n*315}px 0/945px 315px;image-rendering:pixelated"></div>`).join('')}
     <div data-late="t" style="left:${X+124}px;top:${Y+386}px;width:315px;color:#1a1530;font-size:44px;font-weight:800;line-height:1">Dawn,<br>Debt-Free</div><div data-late="t" style="left:${X+124}px;top:${Y+500}px;width:315px;font:500 17px/1.7 var(--mono);color:#1a1530">Eight nights paid<br>1,383,600 woven<br>Plain Satchel, Debt 1<br>Seed 7E4JE7M</div><div data-late="stamp" style="left:${X+184}px;top:${Y+652}px;font:800 30px Fraunces,serif;letter-spacing:1px;color:#b8341f;border:4px solid #b8341f;padding:4px 14px;transform:rotate(-7deg);white-space:nowrap">PAID IN FULL</div><div class="block" style="display:none;left:${X+112}px;width:339px"></div>`:'');
   cap.textContent=['After each of the 24 rounds: the receipt prints and the cloth gains one band. No print here, so payouts stay as quick as they are now.','The last round is paid: the whole cloth unrolls with its gold hem, as it does today.','Then the print: gold, red, ink. The cloth on the left is the one this run wove.'][k];if(k===2)press()};
  const b=document.createElement('button');b.type='button';b.className='go play';b.textContent='Print it again';b.onclick=()=>show(2);
  const set=seg(row,'When',['1. Each round','2. The win','3. The print'],show);row.append(b);set(small?2:0)}}
];
