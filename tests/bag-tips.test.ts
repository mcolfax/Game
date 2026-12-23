// The Bag draws every tile openly, even while a Collector hides what is in hand, so its descriptions are open too.
import { describe, expect, it } from 'vitest';
import { tileHtml, tipContent } from '../src/ui/components';
import { BOSSES } from '../src/game/bosses';
import { makeSpiritTile, newRun } from '../src/game/run';

describe('a tile in hand', () => {
  it('is described in full in the Bag, which draws every tile openly', () => {
    const r = newRun('HIDDEN');
    Object.assign(r, { phase: 'play', hour: 2, bossId: 'fog' });
    const t = r.hand[0];
    Object.assign(t, { enh: 'iron', edition: 'lacquer', seal: 'jade' });
    expect(tileHtml(t, { inBag: true })).toContain(`data-tip="tile:${t.id}:bag"`);
    expect(tipContent(`tile:${t.id}:bag`, r)).toMatch(/iron[\s\S]*lacquer[\s\S]*jade/i);
    expect(tipContent(`tile:${t.id}`, r)).not.toMatch(/iron|lacquer|jade/i); // in the hand it still keeps them to itself
  });

  it("is described as itself in the Bag when the Masked Guest hides a Spirit's face in hand", () => {
    const r = newRun('HIDDEN');
    const guest = BOSSES.find((b) => b.maskSpirits)!;
    Object.assign(r, { phase: 'play', hour: 2, bossId: guest.id });
    const sp = makeSpiritTile(r, 'lantern_boy');
    r.hand = [sp];
    expect(tipContent(`tile:${sp.id}`, r)).not.toContain('Lantern Boy');
    expect(tipContent(`tile:${sp.id}:bag`, r)).toContain('Lantern Boy');
  });
});
