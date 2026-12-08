// Market effects. A reroll flips the stall cards over like a departures board: the old cards turn away in two
// frames, the stock changes, and the new cards turn in one after another. The Charter, Constellations and packs do not reroll,
// so they stay still, which also shows exactly what changed. Below Full motion the stock just changes.
import { frames, beat, motion } from './motion';

/** The cards a reroll replaces: trinkets, spirits and tiles (Constellations and packs are kept, see reroll() in run.ts). */
const stalls = () => [...document.querySelectorAll<HTMLElement>('.ware-slot .ware[data-i]:not(.t-star):not(.t-pack)')].filter((el) => /^\d+$/.test(el.dataset.i ?? ''));

let flipping = false;
/** True while a reroll is still turning the old cards away (the click is ignored until it lands). */
export const rerollBusy = (): boolean => flipping;

/** Turn the current cards away, then call `change` (which rerolls and redraws), then turn the new cards in. */
export async function flapReroll(change: () => void): Promise<void> {
  const old = stalls();
  if (motion() !== 'full' || !old.length) { change(); return; }
  flipping = true;
  const f = beat(55);
  const away = old.map((el) => frames(el, [{ transform: 'none' }, { transform: 'perspective(500px) rotateX(45deg)', filter: 'brightness(.8)' }, { transform: 'perspective(500px) rotateX(85deg)', filter: 'brightness(.6)' }], f, { fill: 'forwards' }));
  await new Promise((r) => setTimeout(r, f * 2));
  flipping = false;
  change();
  // The redraw keeps the same card elements where it can, so let go of the turned-away pose before turning in.
  away.forEach((a) => a?.cancel());
  stalls().forEach((el, i) => frames(el, [
    { transform: 'perspective(500px) rotateX(-85deg)', filter: 'brightness(.6)' },
    { transform: 'perspective(500px) rotateX(-85deg)', filter: 'brightness(.6)' },
    { transform: 'perspective(500px) rotateX(-40deg)', filter: 'brightness(.8)' },
    { transform: 'perspective(500px) rotateX(8deg)' },
    { transform: 'none' }, { transform: 'none' },
  ], f, { delay: i * beat(70), fill: 'backwards' }));
}
