const { chromium } = require('playwright'); const fs = require('fs');
const INK = '#2a1a14';
const inked = {
  coin: `<svg viewBox="0 0 40 40"><defs><linearGradient id="suitCoinInk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0c25a"/><stop offset="1" stop-color="#a86a0e"/></linearGradient></defs>
    <path fill="url(#suitCoinInk)" stroke="${INK}" stroke-width="1.8" fill-rule="evenodd" d="M20 4.5a15.5 15.5 0 1 1 0 31a15.5 15.5 0 1 1 0-31zM15 15h10v10h-10z"/>
    <circle cx="20" cy="20" r="11.6" fill="none" stroke="#7a4a08" stroke-width="1" opacity=".6"/><path d="M10 14a11 11 0 0 1 7-6" stroke="#fff6d0" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/></svg>`,
  moon: `<svg viewBox="0 0 40 40"><defs><linearGradient id="suitMoonInk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f8fe6"/><stop offset="1" stop-color="#2d4c9c"/></linearGradient></defs>
    <path fill="url(#suitMoonInk)" stroke="${INK}" stroke-width="1.1" d="M27 5.5A15 15 0 1 0 27 34.5A12 12 0 1 1 27 5.5Z"/><path d="M12 11a13 13 0 0 0-3 9" stroke="#c9d6ff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".8"/>
    <circle cx="30" cy="11" r="1.9" fill="#2d4c9c" stroke="${INK}" stroke-width=".8"/><circle cx="33" cy="17" r="1.2" fill="#2d4c9c"/></svg>`,
  knot: `<svg viewBox="0 0 40 40"><g fill="none" stroke-linecap="round"><g stroke="${INK}" stroke-width="5.8"><path d="M20 20C14 12 14 5 20 5s6 7 0 15z"/><path d="M20 20c6 8 6 15 0 15s-6-7 0-15z"/><path d="M20 20c-8 6-15 6-15 0s7-6 15 0z"/><path d="M20 20c8-6 15-6 15 0s-7 6-15 0z"/></g>
    <g stroke="#c43a24" stroke-width="3.4"><path d="M20 20C14 12 14 5 20 5s6 7 0 15z"/><path d="M20 20c6 8 6 15 0 15s-6-7 0-15z"/><path d="M20 20c-8 6-15 6-15 0s7-6 15 0z"/><path d="M20 20c8-6 15-6 15 0s-7 6-15 0z"/></g>
    <g stroke="#ff9a80" stroke-width="1" opacity=".8"><path d="M17.5 8.5c.5-2 1.5-3 2.5-3"/><path d="M8 17.5c-2 .5-2.5 1.5-2.5 2.5"/></g></g></svg>`,
  omen: `<svg viewBox="0 0 40 40"><path fill="#3a2550" stroke="#ffd98a" stroke-width="2.6" d="M4 20Q20 5 36 20Q20 35 4 20Z"/><circle cx="20" cy="20" r="6" fill="#ffd98a" stroke="${INK}" stroke-width="1"/><circle cx="20" cy="20" r="2.6" fill="${INK}"/><circle cx="22" cy="18" r="1.4" fill="#fff"/><path stroke="#ffd98a" stroke-width="2" stroke-linecap="round" d="M20 3v4M20 33v4M8 8l3 3M32 8l-3 3"/></svg>`,
};
(async () => {
  const b = await chromium.launch(); const out = process.argv[2];
  const p = await b.newPage({ viewport: { width: 1280, height: 1300 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(1200);
  await p.getByText('Skip — I').click().catch(()=>{});
  await p.evaluate(async () => {
    const run = await import('/src/game/run.ts'); const { S, render } = window.__dttm;
    const r = run.newRun('TILES'); const pool = r.drawPile.concat(r.hand);
    const want = [['coin',7],['moon',3],['knot',5],['coin',2],['moon',9],['knot',8]];
    r.hand = want.map(([su, rk]) => pool.find(t => t.suit === su && t.rank === rk && !t.spirit) || pool.find(t => t.suit === su));
    r.hand.push({ ...r.hand[0], id: 99999, suit: 'omen' });
    S.run = r; S.screen = 'game'; S.ui.modal = null; render();
  });
  await p.addStyleTag({content: '.hint,.toast,[class*=hint]{display:none!important}'}); await p.waitForTimeout(500);
  const orig = await p.evaluate(() => [...document.querySelectorAll('.hand .tile .glyph')].map(g => g.innerHTML));
  const shot = async (name) => { const bs = await p.locator('.hand .tile').evaluateAll(ts => { const r = ts.map(t => t.getBoundingClientRect()); return { x: Math.min(...r.map(b => b.left)), y: Math.min(...r.map(b => b.top)), r: Math.max(...r.map(b => b.right)), b: Math.max(...r.map(b => b.bottom)) }; });
    await p.screenshot({ fullPage: true, path: `${out}/opt-${name}.png`, clip: { x: bs.x - 8, y: bs.y - 8, width: bs.r - bs.x + 16, height: bs.b - bs.y + 16 } }); };
  const setAll = (fn) => p.evaluate(([fnSrc, orig]) => { const fn = eval(fnSrc); document.querySelectorAll('.hand .tile').forEach((t, i) => { const su = ['coin','moon','knot','omen'].find(s => t.classList.contains('suit-' + s)); const g = t.querySelector('.glyph'); g.removeAttribute('style'); g.innerHTML = orig[i]; fn(g, su); }); }, [fn.toString(), orig]);
  const imgOf = (urls, px) => `(g, su) => { g.innerHTML = '<img src="' + (${JSON.stringify(urls)})[su] + '" style="width:calc(var(--ts)*0.6);height:calc(var(--ts)*0.6);image-rendering:pixelated">'; }`;
  await shot('now');
  await setAll(`(g, su) => { g.innerHTML = (${JSON.stringify(inked)})[su].replace('<svg', '<svg width="' + (g.querySelector('svg')?.getAttribute('width') || 40) + '" height="' + (g.querySelector('svg')?.getAttribute('height') || 40) + '"'); }`); await shot('inked');
  await setAll(`(g, su) => { g.style.filter = su === 'omen' ? 'drop-shadow(0 1.5px 0 #0009) drop-shadow(0 -1px 0 #ffffff22)' : 'drop-shadow(0 1.5px 0 #ffffffee) drop-shadow(0 -1.2px 0 #0000004d) saturate(.85) brightness(.92)'; }`); await shot('carved');
  for (const gname of ['g28', 'g40']) {
    const urls = {}; for (const s of ['coin','moon','knot','omen']) urls[s] = 'data:image/png;base64,' + fs.readFileSync(`art/suits/${gname}/${s}.png`).toString('base64');
    await setAll(imgOf(urls)); await shot(gname);
  }
  await b.close();
})();
