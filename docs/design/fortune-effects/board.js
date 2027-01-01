// The page round the demos: sections, variant chips, picks, notes, copy.
{
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, KEY = 'dttm-fortune-effects-1', $ = (id) => document.getElementById(id);
  let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* private window */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch { /* picks last until you leave */ } };
  const of = (id) => (ST[id] = ST[id] || {});
  const plays = new Map();

  SECTIONS.forEach((f, fi) => {
    $('nav').insertAdjacentHTML('beforeend', `<a href="#${f.id}" data-f="${f.id}">${fi + 1}. ${f.n}</a>`);
    let v = f.v ? f.v[0][0] : '';
    const sec = h(`<section class="band${fi % 2 ? '' : ' alt'}" id="${f.id}"><div class="wrap"><h2>${fi + 1}. ${f.n}</h2><p class="muted">${f.w}</p>${f.v ? `<div class="chips" role="group" aria-label="Show with">${f.v.map(([k, n], i) => `<button class="btn" type="button" data-v="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div>` : ''}<div class="opts"></div><label class="notes"><span>Notes on ${f.n.toLowerCase()}</span><textarea id="note-${f.id}" placeholder="Mix two, change the timing, a sound…"></textarea></label></div></section>`);
    $('main').append(sec);
    const mine = [];
    for (const o of f.o) {
      const el = h(`<article class="opt n" data-f="${f.id}" data-k="${o.k}"><div class="oh"><b>${o.now ? '' : o.k}</b><h3>${o.n}</h3>${o.rec ? '<span class="badge">Claude’s pick</span>' : o.now ? '<span class="badge t">v0.28.0</span>' : ''}</div><div class="stage" role="img" aria-label="Demo: ${o.n}"></div><p class="od">${o.d}</p><div class="ob"><button class="btn" type="button" data-play>Replay</button>${o.now ? '' : `<span class="sm muted" style="align-self:center;margin-left:auto;order:3">${TIMES[f.id + o.k]} s</span>`}${o.now ? '' : `<button class="btn" type="button" data-pick aria-pressed="false">Pick ${o.k}</button>`}</div></article>`);
      sec.querySelector('.opts').append(el);
      const stage = el.querySelector('.stage'); let id = 0;
      const play = async (fast = false) => { const me = ++id, k = new Stage(stage, v, fast, () => me === id); try { await o.run(k); } catch (e) { if (e !== 0) console.error(f.id, o.k, v, e); } };
      plays.set(stage, play); mine.push([stage, play]);
      stage.addEventListener('click', () => play()); el.querySelector('[data-play]').addEventListener('click', () => play());
      el.querySelector('[data-pick]')?.addEventListener('click', () => { const s = of(f.id); s.pick = s.pick === o.k ? null : o.k; save(); sync(); });
    }
    sec.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { v = b.dataset.v; sec.querySelectorAll('[data-v]').forEach((c) => c.setAttribute('aria-pressed', c === b)); mine.forEach(([, p]) => p(RM)); }));
    const ta = $('note-' + f.id); ta.value = of(f.id).notes || ''; ta.addEventListener('input', () => { of(f.id).notes = ta.value; save(); });
  });

  function sync() {
    let n = 0;
    document.querySelectorAll('.opt').forEach((el) => { const on = ST[el.dataset.f]?.pick === el.dataset.k; if (on) n++; el.classList.toggle('picked', on); el.querySelector('[data-pick]')?.setAttribute('aria-pressed', on); });
    document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('done', !!ST[a.dataset.f]?.pick));
    $('count').textContent = `${n} of ${SECTIONS.length} picked`;
  }
  sync();
  // Each stage opens on its end state, then plays once when it is reached (not under reduced motion, where Replay still does).
  plays.forEach((p) => p(true));
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); plays.get(e.target)(); } }), { threshold: 0.6 });
  if (!RM) plays.forEach((_, s) => seen.observe(s));

  const toggle = (id, fn) => $(id).addEventListener('click', () => { const on = $(id).getAttribute('aria-pressed') !== 'true'; $(id).setAttribute('aria-pressed', on); fn(on); });
  toggle('slow', (on) => { CFG.slow = on ? 2 : 1; });
  toggle('sound', (on) => { CFG.sound = on; if (on) DTTM.sfx.select(); });
  $('recs').addEventListener('click', () => { for (const f of SECTIONS) if (!of(f.id).pick) of(f.id).pick = f.o.find((o) => o.rec).k; save(); sync(); });
  $('clear').addEventListener('click', () => { ST = {}; save(); document.querySelectorAll('.notes textarea').forEach((t) => { t.value = ''; }); $('text').hidden = true; sync(); $('out').textContent = 'Cleared.'; });
  $('copy').addEventListener('click', async () => {
    const txt = ['Fortune effects, my picks', ...SECTIONS.map((f, i) => { const s = of(f.id), o = f.o.find((x) => x.k === s.pick); return `${i + 1}. ${f.n}: ${o ? `${o.k}, ${o.n}` : 'no pick'}${s.notes?.trim() ? ` (note: ${s.notes.trim()})` : ''}`; })].join('\n');
    try { await navigator.clipboard.writeText(txt); $('out').textContent = 'Copied. Paste it into the chat.'; } catch { $('text').value = txt; $('text').hidden = false; $('text').select(); $('out').textContent = 'Copying is blocked here. Select the text below instead.'; }
  });
}
