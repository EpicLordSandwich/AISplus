import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

globalThis.self = globalThis;
await import('../themes.js');
await import('../fun-themes.js');
const BU = globalThis.BU;

const base = readFileSync(new URL('../base.css', import.meta.url), 'utf8');
const parts = readFileSync(new URL('../parts.css', import.meta.url), 'utf8');
const chromium = process.env.CHROMIUM || 'chromium';
const tmp = join(tmpdir(), 'bu-theme-audit-' + process.pid + '.html');

if (spawnSync(chromium, ['--version'], { encoding: 'utf8' }).error) {
  console.log('Chromium nie je dostupné – audit vzhľadu preskočený.');
  process.exit(0);
}

const DOM = `
<div id="header"><div class="left"><span>Slovenská technická univerzita</span></div><div class="right">
<div class="info"><div>Študent</div><div class="dvdr"></div><div>Test User</div></div>
<img class="bu-avatar" src="ais-logo.png" alt="avatar">
<div id="bu-ctl"><button class="bu-btn"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></svg></button></div></div></div>
<nav aria-label="breadcrumb"><ol class="breadcrumb"><li class="breadcrumb-item"><a href="/">Domov</a></li>
<li class="bu-links"><a class="bu-link" href="/auth/posta">Pošta <span class="bu-mail-badge">3</span></a></li></ol></nav>
<div class="mainpage">
<div id="bu-mail" class="bu-card"><div class="bu-mail-head"><a class="bu-mail-title" href="#">Pošta</a><span class="bu-mail-badge">5</span>
<span class="bu-mail-status">5 nových správ</span><button class="bu-mail-refresh">↻</button><button class="bu-mail-toggle">▾</button></div>
<ul class="bu-mail-list"><li class="bu-mail-unread"><span class="bu-mail-sender">Eva Vzorová</span><span class="bu-mail-subject">Dôležitá správa</span><span class="bu-mail-date">12. 3.</span></li></ul></div>
<div id="bu-todo" class="bu-card"><div class="bu-mail-head"><a class="bu-mail-title" href="#">To-Do</a></div><p class="bu-mail-msg">Odovzdať projekt.</p></div>
<div id="bu-schedule" class="bu-card"><div class="bu-mail-head"><a class="bu-mail-title" href="#">Rozvrh</a></div>
<div class="bu-sched-tabs"><button class="bu-sched-tab on">Dnes</button><button class="bu-sched-tab">Zajtra</button></div>
<div class="bu-sched-list"><div class="bu-sched-event bu-sched-pred"><span class="bu-sched-time">08:00</span><span class="bu-sched-type">Prednáška</span><span class="bu-sched-subject">Algoritmy</span></div></div></div>
<div class="bu-card"><div class="bu-card-head"><img class="bu-icon" src="icon16.png" alt=""><span>Rozvrh</span>
<span class="bu-card-actions"><button class="bu-card-min">−</button></span></div><ul><li><a href="#">Dnešný rozvrh</a></li></ul></div>
<fieldset><legend>Prihlásenie</legend><input type="text" value="text"><select><option>možnosť</option></select><input type="submit" value="Odoslať"></fieldset>
<table class="bu-tt-table"><thead><tr><th>Predmet</th></tr></thead><tbody><tr><td>Algoritmy</td></tr></tbody></table>
</div><div id="bu-palette"><input placeholder="Hľadať…"><ul><li>Paleta</li></ul></div><pre id="result" hidden></pre>`;

const AUDIT = `
(function(){
  const rgb = (c) => {
    const m = /rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+))?\\s*\\)/.exec(c || '');
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    const o = /oklab\\(\\s*([-\\d.]+)\\s+([-\\d.]+)\\s+([-\\d.]+)(?:\\s*\\/\\s*([\\d.]+))?\\s*\\)/.exec(c || '');
    if (!o) return null;
    const L = +o[1], A = +o[2], B = +o[3], al = o[4] === undefined ? 1 : +o[4];
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
    const m2 = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
    const s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
    const lin = [4.0767416621 * l - 3.3077115913 * m2 + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m2 - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m2 + 1.7076147010 * s];
    return lin.map((v) => { const x = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(x * 255))); }).concat([al]);
  };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const over = (fg, bg) => { const a = fg[3]; return [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a)); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = (el) => {
    let node = el, acc = null;
    while (node && node.nodeType === 1) {
      const c = rgb(getComputedStyle(node).backgroundColor);
      if (c && c[3] > 0) { acc = acc ? over(acc, c) : c; if (acc[3] >= 0.999) return acc; }
      node = node.parentElement;
    }
    return acc || [255, 255, 255, 1];
  };
  const SEL = ['li.bu-links a.bu-link', '#bu-mail .bu-mail-badge', '#bu-mail .bu-mail-sender',
    '#bu-mail .bu-mail-subject', '#bu-mail .bu-mail-refresh', '.bu-sched-tab.on', '.bu-sched-type',
    '.bu-sched-subject', '.bu-card li a', '.bu-card-actions .bu-card-min', 'fieldset legend',
    'input[type="text"]', 'input[type="submit"]', '.bu-tt-table th', '.bu-tt-table td', '#bu-palette li'];
  const rows = [];
  for (const sel of SEL) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    let node = el, gradient = false;
    while (node && node.nodeType === 1) { if (getComputedStyle(node).backgroundImage !== 'none') gradient = true; node = node.parentElement; }
    if (gradient) continue;
    const fg = rgb(cs.color), bg = bgOf(el);
    const con = fg ? ratio(over(fg, bg), bg) : null;
    const fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight) || 400;
    const need = (fs >= 24 || (fs >= 18.66 && fw >= 700)) ? 3 : 4.5;
    const hidden = cs.display === 'none' || cs.visibility === 'hidden' || r.width === 0 || r.height === 0;
    if (hidden || (con !== null && con < need)) rows.push([sel, hidden ? 'HIDDEN' : 'LOW', con ? con.toFixed(2) : '-', cs.color, cs.backgroundColor]);
  }
  const overflow = [document.documentElement.scrollWidth - document.documentElement.clientWidth,
    document.body.scrollWidth - document.body.clientWidth];
  const pre = document.getElementById('result');
  pre.textContent = JSON.stringify({ issues: rows, overflow: overflow });
  pre.hidden = false;
})();`;

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
let fails = 0, checked = 0;

for (const [id, t] of Object.entries(BU.THEMES)) {
  if (id === 'nostalgia') continue;
  const out = BU.compute({ theme: id, mode: t.mode || 'light' });
  const vars = Object.entries(out.vars).map(([k, v]) => k + ':' + v + ';').join('') + '--font:' + out.font + ';';
  const html = '<!doctype html><html lang="sk" data-bu-theme="' + id + '" data-bu-mode="' + out.mode + '" data-bu-font="1">'
    + '<head><meta charset="utf-8"><style>' + base + '</style><style>' + parts + '</style>'
    + '<style>:root{' + vars + '}</style><style>' + (t.css ? BU.sanitizeCss(t.css) : '') + '</style>'
    + '<style>body{margin:0;font-family:system-ui}#header{display:flex;justify-content:space-between;padding:8px 16px}'
    + '#header .left,#header .right{display:flex;align-items:center;gap:8px}.mainpage{padding:12px}img.bu-avatar{width:40px;height:40px}</style>'
    + '</head><body>' + DOM + '<script>' + AUDIT + '</script></body></html>';
  writeFileSync(tmp, html);
  const res = spawnSync(chromium, ['--headless', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=1200',
    '--dump-dom', 'file://' + tmp], { encoding: 'utf8', timeout: 20000, maxBuffer: 8 * 1024 * 1024 });
  if (res.error || !res.stdout) { console.error('Chromium zlyhal: ' + (res.error || res.stderr)); fails++; continue; }
  const m = /<pre id="result"[^>]*>([\s\S]*?)<\/pre>/.exec(res.stdout);
  if (!m) { console.error(id + ': audit sa nespustil'); fails++; continue; }
  const data = JSON.parse(decode(m[1]));
  checked++;
  for (const issue of data.issues) { console.log(id + ': ' + issue.join(' | ')); fails++; }
  if (data.overflow.some((v) => v > 2)) { console.log(id + ': horizontálny pretekanie ' + data.overflow.join('/')); fails++; }
}

unlinkSync(tmp);
console.log('Audit vzhľadu: ' + checked + ' tém, ' + fails + ' problémov.');
process.exitCode = fails ? 1 : 0;
