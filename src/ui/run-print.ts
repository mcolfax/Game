// The run's print: one ivory card for a won run, opened by "Print this run" on the win screen (and on the Reckoning's).
// The run's own cloth (cloth.ts) hangs down the left side; beside it are the Moon in three inks, the run's facts and a
// PAID IN FULL stamp. Gold, red and ink are laid down one at a time behind a roller, then the words and the stamp. The
// card is one canvas that is only ever painted onto, so nothing can shift while it prints: only the ink arrives.
import { CHALLENGE_BY_ID } from '../game/challenges';
import { debtWoven } from '../game/run';
import { SATCHEL_BY_ID } from '../game/satchels';
import { fmt } from '../game/scoring';
import type { RunState } from '../game/types';
import { artUrl } from './art';
import { sfx } from './audio';
import { clothAlt, weave, type Weave } from './cloth';
import { beat, motion } from './motion';
import { fitFont, loadImg, nightSky, openShareCard, slipPath, INK, PAPER } from './share-card';
import { S } from './store';
import { esc } from './components';
import { prettyDay, prettyWeek } from './views-menu';

const RED = '#b8341f';
const INKS = ['#e8b04a', RED, INK];
/** The Moon's plates: art/moon/press.png holds three 90 x 90 layers side by side (gold, red, ink). */
const PLATE = 90, MOON_PX = 7, MOON = PLATE * MOON_PX;
const CLOTH_PX = 6;
/** The card without the night round it. The torn edge reaches TEAR past the paper, top and bottom. */
const W = 920, TEAR = 13, TOP = 88 + TEAR, NIGHT = 80;

/** The words on the card. Every one comes from the run. */
export function printWords(r: RunState): { title: [string, string]; facts: string[] } {
  const facts = [
    'Eight nights paid',
    ...(r.reckoning ? ['The Reckoning paid'] : []),
    `${fmt(debtWoven(r))} woven`,
    `${SATCHEL_BY_ID[r.satchelId]?.name ?? r.satchelId}, Debt ${r.debt}`,
  ];
  if (r.challenge) facts.push(`Challenge: ${CHALLENGE_BY_ID[r.challenge]?.name ?? r.challenge}`);
  facts.push(r.daily ? `Daily Moon, ${prettyDay(r.daily)}` : r.weekly ? `Endless Week, ${prettyWeek(r.weekly)}` : `Seed ${r.seedText}`);
  return { title: r.reckoning ? ['Nothing', 'Left Owed'] : ['Dawn,', 'Debt-Free'], facts };
}

/** What the picture is saved as. */
export function printName(r: RunState): string {
  const what = r.daily ? `daily-${r.daily}` : r.weekly ? `week-${r.weekly}` : r.seedText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'run';
  return `debt-to-the-moon-paid-${what}.png`;
}

/** The columns of the cloth that hang on the card: both woven edges and two whole Collector diamonds between them. (The
 *  right edge's two columns are swapped so the fringe, which hangs from every odd column, keeps its spacing.) */
export const STRIP = [...Array.from({ length: 23 }, (_, x) => x), 71, 70];

interface Print {
  w: number; h: number;
  /** Where the Moon is, for the roller. */
  moon: { x: number; y: number; w: number; h: number };
  paper: (g: CanvasRenderingContext2D) => void;
  /** Lay rows `from` to `to` (of PLATE) of one of the three inks. */
  ink: (g: CanvasRenderingContext2D, plate: number, from: number, to: number) => void;
  /** The words, top to bottom, then the stamp. */
  words: ((g: CanvasRenderingContext2D) => void)[];
  stamp: (g: CanvasRenderingContext2D) => void;
}

/** Lay the card out once. Every step paints at places fixed here. */
async function layout(r: RunState): Promise<Print> {
  const plain = S.ui.font === 'plain' ? "'Atkinson Hyperlegible', " : '';
  const DISPLAY = `${plain}'Fraunces', Georgia, serif`, MONO = `${plain}'JetBrains Mono', ui-monospace, Menlo, monospace`;
  const [plates] = await Promise.all([
    loadImg(artUrl('moon', 'press') ?? ''),
    ...[`800 88px ${DISPLAY}`, `500 36px ${MONO}`].map((f) => document.fonts?.load(f).catch(() => null)),
  ]);
  const bands = r.cloth ?? [];
  // A save from before the cloth existed has none: the print is then centred on its own.
  const cloth: Weave | null = bands.length ? weave(bands, { end: 'hem', colors: S.ui.colorMode }) : null;
  const { title, facts } = printWords(r);
  const x = cloth ? 248 : (W - MOON) / 2;
  const titleY = TOP + MOON + 126, factsY = titleY + 88 + 94, LINE = 58;
  const stampW = 420, stampH = 84;
  const stampY = factsY + (facts.length - 1) * LINE + 130;
  const h = Math.max(stampY + stampH / 2 + 80, (cloth ? TOP + cloth.h * CLOTH_PX + 60 : 0)) + TEAR;
  // Set at half size and drawn at 2x: Fraunces thins its strokes as it grows, and the win screen's title is the sturdy cut.
  const text = (s: string, y: number, weight: number, size: number, family: string) => (g: CanvasRenderingContext2D) => {
    g.save(); g.translate(x, y); g.scale(2, 2);
    g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    fitFont(g, s, weight, size / 2, family, MOON / 2, 1);
    g.fillText(s, 0, 0);
    g.restore();
  };
  return {
    w: W, h,
    moon: { x, y: TOP, w: MOON, h: MOON },
    paper: (g) => {
      slipPath(g, 0, TEAR, W, h - TEAR, 23);
      g.fillStyle = PAPER; g.fill();
      cloth?.rows.forEach((row, y) => STRIP.forEach((from, i) => {
        const c = row[from];
        if (c) { g.fillStyle = c; g.fillRect(44 + i * CLOTH_PX, TOP + y * CLOTH_PX, CLOTH_PX, CLOTH_PX); }
      }));
    },
    ink: (g, plate, from, to) => {
      if (!plates || to <= from) return;
      g.imageSmoothingEnabled = false;
      g.drawImage(plates, plate * PLATE, from, PLATE, to - from, x, TOP + from * MOON_PX, MOON, (to - from) * MOON_PX);
      g.imageSmoothingEnabled = true;
    },
    words: [
      (g) => title.forEach((t, i) => text(t, titleY + i * 88, 800, 88, DISPLAY)(g)),
      ...facts.map((f, i) => text(f, factsY + i * LINE, 500, 36, MONO)),
    ],
    stamp: (g) => {
      g.save();
      g.translate(x + MOON - stampW / 2 - 6, stampY); g.rotate((-7 * Math.PI) / 180);
      g.strokeStyle = g.fillStyle = RED; g.lineWidth = 8;
      g.strokeRect(-stampW / 2 + 4, -stampH / 2 + 4, stampW - 8, stampH - 8);
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.scale(2, 2);
      fitFont(g, 'PAID IN FULL', 800, 28, DISPLAY, (stampW - 40) / 2);
      g.fillText('PAID IN FULL', 0, 10);
      g.restore();
    },
  };
}

function paintAll(p: Print, g: CanvasRenderingContext2D): void {
  p.paper(g);
  for (let k = 0; k < 3; k++) p.ink(g, k, 0, PLATE);
  p.words.forEach((w) => w(g));
  p.stamp(g);
}

const canvasOf = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** The finished picture, on its night sky: what is saved and shared. */
function posted(p: Print): HTMLCanvasElement {
  const card = canvasOf(p.w, p.h);
  paintAll(p, card.getContext('2d')!);
  const c = canvasOf(p.w + NIGHT * 2, p.h + NIGHT * 2);
  const g = c.getContext('2d')!;
  nightSky(g, c.width, c.height);
  g.shadowColor = '#000a'; g.shadowBlur = 30; g.shadowOffsetY = 10;
  g.drawImage(card, NIGHT, NIGHT);
  return c;
}

/** Open the run's print. At Full motion it prints; a click on the card finishes it at once. Otherwise it is there whole. */
export async function showRunPrint(r: RunState): Promise<void> {
  let live = true, hurry = false;
  let p!: Print;
  const { title, facts } = printWords(r);
  const alt = `${title.join(' ')}. ${facts.join('. ')}. Paid in full.${r.cloth?.length ? ` ${clothAlt(r.cloth, 'hem')}` : ''}`;
  const root = await openShareCard({
    draw: async () => posted(p = await layout(r)),
    fileName: printName(r),
    label: 'The print of this run',
    cls: 'rprint',
    // The words again beside the card, for a window too short to read them on it (run-print.css).
    body: () => `<div class="rp-card" style="aspect-ratio:${p.w}/${p.h};--ar:${p.w / p.h}"><canvas class="rp-img" width="${p.w}" height="${p.h}" role="img" aria-label="${esc(alt)}"></canvas><i class="rp-roller" hidden></i></div>
      <div class="rp-words" aria-hidden="true"><b>${title.join(' ')}</b>${facts.map((f) => `<span>${esc(f)}</span>`).join('')}</div>`,
    onClose: () => { live = false; },
  });
  if (!root) return;
  const card = root.querySelector<HTMLElement>('.rp-card')!, roller = root.querySelector<HTMLElement>('.rp-roller')!;
  const g = root.querySelector<HTMLCanvasElement>('.rp-img')!.getContext('2d')!;
  if (motion() !== 'full') { paintAll(p, g); return; }

  p.paper(g);
  let wake = () => {};
  card.addEventListener('click', () => { hurry = true; wake(); });
  /** Wait one step; false once the card is closed. Resolves at once when hurried. */
  const step = (ms: number) => new Promise<boolean>((res) => {
    if (hurry || !live) { res(live); return; }
    const t = setTimeout(() => res(live), beat(ms));
    wake = () => { clearTimeout(t); res(live); };
  });
  const ROWS = 5;
  roller.style.left = `${((p.moon.x - 24) / p.w) * 100}%`;
  roller.style.width = `${((p.moon.w + 48) / p.w) * 100}%`;
  if (!await step(250)) return;
  for (let k = 0; k < 3; k++) {
    roller.style.setProperty('--ink', INKS[k]);
    roller.hidden = hurry;
    for (let y = 0; y < PLATE; y += ROWS) {
      p.ink(g, k, y, y + ROWS);
      roller.style.top = `${((p.moon.y + (y + ROWS) * MOON_PX) / p.h) * 100}%`;
      if (!hurry && y % (ROWS * 6) === 0) sfx.print(k);
      if (!await step(48)) return;
      if (hurry) roller.hidden = true;
    }
    roller.hidden = true;
    if (!await step(170)) return;
  }
  for (const [i, w] of p.words.entries()) {
    w(g);
    if (!hurry) sfx.print(i);
    if (!await step(150)) return;
  }
  if (!await step(150)) return;
  p.stamp(g);
  sfx.register();
}
