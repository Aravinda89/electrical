/* Draws a circuit on a canvas: symbols, wires coloured by voltage, moving current dots. */
(function () {
'use strict';
const EE = window.EE, { C, mix, alpha, eng, TYPES, terminals } = EE;
const GAP = 0.8; // spacing of current dots, in grid units

class View {
  constructor(cv, o = {}) { this.cv = cv; this.o = o; this.isc = o.isc || 0.01; this.pad = o.pad || [1.6, 1.3, 2.9, 1.3]; this.vm = 1; this.reset(); }
  reset() { this.vm = 1e-3; }
  get pal() { return this.o.pal || C; }
  fit(c) {
    if (this.o.fixed) return; // the lab pans and zooms by itself
    let a = 1e9, b = 1e9, x = -1e9, y = -1e9; for (const [p, q] of c.pts) { a = Math.min(a, p); b = Math.min(b, q); x = Math.max(x, p); y = Math.max(y, q); }
    const [l, t, r, d] = this.pad, W = x - a + l + r, H = y - b + t + d; this.s = Math.min(this.cv.w / W, this.cv.h / H, 46);
    this.ox = (this.cv.w - (x - a + l + r) * this.s) / 2 + (l - a) * this.s; this.oy = (this.cv.h - (y - b + t + d) * this.s) / 2 + (t - b) * this.s;
  }
  X(x) { return this.ox + x * this.s; } Y(y) { return this.oy + y * this.s; }
  vcol(v) { const p = this.pal, k = Math.min(1, Math.abs(v) / this.vm); return mix(p.wire || p.muted, v >= 0 ? p.V : p.T, k < 0.01 ? 0 : 0.25 + 0.75 * k); }
  hit(c, px, py) {
    let best = null, bd = 0.75 * this.s;
    for (const e of c.els) {
      const t = terminals(e); let d;
      if (t.length === 3) { const s = e.mi ? -1 : 1; d = Math.hypot(px - this.X(e.x1 + (e.t === 'OA' ? 2 : 1.4) * s), py - this.Y(e.y1)) - this.s * (e.t === 'OA' ? 1 : 0.6); }
      else if (t.length === 1) d = Math.hypot(px - this.X(e.x1), py - this.Y(e.y1 + (e.t === 'G' ? 0.5 : 0)));
      else {
        const ax = this.X(e.x1), ay = this.Y(e.y1), bx = this.X(e.x2) - ax, by = this.Y(e.y2) - ay, k = Math.max(0, Math.min(1, ((px - ax) * bx + (py - ay) * by) / (bx * bx + by * by || 1)));
        d = Math.hypot(px - ax - k * bx, py - ay - k * by) + (e.t === 'W' ? this.s * 0.25 : 0);
      }
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  // dots along a path of grid points; o is the running offset
  dots(pts, i, holder, key, dt) {
    const a = Math.abs(i) / this.isc; holder[key] = (((holder[key] || 0) + Math.max(-9, Math.min(9, i / this.isc * 2.2)) * dt) % GAP + GAP) % GAP;
    if (a < 0.004) return; const q = this.cv.ctx; q.fillStyle = alpha(this.pal.I, Math.min(1, a * 12)); q.beginPath(); const r = Math.max(2.4, Math.min(5, this.s * 0.12));
    let s = holder[key], n = 0;
    for (let k = 0; k + 1 < pts.length; k++) {
      const [x1, y1] = pts[k], [x2, y2] = pts[k + 1], L = Math.hypot(x2 - x1, y2 - y1);
      for (; s < L && n < 200; s += GAP, n++) { const x = this.X(x1 + (x2 - x1) * s / L), y = this.Y(y1 + (y2 - y1) * s / L); q.moveTo(x + r, y); q.arc(x, y, r, 0, 7); }
      s -= L;
    }
    q.fill();
  }
  label(e) {
    const T = TYPES[e.t], id = e.id && !/^_/.test(e.id) ? e.id.replace(/_/g, ' ') : '';
    if (e.t === 'AM') return [id, eng(e.i, 'A')]; if (e.t === 'VM') return [id, eng(e.vd, 'V')];
    if (e.t === 'SW') return [id, e.on ? 'closed' : 'open']; if (e.t === 'PS') return [id, eng(e.f, 'Hz') + ', ' + Math.round(e.duty * 100) + '%'];
    if (!T.u) return [id, '']; return [id, eng(e.v, T.u), (e.t === 'V' || e.t === 'I') && e.w !== 'dc' ? eng(e.f, 'Hz') : ''];
  }
  draw(c, dt, o = {}) {
    const cv = this.cv, q = cv.clear(), p = this.pal, s = this; if (!cv.w) return; this.fit(c);
    const sim = c.sim, lw = Math.max(1.6, Math.min(2.6, this.s * 0.075)); let m = 0; for (let i = 0; i < sim.N; i++) m = Math.max(m, Math.abs(sim.x[i])); this.vm = Math.max(this.vm * (1 - 0.3 * dt), m, 1e-3);
    if (o.under) o.under(q);
    q.lineWidth = lw * 1.25;
    for (const g of c.segs) { q.strokeStyle = o.sel === g.w ? p.I : this.vcol(sim.v(c.ptNode[g.a])); q.beginPath(); q.moveTo(s.X(g.p[0]), s.Y(g.p[1])); q.lineTo(s.X(g.q[0]), s.Y(g.q[1])); q.stroke(); }
    for (const e of c.els) if (e.t !== 'W') this.part(e, sim, lw, o.sel === e, dt);
    for (const g of c.segs) this.dots([g.p, g.q], g.i, g, 'o', dt);
    c.pts.forEach((t, i) => { if (c.deg[i] >= 3) cv.dot(s.X(t[0]), s.Y(t[1]), lw * 1.7, p.ink); else if (o.ends && c.deg[i] === 1) { q.strokeStyle = p.ink; q.lineWidth = 1.5; q.fillStyle = p.panel; q.beginPath(); q.arc(s.X(t[0]), s.Y(t[1]), 3.5, 0, 7); q.fill(); q.stroke(); } });
    if (this.hover && this.at && !o.quiet) this.tip(this.hover, sim, c);
  }
  tip(e, sim, c) {
    const cv = this.cv, q = cv.ctx, p = this.pal, T = TYPES[e.t], rows = [T.n + (e.id && e.t !== 'P' ? ' ' + e.id.replace(/_/g, ' ') : '')];
    if (e.t === 'W') { const g = c.segs.find(k => k.w === e); if (!g) return; rows.push('Voltage ' + eng(sim.v(c.ptNode[g.a]), 'V'), 'Current ' + eng(Math.abs(g.i), 'A')); }
    else if (e.t === 'G') rows.push('0 V reference'); else if (e.t === 'P') rows[0] = (e.id || 'Probe') + ': ' + eng(sim.v(e.n[0]), 'V');
    else if (e.t === 'OA') rows.push('Output ' + eng(e.vd, 'V'), 'Output current ' + eng(-e.i, 'A'));
    else { const src = e.t === 'V'; rows.push('Voltage ' + eng(src ? -e.vd : e.vd, 'V'), 'Current ' + eng(e.i, 'A'), (e.vd * e.i < 0 ? 'Delivering ' : 'Absorbing ') + eng(Math.abs(e.vd * e.i), 'W')); if (e.t === 'SW') rows.push('Click to ' + (e.on ? 'open' : 'close')); }
    q.font = `500 13px ${EE.FONT}`; const w = Math.max(...rows.map(t => q.measureText(t).width)) + 20, h = rows.length * 18 + 10, x = Math.max(2, Math.min(cv.w - w - 2, this.at[0] + 14)), y = this.at[1] + h + 20 > cv.h ? Math.max(2, this.at[1] - h - 12) : this.at[1] + 16;
    q.fillStyle = p.panel; q.strokeStyle = p.ink; q.lineWidth = 1; q.beginPath(); q.roundRect(x, y, w, h, 5); q.fill(); q.stroke(); rows.forEach((t, i) => cv.text(t, x + 10, y + 15 + i * 18, { z: 13, w: i ? 500 : 600, c: p.ink }));
  }
  part(e, sim, lw, sel, dt) {
    const q = this.cv.ctx, p = this.pal, s = this.s, body = sel ? p.I : p.ink, L = (...a) => { q.beginPath(); for (let i = 0; i < a.length; i += 2) i ? q.lineTo(a[i], a[i + 1]) : q.moveTo(a[0], a[1]); q.stroke(); };
    const k = TYPES[e.t].k, vc = j => this.vcol(sim.v(e.n ? e.n[j] : 0)), circ = (x, y, r) => { q.beginPath(); q.arc(x, y, r, 0, 7); };
    q.save(); q.translate(this.X(e.x1), this.Y(e.y1)); q.scale(s, s); q.lineWidth = lw / s;
    if (e.t === 'G') { q.strokeStyle = body; L(0, 0, 0, 0.45); L(-0.5, 0.45, 0.5, 0.45); L(-0.32, 0.66, 0.32, 0.66); L(-0.13, 0.87, 0.13, 0.87); q.restore(); return; }
    if (e.t === 'P') { q.restore(); const x = this.X(e.x1), y = this.Y(e.y1), t = (e.id || '').replace(/_/g, ' '); q.font = `600 13px ${EE.FONT}`; const w = q.measureText(t).width + 12; this.cv.dot(x, y, lw * 2, body); q.fillStyle = body; q.beginPath(); q.roundRect(x - w / 2, y - 30, w, 20, 4); q.fill(); this.cv.text(t, x, y - 19.5, { a: 'center', z: 13, w: 600, c: p.panel }); return; }
    if (k === 3) { this.three(e, sim, L, circ, body, vc, dt); return; }
    const dx = e.x2 - e.x1, dy = e.y2 - e.y1, D = Math.hypot(dx, dy) || 1, M = D / 2, ang = Math.atan2(dy, dx); q.rotate(ang);
    const half = { R: 1, L: 1, C: 0.16, V: e.w === 'dc' ? 0.14 : 0.75, I: 0.75, B: 0.65, SW: 0.7, PS: 0.7, D: 0.36, LED: 0.36, Z: 0.36, AM: 0.7, VM: 0.7 }[e.t], hb = Math.min(half, M);
    q.strokeStyle = vc(0); L(0, 0, M - hb, 0); q.strokeStyle = vc(1); L(M + hb, 0, D, 0); q.strokeStyle = body; q.fillStyle = body;
    const up = f => { q.save(); q.translate(M, 0); q.rotate(-ang); f(); q.restore(); };
    switch (e.t) {
      case 'R': { const a = [M - hb, 0]; for (let i = 0; i < 6; i++) a.push(M - hb + hb * 2 * (i + 0.5) / 6, i % 2 ? 0.34 : -0.34); a.push(M + hb, 0); const w = this.o.pn ? Math.min(1, Math.abs(e.vd * e.i) / this.o.pn) : 0; if (w > 0.02) { q.strokeStyle = alpha(p.I, 0.5 * w); q.lineWidth = lw / s * 5; L(...a); q.lineWidth = lw / s; q.strokeStyle = body; } L(...a); break; }
      case 'L': for (let i = 0; i < 4; i++) { q.beginPath(); q.arc(M - hb + hb * 2 * (i + 0.5) / 4, 0, hb / 4, Math.PI, 0); q.stroke(); } break;
      case 'C': q.lineWidth = lw / s * 1.5; q.strokeStyle = vc(0); L(M - 0.16, -0.62, M - 0.16, 0.62); q.strokeStyle = vc(1); L(M + 0.16, -0.62, M + 0.16, 0.62); break;
      case 'B': { const g = Math.min(1, Math.abs(e.vd * e.i) / (this.o.pn || 0.25)); if (g > 0.01) { const r = q.createRadialGradient(M, 0, 0.2, M, 0, 0.7 + 1.1 * g); r.addColorStop(0, alpha(p.lamp, 0.95 * Math.sqrt(g))); r.addColorStop(1, alpha(p.lamp, 0)); q.fillStyle = r; circ(M, 0, 1.9); q.fill(); } circ(M, 0, 0.65); q.stroke(); const a = 0.46; L(M - a, -a, M + a, a); L(M - a, a, M + a, -a); break; }
      case 'V': if (e.w === 'dc') { q.lineWidth = lw / s * 1.3; L(M + 0.14, -0.7, M + 0.14, 0.7); q.lineWidth = lw / s * 2.4; L(M - 0.14, -0.36, M - 0.14, 0.36); q.lineWidth = lw / s; L(M + 0.55, -0.62, M + 0.55, -0.26); L(M + 0.37, -0.44, M + 0.73, -0.44); }
        else { circ(M, 0, 0.75); q.stroke(); up(() => { q.beginPath(); for (let i = 0; i <= 24; i++) { const x = i / 24, y = EE.wave({ v: -0.3, w: e.w === 'pul' ? 'sqr' : e.w, f: 1, duty: 0.5 }, x * 0.999); i ? q.lineTo(-0.42 + 0.84 * x, y) : q.moveTo(-0.42, y); } q.stroke(); }); L(M + 1.05, -0.5, M + 1.05, -0.18); L(M + 0.89, -0.34, M + 1.21, -0.34); } break;
      case 'I': circ(M, 0, 0.75); q.stroke(); L(M - 0.42, 0, M + 0.42, 0); L(M + 0.12, -0.26, M + 0.42, 0, M + 0.12, 0.26); break;
      case 'SW': case 'PS': { const h = e.on ? 0 : 0.62; circ(M - 0.7, 0, 0.11); q.fill(); circ(M + 0.7, 0, 0.11); q.fill(); q.lineWidth = lw / s * 1.5; L(M - 0.7, 0, M + 0.66 - h * 0.25, -h); break; }
      case 'D': case 'LED': case 'Z': {
        if (e.t === 'LED') { const g = Math.min(1, Math.max(0, e.i) / 0.015); if (g > 0.01) { const r = q.createRadialGradient(M, 0, 0.1, M, 0, 1.5); r.addColorStop(0, alpha(p.I, 0.9 * Math.sqrt(g))); r.addColorStop(1, alpha(p.I, 0)); q.fillStyle = r; circ(M, 0, 1.5); q.fill(); q.fillStyle = body; } }
        q.beginPath(); q.moveTo(M - 0.36, -0.44); q.lineTo(M + 0.36, 0); q.lineTo(M - 0.36, 0.44); q.closePath(); q.fill();
        if (e.t === 'Z') L(M + 0.58, -0.5, M + 0.36, -0.44, M + 0.36, 0.44, M + 0.14, 0.5); else L(M + 0.36, -0.46, M + 0.36, 0.46);
        if (e.t === 'LED') for (const o of [0, 0.34]) { L(M + o - 0.05, -0.62, M + o + 0.3, -1.02); L(M + o + 0.08, -0.98, M + o + 0.3, -1.02, M + o + 0.28, -0.8); } break;
      }
      case 'AM': case 'VM': q.fillStyle = p.panel; circ(M, 0, 0.7); q.fill(); q.stroke(); break;
    }
    q.restore(); if (this.o.bare) return;
    const mx = this.X(e.x1 + dx / 2), my = this.Y(e.y1 + dy / 2); if (e.t === 'AM' || e.t === 'VM') this.cv.text(e.t[0], mx, my + 1, { a: 'center', z: Math.max(13, s * 0.62), w: 600, c: p.ink });
    const [id, val, hz] = this.label(e), side = e.ls || 1, z = Math.max(13, Math.min(15, s * 0.5)), off = { R: 0.5, L: 0.4, C: 0.8, V: 0.95, I: 0.95, B: 0.85, AM: 0.85, VM: 0.85, SW: 0.85, PS: 0.85, LED: 1.15 }[e.t] || 0.65;
    if (Math.abs(dy) > Math.abs(dx)) { const x = mx + side * (off * s + 3), a = side > 0 ? 'left' : 'right', rows = [id, val, hz].filter(Boolean); rows.forEach((t, i) => this.cv.text(t, x, my + 0.5 + (i - (rows.length - 1) / 2) * 17, { a, z, w: t === id ? 600 : 500, c: p.ink })); }
    else { const y = my - side * (off * s + 7), g = id && val ? '  ' : ''; if (id || val) this.cv.text(id + g + val + (hz ? ', ' + hz : ''), mx, y, { a: 'center', z, c: p.ink }); }
    const P1 = [e.x1, e.y1], P2 = [e.x2, e.y2], at = d => [e.x1 + dx * d / D, e.y1 + dy * d / D];
    if (e.t === 'C' || (e.t === 'V' && e.w === 'dc')) { this.dots([P1, at(M - hb)], e.i, e, 'o1', dt); this.dots([at(M + hb), P2], e.i, e, 'o2', dt); }
    else if (e.t !== 'AM' && e.t !== 'VM') this.dots([P1, P2], e.i, e, 'o1', dt); else { this.dots([P1, at(M - hb)], e.i, e, 'o1', dt); this.dots([at(M + hb), P2], e.i, e, 'o2', dt); }
  }
  three(e, sim, L, circ, body, vc, dt) {
    const q = this.cv.ctx, t = terminals(e), m = e.mi ? -1 : 1, [A, B, K] = t.map(([x, y]) => [(x - e.x1) * m, y - e.y1]), p = this.pal; q.scale(m, 1);
    const arrow = (x, y, a, r = 0.34) => { q.beginPath(); q.moveTo(x, y); q.lineTo(x - r * Math.cos(a - 0.5), y - r * Math.sin(a - 0.5)); q.lineTo(x - r * Math.cos(a + 0.5), y - r * Math.sin(a + 0.5)); q.fill(); };
    let paths;
    if (e.t === 'OA') {
      q.strokeStyle = vc(0); L(0, A[1], 0.6, A[1]); q.strokeStyle = vc(1); L(0, B[1], 0.6, B[1]); q.strokeStyle = vc(2); L(3.4, 0, 4, 0);
      q.strokeStyle = body; q.fillStyle = alpha(p.panel, 0.6); q.beginPath(); q.moveTo(0.6, -1.9); q.lineTo(3.4, 0); q.lineTo(0.6, 1.9); q.closePath(); q.fill(); q.stroke();
      L(0.85, A[1], 1.25, A[1]); L(0.85, B[1], 1.25, B[1]); L(1.05, B[1] - 0.2, 1.05, B[1] + 0.2); paths = [null, null, [[e.x1 + 4 * m, e.y1], [e.x1 + 3.4 * m, e.y1]]];
    } else if (e.t === 'NPN' || e.t === 'PNP') {
      const yc = Math.sign(B[1]), ye = -yc; q.strokeStyle = vc(0); L(0, 0, 1.1, 0); q.strokeStyle = vc(1); L(1.1, 0.35 * yc, 2, 1.1 * yc, 2, 2 * yc); q.strokeStyle = vc(2); L(1.1, 0.35 * ye, 2, 1.1 * ye, 2, 2 * ye);
      q.strokeStyle = q.fillStyle = body; const w = q.lineWidth; q.lineWidth = w * 1.9; L(1.1, -0.75, 1.1, 0.75); q.lineWidth = w; circ(1.45, 0, 1.12); q.stroke();
      const a = Math.atan2(0.75 * ye, 0.9); if (e.t === 'NPN') arrow(1.82, 0.95 * ye, a); else arrow(1.2, 0.43 * ye, a + Math.PI);
      const g = (x, y) => [e.x1 + x * m, e.y1 + y]; paths = [[t[0], g(1.1, 0)], [t[1], g(2, 1.1 * yc), g(1.1, 0.35 * yc)], [t[2], g(2, 1.1 * ye), g(1.1, 0.35 * ye)]];
    } else {
      const yd = Math.sign(B[1]), ys = -yd; q.strokeStyle = vc(0); L(0, 0, 0.85, 0); L(0.85, -0.65, 0.85, 0.65); q.strokeStyle = vc(1); L(1.15, 0.55 * yd, 2, 0.55 * yd, 2, 2 * yd); q.strokeStyle = vc(2); L(1.15, 0.55 * ys, 2, 0.55 * ys, 2, 2 * ys); L(1.15, 0, 2, 0, 2, 0.55 * ys);
      q.strokeStyle = q.fillStyle = body; const w = q.lineWidth; q.lineWidth = w * 1.7; for (const y of [-0.55, 0, 0.55]) L(1.15, y - 0.2, 1.15, y + 0.2); q.lineWidth = w; circ(1.45, 0, 1.15); q.stroke(); if (e.t === 'NMOS') arrow(1.24, 0, Math.PI); else arrow(1.75, 0, 0);
      const g = (x, y) => [e.x1 + x * m, e.y1 + y]; paths = [null, [t[1], g(2, 0.55 * yd), g(1.15, 0.55 * yd)], [t[2], g(2, 0.55 * ys), g(1.15, 0.55 * ys)]];
    }
    q.restore(); if (this.o.bare) return; paths.forEach((w, j) => { if (w) this.dots(w, e.ti ? e.ti[j] : 0, e, 'o' + j, dt); });
    if (e.id && !/^_/.test(e.id)) this.cv.text(e.id.replace(/_/g, ' '), this.X(e.x1 + (e.t === 'OA' ? 2 : 2.9) * m), this.Y(e.y1 + (e.t === 'OA' ? 2.1 : 0)), { a: e.t === 'OA' ? 'center' : m > 0 ? 'left' : 'right', z: 14, w: 600, c: p.ink });
  }
}
EE.View = View;
})();
