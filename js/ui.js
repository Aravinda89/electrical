/* Formatting, theme colours, charts, oscilloscope and the control panel every simulation uses. */
(function () {
'use strict';
const EE = window.EE;
const $ = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in attrs) { const v = attrs[k]; if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k.startsWith('aria-') && typeof v === 'boolean') e.setAttribute(k, String(v)); else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); }
  for (const k of kids.flat()) if (k !== null && k !== undefined) e.append(k);
  return e;
};
/* ---- numbers ---- */
const PFX = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
const NOPFX = { '%': 1, '°': 1, 'rpm': 1, 'dB': 1, '': 1, 'pu': 1, 'bits': 1, 'turns': 1 };
function fix(v, d = 3) { // d significant figures, no trailing zeros, no exponent
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '–';
  const a = Math.abs(v); if (a < 1e-15) return '0';
  const s = a >= 10 ** d ? Math.round(v).toLocaleString('en-US') : String(+v.toPrecision(d));
  return (s.includes('e') ? (+s).toFixed(12).replace(/0+$/, '') : s).replace('-', '−');
}
function eng(v, u = '', d = 3) {
  const gap = u === '°' || u === '%' ? '' : u ? '\u202f' : '';
  if (!Number.isFinite(v) || NOPFX[u]) return fix(Math.abs(v) < 1e-9 ? 0 : v, d) + gap + u;
  const a = Math.abs(v); if (a < 1e-13) return '0\u202f' + u;
  const p = PFX.find(q => a >= q[0] * 0.9995) || PFX[PFX.length - 1];
  return fix(v / p[0], d) + '\u202f' + p[1] + u;
}
/* ---- theme ---- */
const C = {}, NAMES = ['ink', 'muted', 'line', 'panel', 'V', 'I', 'T', 'P', 'band', 'bg', 'lamp'], themeSubs = new Set();
function readTheme() {
  const s = $('span', { hidden: true }); document.body.append(s);
  for (const k of NAMES) { s.style.color = `var(--${k})`; C[k] = getComputedStyle(s).color; }
  s.remove(); for (const f of themeSubs) f();
}
const rgb = c => c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')})`; };
const alpha = (c, a) => `rgba(${rgb(c).join(',')},${a})`;
new MutationObserver(readTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', readTheme);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FONT = '"Barlow", system-ui, sans-serif';

/* ---- canvas that follows its box ---- */
class Canvas {
  constructor(host, { ratio = 0.5, min = 220, max = 460, minw = 0, aria = '' } = {}) {
    this.el = $('canvas', { role: 'img', 'aria-label': aria }); host.append(this.el);
    Object.assign(this, { ratio, min, max, minw }); this.ctx = this.el.getContext('2d'); this.w = 0;
    this.ro = new ResizeObserver(() => requestAnimationFrame(() => { if (this.fit() && this.onsize) this.onsize(); })); this.ro.observe(host); this.host = host;
  }
  fit() {
    const box = Math.floor(this.host.clientWidth - parseFloat(getComputedStyle(this.host).paddingLeft) * 2), w = box > 0 ? Math.max(box, this.minw || 0) : 0, d = Math.min(3, devicePixelRatio || 1);
    if (w <= 0 || (w === this.w && d === this.d)) return false;
    this.w = w; this.d = d; this.h = Math.round(Math.max(this.min, Math.min(this.max, w * this.ratio)));
    this.el.width = w * d; this.el.height = this.h * d; this.el.style.width = w + 'px'; this.el.style.height = this.h + 'px'; this.host.style.overflowX = w > box ? 'auto' : '';
    return true;
  }
  clear() { if (!this.w) this.fit(); const c = this.ctx; c.setTransform(this.d || 1, 0, 0, this.d || 1, 0, 0); c.clearRect(0, 0, this.w, this.h); c.lineJoin = c.lineCap = 'round'; return c; }
  pos(ev) { const r = this.el.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
  text(s, x, y, { c = C.ink, a = 'left', b = 'middle', z = 14, w = 500, halo = false } = {}) { const q = this.ctx; q.font = `${w} ${z}px ${FONT}`; q.textAlign = a; q.textBaseline = b; if (halo) { q.strokeStyle = C.panel; q.lineWidth = 5; q.strokeText(s, x, y); } q.fillStyle = c; q.fillText(s, x, y); }
  arrow(x1, y1, x2, y2, c, w = 2.5) {
    const q = this.ctx, a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), h = Math.min(11, L * 0.5); if (L < 1) return;
    q.strokeStyle = q.fillStyle = c; q.lineWidth = w; q.beginPath(); q.moveTo(x1, y1); q.lineTo(x2 - Math.cos(a) * h * 0.8, y2 - Math.sin(a) * h * 0.8); q.stroke();
    q.beginPath(); q.moveTo(x2, y2); q.lineTo(x2 - h * Math.cos(a - 0.42), y2 - h * Math.sin(a - 0.42)); q.lineTo(x2 - h * Math.cos(a + 0.42), y2 - h * Math.sin(a + 0.42)); q.fill();
  }
  dot(x, y, r, c) { const q = this.ctx; q.fillStyle = c; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); }
}

/* ---- charts: one y axis each, hover reads the values ---- */
function ticks(a, b, n) {
  const r = (b - a) / n, p = 10 ** Math.floor(Math.log10(r)), m = r / p, s = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p, o = [];
  for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-6; v += s) o.push(Math.abs(v) < s * 1e-6 ? 0 : v); return o;
}
class Chart {
  constructor(host, o) {
    this.o = o; this.legend = $('div', { class: 'legend' });
    this.fig = $('figure', { class: 'chart' }, $('figcaption', {}, $('span', { class: 'ct' }, o.title || ''), this.legend)); host.append(this.fig);
    this.cv = new Canvas(this.fig, { ratio: o.ratio || 0.34, min: o.min || 150, max: o.max || 260, aria: o.title });
    this.cv.onsize = () => this.render();
    const mv = e => { this.hx = this.cv.pos(e)[0]; this.render(); };
    this.cv.el.addEventListener('pointermove', mv); this.cv.el.addEventListener('pointerdown', mv);
    this.cv.el.addEventListener('pointerleave', () => { this.hx = null; this.render(); });
    themeSubs.add(this.sub = () => this.render());
  }
  draw(s) { this.s = s; this.render(); }
  val(s, x, x0, x1) {
    if (s.f) return s.f(x);
    if (s.y) { const i = Math.round((x - x0) / (x1 - x0) * (s.y.length - 1)); return s.y[i]; }
    const p = s.p; if (!p.length || x < p[0][0] || x > p[p.length - 1][0]) return NaN;
    let a = 0, b = p.length - 1; while (b - a > 1) { const m = (a + b) >> 1; p[m][0] <= x ? a = m : b = m; }
    const d = p[b][0] - p[a][0]; return d ? p[a][1] + (p[b][1] - p[a][1]) * (x - p[a][0]) / d : p[a][1];
  }
  render() {
    const s = this.s, o = this.o, cv = this.cv; if (!s || !cv.fit() && !cv.w) return;
    const key = s.series.map(q => q.n + q.c).join(); // legend only changes when the series do
    if (key !== this.lk) { this.lk = key; this.legend.replaceChildren(...s.series.filter(q => q.n).map(q => $('span', {}, $('i', { style: `background:var(--${q.c});${q.dash ? 'height:0;border-top:3px dotted var(--' + q.c + ');background:none' : ''}` }), q.n))); }
    const q = cv.clear(), [x0, x1] = s.x || o.x, [y0, y1] = s.y || o.y, lg = o.logx, fy = o.fy || (v => eng(v, o.uy || '')), fx = o.fx || (v => eng(v, o.ux || ''));
    const T = 10, B = o.xl ? 42 : 24, H = cv.h - T - B; let ty, ny = 6; do ty = ticks(y0, y1, --ny); while (ny > 1 && (ty.length - 1) * 23 > H);
    q.font = `500 13px ${FONT}`; const L = Math.max(...ty.map(v => q.measureText(fy(v)).width)) + 12, R = 12, W = cv.w - L - R;
    const l0 = Math.log10(x0), l1 = Math.log10(x1), X = v => L + W * (lg ? (Math.log10(v) - l0) / (l1 - l0) : (v - x0) / (x1 - x0)), Y = v => T + H * (1 - (v - y0) / (y1 - y0));
    const U = px => { const t = (px - L) / W; return lg ? 10 ** (l0 + t * (l1 - l0)) : x0 + t * (x1 - x0); };
    Object.assign(this, { X, Y, U });
    q.lineWidth = 1; q.strokeStyle = C.line;
    for (const v of ty) { const y = Math.round(Y(v)) + 0.5; q.beginPath(); q.moveTo(L, y); q.lineTo(L + W, y); q.stroke(); cv.text(fy(v), L - 7, y, { a: 'right', z: 13, c: C.muted }); }
    let tx = []; if (lg) for (let d = Math.ceil(l0 - 1e-9); d <= l1 + 1e-9; d++) tx.push(10 ** d); else if (o.tx) tx = o.tx; else { let nx = 8; do tx = ticks(x0, x1, --nx); while (nx > 1 && tx.length * (Math.max(...tx.map(v => q.measureText(fx(v)).width)) + 14) > W + 14); }
    for (const v of tx) { const x = X(v), s = fx(v), hw = q.measureText(s).width / 2; if (lg) { q.beginPath(); q.moveTo(x, T); q.lineTo(x, T + H); q.stroke(); } cv.text(s, Math.max(hw, Math.min(cv.w - hw, x)), T + H + 13, { a: 'center', z: 13, c: C.muted }); }
    if (o.xl) cv.text(o.xl, L + W / 2, cv.h - 9, { a: 'center', z: 13, c: C.muted });
    if (y0 < 0 && y1 > 0) { q.strokeStyle = C.muted; q.beginPath(); q.moveTo(L, Y(0)); q.lineTo(L + W, Y(0)); q.stroke(); }
    q.save(); q.beginPath(); q.rect(L, T - 3, W, H + 6); q.clip();
    for (const a of s.areas || []) { q.fillStyle = alpha(C[a.c], 0.22); q.beginPath(); a.p.forEach((p, i) => i ? q.lineTo(X(p[0]), Y(p[1])) : q.moveTo(X(p[0]), Y(p[1]))); q.fill(); }
    for (const b of s.bars || []) { const g = C[b.c], zero = Y(Math.max(y0, 0)); q.fillStyle = b.dim ? alpha(g, 0.35) : g; const l = X(b.x - b.w / 2) + 1, r = X(b.x + b.w / 2) - 1; q.fillRect(l, Math.min(zero, Y(b.y)), Math.max(1, r - l), Math.abs(Y(b.y) - zero)); }
    for (const r of s.series) {
      q.strokeStyle = C[r.c]; q.lineWidth = r.w || 2; q.setLineDash(r.dash ? [2, 5] : []); q.beginPath(); let pen = false;
      const go = (x, y) => { if (!Number.isFinite(y)) { pen = false; return; } const yy = Math.max(-1e4, Math.min(1e4, Y(y))); pen ? q.lineTo(X(x), yy) : q.moveTo(X(x), yy); pen = true; };
      if (r.f) for (let i = 0; i <= W; i += 1.5) { const x = U(L + i); go(x, r.f(x)); }
      else if (r.y) for (let i = 0, n = r.y.length; i < n; i++) go(x0 + (x1 - x0) * i / (n - 1), r.y[i]);
      else for (const p of r.p) go(p[0], p[1]);
      q.stroke(); q.setLineDash([]);
    }
    q.restore();
    const vl = (s.vl || []).filter(v => v.x >= x0 && v.x <= x1);
    for (const v of vl) { const x = X(v.x); q.strokeStyle = C[v.c || 'ink']; q.lineWidth = 1.5; q.setLineDash([5, 4]); q.beginPath(); q.moveTo(x, T); q.lineTo(x, T + H); q.stroke(); q.setLineDash([]); }
    for (const v of vl) { const x = X(v.x); if (v.n) { const r = v.left || x > L + W * 0.7; cv.text(v.n, x + (r ? -6 : 6), T + 9 + (v.dy || 0), { a: r ? 'right' : 'left', z: 13, halo: 1 }); } }
    for (const v of s.hl || []) if (v.y >= y0 && v.y <= y1) { const y = Y(v.y); q.strokeStyle = C[v.c || 'ink']; q.lineWidth = 1.5; q.setLineDash([5, 4]); q.beginPath(); q.moveTo(L, y); q.lineTo(L + W, y); q.stroke(); q.setLineDash([]); if (v.n) cv.text(v.n, L + W - 4, y - 9, { a: 'right', z: 13, halo: 1 }); }
    for (const p of s.pts || []) { const x = X(p.x), y = Y(p.y); if (!Number.isFinite(y)) continue; cv.dot(x, y, (p.r || 5) + 2, C.panel); cv.dot(x, y, p.r || 5, C[p.c]); if (p.n) { const r = x > L + W * 0.6; cv.text(p.n, x + (r ? -11 : 11), y < T + 16 ? y + 14 : y - 10, { a: r ? 'right' : 'left', z: 14, w: 600, halo: 1 }); } }
    if (this.hx !== null && this.hx !== undefined && this.hx >= L && this.hx <= L + W) {
      const x = U(this.hx), rows = s.series.filter(r => r.c !== 'line').map(r => [r, this.val(r, x, x0, x1)]).filter(r => Number.isFinite(r[1]));
      q.strokeStyle = C.muted; q.lineWidth = 1; q.beginPath(); q.moveTo(this.hx, T); q.lineTo(this.hx, T + H); q.stroke();
      if (rows.length) {
        const tt = [fx(x), ...rows.map(r => (r[0].n ? r[0].n + '  ' : '') + fy(r[1]))]; q.font = `500 13px ${FONT}`; const w = Math.max(...tt.map(t => q.measureText(t).width)) + 30, h = tt.length * 18 + 10;
        const bx = this.hx + w + 14 > cv.w ? this.hx - w - 10 : this.hx + 10; for (const [r, v] of rows) cv.dot(this.hx, Math.max(T, Math.min(T + H, Y(v))), 4, C[r.c]);
        q.fillStyle = C.panel; q.strokeStyle = C.ink; q.beginPath(); q.roundRect(Math.max(0, bx), T + 2, w, h, 5); q.fill(); q.stroke();
        tt.forEach((t, i) => { const y = T + 16 + i * 18; if (i) cv.dot(Math.max(0, bx) + 11, y, 4, C[rows[i - 1][0].c]); cv.text(t, Math.max(0, bx) + (i ? 21 : 8), y, { z: 13, w: i ? 500 : 600 }); });
      }
    }
  }
  drop() { themeSubs.delete(this.sub); this.cv.ro.disconnect(); }
}
/* Oscilloscope: sweeps left to right like a real one, so periodic signals stand still. */
class Scope {
  constructor(ui, o) {
    this.o = o; this.N = 600; this.tr = [];
    this.ch = o.charts.map(c => { const k = ui.chart({ title: c.title, x: [0, 1], y: [-1, 1], ux: 's', uy: c.u || 'V', ratio: c.ratio || 0.24, min: 130, max: 210 }); const t = c.tr.map(r => ({ ...r, y: new Float32Array(this.N).fill(NaN) })); this.tr.push(...t); return { k, c, t, r: null }; });
    this.clear();
  }
  get win() { return typeof this.o.win === 'function' ? this.o.win() : this.o.win; }
  clear() { for (const t of this.tr) t.y.fill(NaN); this.last = null; for (const c of this.ch) c.r = null; }
  push(t) {
    const w = this.win, k = Math.floor(t / w * this.N), N = this.N; if (k === this.last) return;
    for (const r of this.tr) { const v = r.f(), a = this.last === null || k < this.last ? k - 1 : Math.max(this.last, k - N), p = r.pv ?? v; for (let i = a + 1; i <= k; i++) r.y[((i % N) + N) % N] = p + (v - p) * (i - a) / (k - a); r.pv = v; }
    this.last = k;
  }
  draw() {
    const g = this.last === null ? 0 : this.last % this.N, w = this.win;
    for (const c of this.ch) {
      for (const t of c.t) for (let i = 1; i < 9; i++) if (g + i < this.N) t.y[g + i] = NaN;
      let a = Infinity, b = -Infinity; for (const t of c.t) for (const v of t.y) { if (v < a) a = v; if (v > b) b = v; }
      if (c.c.y) c.r = typeof c.c.y === 'function' ? c.c.y() : c.c.y;
      else if (a <= b) {
        const z = c.c.zero === false ? [a, b] : [Math.min(0, a), Math.max(0, b)], s = Math.max(z[1] - z[0], c.c.span || 1e-9), m = (z[0] + z[1]) / 2;
        if (!c.r || a < c.r[0] || b > c.r[1] || s < 0.45 * (c.r[1] - c.r[0])) { const e = s * 0.58; const lo = m - e, hi = m + e; c.r = [lo, hi]; }
      }
      c.k.draw({ x: [0, w], y: c.r || [-1, 1], series: c.t.map(t => ({ n: t.n, c: t.c, y: t.y, dash: t.dash })), hl: c.c.hl ? c.c.hl() : [] });
    }
  }
}

/* ---- the panel around one simulation ---- */
const saved = (() => { try { return JSON.parse(sessionStorage.getItem('ee-sims') || '{}'); } catch { return {}; } })();
const keep = () => { try { sessionStorage.setItem('ee-sims', JSON.stringify(saved)); } catch { /* private mode */ } };
class UI {
  constructor(host, id) {
    this.id = id; this.v = saved[id] && typeof saved[id] === 'object' ? saved[id] : (saved[id] = {});
    this.stage = $('div', { class: 'stage' }); this.ctl = $('div', { class: 'ctl' }); this.out = $('dl', { class: 'out' }); this.btn = $('div', { class: 'btns' });
    this.side = $('div', { class: 'side' }, this.ctl, this.btn, this.out); this.root = $('div', { class: 'sim' }, this.stage, this.side); host.append(this.root);
    this.reads = []; this.drops = []; this.ons = []; this.run = !still; this.seen = true; this.dirty = true;
    this.io = new IntersectionObserver(es => { this.seen = es[es.length - 1].isIntersecting; }); this.io.observe(this.root);
    themeSubs.add(this.sub = () => { this.dirty = true; });
  }
  box(cls = 'panel') { const b = $('div', { class: cls }); this.stage.append(b); return b; }
  row() { const r = $('div', { class: 'row2' }); this.stage.append(r); const old = this.stage; return { in: f => { this.stage = r; f(); this.stage = old; } }; }
  canvas(o) { const c = new Canvas(this.box(), o); c.onsize = () => { this.dirty = true; }; this.drops.push(() => c.ro.disconnect()); return c; }
  chart(o) { const c = new Chart(this.box(), o); this.drops.push(() => c.drop()); return c; }
  on(f) { this.ons.push(f); }
  hit() { this.dirty = true; for (const f of this.ons) f(); keep(); }
  init(key, v, ok) { if (!(key in this.v) || !ok(this.v[key])) this.v[key] = v; }
  slider(key, label, o) {
    const id = `${this.id}-${key}`, lg = o.log, a = lg ? Math.log10(o.min) : o.min, b = lg ? Math.log10(o.max) : o.max;
    this.init(key, o.v, v => typeof v === 'number' && v >= o.min && v <= o.max);
    const show = o.fmt || (v => eng(v, o.u || '')), out = $('output', { for: id }), i = $('input', { type: 'range', id, min: lg ? 0 : a, max: lg ? 400 : b, step: lg ? 1 : o.step || 'any' });
    const put = () => { i.value = lg ? (Math.log10(this.v[key]) - a) / (b - a) * 400 : this.v[key]; out.textContent = show(this.v[key]); i.setAttribute('aria-valuetext', show(this.v[key])); };
    i.addEventListener('input', () => { this.v[key] = lg ? Math.min(o.max, Math.max(o.min, +(10 ** (a + i.value / 400 * (b - a))).toPrecision(2))) : +i.value; out.textContent = show(this.v[key]); i.setAttribute('aria-valuetext', show(this.v[key])); this.hit(); });
    put(); this.ctl.append($('div', { class: 'c' }, $('label', { for: id }, label), out, i));
    const g = () => this.v[key]; g.set = v => { this.v[key] = Math.min(o.max, Math.max(o.min, v)); put(); this.hit(); }; return g;
  }
  toggle(key, label, v) {
    const id = `${this.id}-${key}`; this.init(key, v, q => typeof q === 'boolean');
    const i = $('input', { type: 'checkbox', id, onchange: () => { this.v[key] = i.checked; this.hit(); } }); i.checked = this.v[key];
    this.ctl.append($('label', { class: 'tg', for: id }, i, $('span', {}, label)));
    const g = () => this.v[key]; g.set = q => { this.v[key] = i.checked = q; this.hit(); }; return g;
  }
  choice(key, label, opts, v) {
    this.init(key, v === undefined ? opts[0][0] : v, q => opts.some(o => o[0] === q)); const nm = `${this.id}-${key}`;
    const f = $('fieldset', { class: 'seg' }, $('legend', {}, label), $('div', {}, opts.map(([q, t], n) => { const i = $('input', { type: 'radio', name: nm, id: `${nm}-${n}`, onchange: () => { this.v[key] = q; this.hit(); } }); i.checked = this.v[key] === q; return $('label', {}, i, $('span', {}, t)); })));
    this.ctl.append(f); return () => this.v[key];
  }
  button(label, f, cls = '') { const b = $('button', { type: 'button', class: cls, onclick: () => { f(b); this.dirty = true; } }, label); this.btn.append(b); return b; }
  read(label, f, c) { const d = $('dd', {}); this.out.append($('div', {}, $('dt', {}, c ? $('i', { style: `background:var(--${c})` }) : null, label), d)); this.reads.push([d, f]); }
  draw(f) { this.fn = f; this.go(false); }
  animate(f, restart) {
    this.fn = f; this.pb = this.button(this.run ? 'Pause' : 'Run', () => { this.run = !this.run; this.pb.textContent = this.run ? 'Pause' : 'Run'; });
    if (restart) this.button('Restart', () => { restart(); });
    this.go(true);
  }
  go(live) {
    let p = performance.now(), rt = 0;
    const tick = now => {
      if (this.dead) return; this.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - p) / 1000); p = now;
      if (!this.seen && !this.dirty) return; const run = live && this.run;
      if (!run && !this.dirty) return; const was = this.dirty; this.dirty = false;
      this.fn(run ? dt : 0);
      if (was || now - rt > 120) { rt = now; for (const [d, f] of this.reads) { const t = f(); if (d.textContent !== t) d.textContent = t; } }
    };
    this.raf = requestAnimationFrame(tick);
  }
  /* A live circuit. o: {src, apply(s), h, speed, win, charts, isc, warm, ratio, pad} */
  circuit(o) {
    const cv = o.cv || this.canvas({ ratio: o.ratio || 0.42, min: o.min || 230, max: o.max || 380, aria: o.aria || 'Live circuit diagram' });
    const val = x => typeof x === 'function' ? x() : x, s = { set: (id, k, v) => { const e = s.c.el(id); if (e && e[k] !== v) { e[k] = v; s.c.sim.changed(); } }, el: id => s.c.el(id), v: id => s.c.probe(id) };
    const view = new EE.View(cv, { isc: o.isc, pad: o.pad, pal: o.pal, pn: o.pn });
    let was; const load = () => { was = val(o.src); s.c = new EE.Circuit(was); if (o.apply) o.apply(s); if (o.warm) s.c.run(...val(o.warm)); if (scope) scope.clear(); view.reset();
      const size = (i, a, b) => { const p = s.c.pts.map(t => t[i]); return Math.round((Math.max(...p) - Math.min(...p) + a + b) * (o.grid || 15.5)); }, [l, t, r, b] = view.pad;
      cv.minw = size(0, l, r); cv.min = Math.max(o.min || 230, size(1, t, b)); cv.w = 0; cv.fit(); }; // on a phone a big circuit scrolls sideways instead of shrinking until its labels collide
    let scope = null; if (o.charts) scope = new Scope(this, { win: o.win, charts: o.charts.map(c => ({ ...c, tr: c.tr.map(t => ({ ...t, f: () => t.f(s) })) })) });
    load(); s.reload = load; s.scope = scope;
    this.on(() => { if (val(o.src) !== was) load(); else if (o.apply) { o.apply(s); if (o.settle) s.c.run(...o.settle); } if (scope && (o.wipe || o.settle)) scope.clear(); });
    cv.el.addEventListener('pointermove', e => { view.hover = view.hit(s.c, ...cv.pos(e)); view.at = cv.pos(e); cv.el.style.cursor = view.hover && view.hover.t === 'SW' ? 'pointer' : ''; this.dirty = true; });
    cv.el.addEventListener('pointerleave', () => { view.hover = null; this.dirty = true; });
    cv.el.addEventListener('click', e => { const k = view.hit(s.c, ...cv.pos(e)); if (k && k.t === 'SW') s.flip(k.id); });
    s.flip = id => { const k = s.c.el(id); k.on = !k.on; s.c.sim.switched(); if (o.settle) s.c.run(...o.settle); this.dirty = true; if (o.onflip) o.onflip(k); };
    let owe = 0;
    s.frame = dt => {
      const h = val(o.h); owe = Math.min(owe + dt * val(o.speed), 2500 * h);
      while (owe >= h) { s.c.sim.step(h); owe -= h; if (scope) scope.push(s.c.sim.t); if (o.each) o.each(s); }
      s.c.wireCurrents(); view.draw(s.c, dt); if (scope) scope.draw();
    };
    if (!o.manual) this.animate(s.frame, load);
    return s;
  }
  drop() { this.dead = true; cancelAnimationFrame(this.raf); this.io.disconnect(); themeSubs.delete(this.sub); for (const f of this.drops) f(); }
}
Object.assign(EE, { $, eng, fix, C, readTheme, mix, alpha, rgb, themeSubs, Canvas, Chart, Scope, UI, FONT, still });
})();
