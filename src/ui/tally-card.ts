// The Tally card ("A number worth posting"): one big Tally drawn as a printed slip, sized for a post (1080 x 1350),
// with the run's seed and Debt, its Loom with the scoring lines struck through, and the number. It prints out of a
// slot in steps like a receipt (the "Printed Tally card" pick on the animation board), then can be saved, copied or
// shared. Opened from the end-of-run screen and from Records (the five biggest Tallies, profile.topTallies).
import type { TallyRecord } from '../game/profile';
import { LINES, PATTERNS } from '../game/patterns';
import { HOUR_NAMES } from '../game/run';
import { SATCHEL_BY_ID } from '../game/satchels';
import { fmt } from '../game/scoring';
import { buildTile, TW, TH, type FaceSuit, type Enh } from './pixel-tiles';
import { artUrl } from './art';
import { sfx } from './audio';
import { fitFont, loadImg, nightSky, openShareCard, slipPath, INK, PAPER } from './share-card';

export const CARD_W = 1080, CARD_H = 1350;
const PAPER2 = '#e6d9bb', GOLD = '#b07a12', RED = '#b4321f';
const DISPLAY = "'Fraunces', Georgia, serif", MONO = "'JetBrains Mono', ui-monospace, Menlo, monospace";

/** Draw the card onto a new canvas. */
export async function drawTallyCard(rec: TallyRecord): Promise<HTMLCanvasElement> {
  await Promise.all([`800 64px ${DISPLAY}`, `700 30px ${MONO}`, `500 26px ${MONO}`].map((f) => document.fonts?.load(f).catch(() => null)));
  const c = document.createElement('canvas');
  c.width = CARD_W; c.height = CARD_H;
  const g = c.getContext('2d')!;
  // Night sky behind the slip, then the slip: ivory paper with a torn zigzag top and bottom.
  nightSky(g, CARD_W, CARD_H);
  const L = 90, R = CARD_W - 90, T = 60, B = CARD_H - 60;
  slipPath(g, L, T, R, B, 18);
  g.fillStyle = PAPER; g.shadowColor = '#000a'; g.shadowBlur = 30; g.shadowOffsetY = 10; g.fill();
  g.shadowColor = 'transparent';
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = INK;
  const cx = CARD_W / 2, inner = R - L - 100;
  const dashed = (y: number) => { g.save(); g.setLineDash([12, 10]); g.strokeStyle = PAPER2; g.lineWidth = 4; g.beginPath(); g.moveTo(L + 40, y); g.lineTo(R - 40, y); g.stroke(); g.restore(); };

  g.font = `800 64px ${DISPLAY}`; g.fillText('DEBT TO THE MOON', cx, T + 100);
  const satchel = SATCHEL_BY_ID[rec.satchelId]?.name ?? '';
  const sub = [rec.daily ? 'Daily Moon' : `Seed ${rec.seed}`, `Debt ${rec.debt}`, satchel].filter(Boolean).join('  ·  ');
  fitFont(g, sub, 500, 28, MONO, inner); g.fillStyle = '#5a5370'; g.fillText(sub, cx, T + 150);
  dashed(T + 185);

  // The Loom: 3 x 3 pixel tiles at 7x, scoring lines struck through in gold.
  const S = 6, gap = 16, tw = TW * S, th = TH * S, gw = tw * 3 + gap * 2;
  const gx = cx - gw / 2, gy = T + 215;
  const tmp = document.createElement('canvas'); tmp.width = TW; tmp.height = TH;
  const tg = tmp.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const centre = (i: number) => [gx + (i % 3) * (tw + gap) + tw / 2, gy + Math.floor(i / 3) * (th + gap) + th / 2] as const;
  for (let i = 0; i < 9; i++) {
    const t = rec.cells[i];
    const x = gx + (i % 3) * (tw + gap), y = gy + Math.floor(i / 3) * (th + gap);
    if (!t) { g.fillStyle = PAPER2; g.fillRect(x + 6, y + 6, tw - 12, th - 12); continue; }
    const px = buildTile({ suit: t.suit as FaceSuit, rank: t.rank, enh: t.enh as Enh, spirit: !!t.spirit });
    tg.clearRect(0, 0, TW, TH); tg.putImageData(new ImageData(px.d, px.w, px.h), 0, 0);
    g.drawImage(tmp, x, y, tw, th);
    if (t.spirit) {
      const u = artUrl('spirit', t.spirit.id);
      const im = u ? await loadImg(u) : null;
      if (im) { const s = tw * 0.62; g.drawImage(im, x + (tw - s) / 2, y + th * 0.18, s, s); }
    }
  }
  g.imageSmoothingEnabled = true;
  g.save(); g.lineCap = 'round'; g.strokeStyle = GOLD; g.globalAlpha = 0.7; g.lineWidth = 12;
  for (const l of rec.lines) {
    const def = LINES.find((d) => d.id === l.lineId);
    if (!def) continue;
    const [a, b] = [centre(def.cells[0]), centre(def.cells[2])];
    const dx = b[0] - a[0], dy = b[1] - a[1], k = 0.18;
    g.beginPath(); g.moveTo(a[0] - dx * k, a[1] - dy * k); g.lineTo(b[0] + dx * k, b[1] + dy * k); g.stroke();
  }
  g.restore();

  // The lines that scored, then the number.
  let y = gy + th * 3 + gap * 2 + 62;
  g.fillStyle = INK;
  const names = rec.lines.map((l) => PATTERNS[l.pattern]?.name ?? '').filter(Boolean);
  const counts = new Map<string, number>(); for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  const lineText = names.length ? [...counts].map(([n, k]) => (k > 1 ? `${n} ×${k}` : n)).join('  ·  ') : 'No lines';
  fitFont(g, lineText, 700, 32, MONO, inner); g.fillText(lineText, cx, y);
  y += 36; dashed(y);
  y += 150;
  g.fillStyle = RED; fitFont(g, fmt(rec.total), 800, 168, DISPLAY, inner); g.fillText(fmt(rec.total), cx, y);
  y += 60;
  g.fillStyle = INK; g.font = `700 32px ${MONO}`;
  g.fillText(`${fmt(rec.chips)} Chips  ×  ${fmt(Math.round(rec.mult * 10) / 10)} Mult`, cx, y);
  y += 46;
  g.fillStyle = '#5a5370'; g.font = `500 28px ${MONO}`;
  g.fillText(`Night ${rec.night} · ${HOUR_NAMES[rec.hour] ?? ''} · one Tally`, cx, y);
  g.font = `500 24px ${MONO}`; g.fillText(rec.date, cx, B - 30);
  return c;
}

/** Print the card on screen: it feeds out of a slot in steps, then offers Save, Copy and Share (ui/share-card.ts). */
export async function showTallyCard(rec: TallyRecord): Promise<void> {
  const root = await openShareCard({
    draw: () => drawTallyCard(rec),
    fileName: `debt-to-the-moon-tally-${rec.total}.png`,
    label: `Tally card: ${fmt(rec.total)}`,
    body: (url) => `<div class="tcard-slot"></div>
      <div class="tcard-feed"><img class="tcard-img" src="${url}" alt="Tally card: ${fmt(rec.total)} on Night ${rec.night}"></div>`,
  });
  if (!root) return;
  const img = root.querySelector<HTMLElement>('.tcard-img')!;
  // Print: the slip feeds down out of the slot in nine steps, with a clack per step, then settles at a tilt.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 9; i++) setTimeout(() => sfx.print(i), i * 150);
  await img.animate([{ transform: 'translateY(-102%)' }, { transform: 'translateY(0)' }], { duration: 1400, easing: 'steps(9, end)', fill: 'both' }).finished;
  img.animate([{ transform: 'none' }, { transform: 'rotate(-2deg) translateY(6px)' }], { duration: 300, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'forwards' });
  sfx.register();
}
