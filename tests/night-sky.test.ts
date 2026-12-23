import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { crispSize, SATCHEL_FIT, SATCHEL_STAND } from '../src/ui/night-sky';
import { SATCHELS } from '../src/game/satchels';

describe('crispSize', () => {
  it('is always a whole number of screen pixels per art pixel, as large as fits', () => {
    expect(crispSize(560, 180, 1)).toBe(540);
    expect(crispSize(539, 180, 1)).toBe(360);
    expect(crispSize(420, 180, 1.5)).toBe(360); // 3x on screen
    for (const d of [0.61, 0.94, 1, 1.25, 2, 3]) {
      const k = (crispSize(500, 180, d) * d) / 180;
      expect(k).toBeCloseTo(Math.round(k), 6);
    }
  });
  it('never goes below one', () => { expect(crispSize(40, 180, 1)).toBe(180); });
  it('takes the size nearest to the room when only a clear border overhangs', () => {
    expect(crispSize(200, 128, 1, SATCHEL_FIT)).toBe(256); // a Steam Deck's counter
    expect(crispSize(422, 128, 1, SATCHEL_FIT)).toBe(384);
    // Never smaller on the counter than the 64px art was.
    for (let room = 64; room < 1400; room++) expect(crispSize(room, 128, 1, SATCHEL_FIT), `${room}`).toBeGreaterThanOrEqual(crispSize(room, 64, 1));
  });
});

describe('the finer satchels', () => {
  it('has a 128x128 drawing for every satchel', () => {
    const dir = 'src/assets/art/satchel-fine';
    expect(readdirSync(dir).sort()).toEqual(SATCHELS.map((s) => `${s.id}.webp`).sort());
    for (const { id } of SATCHELS) {
      const b = readFileSync(`${dir}/${id}.webp`); // a lossless webp: 14 bits each of width - 1 and height - 1 from byte 21
      expect(b.toString('latin1', 12, 16), id).toBe('VP8L');
      const bits = b.readUInt32LE(21);
      expect([(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1], id).toEqual([128, 128]);
    }
  });
  it('knows where every satchel stands', () => {
    expect(Object.keys(SATCHEL_STAND).sort()).toEqual(SATCHELS.map((s) => s.id).sort());
  });
});
