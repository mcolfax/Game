// The loading screen (markup and style live in index.html so it is on screen before any script runs).
// While it shows (and behind the studio card before it), the fonts, every illustration and the music are loaded and
// decoded, so the menu that appears afterwards doesn't stall. The bar tracks the real work; the screen stays at least MIN_MS so it never just flashes.
import { allArtUrls } from './art';
import { inApp } from './native';

// The loading screen stays up at least this long (it starts when the studio card begins to fade). On the web it is already
// on screen from the first bytes, so it needs only a short hold to avoid a flash; the desktop app holds it slightly longer.
const MIN_MS = inApp ? 1500 : 1200;
const MAX_MS = 25000; // only a badly stuck load gives up; the menu otherwise waits for everything
const IMG_THREADS = 6;
const STUDIO_MS = 2500;      // the Mad Colfax card holds this long, fade-in included (then fades over the loading screen)
const STUDIO_FADE_MS = 1000; // its fade-in (studioIn in index.html): loading waits for it, so the fade stays smooth

let barLocked = false; // once an update owns the bar, art loading stops moving it

/** Show update progress on the loading screen (pct moves the bar and takes it over from the art loading). */
export function setBootStatus(text: string, pct?: number): void {
  const small = document.querySelector<HTMLElement>('#boot small');
  if (small) small.textContent = text;
  const bar = document.getElementById('bootBar');
  if (pct !== undefined && bar) { barLocked = true; bar.style.width = `${pct}%`; }
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const frames = (n: number) => new Promise<void>((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });

/**
 * Run all the loading behind the studio card and the loading screen. `studio` resolves when the card begins to fade: the
 * loading screen's minimum time and its bar count from then. `extra` holds further loads, started along with the art.
 * Always resolves (a failure or timeout just ends the wait).
 */
export async function runBoot(studio: Promise<void>, extra: (() => Promise<void>)[] = []): Promise<void> {
  let t0 = Infinity; // when the loading screen came into view
  const shown = studio.then(() => { t0 = performance.now(); });
  const bar = document.getElementById('bootBar');
  const urls = allArtUrls();
  const total = urls.length + 1 + extra.length * 4; // art files, fonts, and the music (weighted: it is the slow part)
  let done = 0;
  // The bar shows real progress, but never runs ahead of the minimum time, so it fills smoothly across the whole screen time.
  const paint = () => { if (bar && !barLocked && t0 < Infinity) bar.style.width = `${Math.min(done / total, (performance.now() - t0) / MIN_MS * 0.97, 1) * 100}%`; };
  const step = (n = 1) => { done += n; paint(); };
  const tick = setInterval(paint, 100);

  await frames(2); // make sure the splash is really on screen before anything heavy starts
  await Promise.race([shown, wait(STUDIO_FADE_MS)]);

  const fonts = (document.fonts?.load ? Promise.all([document.fonts.load('600 1rem Fraunces'), document.fonts.load('1rem "JetBrains Mono"')]) : Promise.resolve([])).catch(() => undefined).then(() => step());
  const music = extra.map((load) => load().catch(() => undefined).then(() => step(4)));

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
  await shown;
  const left = MIN_MS - (performance.now() - t0);
  if (left > 0) await wait(left);
  clearInterval(tick);
  if (bar && !barLocked) bar.style.width = '100%';
}

/** Fade the loading screen out (call once the menu is drawn underneath it). */
export function hideBoot(): void {
  const el = document.getElementById('boot');
  if (!el) return;
  el.classList.add('done');
  setTimeout(() => el.remove(), 800);
}

/** The studio card ("A Mad Colfax production") that opens the game. Resolves when it has faded away; any key/click skips it. */
export function runStudio(): Promise<void> {
  const el = document.getElementById('studio');
  if (!el) return Promise.resolve();
  return new Promise((resolve) => {
    let over = false;
    const finish = () => {
      if (over) return;
      over = true;
      window.removeEventListener('keydown', finish);
      el.removeEventListener('pointerdown', finish);
      el.classList.add('done');
      setTimeout(() => el.remove(), 950);
      resolve(); // the loading screen is already underneath: its minimum time starts now
    };
    window.addEventListener('keydown', finish);
    el.addEventListener('pointerdown', finish);
    setTimeout(finish, STUDIO_MS);
  });
}
