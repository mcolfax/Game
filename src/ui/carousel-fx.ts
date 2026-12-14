// The Carousel's turn (docs/design/carousel-options.html, picks C, 2 and i): at the Tally the outer tiles lift, ride
// one step clockwise round the center with a carousel horse's bob, and land with a thump, while a striped canopy shadow
// sweeps over the Loom and a little organ plays. The run's grid has already turned (scoreTally); this moves the tiles on
// the page to match, so the Tally's effects that follow light the cells the tiles now sit in.
import { RING } from '../game/run';
import { reducedMotion } from './a11y';
import { sfx } from './audio';
import { S } from './store';

/** How long the ride takes at Normal speed. */
export const RIDE_MS = 820;

export async function carouselRide(speed: number): Promise<void> {
  const loom = document.querySelector<HTMLElement>('.board .loom');
  if (!loom) return;
  const cell = (c: number) => loom.querySelector<HTMLElement>(`[data-lcell="${c}"]`);
  const moves = RING.map((c, i) => ({ from: cell(c), to: cell(RING[(i + 1) % RING.length]) }));
  if (moves.some((m) => !m.from || !m.to)) return;
  // What rides: the tile and anything that belongs to it (a Rooted tile's badge).
  const riders = moves.map((m) => [...m.from!.querySelectorAll<HTMLElement>(':scope > .tile, :scope > .rootbadge')]);
  if (!riders.some((r) => r.length)) return;

  if (!reducedMotion() && S.ui.fx !== 'off') {
    const D = RIDE_MS / Math.max(0.25, speed);
    sfx.carousel();
    const canopy = document.createElement('div');
    canopy.className = 'carousel-canopy';
    canopy.innerHTML = '<i></i>';
    loom.appendChild(canopy);
    canopy.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: D + 160 });
    canopy.firstElementChild!.animate([
      { transform: 'rotate(0deg)' }, { transform: 'rotate(45deg)' },
    ], { duration: D + 160, easing: 'linear' }).finished.then(() => canopy.remove(), () => canopy.remove());
    const anims: Animation[] = [];
    moves.forEach((m, i) => {
      const dx = m.to!.offsetLeft - m.from!.offsetLeft, dy = m.to!.offsetTop - m.from!.offsetTop;
      const at = (f: number, lift: number, s = 1.06) => `translate(${dx * f}px, ${dy * f - lift}px) scale(${s})`;
      for (const el of riders[i]) {
        el.style.zIndex = '3';
        anims.push(el.animate([
          { transform: 'none' },
          { transform: at(0, 10), offset: 0.15 },
          { transform: at(0.35, 3), offset: 0.38 },
          { transform: at(0.65, 12), offset: 0.62 },
          { transform: at(1, 6), offset: 0.84 },
          { transform: at(1, 0, 1) },
        ], { duration: D, easing: 'ease-in-out', fill: 'forwards' }));
      }
    });
    await Promise.all(anims.map((a) => a.finished.catch(() => undefined)));
    loom.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(2px)' }, { transform: 'translateY(0)' }], { duration: 140 });
    sfx.place();
  }

  // Into their new cells, all at once (collected first, so no tile is moved twice).
  moves.forEach((m, i) => {
    for (const el of riders[i]) {
      el.getAnimations().forEach((a) => a.cancel());
      el.style.zIndex = '';
      m.to!.prepend(el);
    }
  });
  for (const m of moves) {
    const has = !!m.to!.querySelector(':scope > .tile');
    m.to!.classList.toggle('filled', has);
    m.to!.querySelector<HTMLElement>(':scope > .key')?.toggleAttribute('hidden', has);
  }
}
