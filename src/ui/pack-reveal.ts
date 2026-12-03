// The reveal that opens a booster pack: the envelope shakes four times (harder each time), a ring of light
// bursts out, and the choices fly out of the envelope. How big it is depends on the pack and what is in it
// (pack-fx.ts), and on the player's Effects setting (full, gentle, off). Nothing here animates by itself:
// the whole screen re-renders on every state change, so the overlay asks "how far through am I?" each time
// it is drawn and CSS picks the animation up from that point (negative animation-delay). Click to skip.
import type { RunState } from '../game/types';
import { SPIRIT_BY_ID } from '../game/spirits';
import { S } from './store';
import { sfx } from './audio';
import { planReveal, revealTier, type Plan } from './pack-fx';

type Pack = NonNullable<RunState['pack']>;
let cur: { pack: Pack; t0: number; total: number; plan: Plan; timers: number[] } | null = null;

const RARITY_RANK: Record<string, number> = { common: 0, uncommon: 1, rare: 2, legendary: 3 };
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Time scale: the scoring-speed setting also quickens the reveal. */
export const revealK = () => 1 / Math.max(1, S.ui.speed || 1);

/** 0..3 per choice: a Spirit's rarity, or how decorated a tile is (an Edition beats a seal or enhancement). */
export function optionRank(o: Pack['options'][number]): number {
  const t = o.tile;
  if (!t) return 0;
  if (t.spirit) return RARITY_RANK[SPIRIT_BY_ID[t.spirit.id]?.rarity ?? 'common'] ?? 0;
  if (t.edition !== 'base') return 2;
  return t.seal || t.enh !== 'none' ? 1 : 0;
}

/** Call when a pack has just been bought. Resuming a saved run into an open pack does not replay it. */
export function startReveal(p: Pack | null | undefined) {
  stopTimers();
  cur = null;
  if (!p || reduced()) return;
  const tier = revealTier(p.options.map(optionRank), p.name.startsWith('Big'));
  const plan = planReveal(p.kind, tier, S.ui.fx, S.ui.shake);
  if (!plan) return;
  const k = revealK();
  const timers: number[] = [];
  const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms * k));
  if (plan.level === 'full') {
    [0, 1, 2, 3].forEach((i) => at((plan.windowMs * (i + 0.2)) / 4, () => sfx.packShake(Math.min(i, 2))));
    at(plan.windowMs, () => sfx.packBurst());
  } else at(plan.windowMs, () => sfx.packLand(0));
  p.options.forEach((_, i) => at(plan.windowMs + 60 + i * plan.stagger, () => sfx.packLand(i)));
  cur = { pack: p, t0: performance.now(), total: plan.totalMs(p.options.length) * k, plan, timers };
}

/** The plan and milliseconds into the reveal, or null when it is over, skipped or never started for this pack. */
export function revealState(p: Pack): { el: number; plan: Plan } | null {
  if (!cur || cur.pack !== p) return null;
  const el = performance.now() - cur.t0;
  if (el >= cur.total) { stopTimers(); cur = null; return null; }
  return { el, plan: cur.plan };
}

export function skipReveal() { stopTimers(); cur = null; }

/** The effect layer sits inside the (scrolling) sheet and is clipped to it; centre it on the choices row. */
export function placeRevealFx() {
  document.querySelectorAll<HTMLElement>('.pk-fx').forEach((fx) => {
    const stage = fx.parentElement?.querySelector<HTMLElement>('.pack-stage');
    if (!stage) return;
    fx.style.setProperty('--cx', `${stage.offsetLeft + stage.offsetWidth / 2}px`);
    fx.style.setProperty('--cy', `${stage.offsetTop + stage.offsetHeight / 2}px`);
  });
}

function stopTimers() { cur?.timers.forEach((t) => clearTimeout(t)); }

/** Inline CSS variables for a plan (see the reveal block in style.css). */
export function revealVars(plan: Plan, el: number): string {
  const ms = (n: number) => `${n}ms`;
  const v: Record<string, string | number> = {
    '--el': ms(-Math.round(el)), '--k': revealK(), '--win': ms(plan.windowMs), '--flashms': ms(plan.flashMs), '--peak': plan.peak, '--ring': plan.ring,
    '--burst': plan.burstScale, '--burstms': ms(plan.burstMs), '--jolt': `${plan.jolt}px`, '--cardms': ms(plan.cardMs), '--stag': ms(plan.stagger),
    '--start': plan.startScale, '--over': plan.overshoot, '--detail': ms(plan.detailsAfter),
  };
  plan.angles.forEach((a, i) => (v[`--a${i + 1}`] = a));
  plan.bright.forEach((b, i) => (v[`--b${i + 1}`] = b.toFixed(3)));
  plan.scales.forEach((s, i) => (v[`--s${i + 1}`] = s.toFixed(3)));
  return Object.entries(v).map(([k, x]) => `${k}:${x}`).join(';');
}

export function revealBitsHtml(plan: Plan): string {
  return plan.bits.map((b) => `<i class="pk-bit" style="--dx:${b.dx.toFixed(0)}px;--dy:${b.dy.toFixed(0)}px;--z:${b.size}px;--c:${b.color};--d:${b.ms.toFixed(0)}ms"></i>`).join('');
}
