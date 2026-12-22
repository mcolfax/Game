// The round's three lanterns on their cord, drawn pixel by pixel: Dusk and Midnight in amber paper, the Collector's
// larger and red. Rounds behind you have burnt out, the one you are in is lit (it sways: .ln.on in round.css), and the
// ones ahead hang dark.
type Paper = [edge: string, rib: string, body: string, light: string];
const DARK: Paper = ['#2f2950', '#241f40', '#2a2449', '#3a3362'];
const AMBER: { lit: Paper; burnt: Paper } = { lit: ['#b8661c', '#dc8a2c', '#f5ab45', '#ffcf78'], burnt: ['#54331f', '#633d24', '#74492b', '#875834'] };
const RED: { lit: Paper; burnt: Paper } = { lit: ['#a3231a', '#c8402a', '#e85a38', '#ff8a52'], burnt: ['#4d1a1c', '#5e2220', '#702a24', '#84372c'] };
const CORD = '#8a7a5a', TOP = 5;

const px = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;

/** One lantern hanging at `cx`; `half` is its half-width on each row of paper. */
function lantern(cx: number, half: number[], big: boolean, state: 'burnt' | 'lit' | 'dark'): string {
  const h = half.length, lit = state === 'lit', dark = state === 'dark', set = big ? RED : AMBER;
  const [edge, rib, body, light] = dark ? DARK : lit ? set.lit : set.burnt;
  const cap = dark ? '#4d4568' : lit ? '#ffd98a' : CORD, capX = cx - (big ? 2 : 1), capW = big ? 5 : 3;
  const glow = big ? '#ff6a3a' : '#ffb45a', mid = cx + 0.5;
  let s = lit ? `<circle cx="${mid}" cy="${TOP + h / 2}" r="${h + 3}" fill="${glow}" opacity=".16"/><circle cx="${mid}" cy="${TOP + h / 2}" r="${h}" fill="${glow}" opacity=".2"/>` : '';
  s += px(cx, 2, 1, 2, CORD) + px(capX, TOP - 1, capW, 1, cap);
  half.forEach((w, i) => {
    const y = TOP + i;
    s += px(cx - w, y, w * 2 + 1, 1, i % 2 ? rib : body) + px(cx - w, y, 1, 1, edge) + px(cx + w, y, 1, 1, edge);
    if (i % 2 === 0) s += px(cx - w + 1, y, 1, 1, light);
  });
  if (lit) s += px(cx - 1, TOP + 2, 3, h - 3, '#ffe39a') + px(cx, TOP + 1, 1, h - 2, '#fff6d2');
  s += px(capX, TOP + h, capW, 1, cap) + px(cx, TOP + h + 1, 1, big ? 4 : 3, dark ? '#4d4568' : big ? '#c8402a' : '#b0662a');
  if (big && !dark) s += px(cx - 1, TOP + h + 3, 1, 2, '#8f2616') + px(cx + 1, TOP + h + 3, 1, 2, '#8f2616');
  return `<g class="ln${lit ? ' on' : ''}" style="transform-origin:${mid}px 3px">${s}</g>`;
}

const SMALL = [2, 3, 4, 4, 4, 3, 2], BIG = [3, 4, 5, 5, 5, 5, 5, 4, 3];
export function lanternsSvg(hour: number): string {
  const cord = Array.from({ length: 50 }, (_, x) => px(x, Math.floor(1 + 1.6 * Math.sin((x / 49) * Math.PI)), 1, 1, CORD)).join('');
  const hung = [8, 22, 39].map((cx, i) => lantern(cx, i === 2 ? BIG : SMALL, i === 2, i < hour ? 'burnt' : i === hour ? 'lit' : 'dark')).join('');
  return `<svg class="lanterns" viewBox="0 0 50 20" shape-rendering="crispEdges" role="img" aria-label="Round ${hour + 1} of 3">${cord}${hung}</svg>`;
}
