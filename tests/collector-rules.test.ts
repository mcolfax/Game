import { describe, expect, it } from 'vitest';
import {
  newRun, startHour, place, applyTally, isSealed, taxCell, markedTrinket, activeTrinkets, makeTrinket, tollFor, mirrored,
  landingCell, handFace, makeSpiritTile, pickBoss, computeReward, hoardShare, NIGHTS, fareCell,
} from '../src/game/run';
import { scoreTally, previewLines } from '../src/game/scoring';
import { BOSS_BY_ID } from '../src/game/bosses';
import type { RunState, Tile } from '../src/game/types';

function bossRun(id: string, seed = 'rules'): RunState {
  const r = newRun(seed);
  r.hour = 2;
  r.bossId = id;
  startHour(r);
  return r;
}
const t = (r: RunState, suit: 'coin' | 'moon' | 'knot', rank: number): Tile => ({ id: r.nextId++, suit, rank, enh: 'none', edition: 'base' });
/** Three rows of Pairs (and nothing else that scores the same way twice). */
const pairs = (r: RunState) => [t(r, 'coin', 2), t(r, 'moon', 2), t(r, 'knot', 7), t(r, 'coin', 4), t(r, 'moon', 4), t(r, 'knot', 9), t(r, 'coin', 6), t(r, 'moon', 6), t(r, 'knot', 1)];
/** Score whatever is on the Loom as a Tally and clear it, as a played Tally would. */
const tallyNow = (r: RunState) => { r.grid[0] ??= t(r, 'coin', 1); applyTally(r, scoreTally(r)); };

describe('The Tax Man', () => {
  it('seals the center for the first Tally, then a new cell after every Tally', () => {
    const r = bossRun('tax_man');
    expect(taxCell(r)).toBe(4);
    expect(isSealed(r, 4)).toBe(true);
    expect([0, 1, 2, 3, 5, 6, 7, 8].some((c) => isSealed(r, c))).toBe(false);
    let prev = 4;
    for (let k = 0; k < 3; k++) {
      r.grid[4] = null;
      tallyNow(r);
      const now = taxCell(r);
      expect(now).not.toBe(prev);
      expect(isSealed(r, now)).toBe(true);
      expect(isSealed(r, prev)).toBe(false);
      prev = now;
    }
  });

  it('follows the seed, so a replay seals the same cells', () => {
    const a = bossRun('tax_man', 'same');
    const b = bossRun('tax_man', 'same');
    a.tallied = b.tallied = 3;
    expect(taxCell(a)).toBe(taxCell(b));
  });
});

describe('The Thief and the Blood Moon', () => {
  it('mark one trinket a Tally, a different one over the round, and it does nothing', () => {
    const r = bossRun('thief');
    r.trinkets = [makeTrinket(r, 'jade_frog'), makeTrinket(r, 'abacus'), makeTrinket(r, 'spindle')];
    const marks = new Set<number>();
    for (let k = 0; k < 12; k++) {
      r.tallied = k;
      const m = markedTrinket(r);
      expect(m).not.toBeNull();
      expect(activeTrinkets(r).map((x) => x.uid)).not.toContain(m);
      expect(activeTrinkets(r)).toHaveLength(2);
      marks.add(m!);
    }
    expect(marks.size).toBeGreaterThan(1);
  });

  it('cannot be dodged by moving trinkets on the rack', () => {
    const r = bossRun('thief');
    r.trinkets = [makeTrinket(r, 'jade_frog'), makeTrinket(r, 'abacus'), makeTrinket(r, 'spindle')];
    const m = markedTrinket(r);
    r.trinkets.reverse();
    expect(markedTrinket(r)).toBe(m);
  });

  it('mark nothing with no trinkets, and only in their own round', () => {
    expect(markedTrinket(bossRun('thief'))).toBeNull();
    const r = bossRun('fog');
    r.trinkets = [makeTrinket(r, 'jade_frog')];
    expect(markedTrinket(r)).toBeNull();
    expect(BOSS_BY_ID.blood_moon.stealTrinket && BOSS_BY_ID.blood_moon.flatLevels).toBe(true);
  });
});

describe('The Toll Keeper', () => {
  it('raises the toll every Tally, and a Tally it cannot be paid for scores half', () => {
    const r = bossRun('toll_keeper');
    r.gold = 5;
    expect(tollFor(r)).toBe(2);
    r.grid = pairs(r);
    applyTally(r, scoreTally(r));
    expect(r.gold).toBe(3);
    expect(tollFor(r)).toBe(3);
    r.grid = pairs(r);
    applyTally(r, scoreTally(r));
    expect(r.gold).toBe(0);
    expect(tollFor(r)).toBe(4);
    r.grid = pairs(r);
    const unpaid = scoreTally(r);
    r.gold = 4;
    const paid = scoreTally(r);
    expect(paid.toll).toBe(4);
    expect(unpaid.toll).toBe(0);
    expect(unpaid.total).toBe(Math.floor(paid.total / 2));
    expect(unpaid.events.some((e) => /Toll unpaid/.test(e.text))).toBe(true);
  });
});

describe('The Parrot', () => {
  it('pays half for each repeat of a pattern, then a quarter', () => {
    const r = bossRun('parrot');
    r.grid = pairs(r);
    const parrot = scoreTally(r);
    const plain = bossRun('ox'); // a Collector that leaves scoring alone
    plain.grid = r.grid;
    const full = scoreTally(plain);
    expect(parrot.total).toBeLessThan(full.total);
    expect(parrot.lines.filter((l) => l.pattern === 'pair').length).toBe(full.lines.filter((l) => l.pattern === 'pair').length);
    expect(parrot.events.some((e) => /again: half/.test(e.text))).toBe(true);
    expect(parrot.events.some((e) => /again: a quarter/.test(e.text))).toBe(true);
    const shares = previewLines(r).filter((p) => p.pattern === 'pair').map((p) => p.repeat);
    expect(shares.slice(0, 3)).toEqual([0, 1, 2]);
  });

  it('keeps counting across the round, and starts again with the next round', () => {
    const r = bossRun('parrot');
    r.grid = pairs(r);
    const first = scoreTally(r);
    const pairsMade = first.lines.filter((l) => l.pattern === 'pair').length;
    applyTally(r, first);
    expect(r.played?.pair).toBe(pairsMade);
    // The next Tally's first Pair already pays less: it follows on from the last Tally's.
    r.grid = pairs(r);
    expect(previewLines(r).filter((p) => p.pattern === 'pair').map((p) => p.repeat).slice(0, 2)).toEqual([pairsMade, pairsMade + 1]);
    const second = scoreTally(r);
    expect(second.total).toBeLessThan(first.total);
    // A new round forgets.
    startHour(r);
    r.grid = pairs(r);
    expect(previewLines(r).filter((p) => p.pattern === 'pair')[0].repeat).toBe(0);
  });
});

describe('The Miser', () => {
  it('makes the debt 4% bigger for every $5 held when the round starts', () => {
    const a = bossRun('miser');
    a.gold = 0;
    startHour(a);
    const b = bossRun('miser');
    b.gold = 14; // two whole $5s
    startHour(b);
    expect(b.target / a.target).toBeCloseTo(1.08, 1);
    expect(hoardShare(b)).toBeCloseTo(0.08);
    // Fixed once the round starts: spending after it does not shrink the debt.
    const target = b.target;
    b.gold = 0;
    expect(b.target).toBe(target);
    expect(hoardShare(b)).toBeCloseTo(0.08);
  });

  it('pays interest as usual', () => {
    const r = bossRun('miser');
    r.gold = 40;
    expect(computeReward(r).lines.some((l) => l.label.startsWith('Interest'))).toBe(true);
  });
});

describe('The Funhouse', () => {
  it('turns the Loom over after every Tally', () => {
    const r = bossRun('funhouse');
    expect(mirrored(r)).toBe(true);
    expect(landingCell(r, 0)).toBe(8);
    place(r, 0, 0);
    tallyNow(r);
    expect(mirrored(r)).toBe(false);
    expect(landingCell(r, 0)).toBe(0);
    place(r, 0, 0);
    tallyNow(r);
    expect(mirrored(r)).toBe(true);
  });
});

describe('The Masked Guest', () => {
  it('shows each Spirit in hand with a wrong suit and a wrong number, and plain tiles as they are', () => {
    const r = bossRun('masked_guest');
    for (let k = 0; k < 30; k++) {
      const sp = makeSpiritTile(r, 'lantern_boy');
      const face = handFace(r, sp);
      expect(face.spirit).toBeUndefined();
      expect(face.suit).not.toBe(sp.suit);
      expect(face.rank).not.toBe(sp.rank);
      expect(face.rank).toBeGreaterThanOrEqual(1);
      expect(face.rank).toBeLessThanOrEqual(9);
      expect(face.id).toBe(sp.id);
    }
    const plain = t(r, 'coin', 3);
    expect(handFace(r, plain)).toBe(plain);
    const fog = bossRun('fog');
    const sp = makeSpiritTile(fog, 'lantern_boy');
    expect(handFace(fog, sp)).toBe(sp);
  });
});

describe('The Ink Thief', () => {
  it('only comes for a bag with enhanced, edition or sealed tiles', () => {
    const plain = newRun('ink');
    plain.night = 3;
    for (let k = 0; k < 200; k++) expect(pickBoss(plain)).not.toBe('ink_thief');
    const inked = newRun('ink');
    inked.night = 3;
    inked.bag[0] = { ...inked.bag[0], enh: 'inked' };
    const seen = new Set<string>();
    for (let k = 0; k < 400; k++) seen.add(pickBoss(inked));
    expect(seen.has('ink_thief')).toBe(true);
    expect(inked.night).toBeLessThan(NIGHTS);
  });
});

describe('The Ferryman', () => {
  it('takes the highest tile on the Loom before scoring: it scores nothing and its lines stay open', () => {
    const r = bossRun('ferryman');
    r.grid = pairs(r); // the highest is the knot 9 in the middle row
    expect(fareCell(r)).toBe(5);
    const res = scoreTally(r);
    expect(res.lines.some((l) => l.line.cells.includes(5))).toBe(false);
    expect(previewLines(r).filter((p) => p.line.cells.includes(5)).every((p) => !p.full)).toBe(true);
    const plain = bossRun('ox');
    plain.grid = r.grid;
    expect(res.total).toBeLessThan(scoreTally(plain).total);
    // A tie goes to the first in reading order.
    r.grid = Array(9).fill(null);
    r.grid[7] = t(r, 'coin', 8); r.grid[2] = t(r, 'moon', 8);
    expect(fareCell(r)).toBe(2);
    expect(fareCell(bossRun('ox'))).toBe(-1);
  });
});

describe('The Masked Guest\'s impostors', () => {
  it('slip two impostors into the draw pile, which look ordinary in hand and score nothing on the Loom', () => {
    const r = bossRun('masked_guest');
    const all = [...r.drawPile, ...r.hand];
    const imps = all.filter((x) => x.impostor);
    expect(imps).toHaveLength(2);
    expect(r.bag.some((x) => x.impostor)).toBe(false);
    for (const i of imps) {
      expect(handFace(r, i).impostor).toBeUndefined();
      expect(r.bag.some((b) => b.suit === i.suit && b.rank === i.rank)).toBe(true);
    }
    // The rest of the draw order is the same as without them.
    const plain = bossRun('ox');
    expect(all.filter((x) => !x.impostor).map((x) => x.id).sort()).toEqual([...plain.drawPile, ...plain.hand].map((x) => x.id).sort());
    // On the Loom an impostor breaks its lines.
    r.grid = pairs(r);
    r.grid[4] = imps[0];
    expect(scoreTally(r).lines.some((l) => l.line.cells.includes(4))).toBe(false);
    // Gone with the round.
    r.hour = 2; startHour(r);
    expect([...r.drawPile, ...r.hand].filter((x) => x.impostor)).toHaveLength(2);
    expect(r.bag.some((x) => x.impostor)).toBe(false);
  });
});
