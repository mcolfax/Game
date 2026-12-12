import { describe, it, expect } from 'vitest';
import { applyTally, baseTithe, canPlace, canSkip, canTally, burn, collectReward, computeReward, gridFull, leaveShop, makeSpiritTile, makeTrinket, newRun, place, skipRound, startHour, titheFor, BASE_BURNS, HOUR_PAY, NIGHTS } from '../src/game/run';
import { GLIM_FADE, GLIM_FLOOR, GLIM_NIGHT_ONE, GLIM_NIGHTS, GLIM_SEEN, glimChance, glimChunk, glimNights, ODDS_PAY, TRADE_TALLIES, TRADE_FITS, stakeableSpirits, stakeableTrinkets, tradePrize, OVER_NIGHT, OVER_X, RIDE_X, TOP_NIGHT, TOP_X, SHOT_TILES, SHOT_X, WAGERS, WAGER_BY_ID, WAGER_STAKE, WIND_PRICES, glimHour, passWager, postWager, takeWager, wagerAsking, wagerKind, wagerNow, wagerOnOffer, wagerRoundOk, wagerTaken, windPrice } from '../src/game/wagers';
import { projectTally } from '../src/game/scoring';
import { flipToss, tossFace, tossRolls } from '../src/game/toss';
import type { LineDef, RunState, Tile, WagerId } from '../src/game/types';
import { FORTUNE_BY_ID } from '../src/game/fortunes';
import { TRINKET_BY_ID } from '../src/game/trinkets';
import { isKit } from '../src/game/kit';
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
const KINDS = WAGERS.filter((w) => !w.stakes).map((w) => w.id);
/** The first Night every kind can be posted on. */
const ALL_NIGHT = Math.max(OVER_NIGHT, TOP_NIGHT);

describe("Glim's wagers: the rules every kind keeps", () => {
  it('posts on Dusk from Night 2, not on Night 1, the Collector, tutorials, practice or the Reckoning', () => {
    expect(wagerNow(run('W1', 1, 0))).toBeNull();
    const dusk = run(seedFor('oneAndDone', 2, 0, 'W1'), 2, 0);
    expect(wagerNow(dusk)?.id).toBe('oneAndDone');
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
    const r = run(seedFor('oneAndDone', 2, 0, 'W3'), 2, 0);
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
    const seed = seedFor('oneAndDone', 2, 0, 'W4');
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
    expect(WAGERS.length).toBe(9);
    // (Over the Line is posted from Night OVER_NIGHT only, and Top That from TOP_NIGHT, so they have fewer Nights to turn up on)
    const nights = (k: string) => (k === 'overTheLine' ? NIGHTS - OVER_NIGHT + 1 : k === 'topThat' ? NIGHTS - TOP_NIGHT + 1 : NIGHTS - 1);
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
    const r = run(seedFor('oneAndDone', 4, 0, 'W9'), 4, 0);
    takeWager(r);
    place(r, 0, 4);
    applyTally(r, tally(1));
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

describe("Glim's wagers: One and Done", () => {
  it('wins when the first Tally clears the round, and pays $6 (Fair) with the round', () => {
    const r = run(seedFor('oneAndDone', 2, 0, 'W5'), 2, 0);
    takeWager(r);
    expect(place(r, 0, 4)).toBe(true);
    const gold = r.gold;
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(wagerNow(r)?.state).toBe('won');
    const line = r.reward!.lines.find((l) => l.wager);
    expect(line).toEqual({ label: 'One and Done', amount: ODDS_PAY.fair, wager: true });
    expect(ODDS_PAY.fair).toBe(6);
    expect(r.reward!.wager?.state).toBe('won');
    const total = r.reward!.total;
    collectReward(r);
    expect(r.gold).toBe(gold + total);
    expect(baseTithe(r, 2)).toBe(6); // a won wager leaves the tithe alone
  });

  it('loses when the first Tally falls short: tonight\'s tithe goes up $3 at once, and the round plays on', () => {
    const r = run(seedFor('oneAndDone', 2, 0, 'W6'), 2, 0);
    takeWager(r);
    const before = titheFor(r, 2);
    place(r, 0, 4);
    applyTally(r, tally(Math.floor(r.target / 2)));
    expect(r.phase).toBe('play');
    const c = wagerNow(r)!;
    expect(c.state).toBe('lost');
    expect(titheFor(r, 2)).toBe(before + WAGER_STAKE);
    expect(c.was).toBe(before);
    expect(c.now).toBe(before + WAGER_STAKE);
    expect(canSkip(r)).toBe(false);
    // clearing the round later pays as usual, with no wager line, and the receipt knows it was lost
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(r.reward!.lines.some((l) => l.wager)).toBe(false);
    expect(r.reward!.wager?.state).toBe('lost');
    // the stake stays on the Night: it is paid at dawn after the Collector
    collectReward(r);
    expect(r.hour).toBe(1);
    expect(titheFor(r, 2)).toBe(before + WAGER_STAKE);
  });

  it('is not lost by a Burn: only the first Tally decides it', () => {
    const r = run(seedFor('oneAndDone', 2, 0, 'W7'), 2, 0);
    takeWager(r);
    expect(burn(r, [0])).toBe(true);
    expect(wagerNow(r)?.state).toBe('taken');
    expect(titheFor(r, 2)).toBe(6);
  });

  it('does not settle on a later Tally when passed, and a pass changes nothing', () => {
    const r = run(seedFor('oneAndDone', 2, 0, 'W7'), 2, 0);
    passWager(r);
    place(r, 0, 4);
    applyTally(r, tally(1));
    expect(wagerNow(r)?.state).toBe('passed');
    expect(titheFor(r, 2)).toBe(6);
  });

  it('a lost stake is doubled or waived by Glim\'s Toss along with the rest of the tithe', () => {
    const seed = seedFor('oneAndDone', 3, 0, 'WT', (s) => tossRolls(s, 3) && tossFace(s, 3) === 'tails');
    const r = run(seed, 3, 0);
    takeWager(r);
    place(r, 0, 4);
    applyTally(r, tally(1));
    expect(titheFor(r, 3)).toBe(8 + WAGER_STAKE);
    // through Midnight to the market before the Collector, where the Toss comes up tails
    r.hour = 1; startHour(r); r.reward = computeReward(r); r.phase = 'reward'; collectReward(r);
    expect(r.phase).toBe('shop');
    expect(flipToss(r)).toBe('tails');
    expect(titheFor(r, 3)).toBe(2 * (8 + WAGER_STAKE));
  });

  it('never shifts the deal: the hand and the bag are the same with offers on or off', () => {
    for (let i = 0; i < 20; i++) {
      const seed = seedFor('oneAndDone', 3, 0, `D${i}x`); // (a seed whose Glim posts on Night 3's Dusk)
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
    const r = run(seedFor('oneAndDone', 3, 0, 'W8'), 2, 2);
    r.reward = computeReward(r); r.phase = 'reward'; collectReward(r);
    expect(r.night).toBe(3);
    expect(r.phase).toBe('shop');
    leaveShop(r);
    expect(r.hour).toBe(0);
    expect(wagerOnOffer(r)).toBe(true);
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

/** A Let It Ride round, played up to Glim's offer: one tile placed and a Tally that pays the round exactly. */
const rideOffered = (tag: string, hour = 0): RunState => {
  const r = run(seedFor('letItRide', 2, hour, tag), 2, hour);
  expect(wagerNow(r)?.state).toBe('waiting');
  place(r, 0, 4);
  applyTally(r, tally(r.target));
  return r;
};

describe("Glim's wagers: Let It Ride", () => {
  it('waits for the Tally that pays the round: no offer as the round starts, or on a Tally that falls short', () => {
    const r = run(seedFor('letItRide', 2, 0, 'R1'), 2, 0);
    expect(wagerNow(r)?.state).toBe('waiting');
    expect(wagerOnOffer(r)).toBe(false);
    expect(canSkip(r)).toBe(true);
    expect(takeWager(r)).toBe(false);
    place(r, 0, 4);
    applyTally(r, tally(1));
    expect(r.phase).toBe('play');
    expect(wagerNow(r)?.state).toBe('waiting');
    // the Tally that pays it: the round is held open, on the round's own numbers
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.score).toBeGreaterThanOrEqual(r.target);
    expect(r.phase).toBe('play');
    expect(wagerOnOffer(r)).toBe(true);
    const c = wagerNow(r)!;
    expect(c.base).toBe(r.target);
    expect(c.need).toBe(Math.ceil(r.target * RIDE_X));
    expect(RIDE_X).toBe(0.75);
    expect(c.pay).toBe(HOUR_PAY[0] + r.mods.payAdd);
    expect(c.stake).toBe(c.pay);
    expect(WAGER_BY_ID.letItRide.odds).toBe('short');
  });

  it('holds the paid round while it is offered: no placing, Burning or Tallying, and no pay yet', () => {
    const r = rideOffered('R2');
    expect(canPlace(r, 0, 0)).toBe(false);
    expect(burn(r, [0])).toBe(false);
    expect(canTally(r)).toBe(false);
    expect(canSkip(r)).toBe(false);
    expect(r.reward ?? null).toBeNull();
  });

  it('passed, the round pays at once as usual, with no wager line and the tithe untouched', () => {
    const r = rideOffered('R3');
    const left = r.talliesLeft;
    expect(passWager(r)).toBe(true);
    expect(r.phase).toBe('reward');
    expect(r.reward!.lines[0]).toEqual({ label: 'Dusk cleared', amount: HOUR_PAY[0] + r.mods.payAdd });
    expect(r.reward!.lines.find((l) => l.label.startsWith('Unused'))?.amount).toBe(left);
    expect(r.reward!.lines.some((l) => l.wager)).toBe(false);
    expect(r.reward!.wager).toBeUndefined();
    expect(titheFor(r, 2)).toBe(6);
  });

  it('taken, the round plays on: a Tally that scores three-quarters of the debt on its own wins, and pays the round\'s pay again', () => {
    const r = rideOffered('R4');
    const left = r.talliesLeft;
    expect(takeWager(r)).toBe(true);
    expect(r.phase).toBe('play');
    expect(canPlace(r, 0, 4)).toBe(true);
    const c = wagerNow(r)!;
    place(r, 0, 4);
    applyTally(r, tally(c.need!));
    expect(c.state).toBe('won');
    expect(r.phase).toBe('reward');
    const pay = HOUR_PAY[0] + r.mods.payAdd;
    expect(r.reward!.lines[0]).toEqual({ label: 'Dusk cleared', amount: pay });
    expect(r.reward!.lines.find((l) => l.wager)).toEqual({ label: 'Let It Ride', amount: pay, wager: true });
    // the Tally played was the one to spare: its $1 is gone
    expect(r.talliesLeft).toBe(left - 1);
    expect(r.reward!.wager?.state).toBe('won');
    expect(baseTithe(r, 2)).toBe(6);
  });

  it('at Midnight the stakes are Midnight\'s pay', () => {
    const r = rideOffered('R5', 1);
    const c = wagerNow(r)!;
    expect(c.pay).toBe(HOUR_PAY[1] + r.mods.payAdd);
    takeWager(r);
    place(r, 0, 4);
    applyTally(r, tally(c.need!));
    expect(r.reward!.lines.find((l) => l.wager)?.amount).toBe(HOUR_PAY[1] + r.mods.payAdd);
  });

  it('loses on a Tally short of Glim\'s number: the round still pays, and tonight\'s tithe goes up by the round\'s pay', () => {
    const r = rideOffered('R6');
    takeWager(r);
    const c = wagerNow(r)!;
    const before = titheFor(r, 2);
    place(r, 0, 4);
    applyTally(r, tally(c.need! - 1));
    expect(c.state).toBe('lost');
    expect(r.phase).toBe('reward');
    const pay = HOUR_PAY[0] + r.mods.payAdd;
    expect(r.reward!.lines[0]).toEqual({ label: 'Dusk cleared', amount: pay });
    expect(r.reward!.lines.some((l) => l.wager)).toBe(false);
    expect(r.reward!.wager?.state).toBe('lost');
    expect(titheFor(r, 2)).toBe(before + pay);
    expect(c.was).toBe(before);
    expect(c.now).toBe(before + pay);
  });

  it('a Burn while riding changes nothing: only the Tally decides it', () => {
    const r = rideOffered('R7');
    takeWager(r);
    expect(burn(r, [0])).toBe(true);
    expect(wagerNow(r)?.state).toBe('taken');
    expect(r.phase).toBe('play');
  });

  it('is not offered with no Tally to spare, or no tiles in hand: the round just pays', () => {
    const r = run(seedFor('letItRide', 2, 0, 'R8'), 2, 0);
    r.talliesLeft = 1;
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(wagerNow(r)?.state).toBe('waiting');
    expect(r.reward!.lines.some((l) => l.wager)).toBe(false);
    const e = run(seedFor('letItRide', 2, 0, 'R9'), 2, 0);
    e.score = e.target;
    e.hand = [];
    expect(WAGER_BY_ID.letItRide.moment!(e)).toBeNull();
  });

  it('survives a save with the offer up: reopened, the round is still held, and a pass pays it', () => {
    const r = rideOffered('R10');
    const back = JSON.parse(JSON.stringify(r)) as RunState;
    expect(back.phase).toBe('play');
    expect(wagerOnOffer(back)).toBe(true);
    expect(passWager(back)).toBe(true);
    expect(back.phase).toBe('reward');
  });
});

/** A Second Wind round played to Glim's offer: the last Tally, short of the debt. `winds` already taken this run. */
const windOffered = (tag: string, winds = 0, hour = 0): RunState => {
  const r = run(seedFor('secondWind', 2, hour, tag), 2, hour);
  r.wager!.winds = winds;
  expect(wagerNow(r)?.state).toBe('waiting');
  r.talliesLeft = 1;
  place(r, 0, 4);
  applyTally(r, tally(1));
  return r;
};

describe("Glim's wagers: Second Wind", () => {
  it('waits for the last Tally: no offer as the round starts, or on a short Tally with Tallies left', () => {
    const r = run(seedFor('secondWind', 2, 0, 'G1'), 2, 0);
    expect(wagerNow(r)?.state).toBe('waiting');
    expect(wagerOnOffer(r)).toBe(false);
    expect(canSkip(r)).toBe(true);
    expect(r.talliesLeft).toBeGreaterThan(1);
    place(r, 0, 4);
    applyTally(r, tally(1));
    expect(r.phase).toBe('play');
    expect(wagerNow(r)?.state).toBe('waiting');
  });

  it('is offered when the last Tally leaves the round unpaid: the round is held, on the shortfall and the first price', () => {
    const r = windOffered('G2');
    expect(r.phase).toBe('play');
    expect(r.talliesLeft).toBe(0);
    expect(wagerOnOffer(r)).toBe(true);
    const c = wagerNow(r)!;
    expect(c.need).toBe(r.target - r.score);
    expect(c.stake).toBe(3);
    expect(c.pay).toBe(0);
    expect(canPlace(r, 0, 0)).toBe(false);
    expect(burn(r, [0])).toBe(false);
    expect(canTally(r)).toBe(false);
  });

  it('taken, the price goes on tonight\'s tithe at once and one more Tally is given; paying the round with it pays as usual', () => {
    const r = windOffered('G3');
    const before = titheFor(r, 2);
    expect(takeWager(r)).toBe(true);
    const c = wagerNow(r)!;
    expect(c.state).toBe('lost'); // settled: the price is paid
    expect(titheFor(r, 2)).toBe(before + 3);
    expect(c.was).toBe(before);
    expect(c.now).toBe(before + 3);
    expect(r.talliesLeft).toBe(1);
    expect(r.wager!.winds).toBe(1);
    expect(r.phase).toBe('play');
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(r.reward!.lines.some((l) => l.wager)).toBe(false);
    expect(r.reward!.wager?.state).toBe('lost'); // the receipt shows the price on the tithe
    expect(titheFor(r, 2)).toBe(before + 3);
  });

  it('taken, an extra Tally that falls short too loses the round, and it is not offered again', () => {
    const r = windOffered('G4');
    takeWager(r);
    place(r, 0, 4);
    applyTally(r, tally(1));
    expect(r.phase).toBe('gameover');
    expect(r.gameOverReason).toMatch(/came up short/);
  });

  it('passed ("Lose the round"), the round is lost at once', () => {
    const r = windOffered('G5');
    expect(passWager(r)).toBe(true);
    expect(r.phase).toBe('gameover');
    expect(titheFor(r, 2)).toBe(6);
    expect(r.wager!.winds ?? 0).toBe(0);
  });

  it('the price climbs with each one taken in the run, $3 $5 $8 $12 $17, and past the last Glim stops posting it', () => {
    expect([...WIND_PRICES]).toEqual([3, 5, 8, 12, 17]);
    for (let n = 0; n < WIND_PRICES.length; n++) {
      const r = windOffered(`G6${n}x`, n);
      expect(wagerNow(r)!.stake).toBe(WIND_PRICES[n]);
      const before = titheFor(r, 2);
      takeWager(r);
      expect(titheFor(r, 2)).toBe(before + WIND_PRICES[n]);
      expect(r.wager!.winds).toBe(n + 1);
    }
    // the count carries through the run: a later round's offer is at the next price
    const r = windOffered('G7', 1);
    takeWager(r);
    expect(windPrice(r)).toBe(8);
    // with the ladder used up, it is never posted (another kind takes its place)
    for (let i = 0; i < 5; i++) {
      const seed = seedFor('secondWind', 3, 0, `G8${i}x`);
      const q = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
      q.wager = { cur: null, tithe: {}, winds: WIND_PRICES.length };
      q.night = 3; q.hour = 0; startHour(q);
      expect(windPrice(q)).toBeNull();
      expect(KINDS).toContain(wagerNow(q)?.id);
      expect(wagerNow(q)?.id).not.toBe('secondWind');
    }
  });

  it('is not offered with no tiles in hand to play one more with (the bag has run dry), or with Tallies left', () => {
    const r = run(seedFor('secondWind', 2, 0, 'G9'), 2, 0);
    r.talliesLeft = 0;
    expect(WAGER_BY_ID.secondWind.moment!(r)).not.toBeNull();
    r.hand = [];
    expect(WAGER_BY_ID.secondWind.moment!(r)).toBeNull();
    const q = run(seedFor('secondWind', 2, 0, 'G9'), 2, 0);
    q.talliesLeft = 1;
    expect(WAGER_BY_ID.secondWind.moment!(q)).toBeNull();
  });

  it('survives a save with the offer up: reopened, the round is still held, and taking it plays on', () => {
    const r = windOffered('G10');
    const back = JSON.parse(JSON.stringify(r)) as RunState;
    expect(back.phase).toBe('play');
    expect(wagerOnOffer(back)).toBe(true);
    expect(takeWager(back)).toBe(true);
    expect(back.talliesLeft).toBe(1);
    expect(titheFor(back, 2)).toBe(9);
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

/** A round on Night TOP_NIGHT where Glim posts Top That (waiting for its moment). */
const topRun = (tag: string, night = TOP_NIGHT, hour = 0): RunState => {
  const r = run(seedFor('topThat', night, hour, tag), night, hour);
  expect(wagerNow(r)?.id).toBe('topThat');
  expect(wagerNow(r)?.state).toBe('waiting');
  return r;
};
/** Top That posted, then a Tally worth exactly half the debt, which leaves the round unpaid: Glim offers it. */
const topOffered = (tag: string): RunState => {
  const r = topRun(tag);
  place(r, 0, 4);
  applyTally(r, tally(Math.ceil(r.target * TOP_X)));
  return r;
};

describe("Glim's wagers: Top That", () => {
  it('waits for its moment: no offer as the round starts, and the round plays (and can be skipped) as usual', () => {
    const r = topRun('T1');
    expect(wagerOnOffer(r)).toBe(false);
    expect(wagerTaken(r)).toBe(false);
    expect(canSkip(r)).toBe(true);
    expect(canPlace(r, 0, 0)).toBe(true);
    expect(takeWager(r)).toBe(false);
    expect(WAGER_BY_ID.topThat.when).toBe('during');
    expect(WAGER_BY_ID.topThat.at).toBe('tally');
    expect(WAGER_BY_ID.topThat.odds).toBe('fair');
  });

  it('is never posted before Night TOP_NIGHT, when the next Tally nearly always beats the last', () => {
    expect(TOP_NIGHT).toBe(5);
    for (let i = 0; i < 60; i++) {
      for (let n = 2; n < TOP_NIGHT; n++) {
        for (const h of [0, 1]) expect(wagerNow(run(`T2-${i}`, n, h))?.id).not.toBe('topThat');
      }
    }
    expect(WAGER_BY_ID.topThat.ok!(run('T2', TOP_NIGHT - 1, 0))).toBe(false);
    expect(WAGER_BY_ID.topThat.ok!(run('T2', TOP_NIGHT, 0))).toBe(true);
  });

  it('is offered after a Tally worth half the debt or more that leaves the round unpaid, on that Tally\'s score', () => {
    const r = topOffered('T3');
    const c = wagerNow(r)!;
    expect(TOP_X).toBe(0.5);
    expect(c.state).toBe('offer');
    expect(c.base).toBe(Math.ceil(r.target * TOP_X));
    expect(c.need).toBe(c.base);
    expect(r.phase).toBe('play');
    expect(r.score).toBeLessThan(r.target);
  });

  it('a smaller Tally leaves it waiting; the first big one in the round brings it', () => {
    const r = topRun('T4');
    r.talliesLeft = 4; // (three Tallies here, with one still to come after the last)
    place(r, 0, 4);
    applyTally(r, tally(Math.ceil(r.target * TOP_X) - 1));
    expect(wagerNow(r)!.state).toBe('waiting');
    place(r, 0, 4);
    const big = Math.ceil(r.target * 0.45); // half of the debt, not of what is still owed
    expect(r.score + big).toBeLessThan(r.target);
    applyTally(r, tally(big));
    expect(wagerNow(r)!.state).toBe('waiting');
    place(r, 0, 4);
    r.score = 0;
    applyTally(r, tally(Math.ceil(r.target * 0.6)));
    expect(wagerNow(r)!.state).toBe('offer');
    expect(wagerNow(r)!.need).toBe(Math.ceil(r.target * 0.6));
  });

  it('is not offered on a Tally that pays the round, on the last Tally, or with no tiles to play another', () => {
    const paid = topRun('T5');
    place(paid, 0, 4);
    applyTally(paid, tally(paid.target));
    expect(paid.phase).toBe('reward');
    expect(wagerNow(paid)!.state).toBe('waiting');
    const last = topRun('T5');
    last.talliesLeft = 1;
    place(last, 0, 4);
    applyTally(last, tally(Math.ceil(last.target * 0.9)));
    expect(last.phase).toBe('gameover');
    expect(wagerNow(last)!.state).toBe('waiting');
    const dry = topRun('T5');
    expect(WAGER_BY_ID.topThat.moment!({ ...dry, hand: [] } as RunState, dry.target)).toBeNull();
    expect(WAGER_BY_ID.topThat.moment!(dry)).toBeNull(); // (asked with no Tally, as after a tile is placed)
  });

  it('holds play while it is offered; taken, the round plays on', () => {
    const r = topOffered('T6');
    expect(wagerOnOffer(r)).toBe(true);
    expect(canPlace(r, 0, 4)).toBe(false);
    expect(burn(r, [0])).toBe(false);
    expect(canTally(r)).toBe(false);
    expect(takeWager(r)).toBe(true);
    expect(wagerNow(r)!.state).toBe('taken');
    expect(canPlace(r, 0, 4)).toBe(true);
  });

  it('wins when the next Tally scores more than it, and pays $6 (Fair) with the round', () => {
    const r = topOffered('T7');
    takeWager(r);
    const c = wagerNow(r)!;
    const t0 = titheFor(r, TOP_NIGHT);
    place(r, 0, 4);
    applyTally(r, tally(c.need! + 1));
    expect(c.state).toBe('won');
    expect(r.phase).toBe('reward'); // (half the debt and more than half again: the round is paid too)
    expect(r.reward!.lines.find((l) => l.wager)).toEqual({ label: 'Top That', amount: ODDS_PAY.fair, wager: true });
    expect(titheFor(r, TOP_NIGHT)).toBe(t0);
  });

  it('loses on a next Tally that only ties it, or falls short: tithe +$3 at once, and the round plays on', () => {
    for (const short of [0, 1]) {
      const r = topOffered(`T8-${short}`);
      takeWager(r);
      const c = wagerNow(r)!;
      const t0 = titheFor(r, TOP_NIGHT);
      r.target = r.score + c.need! * 3; // (the round stays unpaid)
      place(r, 0, 4);
      applyTally(r, tally(c.need! - short));
      expect(c.state).toBe('lost');
      expect(r.phase).toBe('play');
      expect(titheFor(r, TOP_NIGHT)).toBe(t0 + WAGER_STAKE);
      expect(c.was).toBe(t0);
      expect(c.now).toBe(t0 + WAGER_STAKE);
    }
  });

  it('passed, nothing is settled and it is not offered again that round', () => {
    const r = topOffered('T9');
    passWager(r);
    expect(wagerNow(r)!.state).toBe('passed');
    expect(r.phase).toBe('play');
    r.target *= 10;
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(wagerOnOffer(r)).toBe(false);
    expect(wagerNow(r)!.state).toBe('passed');
  });

  it('survives a save with the offer up', () => {
    const r = topOffered('T10');
    const back = JSON.parse(JSON.stringify(r)) as RunState;
    expect(wagerOnOffer(back)).toBe(true);
    expect(takeWager(back)).toBe(true);
    expect(wagerNow(back)!.state).toBe('taken');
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
