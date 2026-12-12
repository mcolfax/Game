// Evolutions at dawn, "Slam and flash" (picked from the animation board): the two halves slide in from either side,
// wind back, slam together, the screen whites out with a shake, and the evolved Spirit lands on a turning sunburst
// with an "Evolved!" banner. Rare (once a run at most, usually), so it is loud and takes a couple of seconds.
// A tap or a key skips to the end; the next fusion of the same dawn, if any, plays after it.
import type { RunState } from '../game/types';
import { SPIRIT_BY_ID } from '../game/spirits';
import { TRINKET_BY_ID } from '../game/trinkets';
import { artUrl } from './art';
import { shake } from './juice';
import { sfx } from './audio';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let playing = false;

const pic = (kind: 'spirit' | 'trinket', id: string, glyph: string) => {
  const u = artUrl(kind, id);
  return u ? `<img src="${u}" alt="" draggable="false">` : `<span class="g">${glyph}</span>`;
};
const card = (cls: string, kind: 'spirit' | 'trinket', id: string, name: string, glyph: string, sub: string) =>
  `<div class="evo-card ${cls}"><div class="pic">${pic(kind, id, glyph)}</div><b>${name}</b><small>${sub}</small></div>`;

/** After each render: play the next fusion waiting on the run, if any. */
export function evolveFx(run: RunState | null) {
  if (!run || playing || !run.evolvedNow?.length) return;
  const e = run.evolvedNow.shift()!;
  if (!run.evolvedNow.length) delete run.evolvedNow;
  playing = true;
  const sp = SPIRIT_BY_ID[e.spirit], tr = TRINKET_BY_ID[e.trinket], into = SPIRIT_BY_ID[e.into];
  const root = document.createElement('div');
  root.className = 'evo-fx';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', `${sp.name} and ${tr.name} evolved into ${into.name}`);
  root.innerHTML = `<div class="evo-stage">
      <div class="evo-cap">Dawn: ${sp.name} + ${tr.name}</div>
      ${card('l', 'spirit', e.spirit, sp.name, sp.glyph, 'Level 3')}
      ${card('r', 'trinket', e.trinket, tr.name, tr.glyph, 'Trinket')}
      <div class="evo-rays"></div>
      ${card('new', 'spirit', e.into, into.name, into.glyph, 'Evolved Spirit')}
      <div class="evo-banner">Evolved!</div>
      <p class="evo-desc">${into.desc(3, 0).replace(/ \(Now \+\d+\)$/, '')}</p>
      <button class="btn primary evo-ok" data-evo-ok>Continue</button>
    </div><div class="evo-flash"></div>`;
  document.body.appendChild(root);
  const $ = (s: string) => root.querySelector<HTMLElement>(s)!;
  // The stage is drawn at 560 x 430, centred; on a short or narrow screen (a phone) it shrinks to fit.
  const fit = () => { $('.evo-stage').style.transform = `translate(-50%, -50%) scale(${Math.min(1, (innerHeight - 12) / 430, (innerWidth - 12) / 560)})`; };
  fit();
  addEventListener('resize', fit);
  const L = $('.evo-card.l'), R = $('.evo-card.r'), N = $('.evo-card.new'), rays = $('.evo-rays'), flash = $('.evo-flash');
  const end = () => {
    root.classList.add('done');
    for (const a of root.getAnimations({ subtree: true })) if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish();
  };
  const close = () => {
    root.remove();
    playing = false;
    removeEventListener('keydown', key, true);
    removeEventListener('resize', fit);
    evolveFx(run);
  };
  const key = (ev: KeyboardEvent) => { ev.stopPropagation(); ev.preventDefault(); root.classList.contains('done') ? close() : end(); };
  addEventListener('keydown', key, true);
  root.addEventListener('click', (ev) => {
    if ((ev.target as Element).closest('[data-evo-ok]') || root.classList.contains('done')) close();
    else end();
  });
  if (reduced()) { root.classList.add('done', 'still'); sfx.evolve(); return; }

  const slide = (el: HTMLElement, dir: number) => el.animate([
    { transform: `translateX(${dir * 140}px)`, opacity: 0 },
    { transform: `translateX(${dir * 90}px)`, opacity: 1, offset: 0.3 },
    { transform: `translateX(${dir * 104}px) rotate(${dir * 5}deg)`, offset: 0.62 },
    { transform: 'translateX(0) rotate(0)', opacity: 1 },
  ], { duration: 1150, easing: 'ease-in', fill: 'both' });
  slide(L, -1);
  slide(R, 1).onfinish = () => {
    if (root.classList.contains('done')) return;
    sfx.evolve();
    shake(9);
    flash.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'both' });
    L.style.visibility = R.style.visibility = 'hidden';
    rays.animate([{ transform: 'translate(-50%,-50%) rotate(0) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(40deg) scale(1)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-50%) rotate(140deg) scale(1)', opacity: 0.75 }], { duration: 2600, fill: 'both' })
      .onfinish = () => rays.animate([{ transform: 'translate(-50%,-50%) rotate(140deg)' }, { transform: 'translate(-50%,-50%) rotate(500deg)' }], { duration: 9000, iterations: Infinity });
    N.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'both' });
    $('.evo-cap').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'both' });
    $('.evo-banner').animate([{ transform: 'translateX(-50%) scale(2.4)', opacity: 0 }, { transform: 'translateX(-50%) scale(1)', opacity: 1 }], { duration: 380, delay: 220, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'both' });
    $('.evo-desc').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 700, fill: 'both' });
    $('.evo-ok').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 1000, fill: 'both' }).onfinish = () => root.classList.add('done');
  };
}
