// A Collector's entrance: the first time their round is drawn, their Loom background (loom-bg.ts) is on screen dark,
// their portrait lights up out of a silhouette, a name plate slides in with their rule, and then both fly into the
// Collector card at the top left while the round is built around them. About three seconds at Normal Game speed; any
// click, tap, key or controller button skips to the finished round (and does nothing else).
// The round underneath is already drawn: <html class="entering"> hides it (entrance.css) until each part slides in.
import { activeBoss } from '../game/run';
import { saveRun } from '../game/profile';
import type { RunState } from '../game/types';
import { reducedMotion } from './a11y';
import { collectorPic } from './art';
import { sfx } from './audio';
import { beat, motion } from './motion';
import { wipeBusy } from './scene-fx';
import { S } from './store';

interface Entrance { key: string; el: HTMLElement; anims: Animation[]; done: () => void }
let cur: Entrance | null = null;

const keyOf = (r: RunState) => `${r.seedText}|${r.night}|${r.hour}|${r.reckoning ? 1 : 0}|${activeBoss(r)?.id}`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Whether entrances play at all: not with Motion Reduced or Off, and not in the lessons. */
export const entrancesOn = (r: RunState): boolean => motion() === 'full' && !reducedMotion() && !r.tutorial;
export const entrancePlaying = (): boolean => !!cur;

/** Call after every render. Starts the entrance of a Collector's round that has not had one; `redraw` runs when it
 *  ends, so anything measured while the round was hidden is placed properly. */
export function collectorEntrance(r: RunState | null, redraw: () => void): void {
  const here = S.screen === 'game' && r?.phase === 'play';
  if (cur && !(here && keyOf(r!) === cur.key)) end(false); // left the round some other way
  if (!here || cur) return;
  const boss = activeBoss(r!);
  // Only a round nobody has acted in, and only once: the mark is saved with the run, so a reload does not replay it.
  if (!boss || !r!.roundFresh || r!.score > 0) return;
  const run = r as RunState & { entered?: string };
  const key = keyOf(run);
  if (run.entered === key) return;
  run.entered = key;
  if (!run.practice && !run.tutorial) saveRun(run);
  if (!entrancesOn(run) || !document.querySelector('.screen.play')) return;

  const el = document.createElement('div');
  el.id = 'ent';
  el.setAttribute('role', 'status');
  const glyph = `<span class="ent-glyph">${boss.glyph}\uFE0E</span>`;
  el.innerHTML = `<div class="ent-veil"></div><div class="ent-pic">${collectorPic(boss.id, glyph, 'lg')}</div>
    <div class="ent-plate">${boss.finale ? '<small>The final Collector</small>' : ''}<b>${esc(boss.name)}</b><p>${esc(boss.desc)}</p></div>`;
  el.querySelector('img')?.addEventListener('error', (e) => { (e.target as HTMLElement).outerHTML = glyph; });
  document.body.append(el);
  document.documentElement.classList.add('entering');
  cur = { key, el, anims: [], done: redraw };
  void play(cur);
}

/** Finish now: the round as it will be, with nothing left over. */
function end(redraw = true): void {
  const e = cur;
  if (!e) return;
  cur = null;
  e.anims.forEach((a) => a.cancel());
  e.el.remove();
  document.documentElement.classList.remove('entering', 'ent-deal');
  if (redraw) e.done();
}

async function play(e: Entrance): Promise<void> {
  const live = () => cur === e;
  const wait = (ms: number) => new Promise<boolean>((ok) => setTimeout(() => ok(live()), beat(ms)));
  const anim = (el: Element | null, keys: Keyframe[], ms: number, n: number, delay = 0) => {
    if (el) e.anims.push(el.animate(keys, { duration: beat(ms), delay: beat(delay), easing: `steps(${n})`, fill: 'both' }));
  };
  const veil = e.el.querySelector<HTMLElement>('.ent-veil')!, pic = e.el.querySelector<HTMLElement>('.ent-pic')!, plate = e.el.querySelector<HTMLElement>('.ent-plate')!;

  while (wipeBusy()) if (!(await wait(40))) return; // the clock starts once the dither has cleared
  if (!(await wait(420))) return;
  sfx.collector();
  for (const [light, dark] of [[0.3, 0.62], [0.6, 0.44], [1, 0.28]]) {
    pic.style.filter = `brightness(${light})`;
    veil.style.opacity = String(dark);
    if (!(await wait(120))) return;
  }
  anim(plate, [{ transform: 'translateX(-100%)', visibility: 'visible' }, { transform: 'translateX(3%)', visibility: 'visible' }, { transform: 'none', visibility: 'visible' }], 240, 5);
  if (!(await wait(1250))) return;

  // Hand-off: the portrait and the plate fly into the Collector card while the round is built around them. The card
  // and its icon are measured where they really are, before anything starts sliding.
  const card = document.querySelector<HTMLElement>('.screen.play .hour-card');
  const icon = card?.querySelector<HTMLElement>('.boss .bg > *') ?? card?.querySelector<HTMLElement>('.boss .bg') ?? card;
  const fly = (el: HTMLElement, to: Element | null | undefined, sx: number, sy: number, ms: number, n: number) => {
    const a = el.getBoundingClientRect(), b = to?.getBoundingClientRect();
    if (!b?.width) { anim(el, [{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'visible' }], ms, 4); return; }
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    anim(el, [
      { transform: 'none', visibility: 'visible' },
      { transform: `translate(${dx * 0.6}px,${dy * 0.55}px) scale(${sx},${sy})`, visibility: 'visible' },
      { transform: `translate(${dx}px,${dy}px) scale(${b.width / a.width},${b.height / a.height})`, visibility: 'visible' },
    ], ms, n);
  };
  fly(plate, card, 0.45, 0.7, 460, 8);
  fly(pic, icon, 0.5, 0.5, 520, 9);
  anim(veil, [{ opacity: 0.28 }, { opacity: 0 }], 420, 4);
  const slide = (q: string, from: string, delay: number) => anim(document.querySelector(`.screen.play > ${q}`), [
    { transform: from, opacity: 0, visibility: 'visible' }, { transform: 'none', opacity: 1, visibility: 'visible' },
  ], 300, 6, delay);
  slide('.panel.left', 'translateX(-60%)', 180);
  slide('.board', 'translateY(-26%)', 300);
  slide('.panel.right', 'translateX(60%)', 380);
  slide('.handbar', 'translateY(70%)', 460);
  slide('.topbar', 'translateY(-100%)', 520);
  setTimeout(() => { if (live()) document.documentElement.classList.add('ent-deal'); }, beat(460)); // the hand is dealt as it rises

  if (!(await wait(540))) return;
  sfx.place();
  const at = card?.getBoundingClientRect();
  plate.remove();
  pic.remove();
  const flash = document.createElement('div');
  flash.className = 'ent-flash';
  if (at?.width) Object.assign(flash.style, { left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px`, height: `${at.height}px` });
  e.el.append(flash);
  if (!(await wait(90))) return;
  flash.classList.add('ring');
  if (!(await wait(330))) return;
  end();
}

// ---- skipping. All on the window in the capture phase, so a press that skips reaches nothing else.
const swallow = (e: Event) => { e.stopImmediatePropagation(); e.preventDefault(); };
/** The key that skipped, swallowed until it is let go (a held Space or Enter must not Tally or take a wager). */
let heldKey = '';
addEventListener('click', (e) => { if (cur) { swallow(e); end(); } }, true);
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return; // browser and window shortcuts
  if (cur) { swallow(e); if (!e.repeat) { heldKey = e.code || e.key; end(); } }
  else if (e.repeat && heldKey === (e.code || e.key)) swallow(e);
  else heldKey = '';
}, true);
addEventListener('keyup', (e) => { if (heldKey === (e.code || e.key)) { heldKey = ''; swallow(e); } }, true);

/** For gamepad.ts: true while an entrance is up (the pad does nothing else then); a fresh press skips it. */
export function entrancePad(pressed: boolean): boolean {
  if (!cur) return false;
  if (pressed) end();
  return true;
}
