import { describe, it, expect } from 'vitest';
import { applyTally, baseTithe, canPlace, canSkip, canTally, burn, collectReward, computeReward, gridFull, leaveShop, makeSpiritTile, makeTrinket, newRun, place, skipRound, startHour, titheFor, BASE_BURNS, NIGHTS } from '../src/game/run';
import { wagerCost, LAST_TITHE, LAST_X, GLIM_FADE, GLIM_FLOOR, GLIM_NIGHT_ONE, GLIM_NIGHTS, GLIM_SEEN, glimChance, glimChunk, glimNights, ODDS_PAY, TRADE_TALLIES, TRADE_FITS, stakeableSpirits, stakeableTrinkets, tradePrize, COLD_WEIGHT, OVER_NIGHT, OVER_X, SHOT_TILES, SHOT_X, WAGERS, WAGER_BY_ID, WAGER_STAKE, glimHour, passWager, postWager, takeWager, dropRemovedWagers, wagerAsking, wagerKind, wagerNow, wagerOnOffer, wagerRoundOk, wagerTaken } from '../src/game/wagers';
import { projectTally } from '../src/game/scoring';
import { flipToss, tossFace, tossRolls } from '../src/game/toss';
import type { LineDef, RunState, Tile, WagerId } from '../src/game/types';
import { FORTUNE_BY_ID } from '../src/game/fortunes';
import { TRINKET_BY_ID } from '../src/game/trinkets';
import { isKit } from '../src/game/kit';
import { saveRun, loadRun } from '../src/game/profile';
import type { ScoreResult } from '../src/game/scoring';

const run = (seed = 'W1', night = 2, hour = 0): RunState => {
  const r = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
  r.night = night;
  r.hour = hour;
  startHour(r);
  return r;
};

/** A Tally that scores `total` (nothing else happens in it). */
const tally = (total: number): ScoreResult => ({ events: [], chips: total, mult: 1, total, gold: 0, lines: [], read: 0, shattered: [], loom: [] });

/** The first seed `${tag}0`, `${tag}1`… whose round posts `kind` (nothing posted the round before), and passes `also`. */
const seedFor = (kind: WagerId, night = 2, hour = 0, tag = 'K', also: (seed: string) => boolean = () => true): string => {
  for (let i = 0; i < 10000; i++) {
    const seed = `${tag}${i}`;
    // (judged as postWager does for a round on this Night, where a kind that cannot be posted is left out of the draw)
    if (wagerKind(seed, night, hour, null, { night, burnsLeft: BASE_BURNS, bag: [], trinkets: [] } as unknown as RunState) === kind && also(seed)) return seed;
  }
  throw new Error(`no seed posts ${kind}`);
};
/** The kinds a plain run can be posted. (A stake wager needs a Spirit or a trinket to stake: they have their own tests.) */
const KINDS = WAGERS.filter((w) => !w.stakes && w.id !== 'lastCall').map((w) => w.id); // (Last Call is never posted by the seed)
/** The first Night every kind can be posted on. */
const ALL_NIGHT = OVER_NIGHT;

describe("Glim's wagers: the rules every kind keeps", () => {
  it('posts on Dusk from Night 2, not on Night 1, the Collector, tutorials, practice or the Reckoning', () => {
    expect(wagerNow(run('W1', 1, 0))).toBeNull();
    const dusk = run(seedFor('coldHands', 2, 0, 'W1'), 2, 0);
    expect(wagerNow(dusk)?.id).toBe('coldHands');
    expect(wagerOnOffer(dusk)).toBe(true);
    expect(wagerNow(run('W1', 3, 2))).toBeNull();
    const reck = newRun({ seedText: 'W1', satchelId: 'plain', debt: 1, locked: [] });
    reck.night = 4; reck.reckoning = true; reck.hour = 0; startHour(reck);
    expect(wagerNow(reck)).toBeNull();
    const tut = newRun({ seedText: 'W1', satchelId: 'plain', debt: 1, locked: [] });
    tut.night = 4; tut.tutorial = 'basics'; startHour(tut);
    expect(wagerNow(tut)).toBeNull();
    const pr = newRun({ seedText: 'W1', satchelId: 'plain', debt: 1, locked: [] });
    pr.night = 4; pr.practice = true; startHour(pr);
    expect(wagerNow(pr)).toBeNull();
  });

  it('is never posted with offers turned off', () => {
    const r = newRun({ seedText: 'W1', satchelId: 'plain', debt: 1, locked: [] });
    r.wagersOff = true; r.night = 3; startHour(r);
    expect(wagerRoundOk(r)).toBe(false);
    expect(wagerNow(r)).toBeNull();
    expect(wagerOnOffer(r)).toBe(false);
  });

  it('never posts the same kind twice running: Glim\'s next post is another kind, whether the last was taken, passed or never offered', () => {
    // (a seed that posts `kind` on ALL_NIGHT's Dusk, the Night every kind can be posted on, and posts again later)
    const again = (seed: string) => [ALL_NIGHT + 1, ALL_NIGHT + 2, ALL_NIGHT + 3].some((n) => n <= NIGHTS && glimHour(seed, n) != null);
    for (const kind of KINDS) {
      for (const take of [false, true]) {
        const r = run(seedFor(kind, ALL_NIGHT, 0, 'K', again), ALL_NIGHT, 0);
        expect(wagerNow(r)?.id).toBe(kind);
        if (take) takeWager(r); else passWager(r); // (an in-round kind is still waiting: neither does anything)
        let next: WagerId | undefined;
        for (let n = ALL_NIGHT, h = 1; !next && n <= NIGHTS; h === 1 ? (n++, h = 0) : h++) {
          r.night = n; r.hour = h; startHour(r);
          next = wagerNow(r)?.id;
        }
        expect(KINDS).toContain(next);
        expect(next).not.toBe(kind);
      }
    }
    // the Collector posts none, so the next Dusk is free to post any
    const r = run('W2', 3, 1);
    r.hour = 2; startHour(r);
    expect(wagerNow(r)).toBeNull();
    for (const k of KINDS) expect(wagerKind('W2', 4, 1, k)).not.toBe(k);
  });

  it('holds play while the offer waits: no placing, Burning, Tallying or skipping', () => {
    const r = run(seedFor('coldHands', 2, 0, 'W3'), 2, 0);
    expect(wagerOnOffer(r)).toBe(true);
    expect(canPlace(r, 0, 4)).toBe(false);
    expect(place(r, 0, 4)).toBe(false);
    expect(burn(r, [0])).toBe(false);
    expect(canSkip(r)).toBe(false);
    expect(skipRound(r)).toBe(false);
    expect(canTally(r)).toBe(false);
    expect(takeWager(r)).toBe(true);
    expect(wagerOnOffer(r)).toBe(false);
    expect(canPlace(r, 0, 4)).toBe(true);
  });

  it('taking it gives up the Skip; passing keeps it', () => {
    const seed = seedFor('coldHands', 2, 0, 'W4');
    const a = run(seed, 2, 0);
    takeWager(a);
    expect(wagerTaken(a)).toBe(true);
    expect(canSkip(a)).toBe(false);
    const b = run(seed, 2, 0);
    passWager(b);
    expect(wagerTaken(b)).toBe(false);
    expect(canSkip(b)).toBe(true);
    expect(takeWager(b)).toBe(false); // answered: no second answer
  });

  it('posts on the Nights glimNights names, on one round of the Night (Dusk or Midnight), each kind about as often', () => {
    const seen: Record<string, number> = {};
    const SEEDS = 120;
    let nightsWith = 0, dusks = 0;
    for (let i = 0; i < SEEDS; i++) {
      for (let n = 2; n <= NIGHTS; n++) {
        const r = run(`E${i}`, n, 0);
        const dusk = wagerNow(r)?.id;
        passWager(r);
        r.hour = 1; startHour(r);
        const midnight = wagerNow(r)?.id;
        expect(dusk && midnight).toBeFalsy(); // never both
        const id = dusk ?? midnight;
        expect(id != null).toBe(glimHour(`E${i}`, n) != null);
        if (!id) continue;
        expect(KINDS).toContain(id);
        nightsWith++;
        if (dusk) dusks++;
        seen[id] = (seen[id] ?? 0) + 1;
      }
    }
    expect(nightsWith / (SEEDS * (NIGHTS - 1))).toBeGreaterThan(0.5); // about 4.1 of the 7
    expect(dusks / nightsWith).toBeGreaterThan(0.38);
    expect(dusks / nightsWith).toBeLessThan(0.62);
    expect(WAGERS.length).toBe(6);
    expect(WAGERS.map((w) => w.id).sort()).toEqual(['callYourShot', 'coldHands', 'lastCall', 'overTheLine', 'spiritsDue', 'tradeUp']);
    // (Over the Line is posted from Night OVER_NIGHT only, so it has fewer Nights to turn up on)
    const nights = (k: string) => (k === 'overTheLine' ? NIGHTS - OVER_NIGHT + 1 : NIGHTS - 1);
    for (const k of KINDS) expect(seen[k]).toBeGreaterThan((SEEDS * 0.55 * nights(k)) / KINDS.length * 0.6);
  });

  it('is random within chunks of the run: every chunk sees Glim at least once, and now and then every Night does', () => {
    const chunks = [[2, 3], [4, 5], [6, 7, 8]];
    expect(chunks.map((c) => glimChunk(c[0]))).toEqual(chunks);
    expect(glimChunk(NIGHTS + 1)).toEqual([NIGHTS + 1, NIGHTS + 2, NIGHTS + 3]);
    const SEEDS = 4000;
    const counts: Record<number, number> = {};
    let all = 0, total = 0;
    for (let i = 0; i < SEEDS; i++) {
      const seed = `GN${i}`;
      const on = glimNights(seed);
      for (const c of chunks) expect(c.some((n) => on.includes(n))).toBe(true);
      for (let n = 2; n <= NIGHTS; n++) expect(glimHour(seed, n) != null).toBe(on.includes(n));
      counts[on.length] = (counts[on.length] ?? 0) + 1;
      if (on.length === NIGHTS - 1) all++;
      total += on.length;
      // Endless: each chunk of three sees him too
      expect([NIGHTS + 1, NIGHTS + 2, NIGHTS + 3].some((n) => glimHour(seed, n) != null)).toBe(true);
    }
    expect(Math.min(...Object.keys(counts).map(Number))).toBe(3);
    expect(total / SEEDS).toBeGreaterThan(3.9);
    expect(total / SEEDS).toBeLessThan(4.4);
    expect(all / SEEDS).toBeLessThan(0.01); // every Night: rare
    expect(counts[4] + counts[5] + counts[6] + counts[7]).toBeGreaterThan(counts[3]); // runs vary
  });

  it('remembers: each sighting makes Glim less likely soon after, fading over the Nights', () => {
    expect(glimChance(5, [])).toBe(GLIM_NIGHTS);
    expect(glimChance(3, [2])).toBeCloseTo(GLIM_NIGHTS - GLIM_SEEN, 9); // seen last Night: 15 points less
    expect(glimChance(5, [1, 3])).toBeCloseTo(GLIM_NIGHTS - GLIM_SEEN * (GLIM_FADE + GLIM_FADE ** 3), 9); // seen two and four Nights back
    expect(glimChance(8, [7])).toBeLessThan(glimChance(8, [5]));
    expect(glimChance(8, [2, 3, 4, 5, 6, 7])).toBeLessThan(GLIM_NIGHTS - 0.25); // seen every Night: far less likely
    expect(glimChance(8, [2, 3, 4, 5, 6, 7])).toBeGreaterThanOrEqual(GLIM_FLOOR);
    expect(glimChance(4, [5, 6])).toBe(GLIM_NIGHTS); // only what came before counts
    // a seed's plan is the same however it is asked for (Night by Night, or Endless first)
    for (let i = 0; i < 50; i++) {
      const seed = `GM${i}`;
      const a = Array.from({ length: 12 }, (_, k) => glimHour(seed, k + 2));
      const b = Array.from({ length: 12 }, (_, k) => glimHour(seed, 13 - k)).reverse();
      expect(a).toEqual(b);
    }
  });

  it('comes on Night 1 only now and then, and that sighting counts toward Night 2', () => {
    let ones = 0;
    for (let i = 0; i < 2000; i++) if (glimHour(`N1${i}`, 1) != null) ones++;
    expect(ones / 2000).toBeGreaterThan(GLIM_NIGHT_ONE * 0.6);
    expect(ones / 2000).toBeLessThan(GLIM_NIGHT_ONE * 1.4);
    const seed = Array.from({ length: 2000 }, (_, i) => `N1${i}`).find((sd) => glimHour(sd, 1) != null)!;
    const r = run(seed, 1, glimHour(seed, 1)!);
    expect(wagerRoundOk(r)).toBe(true);
    expect(KINDS).toContain(r.wager?.cur?.id);
    // Glim's Book starts on Night 2: on Night 1 it adds nothing
    const quiet = Array.from({ length: 2000 }, (_, i) => `N1${i}`).find((sd) => glimHour(sd, 1) == null)!;
    const book = newRun({ seedText: quiet, satchelId: 'plain', debt: 1, locked: [] });
    book.mods.glimNightly = 1;
    expect(glimHour(quiet, 1, book)).toBeNull();
  });

  it('makes up a wager whose moment never came on the next Night he was not coming, but not one passed by with a Skip', () => {
    // a seed whose Night 2 post waits for its moment (Call Your Shot), with Night 3 not one of Glim's Nights
    const seed = Array.from({ length: 5000 }, (_, i) => `MU${i}`).find((sd) =>
      glimNights(sd).includes(2) && !glimNights(sd).includes(3) && wagerNow(run(sd, 2, glimHour(sd, 2)!))?.state === 'waiting')!;
    const h = glimHour(seed, 2)!;
    const played = run(seed, 2, h);
    expect(wagerNow(played)?.state).toBe('waiting');
    played.hour = h + 1; startHour(played); // the round ends with the moment never come
    expect(played.wager!.owe).toBe(1);
    let made: WagerId | undefined;
    for (const hh of [0, 1]) {
      played.night = 3; played.hour = hh; startHour(played);
      made = wagerNow(played)?.id;
      if (made) break; // (the made-up post is paid for as it is posted; if it waits and misses too, it is owed again)
    }
    expect(made).toBeTruthy();
    expect(played.wager!.owe ?? 0).toBe(0);
    // skipped: the round was passed by, so nothing is owed
    const skipped = run(seed, 2, h);
    skipped.stats.hours.push({ night: 2, hour: h, target: 0, score: 0, tallies: [], paid: true, skipped: true });
    skipped.hour = h + 1; startHour(skipped);
    expect(skipped.wager!.owe ?? 0).toBe(0);
  });

  it('Glim\'s Book brings Glim every Night, on the round the seed already names', () => {
    for (let i = 0; i < 40; i++) {
      const seed = `GB${i}`;
      for (let n = 2; n <= NIGHTS; n++) {
        const book = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
        book.mods.glimNightly = 1;
        const h = glimHour(seed, n, book);
        expect(h === 0 || h === 1).toBe(true);
        const plain = glimHour(seed, n);
        if (plain != null) expect(h).toBe(plain);
      }
    }
  });

  it('postWager on a round outside the rhythm clears the last post', () => {
    const r = run('W10', 2, 0);
    r.hour = 2;
    postWager(r);
    expect(r.wager?.cur).toBeNull();
  });

  it('survives a save: JSON round-trip keeps the post and the stakes', () => {
    const r = run(seedFor('coldHands', 4, 0, 'W9'), 4, 0);
    takeWager(r);
    burn(r, [0]);
    const back = JSON.parse(JSON.stringify(r)) as RunState;
    expect(wagerNow(back)?.state).toBe('lost');
    expect(titheFor(back, 4)).toBe(10 + WAGER_STAKE);
    // and an old save with no wager state posts as usual
    // (a seed Glim visits at Dusk on Night 5)
    const oldSeed = Array.from({ length: 200 }, (_, i) => `W9${i}`).find((sd) => glimHour(sd, 5) === 0)!;
    const old = JSON.parse(JSON.stringify(run(oldSeed, 1, 0))) as RunState;
    delete old.wager; // (saved before wagers existed)
    old.night = 5; startHour(old);
    expect(KINDS).toContain(wagerNow(old)?.id);
  });
});

describe("Glim's wagers: Cold Hands", () => {
  it('wins when the round is cleared without a Burn, over as many Tallies as it takes, and pays $3 (Short)', () => {
    const r = run(seedFor('coldHands', 2, 0, 'C1'), 2, 0);
    expect(wagerNow(r)?.id).toBe('coldHands');
    takeWager(r);
    expect(canSkip(r)).toBe(false);
    place(r, 0, 4);
    applyTally(r, tally(1)); // short of the target: still riding
    expect(r.phase).toBe('play');
    expect(wagerNow(r)?.state).toBe('taken');
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(wagerNow(r)?.state).toBe('won');
    expect(r.reward!.lines.find((l) => l.wager)).toEqual({ label: 'Cold Hands', amount: ODDS_PAY.short, wager: true });
    expect(ODDS_PAY.short).toBe(3);
    expect(r.reward!.wager?.state).toBe('won');
    expect(baseTithe(r, 2)).toBe(6);
  });

  it('is lost the moment you Burn: tonight\'s tithe goes up $3 once, and the round plays on', () => {
    const r = run(seedFor('coldHands', 2, 0, 'C2'), 2, 0);
    takeWager(r);
    const before = titheFor(r, 2);
    expect(burn(r, [0])).toBe(true);
    const c = wagerNow(r)!;
    expect(c.state).toBe('lost');
    expect(c.was).toBe(before);
    expect(c.now).toBe(before + WAGER_STAKE);
    expect(titheFor(r, 2)).toBe(before + WAGER_STAKE);
    // a second Burn costs nothing more, and clearing the round pays as usual with no wager line
    expect(burn(r, [0])).toBe(true);
    expect(titheFor(r, 2)).toBe(before + WAGER_STAKE);
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(r.reward!.lines.some((l) => l.wager)).toBe(false);
    expect(r.reward!.wager?.state).toBe('lost');
  });

  it('passed, a Burn changes nothing', () => {
    const r = run(seedFor('coldHands', 2, 0, 'C3'), 2, 0);
    passWager(r);
    expect(burn(r, [0])).toBe(true);
    expect(wagerNow(r)?.state).toBe('passed');
    expect(titheFor(r, 2)).toBe(6);
  });

  it('is not posted in a round with no Burns to spend (it could not be lost): another kind takes its place', () => {
    for (let i = 0; i < 5; i++) {
      const seed = seedFor('coldHands', 2, 0, `C4${i}x`);
      const r = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
      r.mods.burns = -BASE_BURNS;
      r.night = 2; r.hour = 0; startHour(r);
      expect(r.burnsLeft).toBe(0);
      const dusk = wagerNow(r)?.id;
      expect(KINDS).toContain(dusk);
      expect(dusk).not.toBe('coldHands');
    }
  });

  it('is picked half as often as each other kind (COLD_WEIGHT): it is nearly always won, so it must not crowd the rest', () => {
    expect(COLD_WEIGHT).toBe(0.5);
    // Night 2, no items to stake: Cold Hands (weight ½) against Call Your Shot (1), so a third of Glim's posts, not half.
    const stub = { night: 2, burnsLeft: BASE_BURNS, bag: [], trinkets: [] } as unknown as RunState;
    let posts = 0, cold = 0;
    for (let i = 0; i < 20000; i++) {
      const seed = `CW${i}`;
      const hour = glimHour(seed, 2, stub);
      if (hour == null) continue;
      const id = wagerKind(seed, 2, hour, null, stub);
      if (!id) continue;
      posts++;
      if (id === 'coldHands') cold++;
    }
    expect(posts).toBeGreaterThan(5000);
    expect(cold / posts).toBeGreaterThan(0.3);
    expect(cold / posts).toBeLessThan(0.37);
  });
});

describe("Glim's wagers: a lost stake and the deal (Cold Hands)", () => {
  it('a lost stake is doubled or waived by Glim\'s Toss along with the rest of the tithe', () => {
    const seed = seedFor('coldHands', 3, 0, 'WT', (s) => tossRolls(s, 3) && tossFace(s, 3) === 'tails');
    const r = run(seed, 3, 0);
    takeWager(r);
    burn(r, [0]);
    expect(titheFor(r, 3)).toBe(8 + WAGER_STAKE);
    // through Midnight to the market before the Collector, where the Toss comes up tails
    r.hour = 1; startHour(r); r.reward = computeReward(r); r.phase = 'reward'; collectReward(r);
    expect(r.phase).toBe('shop');
    expect(flipToss(r)).toBe('tails');
    expect(titheFor(r, 3)).toBe(2 * (8 + WAGER_STAKE));
  });

  it('never shifts the deal: the hand and the bag are the same with offers on or off', () => {
    for (let i = 0; i < 20; i++) {
      const seed = seedFor('coldHands', 3, 0, `D${i}x`); // (a seed whose Glim posts on Night 3's Dusk)
      const a = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
      const b = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
      b.wagersOff = true;
      for (const r of [a, b]) { r.night = 3; startHour(r); }
      expect(a.hand.map((t) => t.id)).toEqual(b.hand.map((t) => t.id));
      expect(a.drawPile.map((t) => t.id)).toEqual(b.drawPile.map((t) => t.id));
      expect(a.rng.s).toEqual(b.rng.s);
      expect(wagerNow(a)).not.toBeNull();
      expect(wagerNow(b)).toBeNull();
    }
  });

  it('is posted again the same way after the market (leaving the shop starts the round)', () => {
    const r = run(seedFor('coldHands', 3, 0, 'W8'), 2, 2);
    r.reward = computeReward(r); r.phase = 'reward'; collectReward(r);
    expect(r.night).toBe(3);
    expect(r.phase).toBe('shop');
    leaveShop(r);
    expect(r.hour).toBe(0);
    expect(wagerOnOffer(r)).toBe(true);
  });
});

/** A Call Your Shot round at Night 2's Dusk, built tile by tile until Glim offers it (null if the seed's Loom never scores). */
function shotOffered(seed: string): RunState | null {
  const r = run(seed, 2, 0);
  for (let cell = 0; cell < 8 && wagerNow(r)?.state === 'waiting'; cell++) {
    const before = wagerNow(r)!.state;
    expect(before).toBe('waiting');
    place(r, 0, cell);
  }
  return wagerOnOffer(r) ? r : null;
}
const shotRun = (tag: string): RunState => {
  for (let i = 0; i < 50; i++) { const r = shotOffered(seedFor('callYourShot', 2, 0, `${tag}${i}x`)); if (r) return r; }
  throw new Error('no Call Your Shot offer');
};

describe("Glim's wagers: Call Your Shot", () => {
  it('waits for its moment: no offer as the round starts, and the round plays (and can be skipped) as usual', () => {
    const r = run(seedFor('callYourShot', 2, 0, 'S1'), 2, 0);
    expect(wagerNow(r)?.state).toBe('waiting');
    expect(wagerOnOffer(r)).toBe(false);
    expect(wagerTaken(r)).toBe(false);
    expect(canSkip(r)).toBe(true);
    expect(canPlace(r, 0, 0)).toBe(true);
    expect(takeWager(r)).toBe(false);
  });

  it('is offered when the eighth tile lands, with a line scoring, a tile in hand and one cell left, on the numbers the Loom shows', () => {
    let offers = 0;
    for (let i = 0; i < 20; i++) {
      const r = run(seedFor('callYourShot', 2, 0, `S2${i}x`), 2, 0);
      for (let cell = 0; cell < 9; cell++) {
        place(r, 0, cell);
        const n = r.grid.filter((t) => t).length;
        const p = projectTally(r);
        const due = n >= SHOT_TILES && p.lines.length > 0 && p.total > 0 && !gridFull(r) && r.hand.length > 0;
        const c = wagerNow(r)!;
        if (c.state === 'offer') {
          expect(due).toBe(true);
          expect(c.base).toBe(p.total);
          expect(c.need).toBe(Math.ceil(p.total * SHOT_X));
          offers++;
          break;
        }
        expect(due).toBe(false);
        expect(c.state).toBe('waiting');
      }
    }
    expect(offers).toBeGreaterThan(5);
    expect(SHOT_TILES).toBe(8);
    expect(SHOT_X).toBe(2);
  });

  it('is never offered on a full Loom (it Tallies at once, so the bet could not be won)', () => {
    const r = run(seedFor('callYourShot', 2, 0, 'S3'), 2, 0);
    r.grid = r.drawPile.slice(0, 9);
    expect(gridFull(r)).toBe(true);
    expect(WAGER_BY_ID.callYourShot.moment!(r)).toBeNull();
  });

  it('holds play while it is offered, and taking it gives up nothing else', () => {
    const r = shotRun('S4');
    expect(canPlace(r, 0, 8)).toBe(false);
    expect(burn(r, [0])).toBe(false);
    expect(canTally(r)).toBe(false);
    expect(takeWager(r)).toBe(true);
    expect(canTally(r)).toBe(true);
    expect(wagerNow(r)?.state).toBe('taken');
  });

  it('wins when the next Tally scores the number called, and pays $6 (Fair) with the round', () => {
    const r = shotRun('S5');
    takeWager(r);
    const c = wagerNow(r)!;
    applyTally(r, tally(c.need!)); // short of the round: the bet is won and the round plays on
    expect(r.phase).toBe('play');
    expect(c.state).toBe('won');
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(r.reward!.lines.find((l) => l.wager)).toEqual({ label: 'Call Your Shot', amount: ODDS_PAY.fair, wager: true });
    expect(ODDS_PAY.fair).toBe(6);
    expect(baseTithe(r, 2)).toBe(6);
  });

  it('loses when the next Tally falls short, on its own score (not the round\'s): tithe +$3 at once', () => {
    const r = shotRun('S6');
    takeWager(r);
    const c = wagerNow(r)!;
    r.score = c.need! * 3; // the round's score is no help
    r.target = c.need! * 10;
    applyTally(r, tally(c.need! - 1));
    expect(c.state).toBe('lost');
    expect(titheFor(r, 2)).toBe(6 + WAGER_STAKE);
    expect(c.was).toBe(6);
    expect(c.now).toBe(6 + WAGER_STAKE);
  });

  it('passed, nothing is settled and it is not offered again that round', () => {
    const r = shotRun('S7');
    passWager(r);
    applyTally(r, tally(1));
    expect(wagerNow(r)?.state).toBe('passed');
    for (let cell = 0; cell < 8; cell++) place(r, 0, cell);
    expect(wagerOnOffer(r)).toBe(false);
    expect(titheFor(r, 2)).toBe(6);
  });

  it('is offered once in a round: a Tally before its moment leaves it waiting for the next build', () => {
    const r = run(seedFor('callYourShot', 2, 0, 'S8'), 2, 0);
    place(r, 0, 0);
    place(r, 0, 1);
    applyTally(r, tally(1));
    expect(wagerNow(r)?.state).toBe('waiting');
  });
});

/** A round on Night `night` where Glim posts Over the Line before the deal (its offer up). */
const overOffered = (tag: string, night = OVER_NIGHT, hour = 0): RunState => {
  const r = run(seedFor('overTheLine', night, hour, tag), night, hour);
  expect(wagerNow(r)?.id).toBe('overTheLine');
  expect(wagerOnOffer(r)).toBe(true);
  return r;
};
/** Over the Line taken, then a Tally that pays the debt exactly, short of the line: Glim is asking. */
const overAsked = (tag: string): RunState => {
  const r = overOffered(tag);
  takeWager(r);
  place(r, 0, 4);
  applyTally(r, tally(r.target));
  return r;
};

describe("Glim's wagers: Over the Line", () => {
  it('is posted before the deal from Night OVER_NIGHT, on the round\'s numbers: the line is three times the debt', () => {
    const r = overOffered('O1');
    const c = wagerNow(r)!;
    expect(c.state).toBe('offer');
    expect(c.base).toBe(r.target);
    expect(c.need).toBe(Math.ceil(r.target * OVER_X));
    expect(OVER_X).toBe(3);
    expect(WAGER_BY_ID.overTheLine.odds).toBe('fair');
    expect(WAGER_BY_ID.overTheLine.when).toBe('before');
  });

  it('is never posted before Night OVER_NIGHT, when a round\'s line is easy to reach', () => {
    expect(OVER_NIGHT).toBeGreaterThan(2);
    for (let i = 0; i < 60; i++) {
      for (let n = 2; n < OVER_NIGHT; n++) {
        for (const h of [0, 1]) expect(wagerNow(run(`O2-${i}`, n, h))?.id).not.toBe('overTheLine');
      }
    }
    expect(WAGER_BY_ID.overTheLine.ok!(run('O2', OVER_NIGHT - 1, 0))).toBe(false);
    expect(WAGER_BY_ID.overTheLine.ok!(run('O2', OVER_NIGHT, 0))).toBe(true);
  });

  it('passed, the round plays as usual: paying the debt ends it', () => {
    const r = overOffered('O3');
    passWager(r);
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(r.reward!.wager).toBeUndefined();
  });

  it('taken, a Tally that pays the debt short of the line holds the round: Glim asks, and play waits for the answer', () => {
    const r = overAsked('O4');
    expect(r.score).toBe(r.target);
    expect(r.phase).toBe('play');
    expect(r.reward ?? null).toBeNull();
    expect(wagerNow(r)!.state).toBe('taken');
    expect(wagerTaken(r)).toBe(true);
    expect(wagerAsking(r)).toBe(true);
    expect(wagerOnOffer(r)).toBe(true);
    expect(canPlace(r, 0, 4)).toBe(false);
    expect(canTally(r)).toBe(false);
    expect(burn(r, [0])).toBe(false);
    expect(canSkip(r)).toBe(false);
  });

  it('Keep going: the round plays on, and a Tally that reaches the line wins $6 (Fair) with the round\'s pay', () => {
    const r = overAsked('O5');
    const left = r.talliesLeft;
    expect(left).toBeGreaterThan(0);
    expect(takeWager(r)).toBe(true); // "Keep going"
    expect(wagerAsking(r)).toBe(false);
    expect(r.phase).toBe('play');
    expect(canPlace(r, 0, 4)).toBe(true);
    const c = wagerNow(r)!;
    place(r, 0, 4);
    applyTally(r, tally(c.need! - r.score));
    expect(c.state).toBe('won');
    expect(r.phase).toBe('reward');
    expect(r.reward!.lines.find((l) => l.wager)).toEqual({ label: 'Over the Line', amount: ODDS_PAY.fair, wager: true });
    expect(r.reward!.lines.find((l) => l.label.startsWith('Unused'))?.amount).toBe(left - 1); // the Tally played to reach it
    expect(titheFor(r, OVER_NIGHT)).toBe(10);
  });

  it('Stop here: the wager is lost, tonight\'s tithe goes up $3, and the round pays at once with $1 for each Tally left', () => {
    const r = overAsked('O6');
    const left = r.talliesLeft;
    expect(passWager(r)).toBe(true); // "Stop here"
    expect(r.phase).toBe('reward');
    expect(wagerNow(r)!.state).toBe('lost');
    expect(r.reward!.wager?.state).toBe('lost');
    expect(r.reward!.lines.some((l) => l.wager)).toBe(false);
    expect(r.reward!.lines.find((l) => l.label.startsWith('Unused'))?.amount).toBe(left);
    expect(titheFor(r, OVER_NIGHT)).toBe(10 + WAGER_STAKE);
    expect(wagerNow(r)!.was).toBe(10);
    expect(wagerNow(r)!.now).toBe(10 + WAGER_STAKE);
  });

  it('a Tally that pays the debt and reaches the line at once wins without asking', () => {
    const r = overOffered('O7');
    takeWager(r);
    place(r, 0, 4);
    applyTally(r, tally(wagerNow(r)!.need!));
    expect(wagerNow(r)!.state).toBe('won');
    expect(r.phase).toBe('reward');
  });

  it('kept going, Glim asks again after each Tally still short; the last Tally short of the line loses it, and the round still pays', () => {
    const r = overAsked('O8');
    let asks = 1;
    while (wagerAsking(r)) {
      takeWager(r);
      place(r, 0, 4);
      applyTally(r, tally(1));
      if (wagerAsking(r)) asks++;
    }
    expect(asks).toBe((r.talliesMax ?? 3) - 1);
    expect(r.talliesLeft).toBe(0);
    expect(wagerNow(r)!.state).toBe('lost');
    expect(r.phase).toBe('reward');
    expect(r.reward!.lines.some((l) => l.label.startsWith('Unused'))).toBe(false);
    expect(titheFor(r, OVER_NIGHT)).toBe(10 + WAGER_STAKE);
  });

  it('is lost if the tiles run out on a paid round short of the line, and is not decided on an unpaid round with Tallies left', () => {
    const r = overOffered('O9');
    takeWager(r);
    const c = wagerNow(r)!;
    const judge = WAGER_BY_ID.overTheLine.judge;
    r.score = r.target;
    r.hand = [];
    expect(judge(r, 0, c)).toBe('lost');
    const s = overOffered('O9');
    takeWager(s);
    s.score = 1;
    expect(judge(s, 1, wagerNow(s)!)).toBeNull();
  });

  it('a Burn while it rides changes nothing', () => {
    const r = overOffered('O10');
    takeWager(r);
    expect(burn(r, [0])).toBe(true);
    expect(wagerNow(r)!.state).toBe('taken');
  });

  it('survives a save with Glim asking: reopened, the round is still held, and Stop here pays it', () => {
    const r = overAsked('O11');
    const back = JSON.parse(JSON.stringify(r)) as RunState;
    expect(back.phase).toBe('play');
    expect(wagerAsking(back)).toBe(true);
    expect(passWager(back)).toBe(true);
    expect(back.phase).toBe('reward');
    expect(titheFor(back, OVER_NIGHT)).toBe(10 + WAGER_STAKE);
  });
});

/** A plain run that holds a Fortune Teller at level `lv` (in its bag) and an Abacus (in its rack), on the first round
 *  from seed `${tag}0`, `${tag}1`… where Glim posts `kind` (on Night 2's Dusk). */
const stakeRun = (kind: WagerId, tag: string, lv = 2, also: (r: RunState) => void = () => {}): RunState => {
  for (let i = 0; i < 5000; i++) {
    const r = newRun({ seedText: `${tag}${i}`, satchelId: 'plain', debt: 1, locked: [] });
    r.bag.push(makeSpiritTile(r, 'fortune_teller', 'base', lv));
    r.trinkets.push(makeTrinket(r, 'abacus', 'gilt'));
    also(r);
    r.night = 2;
    r.hour = 0;
    startHour(r);
    if (wagerNow(r)?.id === kind) return r;
  }
  throw new Error(`no seed posts ${kind}`);
};
/** A Tally that scores `total` with the given tiles in one scoring line. */
const tallyWith = (total: number, tiles: Tile[]): ScoreResult => ({ ...tally(total), lines: [{ line: {} as LineDef, pattern: 'pair', tiles, faces: [] }] });
const fortuneTeller = (r: RunState) => r.bag.find((t) => t.spirit?.id === 'fortune_teller')!;
const everywhere = (r: RunState, id: number) => [r.bag, r.hand, r.discard, r.drawPile].some((xs) => xs.some((t) => t.id === id));

describe("Glim's wagers: stake wagers (Spirit's Due, Trade Up)", () => {
  it('are posted only to a player with something to stake, and cost and pay no money', () => {
    const plain = run('S1', 2, 0);
    expect(WAGER_BY_ID.spiritsDue.ok!(plain)).toBe(false);
    expect(WAGER_BY_ID.tradeUp.ok!(plain)).toBe(false);
    const r = stakeRun('spiritsDue', 'S1');
    expect(WAGER_BY_ID.spiritsDue.ok!(r)).toBe(true);
    expect(WAGER_BY_ID.tradeUp.ok!(r)).toBe(true);
    // a Spirit at the top level has no level to win
    fortuneTeller(r).spirit!.level = 3;
    expect(stakeableSpirits(r)).toEqual([]);
    expect(WAGER_BY_ID.spiritsDue.ok!(r)).toBe(false);
    // Trade Up: not in a round of fewer Tallies than the bet allows, and never for a rare or one of Glim's kit
    r.talliesLeft = TRADE_TALLIES - 1;
    expect(WAGER_BY_ID.tradeUp.ok!(r)).toBe(false);
    r.talliesLeft = 4;
    r.trinkets = [makeTrinket(r, 'jade_abacus'), makeTrinket(r, 'notched_stick')];
    expect(stakeableTrinkets(r)).toEqual([]);
    expect(WAGER_BY_ID.tradeUp.ok!(r)).toBe(false);
    for (const id of ['spiritsDue', 'tradeUp'] as const) {
      const def = WAGER_BY_ID[id];
      expect(def.stakes).toBeTruthy();
      expect(def.when).toBe('before');
    }
  });

  it("Spirit's Due: Glim names the Spirit and its level as it is posted, before the deal", () => {
    const r = stakeRun('spiritsDue', 'S2');
    const c = wagerNow(r)!;
    const ft = fortuneTeller(r);
    expect(c.state).toBe('offer');
    expect(c).toMatchObject({ tile: ft.id, item: 'fortune_teller', lv: 2, pay: 0, stake: 0 });
    expect(wagerOnOffer(r)).toBe(true);
  });

  it("Spirit's Due: won when the Spirit scores before the round is paid, the paying Tally included: it goes up a level", () => {
    for (const paying of [false, true]) {
      const r = stakeRun('spiritsDue', `S3-${paying}`);
      takeWager(r);
      const c = wagerNow(r)!;
      const ft = fortuneTeller(r);
      const t0 = titheFor(r, 2);
      place(r, 0, 4);
      applyTally(r, tallyWith(paying ? r.target : 1, [ft]));
      expect(c.state).toBe('won');
      expect(ft.spirit!.level).toBe(3);
      expect(r.wager!.won).toBe(1);
      expect(titheFor(r, 2)).toBe(t0);
      if (!paying) { place(r, 0, 4); applyTally(r, tally(r.target)); }
      expect(r.phase).toBe('reward');
      // no money on the receipt: its line is drawn from reward.wager
      expect(r.reward!.lines.some((l) => l.wager)).toBe(false);
      expect(r.reward!.wager).toMatchObject({ id: 'spiritsDue', state: 'won' });
      expect(everywhere(r, ft.id)).toBe(true);
    }
  });

  it("Spirit's Due: a Tally it does not score in leaves it riding; paid without it, it is lost and Glim takes the Spirit", () => {
    const r = stakeRun('spiritsDue', 'S4');
    takeWager(r);
    const c = wagerNow(r)!;
    const ft = fortuneTeller(r);
    const other = r.hand.find((t) => t.id !== ft.id)!;
    const t0 = titheFor(r, 2);
    const bag0 = r.bag.length;
    place(r, 0, 4);
    applyTally(r, tallyWith(1, [other]));
    expect(c.state).toBe('taken');
    place(r, 0, 4);
    applyTally(r, tallyWith(r.target, [other]));
    expect(c.state).toBe('lost');
    expect(r.phase).toBe('reward');
    expect(c.gone).toBe(true);
    expect(everywhere(r, ft.id)).toBe(false);
    expect(r.bag.length).toBe(bag0 - 1);
    expect(titheFor(r, 2)).toBe(t0); // no tithe: the Spirit was the stake
    expect(r.reward!.wager).toMatchObject({ id: 'spiritsDue', state: 'lost', item: 'fortune_teller' });
  });

  it('Trade Up: Glim names the trinket and the rare it trades up to, one that fits it where it can', () => {
    const r = stakeRun('tradeUp', 'S5');
    const c = wagerNow(r)!;
    const ab = r.trinkets.find((t) => t.id === 'abacus')!;
    expect(c).toMatchObject({ uid: ab.uid, item: 'abacus', prize: 'jade_abacus', pay: 0, stake: 0 });
    expect(TRADE_FITS.jade_abacus).toContain('abacus');
    // every fit is a common or uncommon trinket that is not Glim's, and every key a rare
    for (const [rare, ids] of Object.entries(TRADE_FITS)) {
      expect(TRINKET_BY_ID[rare]?.rarity).toBe('rare');
      for (const id of ids) {
        expect(['common', 'uncommon']).toContain(TRINKET_BY_ID[id]?.rarity);
        expect(isKit(id)).toBe(false);
      }
    }
    // holding the Jade Abacus already: another rare, the same one each time for the seed
    r.trinkets.push(makeTrinket(r, 'jade_abacus'));
    const p = tradePrize(r, ab)!;
    expect(p).not.toBe('jade_abacus');
    expect(TRINKET_BY_ID[p].rarity).toBe('rare');
    expect(tradePrize(r, ab)).toBe(p);
  });

  it('Trade Up: won when the first Tally clears the round: the rare takes its slot, with its Edition', () => {
    expect(TRADE_TALLIES).toBe(1);
    {
      const r = stakeRun('tradeUp', 'S6');
      takeWager(r);
      const c = wagerNow(r)!;
      const i = r.trinkets.findIndex((t) => t.id === 'abacus');
      const n = r.trinkets.length;
      place(r, 0, 4);
      applyTally(r, tally(r.target));
      expect(c.state).toBe('won');
      expect(r.trinkets.length).toBe(n);
      expect(r.trinkets[i]).toMatchObject({ id: 'jade_abacus', edition: 'gilt' });
      expect(r.trinkets.some((t) => t.id === 'abacus')).toBe(false);
      expect(r.reward!.lines.some((l) => l.wager)).toBe(false);
    }
  });

  it('Trade Up: a first Tally that leaves the round unpaid loses it; the trinket works on until the round is paid, then Glim takes it', () => {
    const r = stakeRun('tradeUp', 'S7');
    takeWager(r);
    const c = wagerNow(r)!;
    const ab = r.trinkets.find((t) => t.id === 'abacus')!;
    const t0 = titheFor(r, 2);
    r.talliesLeft = 4;
    for (let k = 0; k < TRADE_TALLIES; k++) { place(r, 0, 4); applyTally(r, tally(1)); }
    expect(c.state).toBe('lost');
    expect(r.phase).toBe('play');
    expect(r.trinkets).toContain(ab);
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(r.trinkets.some((t) => t.uid === ab.uid)).toBe(false);
    expect(titheFor(r, 2)).toBe(t0);
  });

  it('passed, nothing is staked: the item stays', () => {
    const r = stakeRun('spiritsDue', 'S8');
    passWager(r);
    const ft = fortuneTeller(r);
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(wagerNow(r)!.state).toBe('passed');
    expect(everywhere(r, ft.id)).toBe(true);
    expect(ft.spirit!.level).toBe(2);
  });

  it('the Marked Coin cannot mark a stake wager: it pays an item, not coin', () => {
    const r = stakeRun('tradeUp', 'S9');
    takeWager(r);
    expect(FORTUNE_BY_ID.marked_coin.blocked!(r)).toBeTruthy();
    expect(FORTUNE_BY_ID.marked_coin.use(r, [])).toBe(false);
    expect(wagerNow(r)!.marked).toBeFalsy();
  });

  it('survives a save with the offer up, and settles the same after', () => {
    const r = stakeRun('spiritsDue', 'S10');
    const back = JSON.parse(JSON.stringify(r)) as RunState;
    expect(wagerOnOffer(back)).toBe(true);
    expect(takeWager(back)).toBe(true);
    const ft = fortuneTeller(back);
    place(back, 0, 4);
    applyTally(back, tallyWith(back.target, [ft]));
    expect(wagerNow(back)!.state).toBe('won');
    expect(ft.spirit!.level).toBe(3);
  });
});

describe("Glim's wagers: old saves that hold a wager since cut", () => {
  const CUT = ['oneAndDone', 'letItRide', 'secondWind', 'topThat'];

  it('drops a cut wager from the round\'s post, the last kind and the receipt, and the run plays on', () => {
    for (const id of CUT) {
      const r = run(seedFor('coldHands', 2, 0, `X${id}`), 2, 0);
      const old = JSON.parse(JSON.stringify(r)) as RunState & { wager: { cur: unknown; last?: unknown; winds?: number } };
      old.wager.cur = { id: id as WagerId, night: 2, hour: 0, state: 'offer' };
      old.wager.last = id as WagerId;
      old.wager.winds = 2;
      dropRemovedWagers(old);
      expect(old.wager.cur).toBeNull();
      expect(old.wager.last).toBeUndefined();
      expect('winds' in old.wager).toBe(false);
      expect(wagerNow(old)).toBeNull();
      expect(wagerOnOffer(old)).toBe(false);
      expect(canTally(old) || old.phase === 'play').toBe(true);
    }
  });

  it('drops a cut wager from a saved receipt, and keeps a wager that is still in the game', () => {
    const r = run(seedFor('coldHands', 2, 0, 'XR'), 2, 0);
    takeWager(r);
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    const kept = JSON.parse(JSON.stringify(r)) as RunState;
    dropRemovedWagers(kept);
    expect(kept.reward!.wager?.id).toBe('coldHands');
    expect(kept.reward!.lines.some((l) => l.wager)).toBe(true);
    const old = JSON.parse(JSON.stringify(r)) as RunState;
    old.reward!.wager = { ...old.reward!.wager!, id: 'letItRide' as WagerId };
    old.reward!.lines = old.reward!.lines.map((l) => (l.wager ? { ...l, label: 'Let It Ride' } : l));
    dropRemovedWagers(old);
    expect(old.reward!.wager).toBeUndefined();
    expect(old.reward!.lines.some((l) => l.wager)).toBe(false);
  });

  it('loadRun tolerates a cut wager in a saved run', () => {
    const store = new Map<string, string>();
    (globalThis as unknown as { localStorage: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
    };
    const r = run(seedFor('coldHands', 2, 0, 'XL'), 2, 0);
    r.wager!.cur = { id: 'secondWind' as WagerId, night: 2, hour: 0, state: 'waiting' };
    r.wager!.last = 'topThat' as WagerId;
    saveRun(r);
    const back = loadRun()!;
    expect(back).not.toBeNull();
    expect(wagerNow(back)).toBeNull();
    expect(back.wager!.last).toBeUndefined();
    expect(() => postWager(back)).not.toThrow();
  });
});

describe('Last Call: one more Tally when a run would end', () => {
  /** A round (Dusk, Night 3) played to its last Tally, which scores `last` of a debt it leaves unpaid; the first seed whose roll Glim makes. */
  const lost = (last = 100, wantOffer = true): RunState => {
    for (let i = 0; i < 400; i++) {
      const r = run(`LC${i}`, 3, 0);
      if (r.wager?.cur) continue; // (a seed Glim posts a wager in)
      r.talliesLeft = 1;
      applyTally(r, tally(last));
      if (wagerNow(r)?.id === 'lastCall' === wantOffer) return r;
    }
    throw new Error('no seed');
  };

  it('holds a lost round and offers it, once, instead of ending the run', () => {
    const r = lost();
    expect(r.phase).toBe('play');
    expect(wagerOnOffer(r)).toBe(true);
    const c = wagerNow(r)!;
    expect(c.state).toBe('offer');
    expect(c.base).toBe(r.target - r.score);
    expect(c.need).toBe(r.score + Math.ceil(c.base! * LAST_X));
    expect(r.wager!.lastCall).toBe(true);
  });

  it('is not offered in the Reckoning, with offers off, or a second time in a run', () => {
    const off = newRun({ seedText: 'LC1', satchelId: 'plain', debt: 1, locked: [] });
    off.wagersOff = true; off.night = 3; startHour(off); off.talliesLeft = 1;
    applyTally(off, tally(100));
    expect(off.phase).toBe('gameover');
    const r = lost();
    r.wager!.lastCall = true;
    r.wager!.cur = null;
    r.talliesLeft = 1;
    applyTally(r, tally(50));
    expect(r.phase).toBe('gameover');
  });

  it('is not offered while another wager is in play this round', () => {
    for (const state of ['taken', 'won', 'lost'] as const) {
      let tried = 0;
      for (let i = 0; i < 400 && tried < 60; i++) {
        const r = run(`LC${i}`, 3, 0);
        r.wager = { cur: { id: 'coldHands', night: 3, hour: 0, state }, tithe: {} };
        r.talliesLeft = 1;
        applyTally(r, tally(100));
        expect(r.phase).toBe('gameover');
        expect(r.wager.lastCall).toBeUndefined();
        tried++;
      }
    }
  });

  it('passed: the run ends as it would have', () => {
    const r = lost();
    expect(passWager(r)).toBe(true);
    expect(r.phase).toBe('gameover');
    expect(r.gameOverReason).toMatch(/ledger came up short/);
  });

  it('taken: one more Tally against the marked-up debt; paid, the round is saved and the tithe is up', () => {
    const r = lost();
    const need = wagerNow(r)!.need!;
    const tithe = titheFor(r, r.night);
    expect(takeWager(r)).toBe(true);
    expect(r.talliesLeft).toBe(1);
    expect(r.target).toBe(need);
    applyTally(r, tally(need));
    expect(r.phase).toBe('reward');
    expect(wagerNow(r)!.state).toBe('won');
    expect(titheFor(r, r.night)).toBe(tithe + LAST_TITHE);
    expect(r.reward!.lines.some((l) => l.wager)).toBe(false); // it pays nothing: its cost is on the receipt
    expect(r.reward!.wager?.id).toBe('lastCall');
  });

  it('won after Glim\'s Toss waived the tithe: its price is still owed at dawn; won before the coin, heads waives it too', () => {
    const r = lost();
    wagerNow(r)!.hour = 2; r.hour = 2; // (the Collector's round, after the market the Toss comes to)
    r.toss = { nights: [3], calls: { 3: 'heads' } };
    expect(titheFor(r, 3)).toBe(0);
    takeWager(r);
    applyTally(r, tally(wagerNow(r)!.need!));
    expect(r.phase).toBe('reward');
    expect([wagerNow(r)!.was, wagerNow(r)!.now]).toEqual([0, LAST_TITHE]);
    expect(r.reward!.tithe).toBe(LAST_TITHE);
    r.gold = 20;
    const pay = r.reward!.total;
    collectReward(r);
    expect(r.gold).toBe(20 + pay - LAST_TITHE);
    expect(titheFor(r, 4)).toBe(10); // the next Night's tithe is its own

    const early = lost(); // Dusk, before the coin
    takeWager(early);
    applyTally(early, tally(wagerNow(early)!.need!));
    early.toss = { nights: [3], calls: { 3: 'heads' } };
    expect(titheFor(early, 3)).toBe(0);
  });

  it('taken and missed: the run ends, and the tithe stays as it was', () => {
    const r = lost();
    const tithe = titheFor(r, r.night);
    takeWager(r);
    applyTally(r, tally(1));
    expect(r.phase).toBe('gameover');
    expect(wagerNow(r)!.state).toBe('lost');
    expect(titheFor(r, r.night)).toBe(tithe);
    expect(r.stats.death).toMatch(/Last Call fell short/);
  });

  it("after tails on Glim's Toss, the price shown is the doubled one that is charged", () => {
    const r = lost();
    wagerNow(r)!.hour = 2; r.hour = 2;
    expect(wagerCost(r, wagerNow(r)!)).toBe(LAST_TITHE); // no coin
    r.toss = { nights: [3], calls: { 3: 'tails' } };
    const before = titheFor(r, 3), cost = wagerCost(r, wagerNow(r)!);
    expect(cost).toBe(2 * LAST_TITHE);
    takeWager(r);
    applyTally(r, tally(wagerNow(r)!.need!));
    expect(titheFor(r, 3)).toBe(before + cost);
    expect(r.reward!.tithe).toBe(before + cost);
    for (const call of ['heads', 'pass'] as const) { r.toss.calls[3] = call; expect(wagerCost(r, wagerNow(r)!)).toBe(LAST_TITHE); }
  });

  it('is never posted by the seed as a round’s wager', () => {
    for (let i = 0; i < 300; i++) expect(wagerKind(`P${i}`, 3, 0, null, run(`P${i}`, 3, 0))).not.toBe('lastCall');
  });
});
