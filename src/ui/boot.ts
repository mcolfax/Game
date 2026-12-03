// The loading screen (markup and style live in index.html so it is on screen before any script runs).
// While it shows, the fonts, every illustration and the music are loaded and decoded, so the menu that appears
// afterwards doesn't stall. The bar tracks the real work; the screen stays at least MIN_MS so it never just flashes.
import { allArtUrls } from './art';

const MIN_MS = 1400;
const MAX_MS = 10000;
const IMG_THREADS = 6;

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const frames = (n: number) => new Promise<void>((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });

/** Run all the loading behind the splash. Always resolves (a failure or timeout just ends the wait). */
export async function runBoot(extra: Promise<void>[] = []): Promise<void> {
  const t0 = performance.now();
  const bar = document.getElementById('bootBar');
  const urls = allArtUrls();
  const total = urls.length + 1 + extra.length * 4; // art files, fonts, and the music (weighted: it is the slow part)
  let done = 0;
  const step = (n = 1) => { done += n; if (bar) bar.style.width = `${Math.min(100, (done / total) * 100)}%`; };

  await frames(2); // make sure the splash is really on screen before anything heavy starts

  const fonts = (document.fonts?.load ? Promise.all([document.fonts.load('600 1rem Fraunces'), document.fonts.load('1rem "JetBrains Mono"')]) : Promise.resolve([])).catch(() => undefined).then(() => step());
  const music = extra.map((p) => p.catch(() => undefined).then(() => step(4)));

  // Art: a few at a time, decoded off-screen, so the main thread is never held for long.
  let next = 0;
  const worker = async () => {
    while (next < urls.length) {
      const img = new Image();
      img.src = urls[next++];
      try { await img.decode(); } catch { /* a missing picture just loads later */ }
      step();
    }
  };
  const art = Promise.all(Array.from({ length: IMG_THREADS }, worker));

  await Promise.race([Promise.all([fonts, art, ...music]), wait(MAX_MS)]);
  if (bar) bar.style.width = '100%';
  const left = MIN_MS - (performance.now() - t0);
  if (left > 0) await wait(left);
}

/** Fade the loading screen out (call once the menu is drawn underneath it). */
export function hideBoot(): void {
  const el = document.getElementById('boot');
  if (!el) return;
  el.classList.add('done');
  setTimeout(() => el.remove(), 600);
}
