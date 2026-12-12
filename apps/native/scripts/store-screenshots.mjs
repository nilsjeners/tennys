// App Store screenshots from Expo web via headless Chrome (CDP).
// 440x956 CSS px at 3x = 1320x2868 (6.9" iPhone). Needs `pnpm web` running and
// Google Chrome. Point the app at the backend whose data may be public (prod
// with only the demo account), never dev. See docs/app-store-connect.md.
// usage: STORE_PW=... node scripts/store-screenshots.mjs <outDir> <email>
//   optional SHOTS='[["name","/route"],...]'
import { spawn } from 'node:child_process';
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';

const [outDir, email] = process.argv.slice(2);
const pw = process.env.STORE_PW;
const BASE = 'http://localhost:8081';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(outDir, { recursive: true });

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${outDir}/.profile`, '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' });
await sleep(2500);
const [tab] = (await (await fetch('http://127.0.0.1:9333/json')).json()).filter((t) => t.type === 'page');
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const go = async (path, wait = 5000) => { await cdp('Page.navigate', { url: BASE + path }); await sleep(wait); };

await cdp('Emulation.setDeviceMetricsOverride', { width: 440, height: 956, deviceScaleFactor: 3, mobile: true });
await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' });

// login through the real form
await go('/login', 7000);
await js(`document.querySelector('input[type=email]').focus()`);
await cdp('Input.insertText', { text: email });
await js(`document.querySelector('input[type=password]').focus()`);
await cdp('Input.insertText', { text: pw });
await js(`[...document.querySelectorAll('div')].filter(d => d.textContent.trim() === 'Anmelden').pop().click()`);
await sleep(6000);
console.log('after login:', await js('location.pathname'));

const shots = JSON.parse(process.env.SHOTS ?? '[["1-spiele","/"],["2-rangliste","/rangliste"],["3-profil","/profil"],["4-freunde","/freunde"]]');
for (const [name, path] of shots) {
  await go(path, 7000);
  const { result } = await cdp('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${outDir}/${name}.png`, Buffer.from(result.data, 'base64'));
  console.log('shot', name, await js('location.pathname'));
}
ws.close();
chrome.kill();
