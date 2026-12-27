#!/usr/bin/env node
// 不開瀏覽器視窗就能截圖：agent 自己看成果用。先在另一個終端機 npm run dev，再執行
//   node scripts/shoot.mjs shots/day.png "home.jump(0, 600)"
//   node scripts/shoot.mjs shots/hug.png "home.jump(0, 1242); home.visit(home.life.by.mom); step(6)"
//   node scripts/shoot.mjs shots/phone.png "home.setMode('plan')" 375 812
//   node scripts/shoot.mjs shots/all.png "await (await import('/scripts/contact-sheet.js')).everything()"
// 第二個參數在頁面裡執行，可以 await；step(秒) 把時間往前推，中間不畫，所以沒有顯示卡也只要幾秒。
// 頁面有錯誤會印出來，並以結束碼 1 結束。需要電腦上有 Chrome 或 Chromium，找不到時用環境變數 CHROME 指定。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [out, code = '', w = 1280, h = 800] = process.argv.slice(2), url = process.env.SHOOT_URL ?? 'http://localhost:5188/';
if (!out) { console.error('用法：node scripts/shoot.mjs 檔名.png "頁面裡要執行的程式" [寬 高]'); process.exit(1); }
const works = (c) => (path.isAbsolute(c) ? existsSync(c) : spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
const chrome = [process.env.CHROME, 'google-chrome', 'chromium', 'chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean).find(works);
if (!chrome) { console.error('✗ 找不到 Chrome 或 Chromium。裝一個，或用 CHROME=路徑 指定；不然就在瀏覽器的主控台自己執行'); process.exit(1); }
if (!(await fetch(url).then((r) => r.ok, () => false))) { console.error(`✗ 連不到 ${url}。先執行 npm run dev；連接埠不同時用 SHOOT_URL=網址 指定`); process.exit(1); }

const dir = mkdtempSync(path.join(tmpdir(), 'shoot-')), errors = [], wait = new Map(); let id = 0, buf = '';
const tab = spawn(chrome, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--remote-debugging-pipe', `--user-data-dir=${dir}`, `--window-size=${w},${h}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
const hear = (m) => {
  if (m.id) { const [ok, no] = wait.get(m.id) ?? []; wait.delete(m.id); m.error ? no?.(new Error(m.error.message)) : ok?.(m.result); }
  else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 1500));
};
tab.stdio[4].on('data', (d) => { buf += d; for (let i; (i = buf.indexOf('\0')) >= 0; buf = buf.slice(i + 1)) hear(JSON.parse(buf.slice(0, i))); });
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, [ok, no]); tab.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`); });
const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }), S = (m, p) => send(m, p, sessionId);
  const run = async (expression) => { const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await S('Runtime.enable'); await S('Page.enable'); await S('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: +w < 600 }); await S('Page.navigate', { url });
  let ready = false; for (let i = 0; i < 100 && !ready; i++) { ready = await run('!!window.home').catch(() => false); if (!ready) await pause(200); } if (!ready) throw new Error('等了 20 秒，頁面還沒有準備好');
  // 停掉畫面自己的迴圈，時間全部由 step 推：軟體繪圖再慢，每次拍到的都是同一刻。先暫停時鐘，跳到幾點就停在幾點
  const said = await run(`(async () => { const H = window.home; H.renderer.setAnimationLoop(null); H.setPlay(false); let t = performance.now() + 1e4; const step = (s, show = false) => { for (let k = 0; k < s * 20; k++) H.step((t += 50), show); };
    step(0.2); const v = await (async () => { ${code}\n })(); if (!document.querySelector('#contact')) { step(1.2); H.step((t += 50)); } await document.fonts.ready; await new Promise((r) => setTimeout(r, 300)); return v === undefined ? null : JSON.stringify(v); })()`); if (said) console.log(said);
  mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); writeFileSync(out, Buffer.from((await S('Page.captureScreenshot', { format: 'png' })).data, 'base64')); console.log(`✓ ${out}`);
} catch (e) { errors.push(e.message); }
await new Promise((r) => { tab.once('exit', r); tab.kill('SIGKILL'); }); try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* 暫存檔清不掉沒有關係 */ }
if (errors.length) { console.error([...new Set(errors)].map((e) => `✗ ${e}`).join('\n')); process.exit(1); }
