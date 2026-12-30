import { describe, expect, it } from 'vitest';
import { fingerprint, Limiter, FrameWatch, FreezeWatch, RateWatch, Ring, describeEl } from '../src/ui/diag';

describe('diagnostics helpers', () => {
  it('fingerprints ignore numbers, urls and hashes but not the problem', () => {
    const a = fingerprint('error', 'x is undefined at 12', 'TypeError\n at f (https://a/b.js:10:5)');
    const b = fingerprint('error', 'x is undefined at 99', 'TypeError\n at f (https://c/d.js:77:1)');
    expect(a).toBe(b);
    expect(fingerprint('error', 'y is undefined', '')).not.toBe(fingerprint('error', 'x is undefined', ''));
    expect(fingerprint('stall', 'x')).not.toBe(fingerprint('error', 'x'));
  });

  it('the limiter writes the 1st, 2nd, 10th, 100th repeat, and respects the session cap', () => {
    const l = new Limiter(60, 1000);
    const wrote: number[] = [];
    for (let i = 0; i < 120; i++) { const n = l.admit('a', i); if (n) wrote.push(n); }
    expect(wrote).toEqual([1, 2, 10, 100]);
    const small = new Limiter(3, 1000);
    expect([1, 2, 3, 4, 5].map((i) => small.admit(`k${i}`, i)).filter(Boolean)).toHaveLength(3);
  });

  it('the limiter caps bursts but recovers', () => {
    const l = new Limiter(100, 2, 1000);
    expect([l.admit('a', 0), l.admit('b', 1), l.admit('c', 2)].filter(Boolean)).toHaveLength(2);
    expect(l.admit('d', 5000)).toBe(1);
  });

  it('frame watch reports a stall, and a stutter once a minute', () => {
    const w = new FrameWatch(400, 10);
    expect(w.frame(16, 0)).toBeNull();
    expect(w.frame(900, 100)).toEqual({ kind: 'stall', ms: 900 });
    let hit = null;
    for (let i = 0; i < 10; i++) hit = w.frame(80, 1000 + i * 80);
    expect(hit).toMatchObject({ kind: 'slow-frames', fps: 13 });
    let again = null;
    for (let i = 0; i < 10; i++) again = w.frame(80, 5000 + i * 80);
    expect(again).toBeNull(); // within a minute
  });

  it('frame watch is quiet at 60fps', () => {
    const w = new FrameWatch(400, 30);
    for (let i = 0; i < 300; i++) expect(w.frame(16.7, i * 16.7)).toBeNull();
  });

  it('freeze watch reports a stuck picture once, and how long it lasted', () => {
    const w = new FreezeWatch();
    const hits: number[] = [];
    for (let t = 0; t <= 60_000; t += 1000) { if (t <= 10_000) expect(w.frame(t)).toBe(0); const ms = w.tick(t + 1, true); if (ms) hits.push(ms); }
    expect(hits).toEqual([5001]);
    expect(w.stuckMs(60_000)).toBe(50_000);
    expect(w.frame(61_000)).toBe(51_000);
    expect(w.stuckMs(61_000)).toBe(0);
    expect(w.frame(61_016)).toBe(0);
  });

  it('freeze watch leaves sleep, a blocked game and the background alone', () => {
    const w = new FreezeWatch();
    w.frame(0); w.tick(1, true);
    expect(w.tick(3_600_000, true)).toBe(0); // the device slept: the timer was held up too
    expect(w.tick(3_601_000, true)).toBe(0);
    for (let t = 3_602_000; t < 3_700_000; t += 1000) expect(w.tick(t, false)).toBe(0); // in the background
    expect(w.tick(3_700_000, true)).toBe(0); // back: the wait starts here
    expect(w.tick(3_704_000, true)).toBe(0);
  });

  it('rate watch fires on a redraw storm and then stays quiet for a while', () => {
    const r = new RateWatch(5, 1000, 5000);
    const hits = Array.from({ length: 12 }, (_, i) => r.hit(i * 10)).filter(Boolean);
    expect(hits).toHaveLength(1);
    expect(r.hit(20_000)).toBe(false);
  });

  it('ring keeps the newest', () => {
    const r = new Ring<number>(3);
    [1, 2, 3, 4, 5].forEach((x) => r.push(x));
    expect(r.all()).toEqual([3, 4, 5]);
  });

  it('describes elements without their text', () => {
    expect(describeEl({ tagName: 'DIV', id: 'app', className: 'a b c d' })).toBe('div#app.a.b.c');
    expect(describeEl(null)).toBe('?');
  });
});

import { toRow, sendRemote } from '../src/ui/diag-remote';
describe('desktop sender', () => {
  it('maps a record onto the diagnostics table columns', () => {
    const rec = { kind: 'error', fp: 'error-abc', version: 'v1', session: 's1', n: 2, at: 123, env: { app: 'desktop' }, msg: 'm', t: 1, ctx: {}, crumbs: [] } as never;
    expect(toRow(rec)).toMatchObject({ kind: 'error', fp: 'error-abc', version: 'v1', app: 'desktop', session: 's1', n: 2, at_ms: 123 });
  });

  it('sends only what identifies a record when the table refuses its size', async () => {
    const rec = {
      kind: 'error', fp: 'error-abc', version: 'v1', session: 's1', n: 2, at: 123, t: 1, msg: 'm', stack: 'at f',
      env: { app: 'desktop' }, ctx: { screen: 'play' }, crumbs: ['1s click'], detail: { nums: [1, 2, 3] },
    } as never;
    const bodies: { rec: Record<string, unknown> }[] = [];
    const answers = [
      new Response(JSON.stringify({ code: '23514', message: 'violates check constraint "diagnostics_rec_check"' }), { status: 400 }),
      new Response(null, { status: 201 }),
    ];
    const real = globalThis.fetch;
    globalThis.fetch = (async (_u: unknown, init: RequestInit) => { bodies.push(JSON.parse(String(init.body))); return answers.shift()!; }) as typeof fetch;
    try {
      expect(await sendRemote(rec)).toBe(true);
    } finally { globalThis.fetch = real; }
    expect(bodies).toHaveLength(2);
    expect(bodies[0].rec).toMatchObject({ ctx: { screen: 'play' }, crumbs: ['1s click'] });
    expect(bodies[1].rec).toEqual({ kind: 'error', msg: 'm', stack: 'at f', fp: 'error-abc', n: 2, t: 1, at: 123, session: 's1', version: 'v1', ctx: {}, crumbs: [], env: { app: 'desktop' }, clipped: true });
  });

  it('does not resend after other refusals', async () => {
    let calls = 0;
    const real = globalThis.fetch;
    globalThis.fetch = (async () => { calls++; return new Response(JSON.stringify({ code: '23505' }), { status: 409 }); }) as typeof fetch;
    try {
      expect(await sendRemote({ kind: 'error', fp: 'f', version: 'v', session: 's', n: 1, at: 1, t: 1, msg: 'm', env: {}, ctx: {}, crumbs: [] })).toBe(true);
    } finally { globalThis.fetch = real; }
    expect(calls).toBe(1);
  });
});

import { fitRecord, RECORD_MAX_BYTES, type DiagRecord } from '../src/ui/diag';
describe('records too big to send', () => {
  const bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length;
  const base: DiagRecord = {
    kind: 'flicker', msg: 'layout jumped', fp: 'flicker-x', n: 1, t: 5, at: 9, session: 's1', version: 'v1',
    ctx: { screen: 'play', run: { seed: 42 } }, crumbs: ['1s click'], env: { app: 'desktop', fps: 60 },
  };

  it('leaves a normal record alone', () => {
    const rec = { ...base, ctx: { ...base.ctx }, crumbs: [...base.crumbs], env: { ...base.env } };
    expect(fitRecord(rec)).toBe(rec);
  });

  it('clips the detail, context and crumbs to fit, keeping what identifies it', () => {
    const rec = {
      ...base, detail: { shifts: Array.from({ length: 2000 }, (_, i) => `div#tile-${i}.card.held`) },
      ctx: { ...base.ctx, big: 'é'.repeat(9000) }, crumbs: Array.from({ length: 30 }, (_, i) => `${i}s ${'x'.repeat(78)}`),
      env: { ...base.env, ua: 'u'.repeat(5000) },
    };
    expect(bytes(rec)).toBeGreaterThan(RECORD_MAX_BYTES);
    const fit = fitRecord(rec);
    expect(bytes(fit)).toBeLessThanOrEqual(RECORD_MAX_BYTES);
    expect(fit).toMatchObject({ clipped: true, kind: 'flicker', fp: 'flicker-x', n: 1, session: 's1', msg: 'layout jumped' });
    expect(fit.crumbs).toEqual(rec.crumbs.slice(-10));
    expect(fit.env.app).toBe('desktop'); // the table's `app` column
    expect(String(fit.detail?.clipped)).toMatch(/^\{"shifts":\["div#tile-0/);
    expect(String(fit.ctx.clipped)).toMatch(/^\{"screen":"play","run":\{"seed":42\}/);
  });

  it('falls back to the essentials when clipping is not enough', () => {
    const rec = { ...base, stack: 'at f (a.js:1:2)', detail: { a: 'x'.repeat(5000) } };
    const fit = fitRecord(rec, 1000);
    expect(bytes(fit)).toBeLessThanOrEqual(1000);
    expect(fit).toEqual({ kind: 'flicker', msg: 'layout jumped', stack: 'at f (a.js:1:2)', fp: 'flicker-x', n: 1, t: 5, at: 9, session: 's1', version: 'v1', ctx: {}, crumbs: [], env: { app: 'desktop' }, clipped: true });
  });
});
