// The rack's moments, played after each render (see render() in main.ts):
//  - an engine's value badge turns over like a split-flap board when it changes, digit by digit;
//  - a Rubbing Paper's rubbing peels off its new neighbour and onto the Paper when what it copies changes;
//  - a Hungry Ghost's meal: the eaten trinket, drawn where it stood, is bitten three times and crumbles.
import { S } from './store';
import { artIcon } from './art';
import { TRINKET_BY_ID } from '../game/trinkets';
import { sfx } from './audio';
import { g } from './components';

const seenVal = new Map<string, string>();
const seenRub = new Map<string, string>();
let seenEat = '';
let primed = false;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function rackFx(): void {
  const run = S.run;
  if (!run || S.screen !== 'game') { primed = false; seenVal.clear(); seenRub.clear(); return; }
  const eatKey = run.eaten ? `${run.seedText}|${run.eaten.night}|${run.eaten.ghost}` : '';
  if (!primed) {
    // A loaded save or a fresh screen: take things as they are, without replaying what already happened.
    primed = true;
    seenEat = eatKey;
  }
  let flipped = 0;
  document.querySelectorAll<HTMLElement>('.rack .tval').forEach((el) => {
    const uid = el.dataset.uid!, v = el.dataset.v ?? '';
    const was = seenVal.get(uid);
    seenVal.set(uid, v);
    if (was === undefined || was === v || reduced()) return;
    const cells = Array.from(el.children) as HTMLElement[];
    let k = 0;
    cells.forEach((c, i) => {
      if (was[i] === v[i] && was.length === v.length) return;
      c.animate([
        { transform: 'perspective(40px) rotateX(0deg)', filter: 'brightness(1)' },
        { transform: 'perspective(40px) rotateX(90deg)', filter: 'brightness(1.8)', offset: 0.45 },
        { transform: 'perspective(40px) rotateX(-90deg)', offset: 0.55 },
        { transform: 'perspective(40px) rotateX(0deg)', filter: 'brightness(1)' },
      ], { duration: 260, delay: 80 * k++, easing: 'ease-in-out' });
    });
    el.animate([{ boxShadow: '0 0 0 0 #c98cf200' }, { boxShadow: '0 0 10px 2px #c98cf2aa' }, { boxShadow: '0 0 0 0 #c98cf200' }], { duration: 300 + 80 * k, easing: 'ease-out' });
    flipped = Math.max(flipped, k);
  });
  if (flipped) sfx.flap(flipped + 1);

  document.querySelectorAll<HTMLElement>('.rack .rub').forEach((el) => {
    const uid = el.dataset.uid!, src = el.dataset.src ?? '';
    const was = seenRub.get(uid);
    seenRub.set(uid, src);
    if (was === undefined || was === src || reduced()) return;
    const from = document.querySelector(`.rack [data-trinket="${src}"]`)?.getBoundingClientRect();
    const to = el.getBoundingClientRect();
    if (!from) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
    el.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(2.4)`, opacity: 0.3 },
      { transform: `translate(${dx / 2}px, ${dy / 2 - 26}px) rotate(-14deg) scale(1.8)`, opacity: 0.8, offset: 0.5 },
      { transform: 'none', opacity: 1 },
    ], { duration: 700, easing: 'ease-in-out' });
  });

  if (eatKey && eatKey !== seenEat) {
    seenEat = eatKey;
    eatFx(run.eaten!.ghost, run.eaten!.id);
  }
}

/** The eaten trinket comes back for a moment beside the Ghost, gets bitten three times and crumbles. */
function eatFx(ghostUid: number, id: string) {
  const ghost = document.querySelector<HTMLElement>(`.rack [data-trinket="${ghostUid}"]`);
  if (!ghost) return;
  const next = ghost.nextElementSibling as HTMLElement | null;
  const r = (next ?? ghost).getBoundingClientRect();
  const left = next ? r.left : r.right + 8;
  const meal = document.createElement('div');
  meal.className = 'eat-fx trinket';
  meal.style.cssText = `position:fixed;left:${left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:60;pointer-events:none;overflow:hidden`;
  meal.innerHTML = `<span class="tg">${artIcon('trinket', id, g(TRINKET_BY_ID[id]?.glyph ?? '?'))}</span>`;
  document.body.appendChild(meal);
  if (reduced()) { setTimeout(() => meal.remove(), 600); return; }
  ghost.animate([{ transform: 'none' }, { transform: 'translateX(8px) scale(1.1)' }, { transform: 'none' }], { duration: 240, iterations: 3, delay: 250 });
  const bites: [number, number][] = [[0.78, 0.18], [0.66, 0.58], [0.86, 0.86]];
  bites.forEach(([x, y], i) => {
    setTimeout(() => {
      const b = document.createElement('i');
      b.className = 'bite';
      b.style.left = `${x * 100}%`;
      b.style.top = `${y * 100}%`;
      meal.appendChild(b);
      b.animate([{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%) scale(1.25)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 180, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'forwards' });
      meal.animate([{ transform: 'none' }, { transform: 'translateX(-4px) rotate(-4deg)' }, { transform: 'none' }], { duration: 160 });
      crumbs(left + r.width * x, r.top + r.height * y);
      sfx.chomp();
    }, 300 + i * 260);
  });
  setTimeout(() => {
    meal.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px) scale(0.85)' }], { duration: 380, easing: 'ease-in', fill: 'forwards' }).onfinish = () => meal.remove();
  }, 300 + 3 * 260 + 120);
}

function crumbs(x: number, y: number) {
  for (let i = 0; i < 5; i++) {
    const c = document.createElement('i');
    c.className = 'crumb';
    c.style.cssText = `left:${x}px;top:${y}px`;
    document.body.appendChild(c);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, d = 14 + Math.random() * 18;
    c.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d + 34}px)`, opacity: 0 }], { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => c.remove();
  }
}
