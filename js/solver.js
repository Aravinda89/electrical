/* Circuit solver. Modified nodal analysis, second-order backward differences (BDF2)
   in time, Newton iteration for the non-linear parts. No DOM: also runs in Node. */
(function (root) {
'use strict';
const VT = 0.025852, GMIN = 1e-10;

function wave(e, t) {
  const v = e.v, off = e.off || 0, p = (e.f || 0) * t + (e.ph || 0) / 360, x = p - Math.floor(p);
  const d = e.duty === undefined ? 0.5 : e.duty;
  switch (e.w) {
    case 'sin': return off + v * Math.sin(2 * Math.PI * p);
    case 'sqr': return off + (x < d ? v : -v);
    case 'pul': return off + (x < d ? v : 0);
    case 'tri': return off + v * (x < 0.25 ? 4 * x : x < 0.75 ? 2 - 4 * x : 4 * x - 4);
    default: return off + v;
  }
}
// SPICE's junction limiter: stops the exponential running away between iterations.
function pnjlim(vn, vo, vt, vc) {
  if (vn > vc && Math.abs(vn - vo) > 2 * vt) {
    if (vo > 0) { const a = 1 + (vn - vo) / vt; vn = a > 0 ? vo + vt * Math.log(a) : vc; }
    else vn = vt * Math.log(vn / vt);
  }
  return vn;
}
const vcrit = (vt, is) => vt * Math.log(vt / (Math.SQRT2 * is));
const clampStep = (n, o, m) => Math.max(o - m, Math.min(o + m, n));
const NONLIN = { D: 1, LED: 1, Z: 1, NPN: 1, PNP: 1, NMOS: 1, PMOS: 1, OA: 1 };
const BRANCH = { V: 1, OA: 1 };
const DIODE = { D: [2.5e-9, 1.75], LED: [1.1e-18, 2], Z: [2.5e-9, 1.75] }; // saturation current, ideality

class Solver {
  /* els: [{t, n:[node...], ...params}], node 0 is ground */
  constructor(els, nodes) {
    this.els = els; this.N = nodes - 1; this.t = 0; this.fail = 0;
    let n = this.N;
    for (const e of els) { if (BRANCH[e.t]) e.br = n++; this.reset(e); }
    this.n = n; this.nl = els.some(e => NONLIN[e.t]);
    this.A = new Float64Array(n * n); this.b = new Float64Array(n);
    this.x = new Float64Array(n); this.px = new Float64Array(n); this.piv = new Int32Array(n);
    this.restart = true; this.dirty = true; this.h0 = 0; this.was = [];
  }
  reset(e) {
    e.i = 0; e.vd = 0; e.ti = e.n.map(() => 0);
    if (e.t === 'C' || e.t === 'L') e.s0 = e.s1 = e.ic || 0;
    if (e.t === 'OA') { e.s0 = 0; e.reg = 0; }
    if (e.t === 'D' || e.t === 'LED' || e.t === 'Z') e.vq = 0;
    if (e.t === 'NPN' || e.t === 'PNP' || e.t === 'NMOS' || e.t === 'PMOS') { e.q1 = 0; e.q2 = 0; }
  }
  changed() { this.dirty = true; }                 // a value moved
  switched() { this.dirty = this.restart = true; } // a discontinuity
  v(node) { return node ? this.x[node - 1] : 0; }

  a(r, c, g) { if (r >= 0 && c >= 0) this.A[r * this.n + c] += g; }
  r(i, v) { if (i >= 0) this.b[i] += v; }
  G(a, b, g) { a--; b--; this.a(a, a, g); this.a(b, b, g); this.a(a, b, -g); this.a(b, a, -g); }
  J(a, b, i) { this.r(a - 1, -i); this.r(b - 1, i); } // current i flows a -> b inside the element

  factor() {
    const { A, n, piv } = this;
    for (let k = 0; k < n; k++) {
      let p = k, m = Math.abs(A[k * n + k]);
      for (let i = k + 1; i < n; i++) { const q = Math.abs(A[i * n + k]); if (q > m) { m = q; p = i; } }
      piv[k] = p;
      if (p !== k) for (let j = 0; j < n; j++) { const q = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = q; }
      if (m < 1e-18) A[k * n + k] = 1e-12;
      const d = 1 / A[k * n + k];
      for (let i = k + 1; i < n; i++) {
        const f = A[i * n + k] * d; A[i * n + k] = f;
        if (f) for (let j = k + 1; j < n; j++) A[i * n + j] -= f * A[k * n + j];
      }
    }
  }
  solve() {
    const { A, n, piv, b, x } = this;
    for (let k = 0; k < n; k++) { const p = piv[k]; if (p !== k) { const q = b[k]; b[k] = b[p]; b[p] = q; } }
    for (let i = 1; i < n; i++) { let s = b[i]; for (let j = 0; j < i; j++) s -= A[i * n + j] * b[j]; b[i] = s; }
    for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i]; }
  }

  stamp(e, h, be, t) {
    const n = e.n;
    switch (e.t) {
      case 'R': case 'B': this.G(n[0], n[1], 1 / Math.max(e.v, 1e-3)); break;
      case 'AM': this.G(n[0], n[1], 1e3); break;
      case 'VM': this.G(n[0], n[1], 1e-7); break;
      case 'SW': this.G(n[0], n[1], e.on ? 1e3 : 1 / (e.roff || 1e9)); break;
      case 'PS': this.G(n[0], n[1], e.on ? 1e2 : 1e-8); break;
      case 'I': this.J(n[0], n[1], wave(e, t)); break;
      case 'V': {
        const k = e.br; this.a(n[0] - 1, k, 1); this.a(n[1] - 1, k, -1);
        this.a(k, n[1] - 1, 1); this.a(k, n[0] - 1, -1); this.a(k, k, 1e-3); this.r(k, wave(e, t)); break;
      }
      case 'C': {
        e.g = (be ? 1 : 1.5) * e.v / h; e.j = be ? -e.g * e.s0 : e.v / h * (0.5 * e.s1 - 2 * e.s0);
        this.G(n[0], n[1], e.g); this.J(n[0], n[1], e.j); break;
      }
      case 'L': {
        e.g = h / ((be ? 1 : 1.5) * e.v); e.j = be ? e.s0 : (2 * e.s0 - 0.5 * e.s1) / 1.5;
        this.G(n[0], n[1], e.g); this.J(n[0], n[1], e.j); break;
      }
      case 'D': case 'LED': case 'Z': {
        const [is, nf] = DIODE[e.t], vt = nf * VT, raw = this.v(n[0]) - this.v(n[1]);
        let v = pnjlim(raw, e.vq, vt, vcrit(vt, is));
        if (e.t === 'Z' && v < 0) v = -e.v - pnjlim(-v - e.v, -e.vq - e.v, vt, vcrit(vt, 5e-3));
        if (Math.abs(v - raw) > 1e-5 + 1e-3 * Math.abs(raw)) this.lim = true;
        e.vq = v;
        const ex = Math.exp(Math.min(v / vt, 90));
        let i = is * (ex - 1) + GMIN * v, g = is * ex / vt + GMIN;
        if (e.t === 'Z') { const z = 5e-3 * Math.exp(Math.min((-v - e.v) / vt, 60)); i -= z; g += z / vt; }
        this.G(n[0], n[1], g); this.J(n[0], n[1], i - g * v); e.iq = i; break;
      }
      case 'NPN': case 'PNP': { // Ebers-Moll
        const s = e.t === 'NPN' ? 1 : -1, is = 1e-14, bf = e.v || 100, br = 2, vc = vcrit(VT, is);
        const vb = this.v(n[0]), r1 = s * (vb - this.v(n[2])), r2 = s * (vb - this.v(n[1]));
        const v1 = pnjlim(r1, e.q1, VT, vc), v2 = pnjlim(r2, e.q2, VT, vc);
        if (Math.abs(v1 - r1) + Math.abs(v2 - r2) > 1e-5 + 1e-4 * (Math.abs(r1) + Math.abs(r2))) this.lim = true;
        e.q1 = v1; e.q2 = v2;
        const e1 = Math.exp(Math.min(v1 / VT, 90)), e2 = Math.exp(Math.min(v2 / VT, 90));
        const gf = is * e1 / VT, gr = is * e2 / VT, gbe = gf / bf + GMIN, gbc = gr / br + GMIN;
        const ibc = is / br * (e2 - 1) + GMIN * v2, ib = is / bf * (e1 - 1) + GMIN * v1 + ibc, ic = is * (e1 - e2) - ibc;
        e.ic_ = s * ic; e.ib_ = s * ib;
        const B = n[0] - 1, C = n[1] - 1, E = n[2] - 1;
        const cb = gf - gr - gbc, cc = gr + gbc, ce = -gf, bb = gbe + gbc, bc = -gbc, bee = -gbe;
        this.a(C, B, cb); this.a(C, C, cc); this.a(C, E, ce);
        this.a(B, B, bb); this.a(B, C, bc); this.a(B, E, bee);
        this.a(E, B, -cb - bb); this.a(E, C, -cc - bc); this.a(E, E, -ce - bee);
        const jc = s * (ic - gf * v1 + (gr + gbc) * v2), jb = s * (ib - gbe * v1 - gbc * v2);
        this.r(C, -jc); this.r(B, -jb); this.r(E, jc + jb); break;
      }
      case 'NMOS': case 'PMOS': { // square law with channel-length modulation
        const s = e.t === 'NMOS' ? 1 : -1, k = e.k || 0.5, vth = e.v === undefined ? 2 : e.v, la = 0.01;
        let d = n[1], so = n[2];
        if (s * (this.v(d) - this.v(so)) < 0) { d = n[2]; so = n[1]; }
        const rev = d !== n[1], r1 = s * (this.v(n[0]) - this.v(so)), r2 = s * (this.v(d) - this.v(so));
        const vgs = clampStep(r1, e.q1, 2), vds = Math.max(0, clampStep(r2, e.q2, 4));
        if (Math.abs(vgs - r1) + Math.abs(vds - r2) > 1e-5) this.lim = true;
        e.q1 = vgs; e.q2 = vds;
        const o = vgs - vth; let id = 0, gm = 0, gd = 1e-9;
        if (o > 0) {
          const m = 1 + la * vds;
          if (vds < o) { const q = o * vds - vds * vds / 2; id = k * q * m; gm = k * vds * m; gd += k * (o - vds) * m + k * q * la; }
          else { id = k / 2 * o * o * m; gm = k * o * m; gd += k / 2 * o * o * la; }
        }
        id += 1e-9 * vds; e.id_ = s * id * (rev ? -1 : 1);
        const g = n[0] - 1, D = d - 1, S = so - 1, j = s * (id - gm * vgs - gd * vds);
        this.a(D, g, gm); this.a(D, D, gd); this.a(D, S, -gm - gd);
        this.a(S, g, -gm); this.a(S, D, -gd); this.a(S, S, gm + gd);
        this.r(D, -j); this.r(S, j); break;
      }
      case 'OA': { // one-pole op-amp with a clamped output
        const A0 = 2e5, tau = A0 / (2 * Math.PI * (e.gbw || 1e6)), den = 1 + h / tau;
        const g = h / tau * A0 / den, x0 = e.s0 / den, vs = e.v, k = e.br;
        const x = x0 + g * (this.v(n[1]) - this.v(n[0])), reg = x > vs ? 1 : x < -vs ? -1 : 0;
        if (reg !== e.reg) this.lim = true;
        e.reg = reg; e.g = g; e.x0 = x0;
        this.a(n[2] - 1, k, 1); this.a(k, n[2] - 1, 1); this.a(k, k, -1);
        if (reg) this.r(k, reg * vs);
        else { this.a(k, n[1] - 1, -g); this.a(k, n[0] - 1, g); this.r(k, x0); }
      }
    }
  }
  accept(e) {
    const n = e.n, v = this.v(n[0]) - this.v(n[1]); e.vd = v;
    switch (e.t) {
      case 'R': case 'B': e.i = v / Math.max(e.v, 1e-3); break;
      case 'AM': e.i = v * 1e3; break;
      case 'VM': e.i = v * 1e-7; break;
      case 'SW': e.i = v * (e.on ? 1e3 : 1 / (e.roff || 1e9)); break;
      case 'PS': e.i = v * (e.on ? 1e2 : 1e-8); break;
      case 'I': e.i = wave(e, this.t); break;
      case 'V': e.i = this.x[e.br]; break;
      case 'C': e.i = e.g * v + e.j; e.s1 = e.s0; e.s0 = v; break;
      case 'L': e.i = e.g * v + e.j; e.s1 = e.s0; e.s0 = e.i; break;
      case 'D': case 'LED': case 'Z': e.i = e.iq; break;
      case 'NPN': case 'PNP': e.ti = [e.ib_, e.ic_, -e.ib_ - e.ic_]; e.i = e.ic_; e.vd = this.v(n[1]) - this.v(n[2]); return;
      case 'NMOS': case 'PMOS': e.ti = [0, e.id_, -e.id_]; e.i = e.id_; e.vd = this.v(n[1]) - this.v(n[2]); return;
      case 'OA': {
        const x = e.x0 + e.g * (this.v(n[1]) - this.v(n[0]));
        e.s0 = Math.max(-e.v, Math.min(e.v, x)); e.i = this.x[e.br]; e.ti = [0, 0, e.i]; e.vd = this.v(n[2]); return;
      }
    }
    e.ti[0] = e.i; e.ti[1] = -e.i;
  }
  /* One time step. If Newton cannot settle (an op-amp or switch snapping over), go back
     and take the same step in 16 smaller ones, repeatedly if need be. */
  step(h, depth = 0) {
    if (!this.nl || depth >= 4) { this.attempt(h, true); return; }
    const t0 = this.t, x0 = this.was[depth] || (this.was[depth] = new Float64Array(this.n)); x0.set(this.x);
    if (this.attempt(h, false)) return;
    this.x.set(x0); for (const e of this.els) { e.vq = 0; e.q1 = 0; e.q2 = 0; } // start the guesses afresh
    for (let i = 0; i < 16; i++) this.step(h / 16, depth + 1);
    this.t = t0 + h; // no drift from adding sixteenths
  }
  attempt(h, last) {
    if (h !== this.h0) { this.restart = this.dirty = true; this.h0 = h; }
    const t = this.t + h;
    for (const e of this.els) if (e.t === 'PS') {
      const p = e.f * (t - h / 2), on = p - Math.floor(p) < e.duty;
      if (on !== e.on) { e.on = on; this.switched(); }
    }
    const be = this.restart, { b, x, px, n, N } = this;
    let it = 0, ok = false;
    for (; it < 60 && !ok; it++) {
      const fresh = this.nl || this.dirty, keep = this.A;
      if (fresh) { keep.fill(0); for (let i = 0; i < N; i++) keep[i * n + i] = GMIN; }
      else this.A = this.spare || (this.spare = new Float64Array(n * n)); // only b is needed
      b.fill(0); this.lim = false; px.set(x);
      for (const e of this.els) this.stamp(e, h, be, t);
      this.A = keep;
      if (fresh) { this.factor(); this.dirty = false; }
      this.solve();
      if (!this.nl) { ok = true; break; }
      ok = !this.lim && it > 0;
      for (let i = 0; ok && i < N; i++) if (Math.abs(x[i] - px[i]) > 1e-6 + 1e-4 * Math.abs(x[i])) ok = false;
    }
    if (!ok) { if (!last) return false; this.fail++; }
    this.t = t;
    for (const e of this.els) this.accept(e);
    if (be) { this.restart = false; this.dirty = true; } // BDF2 companions differ from the first step's
    return true;
  }
}
const api = { Solver, wave };
if (typeof module !== 'undefined') module.exports = api; else root.EE = Object.assign(root.EE || {}, api);
})(typeof self !== 'undefined' ? self : this);
