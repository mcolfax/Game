// Votes, notes and copying. Picks are saved with the page (Claude can read them) and in this browser.
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),KEY='dttm-visual-directions';
let picks={};try{picks=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
let db=null;const timers={},dirty=new Set(),busy=new Set();
async function flush(id){if(!db||busy.has(id)||!dirty.has(id))return;busy.add(id);dirty.delete(id);try{await db.doc('picks/'+id).set({...picks[id],title:NAME[id]})}catch(e){console.warn('Pick kept in this browser only',e)}busy.delete(id);if(dirty.has(id))flush(id)}
function save(id,o){picks[id]={...picks[id],...o,at:Date.now()};try{localStorage.setItem(KEY,JSON.stringify(picks))}catch{}dirty.add(id);clearTimeout(timers[id]);timers[id]=setTimeout(()=>flush(id),500);tally()}
const NAME={};Q.forEach(q=>NAME[q.id]=q.t);NAME['r2-any']='Anything else';
const vote=(id,opts,leg)=>`<fieldset class="vote"><legend>${leg}</legend>${opts.map((o,i)=>`<label><input type="radio" name="v-${id}" id="v-${id}-${i}" value="${o}"><span>${o}</span></label>`).join('')}</fieldset>`;
const note=(id,l='Notes')=>`<label class="note" for="n-${id}">${l}<textarea id="n-${id}" data-note="${id}"></textarea></label>`;
$('#list').innerHTML=Q.map(q=>`<section class="q" id="${q.id}"><div class="wrap"><p class="ask">${q.ask}</p><h2>${q.t}</h2><p class="ans">${q.ans}</p><div class="row"></div><div class="stage"></div><p class="cap" aria-live="polite"></p><div class="two">${q.more}</div>${vote(q.id,q.opts,'Which one?')}${note(q.id)}</div></section>`).join('');
$('#any').innerHTML=note('r2-any','Anything else before I build?');
Q.forEach(q=>{const e=document.getElementById(q.id);try{q.build($('.stage',e),$('.row',e),$('.cap',e))}catch(x){console.error(q.id,x)}});
function show(){for(const id in NAME){const p=picks[id];if(!p)continue;$$(`input[name="v-${id}"]`).forEach(r=>r.checked=r.value===p.vote);const n=document.getElementById('n-'+id);if(n&&n!==document.activeElement&&p.note!=null)n.value=p.note}tally()}
function tally(){const n=Q.filter(q=>picks[q.id]?.vote).length;$('#count').textContent=n?`${n} of ${Q.length} answered`:'Nothing picked yet'}
document.addEventListener('change',e=>{if(e.target.name?.startsWith('v-'))save(e.target.name.slice(2),{vote:e.target.value})});
document.addEventListener('input',e=>{if(e.target.dataset.note)save(e.target.dataset.note,{note:e.target.value})});
$('#copy').onclick=async e=>{const out=['Visual directions, round two: my picks'];for(const id in NAME){const p=picks[id];if(p&&(p.vote||p.note))out.push(`- ${NAME[id]}: ${p.vote||'no vote'}${p.note?`. Note: ${p.note}`:''}`)}const s=out.join('\n');
 try{await navigator.clipboard.writeText(s);e.target.textContent='Copied';setTimeout(()=>e.target.textContent='Copy picks',1600)}catch{$('#fallback').hidden=false;$('#fbText').value=s;$('#fbText').select()}};
show();
(async()=>{try{db=await window.claude?.use?.('db');if(!db)return;const r=await db.collection('picks').get();for(const d of r.docs){const v=d.data();if(NAME[d.id]&&(v.at||0)>(picks[d.id]?.at||0))picks[d.id]={...v}}show();for(const id in picks)if(NAME[id]&&!r.docs.some(d=>d.id===id&&(d.data().at||0)>=picks[id].at)){dirty.add(id);flush(id)}}catch(e){console.warn('Saved picks unavailable',e)}})();
