import { describe, it, expect, beforeEach } from 'vitest';
import {
  GATE_DEFS, SEASONED, eligible, gateCtxFromProfile, splitTags, tagHolds, type Gate, type GateCtx, type GateTag,
} from '../src/ui/dialogue-gates';
import {
  MOON_LINES, MOON_GATES, pickLine, failQuip, winQuip, menuKey, setMenuGate, setReckoningPaid, _forgetBagCache, _forgetWelcome, type TalkKey,
} from '../src/ui/moon-talk';
import { MERCHANT_LINES, pickMerchantLine, poolOf, _forgetMerchantBags } from '../src/ui/merchant-talk';
import { COLLECTOR_LINES, SATCHEL_LINES, EVO_LINES } from '../src/ui/merchant-lines';
import { GLIM_POOLS, pickGlimLine, _forgetGlimBags, type GlimPool } from '../src/ui/glim-talk';
import { collectorSayPool, collectorMoodPool, COLLECTOR_EXIT } from '../src/ui/collector-lines';
import { createBagStore } from '../src/ui/shuffle-bags';
import { defaultProfile } from '../src/game/profile';
import { CHALLENGE_UNLOCK_NIGHT } from '../src/game/challenges';
import { LESSONS } from '../src/ui/tutorial';

// The tests run without a browser: a Map stands in for localStorage (the bags are saved there).
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
} as Storage;

const forgetAll = () => { store.clear(); _forgetBagCache(); _forgetMerchantBags(); _forgetGlimBags(); _forgetWelcome(); };

/** Every pool the gates reach, as [voice, pool id, clean lines, tags of each line]. */
interface Pool { voice: string; id: string; lines: string[]; gates: GateTag[][] }
const merchantIds = (): string[] => [
  ...Object.keys(MERCHANT_LINES),
  ...Object.keys(COLLECTOR_LINES).map((k) => `boss:${k}`), ...Object.keys(SATCHEL_LINES).map((k) => `sat:${k}`), ...Object.keys(EVO_LINES).map((k) => `evo:${k}`),
];
const allPools = (): Pool[] => [
  ...(Object.keys(MOON_LINES) as TalkKey[]).map((k) => ({ voice: 'moon', id: k, lines: MOON_LINES[k], gates: MOON_GATES[k] })),
  ...merchantIds().map((id) => ({ voice: 'wilbur', id, lines: poolOf(id)!.lines, gates: poolOf(id)!.gates })),
  ...(Object.keys(GLIM_POOLS) as GlimPool[]).map((k) => ({ voice: 'glim', id: k, lines: GLIM_POOLS[k].lines, gates: GLIM_POOLS[k].gates })),
];

/** A neutral state, with a gate's sample (`yes` or `no`) laid over it. */
const NEUTRAL: GateCtx = { runs: 4, wins: 1, furthestNight: 5, lessonsDone: 2, reckoningWon: false, reckoningLosses: 0, visits: 5, glimSeen: 5, night: 4, hour: 0, reckoning: false, ratio: 0.5 };
const withSample = (tags: readonly GateTag[], which: 'yes' | 'no'): GateCtx => tags.reduce<GateCtx>((c, t) => {
  const neg = t.startsWith('!');
  const g = (neg ? t.slice(1) : t) as Gate;
  // a negated tag holds where the gate's `no` sample sits, and fails where its `yes` sample does
  const use = (which === 'yes') !== neg ? 'yes' : 'no';
  return { ...c, ...GATE_DEFS[g][use] };
}, { ...NEUTRAL });

/** Every state worth trying: enough variety that a line no state can reach is a line nobody will ever see. */
function states(): GateCtx[] {
  const out: GateCtx[] = [];
  for (const runs of [0, 1, 2, 3, 6]) for (const wins of [0, 1]) {
    if (wins > runs) continue;
    for (const night of [2, 6]) for (const hour of [0, 1]) for (const reckoning of [false, true]) for (const ratio of [0, 0.3, 0.8])
      for (const lessonsDone of [0, 1]) for (const visits of [1, 2]) for (const glimSeen of [1, 2])
        out.push({ runs, wins, night, hour, reckoning, ratio, lessonsDone, visits, glimSeen, reckoningWon: false, reckoningLosses: 0, furthestNight: 6 });
  }
  return out;
}

describe('dialogue gates: the tags', () => {
  it('strips tags from a pool and keeps them beside the line', () => {
    const { lines, gates } = splitTags(['plain', '[[runs1]] needs a run', '[[runs1,!reckoning]] needs a run, and not the Reckoning']);
    expect(lines).toEqual(['plain', 'needs a run', 'needs a run, and not the Reckoning']);
    expect(gates).toEqual([[], ['runs1'], ['runs1', '!reckoning']]);
  });

  it('refuses a tag it does not know, so a typo cannot silently gate a line off forever', () => {
    expect(() => splitTags(['[[runs11]] typo'])).toThrow(/Unknown dialogue gate/);
  });

  it('leaves no tag behind in any pool the player can read', () => {
    for (const p of allPools()) for (const l of p.lines) expect(l, `${p.voice}/${p.id}`).not.toMatch(/\[\[|\]\]/);
    for (const id of Object.keys(COLLECTOR_EXIT)) for (const l of [...collectorSayPool(id), ...collectorMoodPool(id, 'close'), ...collectorMoodPool(id, 'crushed')]) expect(l).not.toMatch(/\[\[|\]\]/);
  });

  it('treats a missing context as a player who has done nothing yet', () => {
    expect(eligible(['runs1'])).toBe(false);
    expect(eligible(['wins1'])).toBe(false);
    expect(eligible(['returning'])).toBe(false);
    expect(eligible([])).toBe(true);
  });

  it('has a gate for every sample: each gate holds where its `yes` sample is and fails where its `no` sample is', () => {
    for (const g of Object.keys(GATE_DEFS) as Gate[]) {
      expect(tagHolds(g, { ...NEUTRAL, ...GATE_DEFS[g].yes }), `${g} yes`).toBe(true);
      expect(tagHolds(g, { ...NEUTRAL, ...GATE_DEFS[g].no }), `${g} no`).toBe(false);
      expect(tagHolds(`!${g}`, { ...NEUTRAL, ...GATE_DEFS[g].yes }), `!${g} yes`).toBe(false);
      expect(tagHolds(`!${g}`, { ...NEUTRAL, ...GATE_DEFS[g].no }), `!${g} no`).toBe(true);
    }
  });

  it('reads the profile', () => {
    const p = defaultProfile();
    expect(gateCtxFromProfile(p)).toMatchObject({ runs: 0, wins: 0, lessonsDone: 0, reckoningWon: false, visits: 0, glimSeen: 0 });
    p.runs = 3; p.wins = 1; p.lessonsDone = ['a']; p.wilbur.visits = 9; p.glim.seen = 4;
    expect(gateCtxFromProfile(p)).toMatchObject({ runs: 3, wins: 1, lessonsDone: 1, visits: 9, glimSeen: 4 });
  });
});

describe('dialogue gates: every gated line is held back where it must not play, and plays where it must', () => {
  it('holds back and releases every tagged line in every pool', () => {
    let tagged = 0;
    for (const p of allPools()) p.lines.forEach((line, i) => {
      const tags = p.gates[i];
      if (!tags.length) return;
      tagged++;
      expect(eligible(tags, withSample(tags, 'yes')), `${p.voice}/${p.id}: "${line}" must play when ${tags.join(', ')}`).toBe(true);
      // each tag alone, failed while the others hold: the line stays out
      for (const t of tags) {
        const others = tags.filter((o) => o !== t);
        const state = { ...withSample(others, 'yes'), ...withSample([t], 'no') };
        expect(eligible(tags, state), `${p.voice}/${p.id}: "${line}" must not play without ${t}`).toBe(false);
      }
    });
    expect(tagged).toBeGreaterThanOrEqual(60);
  });

  it('puts the specific lines the audit found behind the gate the audit named', () => {
    const find = (text: string): { tags: GateTag[] } => {
      for (const p of allPools()) { const i = p.lines.indexOf(text); if (i >= 0) return { tags: p.gates[i] }; }
      throw new Error(`no such line: ${text}`);
    };
    // the example that started it: an average, on a first launch
    expect(find('Averages are cruel. Here is yours.').tags).toContain('runs1');
    expect(eligible(find('Averages are cruel. Here is yours.').tags, { runs: 0 })).toBe(false);
    expect(eligible(find('Averages are cruel. Here is yours.').tags, { runs: 1 })).toBe(true);
    expect(find('Short again. The ledger is nothing if not consistent.').tags).toContain('losses2');
    expect(find("Your wins are in here. I had to look quite hard.").tags).toContain('wins1');
    expect(find('Back again! The Moon says customers are a privilege. I say they are rent money.').tags).toContain('returning');
    expect(find('Night one again! Fear not. Every great fortune begins with a modest first market and an unwise loan.').tags).toContain('runs1');
    expect(find('Welcome back. I kept your spot. Nobody else wanted it.').tags).toContain('glimMet');
    expect(find('So close. Do remember that closeness pays nothing.').tags).toContain('near');
    expect(find('{boss} did not even have to try that hard. I noticed.').tags).toContain('far');
    expect(find('You spent it all? Bold. Wrong, but bold.').tags).toContain('bust');
    // in a saved Reckoning the Night counts do not apply, and the hour is not Dusk
    for (const l of ['Night {n} already? I remember every coin you still owe.', "Dusk again. The tithe has been waiting patiently. I haven't."]) expect(find(l).tags).toContain('!reckoning');
    expect(eligible(find("Dusk again. The tithe has been waiting patiently. I haven't.").tags, { reckoning: false, hour: 1 })).toBe(false);
    expect(eligible(find("Dusk again. The tithe has been waiting patiently. I haven't.").tags, { reckoning: false, hour: 0 })).toBe(true);
  });

  it('can reach every line in every pool from some state (no line is gated off for everyone)', () => {
    const all = states();
    for (const p of allPools()) p.lines.forEach((line, i) => {
      expect(all.some((s) => eligible(p.gates[i], s)), `${p.voice}/${p.id}: "${line}" is unreachable`).toBe(true);
    });
  });

  it('leaves every pool with lines to say in any state, even a player who has done nothing', () => {
    for (const p of allPools()) {
      if (/^(firstLoss|paid)$/.test(p.id)) continue; // said only to those it is for
      expect(p.lines.filter((_, i) => eligible(p.gates[i], {})).length, `${p.voice}/${p.id} for a newcomer`).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('dialogue gates: the shuffle bag', () => {
  beforeEach(forgetAll);

  it('plays every eligible line once before any repeats, and never an ineligible one', () => {
    for (const k of ['records', 'new', 'continue', 'failHour', 'collection'] as TalkKey[]) for (const gate of [{ runs: 0 }, { runs: 1, wins: 0 }, SEASONED, { ...SEASONED, reckoning: true }]) {
      forgetAll();
      const ok = MOON_LINES[k].filter((_, i) => eligible(MOON_GATES[k][i], gate));
      if (!ok.length) continue;
      const first = new Set<string>(), second = new Set<string>();
      for (let i = 0; i < ok.length; i++) first.add(pickLine(k, { night: 3, gate }));
      for (let i = 0; i < ok.length; i++) second.add(pickLine(k, { night: 3, gate }));
      expect([...first].sort(), k).toEqual([...new Set(ok.map((l) => l.replace('{n}', '3').replace('{boss}', 'The Collector').replace('{short}', '')))].sort());
      expect(second.size, k).toBe(first.size);
    }
  });

  it('never opens a new bag on the line that ended the last one, with gates on', () => {
    let prev = '';
    for (let i = 0; i < 200; i++) {
      const l = pickLine('records', { gate: { runs: 1, wins: 0 } });
      expect(l).not.toBe(prev);
      prev = l;
    }
  });

  it('drops a saved line that has become ineligible instead of playing it', () => {
    // a bag saved when the player had run before; then the profile is fresh (e.g. a reset)
    const k: TalkKey = 'records';
    const withRuns = { runs: 2, wins: 1 };
    pickLine(k, { gate: withRuns }); // a bag now sits in storage, mid-way
    _forgetBagCache();               // as after a relaunch: reloaded from the saved bags
    for (let i = 0; i < 80; i++) {
      const l = pickLine(k, { gate: { runs: 0 } });
      const idx = MOON_LINES[k].indexOf(l);
      expect(eligible(MOON_GATES[k][idx], { runs: 0 }), l).toBe(true);
    }
  });

  it('still loads bags saved before gates existed, and ignores ones that no longer fit', () => {
    const n = MOON_LINES.new.length;
    const rest = Array.from({ length: n }, (_, i) => i).filter((i) => i % 3 !== 0);
    store.set('dttm.moontalk', JSON.stringify({ new: { rest, last: 4 }, records: { rest: [0, 1, 999], last: 2 }, gone: { rest: [0], last: 0 } }));
    _forgetBagCache();
    for (let i = 0; i < n * 2; i++) expect(MOON_LINES.new).toContain(pickLine('new', { gate: SEASONED }));
    for (let i = 0; i < 40; i++) expect(MOON_LINES.records).toContain(pickLine('records', { gate: SEASONED }));
    // a saved bag with a repeated index is not trusted (Moon bags are saved as distinct sets)
    store.set('dttm.moontalk', JSON.stringify({ daily: { rest: [1, 1, 2], last: 0 } }));
    _forgetBagCache();
    expect(MOON_LINES.daily).toContain(pickLine('daily', { gate: SEASONED }));
  });

  it('deals the whole pool rather than nothing when no line is eligible, each line once per bag', () => {
    const rnd = (() => { let s = 12345; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; })();
    const bags = createBagStore('test.bags', () => 3);
    const deals = Array.from({ length: 6 }, () => bags.deal('x', 3, rnd, () => false));
    expect(new Set(deals.slice(0, 3)).size).toBe(3);
    expect(new Set(deals.slice(3)).size).toBe(3);
  });

  it('plays a line once its gate opens, in the next bag', () => {
    const k: TalkKey = 'records';
    const line = 'Averages are cruel. Here is yours.';
    for (let i = 0; i < 60; i++) expect(pickLine(k, { gate: { runs: 0 } })).not.toBe(line);
    const seen = new Set<string>();
    for (let i = 0; i < MOON_LINES[k].length * 2; i++) seen.add(pickLine(k, { gate: { runs: 1 } }));
    expect(seen.has(line)).toBe(true);
  });

  it('gates Wilbur and Glim the same way', () => {
    const back = 'Back again! The Moon says customers are a privilege. I say they are rent money.';
    for (let i = 0; i < 80; i++) expect(pickMerchantLine('greet', { night: 2, gold: 9, gate: { visits: 1 } }).say).not.toBe(back);
    const heard = new Set<string>();
    for (let i = 0; i < MERCHANT_LINES.greet.length * 2; i++) heard.add(pickMerchantLine('greet', { night: 2, gold: 9, gate: { visits: 3 } }).say);
    expect(heard.has(back)).toBe(true);
    const welcome = 'Welcome back. I kept your spot. Nobody else wanted it.';
    for (let i = 0; i < 60; i++) expect(pickGlimLine('pitchFirst', { night: 2, gate: { glimSeen: 1 } }).say).not.toBe(welcome);
    const g = new Set<string>();
    for (let i = 0; i < GLIM_POOLS.pitchFirst.lines.length * 2; i++) g.add(pickGlimLine('pitchFirst', { night: 2, gate: { glimSeen: 3 } }).say);
    expect(g.has(welcome)).toBe(true);
  });
});

describe('the Moon on a first launch', () => {
  beforeEach(() => { forgetAll(); setReckoningPaid(false); });
  const fresh = gateCtxFromProfile(defaultProfile());

  it('opens a fresh profile with a line from the first-launch pool, whichever item is pointed at first', () => {
    for (const key of ['new', 'daily', 'weekly', 'challengesLocked', 'training', 'collection', 'records', 'rules'] as TalkKey[]) {
      const spoken = menuKey(key, fresh, true);
      expect(spoken, key).toBe('firstLaunch');
      setMenuGate(fresh);
      expect(MOON_LINES.firstLaunch, key).toContain(pickLine(spoken, { night: 1, gate: fresh }));
    }
  });

  it('keeps the items that would talk about a history on the first-launch pool for a newcomer, and the rest on their own', () => {
    for (const key of ['new', 'records', 'collection'] as TalkKey[]) expect(menuKey(key, fresh, false)).toBe('firstLaunch');
    for (const key of ['daily', 'weekly', 'training', 'rules', 'challengesLocked'] as TalkKey[]) expect(menuKey(key, fresh, false)).toBe(key);
  });

  it('stops being a first launch once a run is finished, or while a run is saved', () => {
    for (const key of ['new', 'records', 'collection'] as TalkKey[]) {
      expect(menuKey(key, { ...fresh, runs: 1 }, true), key).toBe(key);
      expect(menuKey(key, { ...fresh, night: 2, hour: 0 }, true), `${key} with a saved run`).toBe(key);
    }
  });

  it('is written to assume nothing: no history, no records, no earlier visit', () => {
    const NOPE = /\b(again|back|last (time|run|night)|before|record|average|best|win|won|lost|losses|streak|returned?|remember|usual|Satchel|Collector's|Reckoning|Glim|Wilbur)\b/i;
    for (const l of MOON_LINES.firstLaunch) {
      expect(l, l).not.toMatch(NOPE);
      expect(l.length, l).toBeLessThanOrEqual(150);
    }
    expect(MOON_LINES.firstLaunch.length).toBeGreaterThanOrEqual(8);
    expect(MOON_LINES.firstLaunch.length).toBeLessThanOrEqual(12);
    expect(MOON_GATES.firstLaunch.every((t) => !t.length)).toBe(true);
  });

  it('sets up the premise: you owe the Moon', () => {
    const text = MOON_LINES.firstLaunch.join(' ');
    expect(text).toMatch(/\bowe\b/i);
    expect(text).toMatch(/\bdebt|borrow|tithe\b/i);
    expect(text).toMatch(/eight nights/i);
  });

  it('says something about a first loss, and only on a first loss', () => {
    const lost = { reason: 'The Collector left unpaid. The Moon remembers.', hour: 2, night: 3, boss: 'The Glutton', short: '40' };
    for (let i = 0; i < 25; i++) expect(MOON_LINES.firstLoss).toContain(failQuip({ ...lost, gate: { ...fresh, runs: 1, wins: 0 } }));
    for (let i = 0; i < 60; i++) expect(MOON_LINES.firstLoss).not.toContain(failQuip({ ...lost, gate: { ...fresh, runs: 2, wins: 0 } }));
    expect(MOON_LINES.firstLoss.length).toBeGreaterThanOrEqual(8);
  });

  it('never opens a fail or win screen with a line about a history the player does not have', () => {
    const lost = { reason: 'Dusk passed and your ledger came up short.', hour: 0, night: 4, boss: 'The Glutton', short: '40' };
    const again = 'Short again. The ledger is nothing if not consistent.';
    // one loss behind them (and a win): a second loss is not "again" yet
    for (let i = 0; i < 150; i++) expect(failQuip({ ...lost, gate: { runs: 2, wins: 1, ratio: 0.2 } })).not.toBe(again);
    // two losses: it may be
    const heard = new Set<string>();
    for (let i = 0; i < 400; i++) heard.add(failQuip({ ...lost, gate: { runs: 4, wins: 1, ratio: 0.2 } }));
    expect(heard.has(again)).toBe(true);
    for (let i = 0; i < 150; i++) expect(winQuip({ debt: 1, daily: false, bossId: 'x', night: 8, gate: { runs: 1, wins: 1 } })).toBeTruthy();
  });
});

describe('dialogue content: lines that were just wrong for their moment', () => {
  const everything = (): string[] => [
    ...allPools().flatMap((p) => p.lines),
    ...Object.keys(COLLECTOR_EXIT).flatMap((id) => [...collectorSayPool(id), ...collectorMoodPool(id, 'close'), ...collectorMoodPool(id, 'crushed')]),
  ];

  it('names no removed mechanic (v0.18: Loose Weave; v0.19: Gilt, Eclipse Edition, and the four cut wagers)', () => {
    for (const l of everything()) expect(l).not.toMatch(/\bGilt\b|Eclipse Edition|Let It Ride|Top That|One and Done|Second Wind|Loose Weave/);
  });

  it('makes no claim about the clock the Daily Moon cannot keep (it turns over at midnight UTC, not the player\'s midnight)', () => {
    for (const k of ['daily', 'winDaily'] as TalkKey[]) for (const l of MOON_LINES[k]) expect(l, l).not.toMatch(/midnight|by dusk|before the day/i);
  });

  it('matches the Challenge unlock and the lesson count', () => {
    for (const l of [...MOON_LINES.challengesLocked, ...MOON_LINES.challengesOpen].filter((x) => /Night \d/.test(x))) expect(l, l).toContain(`Night ${CHALLENGE_UNLOCK_NIGHT}`);
    for (const l of MOON_LINES.training.filter((x) => /\b(eight|nine|seven|\d+) lessons\b/i.test(x))) expect(l, l).toMatch(new RegExp(`${['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][LESSONS.length]} lessons`, 'i'));
  });

  it('does not call a lone win the end of the Moon\'s ledger (only the Reckoning closes it)', () => {
    for (const k of ['winBase', 'winHard', 'winDaily'] as TalkKey[]) for (const l of MOON_LINES[k]) expect(l, l).not.toMatch(/ledger (is )?closed/i);
  });

  it('does not have Wilbur claim he sold the player the thing they are selling him', () => {
    for (const l of MERCHANT_LINES.sell) expect(l).not.toMatch(/I sold it to you/);
  });

  it('keeps Moon lines for a saved Reckoning free of Night counts and Dusk', () => {
    const reck = MOON_LINES.continue.filter((_, i) => eligible(MOON_GATES.continue[i], { reckoning: true, hour: 0, night: 8, runs: 5, wins: 2 }));
    expect(reck.length).toBeGreaterThanOrEqual(8);
    for (const l of reck) expect(l, l).not.toMatch(/\{n\}|\bNight\b|^Dusk/);
  });
});
