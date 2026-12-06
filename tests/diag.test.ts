import { describe, expect, it } from 'vitest';
import { fingerprint, Limiter, FrameWatch, RateWatch, Ring, describeEl } from '../src/ui/diag';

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

import { toRow } from '../src/ui/diag-remote';
describe('desktop sender', () => {
  it('maps a record onto the diagnostics table columns', () => {
    const rec = { kind: 'error', fp: 'error-abc', version: 'v1', session: 's1', n: 2, at: 123, env: { app: 'desktop' }, msg: 'm', t: 1, ctx: {}, crumbs: [] } as never;
    expect(toRow(rec)).toMatchObject({ kind: 'error', fp: 'error-abc', version: 'v1', app: 'desktop', session: 's1', n: 2, at_ms: 123 });
  });
});
