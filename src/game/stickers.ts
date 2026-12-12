// Pawned, Borrowed, Bound: from Debt 3 up, some market trinkets come with a deal that changes them.
//  - Bound (Debt 3+): full price, and it can never be sold (nor eaten by a Hungry Ghost).
//  - Borrowed (Debt 4+): half price. It works for five rounds, then crumbles. Sells for nothing.
//  - Pawned (Debt 5+): $1 now, then $1 off the pay at the end of every round to keep it. Sells for nothing.
// The market rolls the sticker when it rolls the trinket; the Debt's own effects are in satchels.ts.
import type { RunState, ShopItem, Sticker, TrinketInst } from './types';
import { chance, int } from './rng';
import { TRINKET_BY_ID } from './trinkets';

export const STICKER_ODDS = 0.3;
export const BORROW_ROUNDS = 5;
export const PAWN_FEE = 1;

export const STICKER_INFO: Record<Sticker, { name: string; minDebt: number; desc: string }> = {
  bound: { name: 'Bound', minDebt: 3, desc: 'Can never be sold.' },
  borrowed: { name: 'Borrowed', minDebt: 4, desc: `Half price. Works for ${BORROW_ROUNDS} rounds, then crumbles. Sells for nothing.` },
  pawned: { name: 'Pawned', minDebt: 5, desc: `$${PAWN_FEE} now, then $${PAWN_FEE} off your pay at the end of every round to keep it. Sells for nothing.` },
};
const ORDER: Sticker[] = ['bound', 'borrowed', 'pawned'];

/** The stickers this run's Debt allows. Challenges and the Daily Moon follow their Debt like any run. */
export function stickersFor(run: RunState): Sticker[] {
  return ORDER.filter((s) => run.debt >= STICKER_INFO[s].minDebt);
}

/** Maybe put a sticker on a trinket the market just rolled, and set its price for the deal. */
export function rollSticker(run: RunState, item: ShopItem): void {
  const can = stickersFor(run);
  if (!can.length || !chance(run.rng, STICKER_ODDS)) return;
  item.sticker = can[int(run.rng, can.length)];
  if (item.sticker === 'pawned') item.cost = PAWN_FEE;
  if (item.sticker === 'borrowed') item.cost = Math.max(1, Math.ceil(item.cost / 2));
}

/** A bought trinket takes its ware's sticker. */
export function applySticker(t: TrinketInst, item: ShopItem): void {
  if (!item.sticker) return;
  t.sticker = item.sticker;
  if (item.sticker === 'borrowed') t.left = BORROW_ROUNDS;
}

/** The line under a trinket's name: the deal, as it stands. */
export function stickerLine(t: { sticker?: Sticker; left?: number }): string {
  if (t.sticker === 'bound') return 'Bound · no sale';
  if (t.sticker === 'borrowed') return `Borrowed · ${t.left ?? BORROW_ROUNDS} left`;
  if (t.sticker === 'pawned') return `Pawned · $${PAWN_FEE}`;
  return '';
}

/** The pawn fees owed at the end of a round, one receipt line per Pawned trinket (negative amounts). */
export function pawnLines(run: RunState): { label: string; amount: number }[] {
  return run.trinkets.filter((t) => t.sticker === 'pawned').map((t) => ({ label: `Pawn fee: ${TRINKET_BY_ID[t.id].name}`, amount: -PAWN_FEE }));
}

/** A round has ended: every Borrowed trinket has one round fewer; those at zero crumble. Returns the names lost. */
export function tickBorrowed(run: RunState): string[] {
  const gone: string[] = [];
  for (const t of run.trinkets) if (t.sticker === 'borrowed') t.left = (t.left ?? BORROW_ROUNDS) - 1;
  run.trinkets = run.trinkets.filter((t) => {
    if (t.sticker !== 'borrowed' || (t.left ?? 1) > 0) return true;
    gone.push(TRINKET_BY_ID[t.id].name);
    return false;
  });
  for (const n of gone) run.log.push(`${n} was only Borrowed: it crumbles`);
  if (gone.length) run.crumbled = [...(run.crumbled ?? []), ...gone];
  return gone;
}
