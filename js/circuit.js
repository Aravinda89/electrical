/* Turns a drawn circuit (elements on a grid) into a netlist, and works out the
   current in every wire so it can be animated. No DOM: also runs in Node. */
(function (root) {
'use strict';
const { Solver } = typeof module !== 'undefined' ? require('./solver.js') : root.EE;

// n: name, k: terminals, u: unit of v, d: defaults, f: editable fields [key, label, unit]
const TYPES = {
  W: { n: 'Wire', k: 2 }, G: { n: 'Ground', k: 1 }, P: { n: 'Probe', k: 1, d: { id: 'A' }, f: [['id', 'Name', '']] },
  R: { n: 'Resistor', k: 2, u: 'Ω', d: { v: 1000 }, f: [['v', 'Resistance', 'Ω']] },
  B: { n: 'Lamp', k: 2, u: 'Ω', d: { v: 100 }, f: [['v', 'Resistance', 'Ω']] },
  C: { n: 'Capacitor', k: 2, u: 'F', d: { v: 1e-6 }, f: [['v', 'Capacitance', 'F']] },
  L: { n: 'Inductor', k: 2, u: 'H', d: { v: 1e-2 }, f: [['v', 'Inductance', 'H']] },
  V: { n: 'Voltage source', k: 2, u: 'V', d: { v: 5, w: 'dc', f: 50, off: 0, duty: 0.5, ph: 0 }, f: [['w', 'Waveform', ''], ['v', 'Amplitude', 'V'], ['f', 'Frequency', 'Hz'], ['off', 'Offset', 'V'], ['duty', 'Duty (0 to 1)', ''], ['ph', 'Phase', '°']] },
  I: { n: 'Current source', k: 2, u: 'A', d: { v: 0.01, w: 'dc', f: 50, off: 0, duty: 0.5, ph: 0 }, f: [['w', 'Waveform', ''], ['v', 'Amplitude', 'A'], ['f', 'Frequency', 'Hz'], ['off', 'Offset', 'A']] },
  SW: { n: 'Switch', k: 2, d: { on: false } },
  PS: { n: 'PWM switch', k: 2, d: { f: 1000, duty: 0.5, on: false }, f: [['f', 'Frequency', 'Hz'], ['duty', 'Duty (0 to 1)', '']] },
  D: { n: 'Diode', k: 2 }, LED: { n: 'LED', k: 2 },
  Z: { n: 'Zener diode', k: 2, u: 'V', d: { v: 5.1 }, f: [['v', 'Zener voltage', 'V']] },
  NPN: { n: 'NPN transistor', k: 3, d: { v: 100 }, f: [['v', 'Current gain β', '']] },
  PNP: { n: 'PNP transistor', k: 3, d: { v: 100 }, f: [['v', 'Current gain β', '']] },
  NMOS: { n: 'N-channel MOSFET', k: 3, d: { v: 2, k: 0.5 }, f: [['v', 'Threshold', 'V'], ['k', 'k (A/V²)', '']] },
  PMOS: { n: 'P-channel MOSFET', k: 3, d: { v: 2, k: 0.5 }, f: [['v', 'Threshold', 'V'], ['k', 'k (A/V²)', '']] },
  OA: { n: 'Op-amp', k: 3, d: { v: 12, gbw: 1e6 }, f: [['v', 'Supply ±', 'V'], ['gbw', 'Gain-bandwidth', 'Hz']] },
  AM: { n: 'Ammeter', k: 2 }, VM: { n: 'Voltmeter', k: 2 }
};
const MUL = { G: 1e9, M: 1e6, k: 1e3, K: 1e3, m: 1e-3, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, n: 1e-9, p: 1e-12 };
function num(s) { // "4.7k", "10u", "1meg"
  if (typeof s === 'number') return s;
  const m = /^\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)\s*(meg|[GMkKmuµμnp])?/i.exec(String(s).replace(/,/g, ''));
  if (!m) return NaN;
  return parseFloat(m[1]) * (!m[2] ? 1 : /^meg$/i.test(m[2]) ? 1e6 : MUL[m[2]] || 1);
}
// One element per line: "R 4 2 8 2 1k id=R1"
function parse(src) {
  return src.trim().split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const a = l.split(/\s+/), t = a.shift(), T = Object.hasOwn(TYPES, t) && TYPES[t];
    if (!T) throw new Error('Unknown part "' + t + '"');
    const e = Object.assign({ t }, T.d);
    for (const k of T.k === 2 ? ['x1', 'y1', 'x2', 'y2'] : ['x1', 'y1']) {
      e[k] = Math.round(Number(a.shift())); if (!Number.isFinite(e[k])) throw new Error('Bad position in "' + l + '"');
    }
    for (const q of a) {
      const i = q.indexOf('=');
      if (i < 0) e.v = num(q);
      else { const k = q.slice(0, i), v = q.slice(i + 1); e[k] = k === 'id' || k === 'w' ? v : k === 'on' ? v === '1' : num(v); }
    }
    return e;
  });
}
function serialise(els) {
  return els.map(e => {
    const T = TYPES[e.t], o = [e.t, e.x1, e.y1]; if (T.k === 2) o.push(e.x2, e.y2);
    for (const k of ['v', 'w', 'f', 'off', 'duty', 'ph', 'k', 'gbw', 'fl', 'mi', 'on', 'id', 'ls', 'roff', 'ic'])
      if (e[k] !== undefined && e[k] !== '' && e[k] !== false) o.push(k + '=' + (e[k] === true ? 1 : typeof e[k] === 'string' ? e[k].trim().replace(/\s+/g, '_') : +(+e[k]).toPrecision(6)));
    return o.join(' ');
  }).join('\n');
}
function terminals(e) {
  const k = TYPES[e.t].k;
  if (k === 1) return [[e.x1, e.y1]];
  if (k === 2) return [[e.x1, e.y1], [e.x2, e.y2]];
  const s = e.mi ? -1 : 1;
  if (e.t === 'OA') { const d = e.fl ? 1 : -1; return [[e.x1, e.y1 + d], [e.x1, e.y1 - d], [e.x1 + 4 * s, e.y1]]; }
  let top = e.t === 'PNP' || e.t === 'PMOS' ? 2 : -2; if (e.fl) top = -top; // collector / drain side
  return [[e.x1, e.y1], [e.x1 + 2 * s, e.y1 + top], [e.x1 + 2 * s, e.y1 - top]];
}
const onSeg = (p, e) => {
  const [x, y] = p, { x1, y1, x2, y2 } = e;
  if ((x === x1 && y === y1) || (x === x2 && y === y2)) return false;
  if ((x2 - x1) * (y - y1) !== (y2 - y1) * (x - x1)) return false;
  return x >= Math.min(x1, x2) && x <= Math.max(x1, x2) && y >= Math.min(y1, y2) && y <= Math.max(y1, y2);
};
class Circuit {
  constructor(els) { this.els = typeof els === 'string' ? parse(els) : els; this.build(); }
  el(id) { return this.els.find(e => e.id === id); }
  build() {
    const key = p => p[0] + ',' + p[1], pts = new Map(), at = p => { const k = key(p); if (!pts.has(k)) pts.set(k, pts.size); return pts.get(k); };
    const parts = this.els.filter(e => e.t !== 'W'), ends = [];
    for (const e of this.els) for (const p of terminals(e)) { at(p); ends.push(p); }
    this.segs = []; // wires, split wherever something lands on their middle
    for (const w of this.els) if (w.t === 'W') {
      const cut = [[w.x1, w.y1], [w.x2, w.y2]], seen = new Set(cut.map(key));
      for (const p of ends) if (!seen.has(key(p)) && onSeg(p, w)) { cut.push(p); seen.add(key(p)); }
      const d = p => (p[0] - w.x1) ** 2 + (p[1] - w.y1) ** 2; cut.sort((a, b) => d(a) - d(b));
      for (let i = 0; i + 1 < cut.length; i++) if (key(cut[i]) !== key(cut[i + 1]))
        this.segs.push({ p: cut[i], q: cut[i + 1], a: at(cut[i]), b: at(cut[i + 1]), i: 0, o: 0, w });
    }
    const up = [...Array(pts.size).keys()], find = i => up[i] === i ? i : (up[i] = find(up[i]));
    for (const s of this.segs) up[find(s.a)] = find(s.b);
    const gs = parts.filter(e => e.t === 'G').map(e => at([e.x1, e.y1]));
    for (const g of gs) up[find(g)] = find(gs[0]);
    const src = parts.find(e => e.t === 'V') || parts[0];
    const ref = gs.length ? gs[0] : src ? at([src.x1, src.y1]) : 0;
    const node = new Map(); if (pts.size) node.set(find(ref), 0);
    this.ptNode = [];
    for (let i = 0; i < pts.size; i++) { const r = find(i); if (!node.has(r)) node.set(r, node.size); this.ptNode[i] = node.get(r); }
    this.pts = [...pts.keys()].map(k => k.split(',').map(Number));
    this.deg = this.pts.map(() => 0);
    for (const s of this.segs) { this.deg[s.a]++; this.deg[s.b]++; }
    for (const e of parts) { e.pt = terminals(e).map(at); e.n = e.pt.map(i => this.ptNode[i]); for (const i of e.pt) this.deg[i]++; }
    this.live = parts.filter(e => e.t !== 'G' && e.t !== 'P');
    this.hasGround = gs.length > 0;
    this.sim = new Solver(this.live, Math.max(1, node.size));
    this.wireNets(gs);
  }
  // Treat wires as equal small resistors and solve each net once per frame.
  wireNets(gs) {
    const nets = new Map();
    this.segs.forEach((s, j) => {
      const n = this.ptNode[s.a]; if (!nets.has(n)) nets.set(n, { segs: [], idx: new Map() });
      const q = nets.get(n); q.segs.push(j); for (const p of [s.a, s.b]) if (!q.idx.has(p)) q.idx.set(p, q.idx.size);
    });
    this.nets = [];
    for (const [n, q] of nets) {
      const earth = n === 0 && gs.length > 1, m = q.idx.size + (earth ? 1 : 0), L = Array.from({ length: m }, () => new Float64Array(m));
      const link = (a, b) => { L[a][a]++; L[b][b]++; L[a][b]--; L[b][a]--; };
      for (const j of q.segs) link(q.idx.get(this.segs[j].a), q.idx.get(this.segs[j].b));
      if (earth) for (const g of new Set(gs)) if (q.idx.has(g)) link(q.idx.get(g), m - 1);
      for (let i = 0; i < m; i++) L[i][i] += 1e-9;
      L[m - 1][m - 1] += 1;
      const I = L.map((_, i) => { const r = new Float64Array(m); r[i] = 1; return r; });
      for (let k = 0; k < m; k++) {
        let p = k; for (let i = k + 1; i < m; i++) if (Math.abs(L[i][k]) > Math.abs(L[p][k])) p = i;
        [L[k], L[p]] = [L[p], L[k]]; [I[k], I[p]] = [I[p], I[k]];
        const d = L[k][k]; for (let j = 0; j < m; j++) { L[k][j] /= d; I[k][j] /= d; }
        for (let i = 0; i < m; i++) if (i !== k) { const f = L[i][k]; if (f) for (let j = 0; j < m; j++) { L[i][j] -= f * L[k][j]; I[i][j] -= f * I[k][j]; } }
      }
      this.nets.push({ segs: q.segs, idx: q.idx, inv: I, m });
    }
  }
  wireCurrents() {
    const inj = new Float64Array(this.pts.length);
    for (const e of this.live) e.pt.forEach((p, k) => { inj[p] -= e.ti[k]; });
    for (const q of this.nets) {
      const u = new Float64Array(q.m), phi = new Float64Array(q.m); for (const [p, i] of q.idx) u[i] = inj[p];
      for (let i = 0; i < q.m; i++) { let s = 0; for (let j = 0; j < q.m; j++) s += q.inv[i][j] * u[j]; phi[i] = s; }
      for (const j of q.segs) { const s = this.segs[j]; s.i = phi[q.idx.get(s.a)] - phi[q.idx.get(s.b)]; }
    }
  }
  run(T, h) { const k = Math.max(1, Math.round(T / h)); for (let i = 0; i < k; i++) this.sim.step(h); return this; }
  vAt(x, y) { const i = this.pts.findIndex(p => p[0] === x && p[1] === y); return i < 0 ? NaN : this.sim.v(this.ptNode[i]); }
  probe(id) { const e = this.el(id); return e ? this.sim.v(e.n[0]) : NaN; }
}
const api = { TYPES, parse, serialise, terminals, num, Circuit };
if (typeof module !== 'undefined') module.exports = api; else root.EE = Object.assign(root.EE || {}, api);
})(typeof self !== 'undefined' ? self : this);
