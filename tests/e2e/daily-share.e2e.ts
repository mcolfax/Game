// The Daily Moon leaderboard and seed sharing in the real build, against a stand-in for the leaderboard server
// (docs/leaderboard.sql). Opened with ?board=remote so the build uses the server board as the desktop app does; the
// server's four functions are answered here, so nothing reaches the real one.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { serve, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-daily'); }, 120_000);
afterAll(async () => { await s?.close(); });

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Score { name: string; won: boolean; night: number; hour: number; paid: number; bestTally: number; attempts: number }
const utcToday = () => new Date().toISOString().slice(0, 10);
/** This week's Monday (UTC), as the Endless Week keys it. */
const utcMonday = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
interface WeekScore { name: string; bestTally: number; night: number; attempts: number }

/** The server board, in memory: the same rules as docs/leaderboard.sql. */
function fakeServer() {
  const names = new Map<string, string>();
  const scores = new Map<string, Map<string, Score>>(); // day -> player -> best
  const calls: { fn: string; args: any }[] = [];
  const weeks = new Map<string, Map<string, WeekScore>>(); // week -> player -> best (docs/leaderboard-weekly.sql)
  const wbetter = (a: WeekScore, b: WeekScore) => (a.bestTally !== b.bestTally ? a.bestTally > b.bestTally : a.night > b.night);
  let offline = false;
  const rounds = (r: Score) => (r.won ? 24 : (r.night - 1) * 3 + r.hour);
  const key = (r: Score) => [rounds(r), r.paid, r.bestTally];
  const better = (a: Score, b: Score) => { const x = key(a), y = key(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
  const fns: Record<string, (a: any) => [number, unknown]> = {
    daily_clock: () => [200, { now_ms: Date.now(), today: utcToday() }],
    daily_submit: (a) => {
      const today = utcToday();
      const y = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
      if (a.p_day !== today && a.p_day !== y) return [200, { ok: false, reason: 'day_closed' }];
      names.set(a.p_player, a.p_name);
      const day = scores.get(a.p_day) ?? new Map();
      scores.set(a.p_day, day);
      const next: Score = { name: a.p_name, won: a.p_won, night: a.p_night, hour: a.p_hour, paid: a.p_paid, bestTally: a.p_best_tally, attempts: a.p_attempts };
      const prev = day.get(a.p_player);
      if (!prev || better(next, prev)) day.set(a.p_player, next);
      else prev.attempts = Math.max(prev.attempts, next.attempts);
      return [200, { ok: true }];
    },
    weekly_submit: (a) => {
      if (a.p_week !== utcMonday()) return [200, { ok: false, reason: 'week_closed' }];
      names.set(a.p_player, a.p_name);
      const w = weeks.get(a.p_week) ?? new Map();
      weeks.set(a.p_week, w);
      const next: WeekScore = { name: a.p_name, bestTally: a.p_best_tally, night: a.p_night, attempts: a.p_attempts };
      const prev = w.get(a.p_player);
      if (!prev || wbetter(next, prev)) w.set(a.p_player, { ...next, attempts: Math.max(next.attempts, prev?.attempts ?? 0) });
      else prev.attempts = Math.max(prev.attempts, next.attempts);
      return [200, { ok: true }];
    },
    weekly_board: (a) => {
      const all = [...(weeks.get(a.p_week) ?? new Map()).entries()].map(([player, r]) => ({ player, ...r, name: names.get(player) ?? r.name }));
      all.sort((x, y) => (wbetter(x, y) ? -1 : wbetter(y, x) ? 1 : 0));
      const rows = all.map((r, i) => ({ ...r, rank: i + 1, you: r.player === a.p_player })).filter((r, i) => i < a.p_limit || r.you).map(({ player: _p, ...r }) => r);
      return [200, { week: a.p_week, total: all.length, rows }];
    },
    daily_rename: (a) => { if (names.has(a.p_player)) names.set(a.p_player, a.p_name); return [200, { ok: true }]; },
    daily_board: (a) => {
      const day = [...(scores.get(a.p_day) ?? new Map()).entries()].map(([player, r]) => ({ player, ...r, name: names.get(player) ?? r.name }));
      day.sort((x, y) => (better(x, y) ? -1 : better(y, x) ? 1 : 0));
      const rows = day.map((r, i) => ({ ...r, rank: i + 1, you: r.player === a.p_player })).filter((r, i) => i < a.p_limit || r.you).map(({ player: _p, ...r }) => r);
      return [200, { day: a.p_day, now_ms: Date.now(), total: day.length, rows }];
    },
  };
  return {
    calls, names, scores, weeks,
    seedWeek(week: string, player: string, r: WeekScore) { names.set(player, r.name); weeks.set(week, weeks.get(week) ?? new Map()); weeks.get(week)!.set(player, r); },
    /** While offline every call fails, as with no network. */
    setOffline(on: boolean) { offline = on; },
    seed(day: string, player: string, r: Score) { names.set(player, r.name); scores.set(day, scores.get(day) ?? new Map()); scores.get(day)!.set(player, r); },
    async attach(ctx: BrowserContext) {
      await ctx.route('https://nkcsamdyftkpkyatovbr.supabase.co/rest/v1/rpc/*', async (route) => {
        const req = route.request();
        const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'apikey, content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        const fn = new URL(req.url()).pathname.split('/').pop()!;
        const args = req.postDataJSON() ?? {};
        calls.push({ fn, args });
        if (offline) return route.abort('internetdisconnected');
        const [status, body] = fns[fn]?.(args) ?? [404, { message: 'no such function' }];
        await route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
      });
    },
  };
}

async function open(server: ReturnType<typeof fakeServer>): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: s.url });
  await server.attach(ctx);
  const page = await ctx.newPage();
  await page.addInitScript(`localStorage.setItem('dttm.settings', ${JSON.stringify(JSON.stringify({ music: false, muted: true }))});`);
  await page.goto(`${s.url}/?e2e&board=remote`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.addStyleTag({ content: '#coach-root { display: none !important; }' });
  return page;
}

describe('Daily Moon leaderboard', () => {
  it('posts a Daily result, retries one that failed, ranks it, and renames the player', async () => {
    const server = fakeServer();
    const today = utcToday();
    server.seed(today, 'p-winner', { name: 'Gilded Heron', won: true, night: 8, hour: 2, paid: 90_000, bestTally: 40_000, attempts: 1 });
    server.seed(today, 'p-early', { name: 'Sleepy Toad', won: false, night: 1, hour: 1, paid: 300, bestTally: 120, attempts: 4 });
    const page = await open(server);

    // The menu names today's (UTC) Daily; the server's clock was asked for.
    const note = await page.locator('[data-act="daily"] small').innerText();
    expect(note).toBe(new Date(`${today}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }));
    await expect.poll(() => server.calls.some((c) => c.fn === 'daily_clock')).toBe(true);
    expect(await page.evaluate(() => (window as any).__dttm.dailyKey())).toBe(today);

    // Play the Daily offline and lose on Night 2's Midnight: the result cannot be sent.
    server.setOffline(true);
    await page.click('[data-act="daily"]');
    await page.waitForSelector('.handbar');
    const run = await page.evaluate(() => { const r = (window as any).__dttm.S.run; return { seed: r.seedText, satchel: r.satchelId, debt: r.debt, daily: r.daily }; });
    expect(run).toEqual({ seed: `DAILY-${today}`, satchel: 'plain', debt: 1, daily: today });
    await page.evaluate(() => {
      const d = (window as any).__dttm;
      Object.assign(d.S.run, { night: 2, hour: 1, phase: 'gameover', gameOverReason: 'e2e' });
      d.render();
    });
    await page.waitForSelector('.screen.end');
    await expect.poll(() => server.calls.filter((c) => c.fn === 'daily_submit').length).toBeGreaterThanOrEqual(1);
    expect(server.scores.get(today)?.size).toBe(2); // not on the board yet
    expect(await page.evaluate(() => (window as any).__dttm.S.profile.daily[(window as any).__dttm.dailyKey()]?.night)).toBe(2); // kept on the device

    // Back online: the end screen's Leaderboard button sends what was waiting, then shows the board with this player second.
    server.setOffline(false);
    const tried = server.calls.filter((c) => c.fn === 'daily_submit').length;
    await page.click('.daily-end [data-act="daily-board"]');
    await page.waitForSelector('.records-screen [data-act="rec-tab"][data-id="leaderboard"].on');
    await page.waitForSelector('table.lb-table tbody tr:nth-child(3)');
    const sent = server.calls.filter((c) => c.fn === 'daily_submit');
    expect(sent).toHaveLength(tried + 1);
    expect(sent.at(-1)!.args).toMatchObject({ p_day: today, p_won: false, p_night: 2, p_hour: 1, p_attempts: 1 });
    const rows = await page.locator('table.lb-table tbody tr').allInnerTexts();
    expect(rows[0]).toContain('Gilded Heron');
    expect(rows[1]).toContain('(you)');
    expect(rows[1]).toContain('Night 2');
    expect(rows[2]).toContain('Sleepy Toad');
    expect(await page.locator('.board-head').innerText()).toContain('3 players');
    const myName = sent.at(-1)!.args.p_name as string;
    expect(rows[1]).toContain(myName);

    // Change the name shown on the board.
    await page.click('[data-act="board-name"]');
    await page.fill('#boardName', '  Night   Owl ');
    await page.keyboard.press('Enter');
    await expect.poll(() => server.calls.find((c) => c.fn === 'daily_rename')?.args.p_name).toBe('Night Owl');
    await expect.poll(() => page.locator('table.lb-table tr.you').innerText()).toContain('Night Owl');
    expect(await page.locator('.board-me').innerText()).toContain('Night Owl');

    // Yesterday's board is one click away.
    await page.click('[data-act="board-day"][data-day="prev"]');
    await page.waitForSelector('text=No one finished this Daily Moon.');

    // The result is not sent again once the server has it (a new launch sends only what changed).
    const before = server.calls.filter((c) => c.fn === 'daily_submit').length;
    await page.click('[data-act="board-day"][data-day="today"]');
    await page.waitForSelector('table.lb-table tr.you');
    expect(server.calls.filter((c) => c.fn === 'daily_submit').length).toBe(before);
    await page.context().close();
  });

  it('posts an abandoned Daily at once, as a loss', async () => {
    const server = fakeServer();
    const today = utcToday();
    const page = await open(server);
    await page.click('[data-act="daily"]');
    await page.waitForSelector('.handbar');
    await page.evaluate(() => { const d = (window as any).__dttm; Object.assign(d.S.run, { night: 1, hour: 1 }); d.render(); });
    await page.click('[data-act="pause"]');
    await page.click('.sheet [data-act="menu"]');
    await page.click('[data-act="setup"]');
    await page.click('[data-act="abandon-confirm"]');
    await expect.poll(() => server.calls.filter((c) => c.fn === 'daily_submit').length).toBe(1);
    expect(server.calls.find((c) => c.fn === 'daily_submit')!.args).toMatchObject({ p_day: today, p_won: false, p_night: 1, p_hour: 1, p_attempts: 1 });
    expect(server.calls.some((c) => c.fn === 'daily_board')).toBe(false); // sent without opening Records
    await page.context().close();
  });

  it('can stop posting results', async () => {
    const server = fakeServer();
    const page = await open(server);
    await page.click('[data-act="records"]');
    await page.click('[data-act="rec-tab"][data-id="leaderboard"]');
    await page.click('[data-act="board-post"][data-on="0"]');
    expect(await page.locator('.board-me').innerText()).toContain('not posted');
    // The choice is kept: after a relaunch, a finished Daily sends nothing.
    await page.goto(`${s.url}/?e2e&board=remote`);
    await page.keyboard.press('Space');
    await page.waitForSelector('[data-act="daily"]', { timeout: 60_000 });
    await page.click('[data-act="daily"]');
    await page.waitForSelector('.handbar');
    await page.evaluate(() => { const d = (window as any).__dttm; Object.assign(d.S.run, { phase: 'gameover', gameOverReason: 'e2e' }); d.render(); });
    await page.waitForSelector('.screen.end');
    await page.waitForTimeout(300);
    expect(server.calls.filter((c) => c.fn === 'daily_submit')).toHaveLength(0);
    await page.context().close();
  });
});

describe('Endless Week leaderboard', () => {
  it('plays the week\'s seed past Night 8 and posts the biggest Tally, ranked by it', async () => {
    const server = fakeServer();
    const week = utcMonday();
    server.seedWeek(week, 'p-big', { name: 'Velvet Carp', bestTally: 9_000_000, night: 14, attempts: 6 });
    server.seedWeek(week, 'p-small', { name: 'Paper Hare', bestTally: 20_000, night: 8, attempts: 1 });
    const page = await open(server);
    expect(await page.locator('[data-act="weekly"] small').innerText()).toMatch(/^\d+ days? left$/);

    // The week's run: the same deal as the Daily (Plain Satchel, Debt 1), on the week's own seed.
    await page.click('[data-act="weekly"]');
    await page.waitForSelector('.handbar');
    const run = await page.evaluate(() => { const r = (window as any).__dttm.S.run; return { seed: r.seedText, satchel: r.satchelId, debt: r.debt, weekly: r.weekly }; });
    expect(run).toEqual({ seed: `WEEKLY-${week}`, satchel: 'plain', debt: 1, weekly: week });

    // Win the eight nights: the win screen sends Endless first (no Reckoning), and posts the Tally so far.
    await page.evaluate(() => { const d = (window as any).__dttm; Object.assign(d.S.run, { night: 8, hour: 2, phase: 'victory' }); d.S.run.stats.bestTally = 150_000; d.render(); });
    await page.waitForSelector('.weekly-end');
    expect(await page.$('[data-act="reckoning"]')).toBeNull();
    await expect.poll(() => server.calls.filter((c) => c.fn === 'weekly_submit').at(-1)?.args.p_best_tally).toBe(150_000);

    // Keep weaving, make a bigger Tally, and fall on Night 11: the bigger one goes up, still as one try.
    await page.click('[data-act="endless"]');
    await page.evaluate(() => { const d = (window as any).__dttm; Object.assign(d.S.run, { night: 11, hour: 1, phase: 'gameover', gameOverReason: 'e2e' }); d.S.run.stats.bestTally = 2_500_000; d.render(); });
    await page.waitForSelector('.weekly-end');
    await expect.poll(() => server.calls.filter((c) => c.fn === 'weekly_submit').at(-1)?.args).toMatchObject({ p_week: week, p_best_tally: 2_500_000, p_night: 11, p_attempts: 1 });
    expect(await page.locator('.weekly-end').innerText()).toContain('2,500,000');

    // Its board, from the end screen: this player second, between the two others.
    await page.click('.weekly-end [data-act="weekly-board"]');
    await page.waitForSelector('.board-kind [data-kind="weekly"].on');
    await page.waitForSelector('table.lb-table tbody tr:nth-child(3)');
    const rows = await page.locator('table.lb-table tbody tr').allInnerTexts();
    expect(rows[0]).toContain('Velvet Carp');
    expect(rows[1]).toContain('(you)');
    expect(rows[1]).toContain('2,500,000');
    expect(rows[1]).toContain('Endless · N11');
    expect(rows[2]).toContain('Paper Hare');
    expect(await page.locator('.board-head').innerText()).toContain('3 players');

    // The Daily board is one click away, and the week's seed can't be typed into New Run.
    await page.click('.board-kind [data-kind="daily"]');
    await page.waitForSelector('.board-kind [data-kind="daily"].on');
    await page.evaluate((w) => { const d = (window as any).__dttm; d.S.ui.seedInput = `WEEKLY-${w}`; d.S.screen = 'setup'; d.render(); }, week);
    await page.click('[data-act="start"]');
    expect(await page.evaluate(() => (window as any).__dttm.S.screen)).toBe('setup');
  });
});

describe('seed sharing', () => {
  it('copies a run\'s code and plays the same run from it', async () => {
    const page = await open(fakeServer());
    await page.click('[data-act="setup"]');
    await page.fill('#seedInput', 'k7p2qxm');
    expect(await page.locator('#seedHint').innerText()).toContain('A bare seed');
    await page.click('[data-act="start"]');
    await page.waitForSelector('.handbar');
    const first = await page.evaluate(() => { const r = (window as any).__dttm.S.run; return { seed: r.seedText, hand: r.hand.map((t: any) => `${t.suit}${t.rank}`), boss: r.bossId }; });
    expect(first.seed).toBe('K7P2QXM');

    // Pause › Copy seed code.
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.ui.modal = 'pause'; d.render(); });
    await page.waitForSelector('.sheet.pause [data-act="copy-seed"]');
    await page.click('.sheet.pause [data-act="copy-seed"]');
    const code = await page.evaluate(() => navigator.clipboard.readText());
    expect(code).toMatch(/^K7P2QXM-[A-Z2-9]{6,}$/);
    expect(code).toBe(await page.evaluate(() => { const d = (window as any).__dttm; return d.share.runShareCode(d.S.run); }));

    // A friend pastes it into New Run.
    await page.click('.sheet.pause [data-act="menu"]');
    await page.click('[data-act="setup"]');
    if (await page.$('[data-act="abandon-confirm"]')) await page.click('[data-act="abandon-confirm"]');
    await page.waitForSelector('#seedInput');
    await page.fill('#seedInput', code.toLowerCase());
    expect(await page.locator('#seedHint').innerText()).toContain('exactly the same run');
    await page.click('[data-act="start"]');
    await page.waitForSelector('.handbar');
    const again = await page.evaluate(() => { const r = (window as any).__dttm.S.run; return { seed: r.seedText, hand: r.hand.map((t: any) => `${t.suit}${t.rank}`), boss: r.bossId }; });
    expect(again).toEqual(first);
    await page.context().close();
  });

  it('says when a code needs something this player has not unlocked, and keeps Daily seeds for the Daily', async () => {
    const page = await open(fakeServer());
    await page.click('[data-act="setup"]');
    const code = await page.evaluate(() => (window as any).__dttm.share.encodeShare({ seed: 'QX7P2KM', satchelId: 'tide', debt: 5, locked: [] }));
    await page.fill('#seedInput', code);
    const hint = await page.locator('#seedHint').innerText();
    expect(hint).toContain('Tide Satchel');
    expect(hint).toContain('Debt 5');
    expect(hint).toContain('not unlocked');

    const today = await page.evaluate(() => (window as any).__dttm.dailyKey());
    await page.fill('#seedInput', `DAILY-${today}`);
    expect(await page.locator('#seedHint').innerText()).toContain('Daily Moon seed');
    await page.click('[data-act="start"]');
    await page.waitForTimeout(200);
    expect(await page.$('.handbar')).toBeNull();
    await page.context().close();
  });
});
