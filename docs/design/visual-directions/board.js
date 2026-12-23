// Votes, notes, the style switcher and copying. Picks are saved with the page (Claude can read them) and in this browser.
const DIRS=[
{id:'today',n:'Today',c:'#17142c',say:'A real screenshot of v0.24.2. Everything is the same indigo, and the tiles carry all the colour.'},
{id:'light',n:'Lantern light',c:'#2c1440',say:'Same pixel art, now with somewhere to stand and a lamp to stand under. A lantern travels along each line that scores.',
 what:'Keeps every tile, trinket, Spirit and Collector you have. Adds painted streets, warm light and timber.',cost:'Small. A handful of backdrops and one lighting effect.',risk:'Backdrops can get busy, so they stay darkest behind the Loom.',best:'The whole game.',img:'bg-light.webp',pick:'The whole game',pt:'Your art stays. The light and the backdrops change.'},
{id:'cloth',n:'Embroidered',c:'#14244a',say:'The whole world is one cloth, and scoring stitches a gold thread through the tiles.',
 what:'Tiles are linen patches, panels are quilted, the frame is braid. The closest match to a game about a Loom.',cost:'Very large as a full style: about 370 images to redraw.',risk:'Fine thread turns to noise at small sizes, especially on a phone.',best:'The Loom, the keepsake cloth and the card backs.',img:'moon-cloth.webp',pick:'The Loom and your keepsakes',pt:'Real thread for the cloth each run weaves.'},
{id:'wood',n:'Woodblock print',c:'#ecdcb8',ink:'#17151a',say:'Ink, paper and three colours. Each tile is stamped as it scores, with a red seal.',
 what:'The boldest and most readable of the four, and nothing else in the genre looks like it.',cost:'Very large as a full style: every image and every panel changes.',risk:'It is a bright paper world. You lose the night, which is what the game is named for.',best:'The Tally card, win and loss prints, the store page.',img:'moon-wood.webp',pick:'Things you keep and share',pt:'The Tally card and end-of-run prints.'},
{id:'shadow',n:'Shadow theatre',c:'#1c0c05',say:'Everything is cut paper with a lamp behind it. The lamp flares when a line scores, and suits glow through like coloured gels.',
 what:'The most atmospheric of the four. Darkness and one warm light do all the work.',cost:'Large. Simple shapes are quick to draw, but all the item art changes.',risk:'Items are hard to tell apart as silhouettes, and suits rely heavily on colour.',best:'Collector entrances and the Reckoning.',img:'moon-shadow.webp',pick:'Collectors and the Reckoning',pt:'A shape behind the paper before the reveal.'}];
const FIXES=[
['f-paid','The PAID moment is a plain gold border','A flat gold frame covers the edges of the screen, including the top buttons. Dither it inward like lantern light instead.'],
['f-double','Chips × Mult shows twice during a Tally','Once in the left panel and once, larger, under the Loom. Dim the left pair until the count is over.'],
['f-fortune','Empty Fortune slots are the largest blanks in the left panel','Shrink them to two small pegs until you hold a Fortune.'],
['f-face','The Collector’s portrait is tiny on the round card','The Tax Man is a dark smudge at that size. Draw the portrait about three times larger.'],
['f-slots','Two kinds of empty slot sit side by side','Trinket slots are solid boxes and Spirit slots are dashed. Use one style, with a faint icon to tell them apart.'],
['f-satchel','The New Run satchel is coarser than everything around it','It is scaled up until its pixels are several times larger than those in the text and sky. It needs its own larger drawing.']];
const PLAN=[['First: light','lamp','night','street','thread'],['Next: the Loom and the round','loom','calm','pegs','cut'],['Then: the big moments','shadow','print','gems','weather']];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),KEY='dttm-visual-directions';
let picks={};try{picks=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
let db=null;const timers={},dirty=new Set(),busy=new Set();
function getPick(id){return picks[id]?.pick??0}
function setPick(id,i){save(id,{pick:i})}
async function flush(id){if(!db||busy.has(id)||!dirty.has(id))return;busy.add(id);dirty.delete(id);try{await db.doc('picks/'+id).set({...picks[id],title:NAME[id]})}catch(e){console.warn('Pick kept in this browser only',e)}busy.delete(id);if(dirty.has(id))flush(id)}
function save(id,o){picks[id]={...picks[id],...o,at:Date.now()};try{localStorage.setItem(KEY,JSON.stringify(picks))}catch{}dirty.add(id);clearTimeout(timers[id]);timers[id]=setTimeout(()=>flush(id),500);tally()}
const NAME={};DIRS.slice(1).forEach(d=>NAME[d.id]=d.n);PROPS.forEach(p=>NAME[p.id]=p.t);FIXES.forEach(f=>NAME[f[0]]=f[1]);NAME.any='Anything else';
const vote=(id,opts,leg)=>`<fieldset class="vote"><legend>${leg}</legend>${opts.map((o,i)=>`<label><input type="radio" name="v-${id}" id="v-${id}-${i}" value="${o}"><span>${o}</span></label>`).join('')}</fieldset>`;
const note=(id,l='Notes')=>`<label class="note" for="n-${id}">${l}<textarea id="n-${id}" data-note="${id}"></textarea></label>`;
/* style switcher */
let cur='light',playing=false;const hs=$('#heroStage'),hero=$('.hero');
function style(id){cur=id;const d=DIRS.find(x=>x.id===id);mock(hs,id);hero.style.setProperty('--hb',d.c);hero.style.setProperty('--hi',d.ink||'#efe6d2');$('#heroSay').textContent=d.say;$('#heroPlay').hidden=id==='today';$$('#styles button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===id));$('#heroPlay').disabled=false}
$('#styles').innerHTML=DIRS.map(d=>`<button data-s="${d.id}">${d.n}</button>`).join('');$('#styles').onclick=e=>{const b=e.target.closest('button');if(b)style(b.dataset.s)};
$('#heroPlay').onclick=async e=>{const s=$('.scr',hs);e.target.disabled=true;await playTally(hs,cur);if(s.isConnected)e.target.disabled=false};
style('light');
/* sections */
$('#four').innerHTML=DIRS.slice(1).map(d=>`<figure><img alt="" src="img/${d.img}"><figcaption><b>${d.n}: ${d.pick.toLowerCase()}</b><span>${d.pt}</span></figcaption></figure>`).join('');
$('#dirList').innerHTML=DIRS.slice(1).map(d=>`<article class="dir"><div class="art${d.id==='light'?' px':''}">${['moon','ferryman','t0','t1','t2'].map((k,i)=>`<img loading="lazy" alt="${['The Moon','The Ferryman','Jade Frog','Paper Lantern','Iron Bell'][i]}, ${d.n.toLowerCase()}" src="img/${k}-${d.id}.webp">`).join('')}</div><div><h3>${d.n}</h3><dl><div><dt>What changes</dt><dd>${d.what}</dd></div><div><dt>Cost</dt><dd>${d.cost}</dd></div><div><dt>Watch out for</dt><dd>${d.risk}</dd></div><div><dt>Best used for</dt><dd>${d.best}</dd></div></dl>${vote(d.id,['Whole game','Special moments','Not for us'],'How far would you take it?')}${note(d.id)}</div></article>`).join('');
$('#propList').innerHTML=PROPS.map(p=>`<article class="prop" id="${p.id}"><div><div class="demo${p.full?' full':''}"></div><div class="ctl"></div></div><div><h3>${p.t}</h3><p>${p.why}</p><p>${p.use}</p><p class="size">${p.s} job. ${p.hint}</p>${vote(p.id,['Yes','Maybe','Skip'],'Build it?')}${note(p.id)}</div></article>`).join('');
PROPS.forEach(p=>{try{p.build($(`#${p.id} .demo`),$(`#${p.id} .ctl`))}catch(e){console.error(p.id,e)}});SHEET.addEventListener('load',()=>scenes.forEach(s=>s.dirty=true));
$('#fixList').innerHTML=FIXES.map(f=>`<li><b>${f[1]}</b><p>${f[2]}</p>${vote(f[0],['Fix it','Maybe','Leave it'],'')}</li>`).join('');$$('#fixList legend').forEach((l,i)=>{l.className='sr';l.textContent=FIXES[i][1];l.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'});
$('#steps').innerHTML=PLAN.map(([t,...ids])=>`<div><b>${t}</b><ul>${ids.map(i=>`<li><a style="color:inherit" href="#${i}">${NAME[i]}</a></li>`).join('')}</ul></div>`).join('');$('#order').insertAdjacentHTML('beforeend',note('any','Anything else you want the game to look or feel like?'));
/* votes and notes */
function show(){for(const id in picks){const p=picks[id];$$(`input[name="v-${id}"]`).forEach(r=>r.checked=r.value===p.vote);const n=document.getElementById('n-'+id);if(n&&n!==document.activeElement&&p.note!=null)n.value=p.note;}
 for(const id of['thread','cut']){const b=$$(`#${id} .ctl .seg button`)[getPick(id)];if(b&&b.getAttribute('aria-pressed')!=='true'){const o=picks[id];b.click();if(o)picks[id]=o}}tally()}
function tally(){const n=Object.keys(NAME).filter(i=>picks[i]?.vote).length,all=Object.keys(NAME).length-1;$('#count').textContent=n?`${n} of ${all} answered`:'Nothing picked yet'}
document.addEventListener('change',e=>{if(e.target.name?.startsWith('v-'))save(e.target.name.slice(2),{vote:e.target.value})});
document.addEventListener('input',e=>{if(e.target.dataset.note)save(e.target.dataset.note,{note:e.target.value})});
$('#copy').onclick=async e=>{const out=['Visual directions: my picks'];for(const id in NAME){const p=picks[id];if(!p||(!p.vote&&!p.note))continue;const P=PROPS.find(x=>x.id===id)?.pick;out.push(`- ${NAME[id]}: ${p.vote||'no vote'}${P?` (${P[getPick(id)]})`:''}${p.note?`. Note: ${p.note}`:''}`)}const s=out.join('\n');
 try{await navigator.clipboard.writeText(s);e.target.textContent='Copied';setTimeout(()=>e.target.textContent='Copy picks',1600)}catch{$('#fallback').hidden=false;$('#fbText').value=s;$('#fbText').select()}};
show();
(async()=>{try{db=await window.claude?.use?.('db');if(!db)return;const r=await db.collection('picks').get();for(const d of r.docs){const v=d.data();if(NAME[d.id]&&(v.at||0)>(picks[d.id]?.at||0))picks[d.id]={...v}}show();for(const id in picks)if(!r.docs.some(d=>d.id===id&&(d.data().at||0)>=picks[id].at)){dirty.add(id);flush(id)}}catch(e){console.warn('Saved picks unavailable',e)}})();
