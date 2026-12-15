// One clock for every effect. Sprites move in hard frames on this clock (the pixel backgrounds already draw at
// 12 FPS), panels ease. The Motion setting (Full / Reduced / Off, stored as 'full' | 'gentle' | 'off'; see a11y.ts)
// is read here so each caller does not have to: frames() plays nothing unless Motion is Full.
import { S } from './store';
import type { FxLevel } from './pack-fx';

/** One art frame, in ms. Matches the 12 FPS of loom-bg.ts and swirl.ts. */
export const FRAME = 1000 / 12;

/** The Motion setting. */
export const motion = (): FxLevel => S.ui.fx;

/** Set while the player hurries a Tally along (a click or key mid-count): everything in it then plays at 4x. */
export const pace = { hurry: false };
/** The Tally speed now: the Game speed setting, or 4x while the player is hurrying a Tally. */
export const tallySpeed = (): number => (pace.hurry ? Math.max(4, S.ui.speed || 1) : S.ui.speed || 1);

/** One beat at the current Tally speed (Settings > Sound & play > Speed). */
export const beat = (ms: number): number => ms / tallySpeed();

/**
 * Play a list of sprite poses with hard cuts between them (no tweening), each held for `frame` ms.
 * The element returns to its own style when the last pose has shown. Returns null when Motion is not Full.
 */
export function frames(el: Element | null | undefined, poses: Keyframe[], frame = FRAME, o: KeyframeAnimationOptions = {}): Animation | null {
  if (!el || motion() !== 'full' || !(el as HTMLElement).animate) return null;
  const kf = poses.map((p) => ({ ...p, easing: 'steps(1, start)' }));
  return (el as HTMLElement).animate(kf, { duration: Math.max(1, frame * (poses.length - 1)), ...o });
}
