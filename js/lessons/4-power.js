(function () {
'use strict';
const EE = window.EE, { eng, C, alpha, mix, pick, rnd, choose, part, lesson } = EE, T = String.raw, TAU = Math.PI * 2;

part('Fields and machines', 'The physics behind the parts: electric and magnetic fields, transformers, motors and waves on wires.');

lesson({
  id: 'fields', t: 'Electric fields and potential', g: 'Charges fill the space around them with a field. Voltage is the height map of that field.',
  sim(ui) {
    const A = ui.choice('A', 'Shading', [['v', 'Voltage map'], ['n', 'Lines only']]); let q = [[0.33, 0.5, 1], [0.67, 0.5, -1]], drag = null, at = null;
    const cv = ui.canvas({ ratio: 0.58, max: 430, aria: 'Charges with their field lines. Drag the charges.' }); cv.el.style.touchAction = 'none';
    const set = a => { q = a.map(x => [...x]); ui.dirty = true; };
    ui.button('Dipole', () => set([[0.33, 0.5, 1], [0.67, 0.5, -1]])); ui.button('Two alike', () => set([[0.33, 0.5, 1], [0.67, 0.5, 1]])); ui.button('Capacitor plates', () => set([...Array(7)].flatMap((_, i) => [[0.26 + i * 0.08, 0.36, 1], [0.26 + i * 0.08, 0.64, -1]]))); ui.button('Add +', () => { q.push([0.5, 0.22, 1]); }); ui.button('Add −', () => { q.push([0.5, 0.78, -1]); }); ui.button('Remove last', () => { if (q.length > 1) q.pop(); });
    // the canvas is 1 m wide, each charge is 1 nC
    const F = (x, y) => { let ex = 0, ey = 0, v = 0; for (const c of q) { const dx = x - c[0] * cv.w, dy = y - c[1] * cv.h, r2 = Math.max(36, dx * dx + dy * dy) / cv.w ** 2, r = Math.sqrt(r2), k = 8.99 * c[2]; ex += k * dx / cv.w / r2 / r; ey += k * dy / cv.w / r2 / r; v += k / r; } return [ex, ey, v]; };
    const near = (x, y) => { let b = -1, d = 24; q.forEach((c, i) => { const r = Math.hypot(x - c[0] * cv.w, y - c[1] * cv.h); if (r < d) { d = r; b = i; } }); return b; };
    cv.el.addEventListener('pointerdown', e => { const i = near(...cv.pos(e)); if (i >= 0) { drag = i; cv.el.setPointerCapture(e.pointerId); } at = cv.pos(e); ui.dirty = true; });
    cv.el.addEventListener('pointermove', e => { at = cv.pos(e); if (drag !== null && q[drag]) { q[drag][0] = Math.max(0.03, Math.min(0.97, at[0] / cv.w)); q[drag][1] = Math.max(0.05, Math.min(0.95, at[1] / cv.h)); } cv.el.style.cursor = drag !== null ? 'grabbing' : near(...at) >= 0 ? 'grab' : 'crosshair'; ui.dirty = true; });
    for (const k of ['pointerup', 'pointercancel']) cv.el.addEventListener(k, () => { drag = null; }); cv.el.addEventListener('pointerleave', () => { if (drag === null) at = null; ui.dirty = true; });
    const P = () => at || [cv.w * 0.5, cv.h * 0.3]; ui.read('Field at the probe', () => { const f = F(...P()); return eng(Math.hypot(f[0], f[1]), 'V/m'); }, 'I'); ui.read('Voltage at the probe', () => eng(F(...P())[2], 'V'), 'V'); ui.read('Charges', () => `${q.filter(c => c[2] > 0).length} positive, ${q.filter(c => c[2] < 0).length} negative`);
    const tmp = document.createElement('canvas'), N = 96;
    ui.draw(() => {
      const c = cv.clear(), { w, h } = cv, M = Math.max(8, Math.round(N * h / w)); if (A() === 'v') { tmp.width = N; tmp.height = M; const t = tmp.getContext('2d'), im = t.createImageData(N, M), a = EE.rgb(C.panel), p = EE.rgb(C.V), n = EE.rgb(C.T); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const v = F((i + 0.5) / N * w, (j + 0.5) / M * h)[2], k = Math.min(0.62, 0.3 * Math.log10(1 + Math.abs(v) / 6)), z = v > 0 ? p : n, o = (j * N + i) * 4; for (let d = 0; d < 3; d++) im.data[o + d] = a[d] + (z[d] - a[d]) * k; im.data[o + 3] = 255; } t.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(tmp, 0, 0, w, h); }
      const pos = q.filter(x => x[2] > 0), sgn = pos.length ? 1 : -1, from = pos.length ? pos : q, per = Math.max(6, Math.round(16 - from.length)); c.strokeStyle = C.ink; c.lineWidth = 1.3; c.fillStyle = C.ink;
      for (const s of from) for (let k = 0; k < per; k++) { const a = (k + 0.5) / per * TAU; let x = s[0] * w + 13 * Math.cos(a), y = s[1] * h + 13 * Math.sin(a); c.beginPath(); c.moveTo(x, y); let n = 0, mid = null; for (; n < 900; n++) { const f = F(x, y), m = Math.hypot(f[0], f[1]) || 1, x2 = x + sgn * f[0] / m * 2, y2 = y + sgn * f[1] / m * 2, g = F(x2, y2), l = Math.hypot(g[0], g[1]) || 1; x += sgn * 4 * g[0] / l; y += sgn * 4 * g[1] / l; c.lineTo(x, y); if (n === 22) mid = [x, y, Math.atan2(g[1], g[0])]; if (x < -40 || y < -40 || x > w + 40 || y > h + 40) break; if (q.some(z => z !== s && z[2] * sgn < 0 && Math.hypot(x - z[0] * w, y - z[1] * h) < 12)) break; } c.stroke(); if (mid) { const [mx, my, t] = mid; c.beginPath(); c.moveTo(mx + 6 * Math.cos(t), my + 6 * Math.sin(t)); c.lineTo(mx - 6 * Math.cos(t - 0.5), my - 6 * Math.sin(t - 0.5)); c.lineTo(mx - 6 * Math.cos(t + 0.5), my - 6 * Math.sin(t + 0.5)); c.fill(); } }
      for (const z of q) { const x = z[0] * w, y = z[1] * h; cv.dot(x, y, 14, C.panel); cv.dot(x, y, 12, z[2] > 0 ? C.V : C.T); cv.text(z[2] > 0 ? '+' : '−', x, y + 1, { a: 'center', z: 19, w: 700, c: C.panel }); }
      if (drag === null) { const [x, y] = P(), f = F(x, y), m = Math.hypot(f[0], f[1]) || 1, L = Math.min(70, 16 + 14 * Math.log10(1 + m / 10)); cv.arrow(x, y, x + f[0] / m * L, y + f[1] / m * L, C.I, 3.5); cv.dot(x, y, 4, C.I); }
    });
  },
  tr: ['Drag the charges. Lines leave + and end on −, and they never cross.', 'Press Capacitor plates. Between the plates the lines run straight and even: a uniform field. Outside it nearly vanishes.', 'Press Two alike and move the probe to the midpoint. The field is zero there, yet the voltage is not.'],
  b: T`A charge pushes on every other charge with a force that falls with the square of distance (Coulomb's law). The **electric field** $\mathbf E$ is that force per unit charge, and it exists in space whether or not anything is there to feel it.

**Potential** is energy per unit charge, in volts. The field points downhill and is steepest where the voltage changes fastest:

$$\mathbf E=-\nabla V$$

So the field can be stated in volts per metre. Air breaks down at about 3 MV/m, or 3 kV per millimetre, which tells you how long a spark can be.

## Gauss's law

The total field coming out of a closed surface equals the charge inside divided by $\varepsilon$. For symmetric shapes this gives the answer in one line. Between parallel plates, $E=\dfrac{Q}{\varepsilon A}$ everywhere, so $V=Ed$ and $C=\dfrac{\varepsilon A}{d}$: the capacitor formula from part 2.

## Conductors

Inside a conductor at rest the field is zero, because charges move until it is. A metal box therefore screens what is inside it (a Faraday cage), and charge crowds at sharp points, where the field is strongest. That is how lightning rods work.`,
  f: [[T`F=\dfrac{q_1q_2}{4\pi\varepsilon_0r^2}`, "Coulomb's law"], [T`E=\dfrac Vd`, 'Uniform field'], [T`\oint\mathbf E\cdot d\mathbf A=\dfrac{Q}{\varepsilon_0}`, "Gauss's law"], [T`C=\dfrac{\varepsilon_0\varepsilon_rA}{d}`, 'Parallel plates'], [T`u=\tfrac12\varepsilon E^2`, 'Energy per volume']],
  x: ['Two circuit-board layers of 10 cm² overlap with 0.2 mm of FR-4 between them (relative permittivity 4.4). What is their capacitance?', T`$C=\dfrac{8.85\times10^{-12}\times4.4\times10^{-3}}{2\times10^{-4}}=195$ pF. Free decoupling, with almost no inductance. Good boards put power and ground planes close together on purpose.`],
  m: 'Assuming zero field means zero voltage. Field is the slope, and a flat plateau has no slope at any height. Inside a charged metal shell the field is zero and the voltage may be thousands.',
  deep: T`The four **Maxwell equations** contain all of classical electromagnetism. Gauss for $\mathbf E$ and for $\mathbf B$ (no magnetic charges), Faraday ($\nabla\times\mathbf E=-\partial\mathbf B/\partial t$) and Ampère–Maxwell ($\nabla\times\mathbf H=\mathbf J+\partial\mathbf D/\partial t$). Combine the last two in empty space and out falls a wave equation with speed $1/\sqrt{\mu_0\varepsilon_0}=3\times10^8$ m/s. Kirchhoff's laws are the low-frequency limit, valid while the circuit is much smaller than a wavelength.`,
  d: [
    () => { const V = pick([5, 12, 100, 1000]), d = pick([0.1, 0.5, 1, 2]); return { q: `${V} V is applied across plates ${d} mm apart. What is the field between them?`, a: V / d, u: 'kV/m', s: T`$E=V/d=${V}/${d}\text{ mm}=${EE.fix(V / d)}$ kV/m` }; },
    () => { const a = pick([1, 2, 5, 10]), b = pick([2, 3, 4, 8]), r = pick([1, 2, 3, 5]), f = 8.99e9 * a * b * 1e-12 / (r * r / 1e4); return { q: T`What force acts between charges of ${a} µC and ${b} µC, ${r} cm apart? Use $k=8.99\times10^9$.`, a: f, u: 'N', s: T`$\dfrac{kq_1q_2}{r^2}=${EE.fix(f)}$ N` }; },
    () => { const k = pick([2, 3, 4]); return choose(`The plates of a capacitor are moved ${k} times further apart. What happens to the capacitance?`, [`It falls to 1/${k}`, `It rises ${k} times`, `It falls to 1/${k * k}`, 'It does not change'], T`$C=\varepsilon A/d$ is inversely proportional to the gap.`); }]
});

lesson({
  id: 'induction', t: 'Magnetism and induction', g: 'A changing magnetic field pushes current round a loop. Every generator on Earth runs on that.',
  sim(ui) {
    const auto = ui.toggle('auto', 'Swing the magnet automatically', true), F = ui.slider('F', 'Swing speed', { min: 0.2, max: 3, v: 0.7, step: 0.05, u: 'Hz' }), N = ui.slider('N', 'Turns on the coil', { min: 50, max: 1000, v: 400, step: 50, fmt: v => String(v) });
    const cv = ui.canvas({ ratio: 0.38, max: 280, aria: 'A magnet moving through a coil connected to a lamp' }), a = ui.chart({ title: 'Flux through each turn', x: [-6, 0], y: [0, 0.55e-3], ux: 's', uy: 'Wb', min: 120, ratio: 0.2 }), b = ui.chart({ title: 'Induced voltage', x: [-6, 0], y: [-5, 5], ux: 's', uy: 'V', min: 140, ratio: 0.24 });
    cv.el.style.touchAction = 'none'; let x = -0.15, ph = -1, t = 0, drag = false, px = x, e = 0, H = []; const phi = x => 5e-4 / (1 + (x / 0.04) ** 2) ** 1.5, X = v => cv.w * 0.5 + v * cv.w * 2.1;
    cv.el.addEventListener('pointerdown', k => { drag = true; if (auto()) auto.set(false); cv.el.setPointerCapture(k.pointerId); }); cv.el.addEventListener('pointermove', k => { if (drag) x = Math.max(-0.2, Math.min(0.2, (cv.pos(k)[0] / cv.w - 0.5) / 2.1)); }); for (const k of ['pointerup', 'pointercancel']) cv.el.addEventListener(k, () => { drag = false; }); cv.el.style.cursor = 'grab';
    ui.read('Flux per turn', () => eng(phi(x), 'Wb')); ui.read('Induced voltage', () => eng(e, 'V'), 'V'); ui.read('Largest in view', () => eng(Math.max(...H.map(p => Math.abs(p[2])), 0), 'V'));
    ui.animate(dt => {
      if (auto() && dt) { ph += dt * TAU * F(); x = 0.17 * Math.sin(ph); } if (dt) { t += dt; const n = -N() * (phi(x) - phi(px)) / dt; e += (n - e) * (auto() ? 1 : 0.35); px = x; H.push([t, phi(x), e]); while (H.length && H[0][0] < t - 6) H.shift(); }
      const q = cv.clear(), { w, h } = cv, cy = h * 0.56, r = h * 0.3, turns = 9, cw = w * 0.2, mx = X(x), mw = w * 0.17, mh = h * 0.2, g = Math.min(1, Math.abs(e) / 4);
      q.lineWidth = 4; q.strokeStyle = mix('#b5623a', C.panel, 0.45); for (let i = 0; i < turns; i++) { const cx = w / 2 - cw / 2 + cw * i / (turns - 1); q.beginPath(); q.ellipse(cx, cy, r * 0.28, r, 0, Math.PI / 2, Math.PI * 1.5); q.stroke(); }
      q.strokeStyle = alpha(C.V, 0.55); q.lineWidth = 1.5; for (const s of [1, -1]) for (const k of [0.5, 0.95, 1.5]) { q.beginPath(); q.ellipse(mx, cy + s * mh * 0.5 * (0.6 + k), mw * (0.5 + 0.28 * k), mh * 0.5 * k + 4, 0, 0, 7); q.stroke(); }
      q.fillStyle = '#c8332a'; q.fillRect(mx, cy - mh / 2, mw / 2, mh); q.fillStyle = '#6b7480'; q.fillRect(mx - mw / 2, cy - mh / 2, mw / 2, mh); cv.text('N', mx + mw / 4, cy + 1, { a: 'center', w: 700, z: 18, c: '#fff' }); cv.text('S', mx - mw / 4, cy + 1, { a: 'center', w: 700, z: 18, c: '#fff' });
      q.lineWidth = 4; q.strokeStyle = '#c9703f'; for (let i = 0; i < turns; i++) { const cx = w / 2 - cw / 2 + cw * i / (turns - 1); q.beginPath(); q.ellipse(cx, cy, r * 0.28, r, 0, -Math.PI / 2, Math.PI / 2); q.stroke(); }
      const ly = h * 0.11, lx = w / 2; q.lineWidth = 2.5; q.beginPath(); q.moveTo(w / 2 - cw / 2, cy - r); q.lineTo(w / 2 - cw / 2, ly); q.lineTo(lx - 13, ly); q.moveTo(lx + 13, ly); q.lineTo(w / 2 + cw / 2, ly); q.lineTo(w / 2 + cw / 2, cy - r); q.stroke(); if (g > 0.02) { const rg = q.createRadialGradient(lx, ly, 2, lx, ly, 14 + 34 * g); rg.addColorStop(0, alpha(C.lamp, 0.95)); rg.addColorStop(1, alpha(C.lamp, 0)); q.fillStyle = rg; q.beginPath(); q.arc(lx, ly, 48, 0, 7); q.fill(); } q.strokeStyle = C.ink; q.beginPath(); q.arc(lx, ly, 13, 0, 7); q.moveTo(lx - 9, ly - 9); q.lineTo(lx + 9, ly + 9); q.moveTo(lx + 9, ly - 9); q.lineTo(lx - 9, ly + 9); q.stroke();
      cv.text(auto() ? 'drag the magnet to take over' : 'drag the magnet', w - 12, h - 12, { a: 'right', z: 13, c: C.muted }); const m = Math.max(1, ...H.map(p => Math.abs(p[2]))) * 1.15; a.draw({ series: [{ c: 'T', p: H.map(p => [p[0] - t, p[1]]) }] }); b.draw({ y: [-m, m], series: [{ c: 'V', p: H.map(p => [p[0] - t, p[2]]) }] });
    });
  },
  tr: ['Compare the two charts. Voltage is zero exactly when flux peaks: it follows the change, not the amount.', 'Drag the magnet in and hold it still. Maximum flux, no voltage at all.', 'Double the swing speed, then double the turns. Each doubles the voltage.'],
  b: T`Moving charge makes a magnetic field. A current $I$ in a long wire makes circles of field around it, and winding the wire into a coil adds the contributions up. Put iron inside and the field grows hundreds or thousands of times.

**Flux** $\Phi$ is the amount of field passing through a loop, $B\times A$.

## Faraday's law

A changing flux induces a voltage round the loop, once for every turn:

$$e=-N\frac{d\Phi}{dt}$$

The minus sign is **Lenz's law**. The induced current always opposes the change that caused it. Push a magnet in and the coil pushes back, so you must do work, and that work becomes the electrical energy. There is no free lunch in a generator.

## Force on a current

A wire carrying current in a field is pushed sideways: $F=BIL$. That is a motor. The same wire moved through the field generates a voltage: $e=BLv$. That is a generator. Every electrical machine is both at once, and only the direction of energy flow changes.`,
  f: [[T`e=-N\dfrac{d\Phi}{dt}`, "Faraday's law"], [T`F=BIL`, 'Force on a wire'], [T`e=BLv`, 'Voltage in a moving wire'], [T`B=\dfrac{\mu_0I}{2\pi r}`, 'Field of a long wire'], [T`\Phi=\dfrac{NI}{\mathcal R},\ \mathcal R=\dfrac{\ell}{\mu A}`, 'Magnetic circuit']],
  x: ['A generator coil of 200 turns and 0.05 m² spins at 50 rev/s in a 0.3 T field. What is its peak voltage?', T`Flux is $BA\cos\omega t$, so $e=NBA\omega\sin\omega t$. Peak: $200\times0.3\times0.05\times314=942$ V, or 666 V RMS.`],
  m: 'Expecting a steady magnet to produce a voltage. Only change does. It is also why a transformer connected to DC gives nothing and burns out.',
  deep: T`A magnetic core is solved like a circuit: magnetomotive force $NI$ plays voltage, flux plays current, and **reluctance** plays resistance. An air gap has huge reluctance, so a tiny gap dominates, linearises the core and stores most of the energy, which is why inductors for converters are gapped. Iron also loses energy each cycle through **hysteresis** ($\propto f$) and **eddy currents** ($\propto f^2$). Thin insulated laminations break up the eddies at 50 Hz, and ferrite does the job at 100 kHz.`,
  d: [
    () => { const N = pick([50, 100, 200, 500]), p = pick([2, 5, 10]), t = pick([5, 10, 20, 50]); return { q: `Flux through a ${N}-turn coil changes by ${p} mWb in ${t} ms. What is the size of the induced voltage?`, a: N * p / t, u: 'V', s: T`$N\,\Delta\Phi/\Delta t=${N}\times${p}/${t}=${EE.fix(N * p / t)}$ V` }; },
    () => { const B = pick([0.2, 0.5, 1, 1.2]), I = pick([5, 10, 20]), L = pick([0.1, 0.2, 0.5]); return { q: `A ${L} m wire carries ${I} A across a ${B} T field. What force does it feel?`, a: B * I * L, u: 'N', s: T`$BIL=${B}\times${I}\times${L}=${EE.fix(B * I * L)}$ N` }; },
    () => choose('A magnet falls through a copper tube far more slowly than through plastic. Why?', ['Currents induced in the copper oppose its motion', 'Copper is magnetic and attracts it', 'Air is trapped in the copper tube', 'The magnet loses its magnetism'], "Lenz's law: the eddy currents make a field that resists the change, which brakes the magnet.")]
});

lesson({
  id: 'transformers', t: 'Transformers', g: 'Two coils sharing one core trade voltage for current in the ratio of their turns.',
  sim(ui) {
    const V = ui.slider('V', 'Primary voltage', { min: 20, max: 400, v: 230, step: 5, u: 'V' }), a = ui.slider('a', 'Primary turns', { min: 100, max: 1000, v: 920, step: 20, fmt: v => String(v) }), b = ui.slider('b', 'Secondary turns', { min: 10, max: 1000, v: 50, step: 10, fmt: v => String(v) }), R = ui.slider('R', 'Load resistance', { min: 0.05, max: 1000, v: 0.3, log: 1, u: 'Ω' });
    const S = 1000, Pi = 12, e2 = () => V() * b() / a(), rw = () => 0.025 * e2() ** 2 / S, is = () => e2() / (R() + rw()), vs = () => is() * R(), x = () => e2() * is() / S, ip = () => is() * b() / a() + Pi / V(), eff = k => k * S / (k * S + Pi + 25 * k * k);
    const cv = ui.canvas({ ratio: 0.42, max: 320, aria: 'Transformer core with two windings' }), ch = ui.chart({ title: 'Efficiency against load', x: [0, 1.5], y: [80, 100], uy: '%', fx: v => EE.fix(v * 100) + '%', min: 150 }); let ph = 0;
    ui.read('Secondary voltage', () => eng(vs(), 'V'), 'V'); ui.read('Secondary current', () => eng(is(), 'A'), 'I'); ui.read('Primary current', () => eng(ip(), 'A'), 'I'); ui.read('Load seen from the primary', () => eng(R() * (a() / b()) ** 2, 'Ω')); ui.read('Load on a 1 kVA unit', () => EE.fix(x() * 100) + '%' + (x() > 1.05 ? ': overloaded' : '')); ui.read('Efficiency', () => EE.fix(eff(x()) * 100) + '%');
    ui.animate(dt => {
      ph += dt * 3; const q = cv.clear(), { w, h } = cv, cw = Math.min(w * 0.5, h * 1.15, w - 176), x0 = (w - cw) / 2, y0 = h * 0.1, ch2 = h * 0.8, t = Math.min(h * 0.17, cw * 0.17), f = Math.sin(ph);
      q.fillStyle = mix(C.muted, C.panel, 0.45); q.beginPath(); q.rect(x0, y0, cw, ch2); q.rect(x0 + cw - t, y0 + t, -(cw - 2 * t), ch2 - 2 * t); q.fill('evenodd'); q.strokeStyle = alpha(C.T, Math.abs(f)); q.lineWidth = 3; q.beginPath(); q.roundRect(x0 + t / 2, y0 + t / 2, cw - t, ch2 - t, 6); q.stroke(); const ar = f > 0 ? 1 : -1; if (Math.abs(f) > 0.15) { cv.arrow(w / 2 - ar * 18, y0 + t / 2, w / 2 + ar * 18, y0 + t / 2, C.T, 3); cv.arrow(w / 2 + ar * 18, y0 + ch2 - t / 2, w / 2 - ar * 18, y0 + ch2 - t / 2, C.T, 3); } cv.text('shared flux', w / 2, y0 + ch2 / 2, { a: 'center' });
      const coil = (cx, n, k, c) => { const m = Math.max(2, Math.min(22, Math.round(n / 42))), H = ch2 - 2 * t - 16, s = H / m; q.strokeStyle = c; q.lineWidth = Math.max(2, Math.min(7, s * 0.5)); for (let i = 0; i < m; i++) { const y = y0 + t + 8 + s * (i + 0.5); q.beginPath(); q.moveTo(cx - t * 0.68, y - s * 0.15); q.lineTo(cx + t * 0.68, y + s * 0.15); q.stroke(); } const yt = y0 + t + 8 + s * 0.5, yb = y0 + t + 8 + H - s * 0.5; q.lineWidth = 2.5; q.beginPath(); q.moveTo(cx + k * t * 0.68, yt); q.lineTo(k < 0 ? 14 : w - 14, yt); q.moveTo(cx + k * t * 0.68, yb); q.lineTo(k < 0 ? 14 : w - 14, yb); q.stroke(); return [yt, yb]; };
      const [p1, p2] = coil(x0 + t / 2, a(), -1, C.V), [s1, s2] = coil(x0 + cw - t / 2, b(), 1, C.I); const mid = (a, b) => Math.abs(b - a) > 78 ? (a + b) / 2 : Math.max(a, b) + 38, side = (x1, al, ls, y) => ls.forEach((s, i) => cv.text(s, x1, y + (i - (ls.length - 1) / 2) * 20, { a: al, w: i ? 500 : 600, z: 15 })); side(14, 'left', [eng(V(), 'V'), eng(ip(), 'A'), a() + ' turns'], mid(p1, p2)); side(w - 14, 'right', [eng(vs(), 'V'), eng(is(), 'A'), b() + ' turns'], mid(s1, s2));
      ch.draw({ series: [{ c: 'P', f: k => k > 0.001 ? eff(k) * 100 : NaN }], pts: [{ x: Math.min(1.5, x()), y: Math.max(80, eff(x()) * 100), c: 'P', n: EE.fix(eff(x()) * 100) + '%' }] });
    });
  },
  tr: ['Halve the secondary turns. Voltage halves. With the same load, current halves as well.', 'Make the secondary larger than the primary. Voltage steps up, and the primary draws more current to pay for it.', 'Find the load with the best efficiency. It is where copper loss equals iron loss, near 69% of rating here.'],
  b: T`Wind two coils on one iron core and feed the first with AC. Both coils share the same changing flux, so by Faraday's law each turn has the same voltage on it. Voltages therefore divide in the ratio of turns:

$$\frac{V_s}{V_p}=\frac{N_s}{N_p}=\frac{I_p}{I_s}$$

Energy is conserved, so current goes the other way. Step voltage down ten times and ten times the current is available.

## Reflected impedance

Because voltage and current scale in opposite directions, a load $R$ on the secondary looks like $R(N_p/N_s)^2$ from the primary. This is used to match impedances: an 8 Ω loudspeaker can be made to look like 5 kΩ to a valve amplifier.

## Losses

- **Copper loss**, $I^2R$ in the windings. Grows with the square of load.
- **Iron loss**, hysteresis and eddy currents. Constant whenever it is plugged in, even with no load.

Small units reach 80 to 95%. Grid transformers exceed 99%, and at their size the remaining 1% still needs oil and fans.

Isolation is a second gift: no wire joins the two sides, so the output can be safe to touch even when the input is mains.`,
  f: [[T`\dfrac{V_s}{V_p}=\dfrac{N_s}{N_p}=\dfrac{I_p}{I_s}`, 'Turns ratio'], [T`R'=R\left(\dfrac{N_p}{N_s}\right)^2`, 'Reflected load'], [T`V_{rms}=4.44\,fNB_{max}A`, 'Transformer EMF equation'], [T`\eta=\dfrac{P_{out}}{P_{out}+P_{Cu}+P_{Fe}}`, 'Efficiency']],
  x: [T`A 230 V, 50 Hz transformer has a core area of 10 cm² and should peak at 1.2 T. How many primary turns?`, T`$N=\dfrac{230}{4.44\times50\times1.2\times10^{-3}}=863$ turns. At 100 kHz the same formula gives a handful, and the core shrinks too. That is why phone chargers are small.`],
  m: 'Running a 60 Hz transformer on 50 Hz at full voltage. Flux rises by 20%, the core saturates, and the magnetising current soars. Volts per hertz is what matters.',
  deep: T`The full equivalent circuit adds winding resistance, **leakage inductance** (flux that misses the other coil) and a magnetising branch. Two tests find it all: open-circuit for the iron branch, short-circuit for the series part. Leakage is often designed in. It limits fault current in grid transformers, where "6% impedance" means the fault current is limited to about 17 times rated. Energising at a voltage zero can push flux to twice normal and cause an **inrush** of ten times rated current, so protection must ignore it.`,
  d: [
    () => { const a = pick([400, 500, 1000]), b = pick([25, 50, 100]), v = pick([120, 230, 240]); return { q: `${v} V is applied to ${a} turns. The secondary has ${b} turns. What is its voltage?`, a: v * b / a, u: 'V', s: T`$${v}\times\dfrac{${b}}{${a}}=${EE.fix(v * b / a)}$ V` }; },
    () => { const n = pick([5, 10, 20, 25]), r = pick([4, 8, 16]); return { q: `An ${r} Ω load sits behind a ${n}:1 step-down transformer. What resistance does the primary see?`.replace('An 4', 'A 4').replace('An 16', 'A 16'), a: r * n * n, u: 'Ω', s: T`$${r}\times${n}^2=${r * n * n}\ \Omega$` }; },
    () => { const P = pick([200, 500, 1000]), c = pick([10, 20, 30]), f = pick([5, 10, 15]), e = 100 * P / (P + c + f); return { q: `A transformer delivers ${P} W with ${c} W of copper loss and ${f} W of iron loss. What is its efficiency?`, a: e, u: '%', s: T`$\dfrac{${P}}{${P + c + f}}=${EE.fix(e, 4)}\%$` }; }]
});

lesson({
  id: 'three-phase', t: 'Three-phase power', g: 'Three sines a third of a cycle apart give constant power, save copper, and make a magnetic field that spins by itself.',
  sim(ui) {
    const F = ui.slider('F', 'Supply frequency', { min: 10, max: 60, v: 50, step: 5, u: 'Hz' }), c = ui.slider('c', 'Phase C strength', { min: 0, max: 150, v: 100, step: 5, fmt: v => v + '%' }), P = ui.choice('P', 'Poles on the stator', [[2, '2'], [4, '4'], [6, '6']]), sw = ui.toggle('sw', 'Swap phases B and C', false);
    const cv = ui.canvas({ ratio: 0.52, max: 380, aria: 'Stator with three windings and the rotating field' }), ch = ui.chart({ title: 'Phase currents', x: [0, 720], y: [-1.6, 1.6], fx: v => v + '°', fy: v => EE.fix(v), min: 160 }); let th = 0.6, loc = [];
    const d = () => sw() ? -1 : 1, i = (k, a) => (k === 2 ? c() / 100 : 1) * Math.sin(a - d() * k * TAU / 3);
    ui.on(() => { loc = []; }); ui.read('Field speed', () => EE.fix(120 * F() / P(), 4) + ' rpm'); ui.read('Direction', () => sw() ? 'Clockwise' : 'Anticlockwise'); ui.read('Neutral current', () => { const k = Math.abs(1 - c() / 100); return k < 0.005 ? 'zero: balanced' : EE.fix(k * 100) + '% of a phase'; }, 'I'); ui.read('Field', () => c() === 100 ? 'Constant size, 1.5 × one phase' : 'Pulsates: vibration and heat');
    ui.animate(dt => {
      th += dt * F() / 50 * 1.7; const q = cv.clear(), { w, h } = cv, cx = w / 2, cy = h / 2, R = h * 0.415, r = R * 0.64, cols = ['V', 'I', 'T'], nm = ['A', 'B', 'C']; q.fillStyle = mix(C.muted, C.panel, 0.55); q.beginPath(); q.arc(cx, cy, R, 0, TAU); q.arc(cx, cy, r, TAU, 0, true); q.fill();
      let bx = 0, by = 0; for (let k = 0; k < 3; k++) { const v = i(k, th), ax = k * TAU / 3; bx += v * Math.cos(ax); by += v * Math.sin(ax); for (const s of [1, -1]) { const a = ax + s * Math.PI / 2, x = cx + (r + R) / 2 * Math.cos(a), y = cy - (r + R) / 2 * Math.sin(a), g = v * s; q.fillStyle = mix(C.panel, C[cols[k]], 0.25 + 0.75 * Math.min(1, Math.abs(v))); q.beginPath(); q.arc(x, y, R * 0.13, 0, 7); q.fill(); q.strokeStyle = C.ink; q.lineWidth = 2; q.stroke(); const z = R * 0.055 * Math.min(1, Math.abs(v) + 0.1); if (g > 0) cv.dot(x, y, z, C.ink); else { q.beginPath(); q.moveTo(x - z, y - z); q.lineTo(x + z, y + z); q.moveTo(x + z, y - z); q.lineTo(x - z, y + z); q.stroke(); } cv.text(nm[k] + (s > 0 ? '' : '′'), cx + (R + 15) * Math.cos(a), cy - (R + 11) * Math.sin(a), { a: 'center', w: 700 }); } cv.arrow(cx, cy, cx + v * r * 0.55 * Math.cos(ax), cy - v * r * 0.55 * Math.sin(ax), C[cols[k]], 2); }
      loc.push([bx, by]); if (loc.length > 240) loc.shift(); q.strokeStyle = alpha(C.P, 0.45); q.lineWidth = 2; q.beginPath(); loc.forEach((p, n) => { const X = cx + p[0] * r * 0.55, Y = cy - p[1] * r * 0.55; n ? q.lineTo(X, Y) : q.moveTo(X, Y); }); q.stroke(); cv.arrow(cx, cy, cx + bx * r * 0.55, cy - by * r * 0.55, C.P, 6);
      if (w > 560) { cv.text('combined field', 40, 24, { w: 600 }); cv.arrow(10, 24, 34, 24, C.P, 5); cv.text('each phase alone', 40, 48); cv.arrow(10, 48, 34, 48, C.T, 2); }
      const now = ((th % (2 * TAU)) * 360 / TAU + 720) % 720; ch.draw({ series: [0, 1, 2].map(k => ({ n: 'Phase ' + nm[k], c: cols[k], f: x => i(k, x * Math.PI / 180) })), vl: [{ x: now, c: 'ink' }] });
    });
  },
  tr: ['Watch the thick arrow. Three windings that never move make one field of constant size that turns.', 'Swap phases B and C. The field turns the other way, which is exactly how electricians reverse a motor.', 'Weaken phase C. The circle becomes an ellipse, torque pulses, and current returns in the neutral.'],
  b: T`Power from a single phase pulses to zero a hundred times a second. Add two more phases, each shifted by 120°, and the three pulses fill each other's gaps. The total power is perfectly constant.

The three currents also sum to zero at every instant, so a balanced load needs no return wire. For the same power and voltage, three-phase uses less copper than single-phase.

## Star and delta

- **Star (Y)**: each load connects from a phase to neutral. Line voltage is $\sqrt3$ times phase voltage: 230 V to neutral is 400 V between lines.
- **Delta**: each load connects between two lines. Line current is $\sqrt3$ times the current in each load.

Either way, the total power is the same formula.

## The rotating field

Place three windings 120° apart round a ring and feed them the three phases. Their fields combine into one of constant strength that sweeps round at **synchronous speed**. No brushes, no moving contacts. Tesla's insight of the 1880s drives most of the industrial motors running today.`,
  f: [[T`V_L=\sqrt3\,V_{ph}`, 'Star'], [T`I_L=\sqrt3\,I_{ph}`, 'Delta'], [T`P=\sqrt3\,V_LI_L\cos\phi`, 'Total power, either way'], [T`n_s=\dfrac{120f}{p}`, 'Synchronous speed, rpm'], [T`i_a+i_b+i_c=0`, 'Balanced system']],
  x: ['A 15 kW motor runs on 400 V three-phase at 0.85 power factor and 90% efficiency. What is the line current?', T`Input power is $15/0.9=16.7$ kW. $I_L=\dfrac{16\,667}{\sqrt3\times400\times0.85}=28.3$ A.`],
  m: T`Multiplying by 3 and by $\sqrt3$ in the same sum. Use either $3V_{ph}I_{ph}\cos\phi$ or $\sqrt3V_LI_L\cos\phi$, never a mixture.`,
  deep: T`Unbalanced systems are handled by **symmetrical components**: any three phasors split into a positive-sequence set (turns forward), a negative-sequence set (turns backward) and a zero-sequence set (all in phase). Each has its own impedance and can be solved separately. Negative sequence heats motors, and zero sequence flows only where there is a path to neutral or earth, so relays use it to find earth faults. Third harmonics from electronic loads are all zero-sequence, so they **add** in the neutral and can overload it in a building full of computers.`,
  d: [
    () => { const f = pick([50, 60]), p = pick([2, 4, 6, 8]); return { q: `What is the synchronous speed of a ${p}-pole machine on ${f} Hz?`, a: 120 * f / p, u: 'rpm', s: T`$120\times${f}/${p}=${120 * f / p}$ rpm` }; },
    () => { const I = pick([10, 16, 25, 32, 63]), pf = pick([0.8, 0.85, 0.9]), P = Math.sqrt(3) * 400 * I * pf / 1000; return { q: `A balanced load on 400 V three-phase draws ${I} A per line at power factor ${pf}. What is the total power?`, a: P, u: 'kW', s: T`$\sqrt3\times400\times${I}\times${pf}=${EE.fix(P)}$ kW` }; },
    () => { const v = pick([120, 230, 277]); return { q: `The phase voltage of a star system is ${v} V. What is the line voltage?`, a: v * Math.sqrt(3), u: 'V', s: T`$${v}\sqrt3=${EE.fix(v * Math.sqrt(3))}$ V` }; }]
});

// 400 V, 4-pole induction motor, per-phase equivalent circuit at frequency f, held at constant V/f
const motor = (f, R2) => {
  const k = f / 50, V = 400 / Math.sqrt(3) * Math.min(1, k), R1 = 0.6, X1 = 1.1 * k, X2 = 1.1 * k, Xm = 30 * k, d = R1 * R1 + (X1 + Xm) ** 2, Vt = V * Xm / Math.sqrt(d), Rt = R1 * Xm * Xm / d, Xt = (Xm * (R1 * R1 + X1 * (X1 + Xm))) / d, ws = TAU * f / 2;
  const tq = s => { if (Math.abs(s) < 1e-6) return 0; const r = R2 / s; return 3 * Vt * Vt * r / (ws * ((Rt + r) ** 2 + (Xt + X2) ** 2)); };
  const amps = s => { const r = R2 / (Math.abs(s) < 1e-4 ? 1e-4 : s), a = r * r + (X2 + Xm) ** 2, zr = (Xm * Xm * r) / a, zx = Xm * (r * r + X2 * (X2 + Xm)) / a; return V / Math.hypot(R1 + zr, X1 + zx); };
  return { ws, tq, amps, sm: R2 / Math.hypot(Rt, Xt + X2) };
};
EE.motor = motor;
lesson({
  id: 'motors', t: 'Motors and drives', g: 'An induction motor turns because it always falls slightly behind the field. That lag is its throttle.',
  sim(ui) {
    const F = ui.slider('F', 'Drive frequency', { min: 10, max: 60, v: 50, step: 1, u: 'Hz' }), L = ui.slider('L', 'Load torque', { min: 0, max: 200, v: 50, step: 5, fmt: v => v + ' N·m' }), R = ui.slider('R', 'Rotor resistance', { min: 0.1, max: 2, v: 0.4, step: 0.05, u: 'Ω' });
    let w = 0, a = 0, th = 0; const J = 0.35, rpm = () => w * 60 / TAU, m = () => motor(F(), R()), s = () => 1 - w / m().ws;
    const cv = ui.canvas({ ratio: 0.36, max: 270, aria: 'Motor seen from the end, with its field and rotor turning' }), ch = ui.chart({ title: 'Torque against speed', x: [0, 1900], y: [0, 200], fx: v => EE.fix(v, 4) + ' rpm', fy: v => EE.fix(v) + ' N·m', min: 200, ratio: 0.38 });
    ui.button('Start from rest', () => { w = 0; }, 'main'); ui.read('Speed', () => EE.fix(rpm(), 4) + ' rpm'); ui.read('Slip', () => EE.fix(s() * 100) + '%'); ui.read('Motor torque', () => EE.fix(m().tq(s())) + ' N·m'); ui.read('Line current', () => eng(m().amps(s()), 'A'), 'I'); ui.read('Shaft power', () => eng(L() * w, 'W'), 'P'); ui.read('State', () => w < 1 && m().tq(1) <= L() ? 'Stalled: draws starting current' : Math.abs(m().tq(s()) - L()) < Math.max(1, L() * 0.03) ? 'Steady' : m().tq(s()) > L() ? 'Speeding up' : 'Slowing down');
    ui.animate(dt => {
      const M = m(); for (let k = 0; k < 10; k++) { const t = M.tq(1 - w / M.ws) - (w > 0.5 ? L() : Math.min(L(), Math.max(0, M.tq(1 - w / M.ws)))); w = Math.max(0, w + t / J * dt / 10); } a += M.ws * dt * 0.02; th += w * dt * 0.02;
      const q = cv.clear(), W = cv.w, h = cv.h, r = Math.min(h * 0.46, W * 0.265), cx = Math.max(r + 4, Math.min(W * 0.32, h * 0.62 + 10)), cy = h / 2; q.fillStyle = mix(C.muted, C.panel, 0.5); q.beginPath(); q.arc(cx, cy, r, 0, TAU); q.arc(cx, cy, r * 0.74, TAU, 0, true); q.fill();
      for (let k = 0; k < 4; k++) { const z = -a + k * Math.PI / 2; q.strokeStyle = alpha(k % 2 ? C.T : C.P, 0.85); q.lineWidth = r * 0.16; q.lineCap = 'butt'; q.beginPath(); q.arc(cx, cy, r * 0.87, z - 0.45, z + 0.45); q.stroke(); q.lineCap = 'round'; cv.text(k % 2 ? 'S' : 'N', cx + r * 0.87 * Math.cos(z), cy + r * 0.87 * Math.sin(z) + 1, { a: 'center', w: 700, c: C.panel, z: 15 }); }
      q.fillStyle = mix(C.ink, C.panel, 0.25); q.beginPath(); q.arc(cx, cy, r * 0.69, 0, 7); q.fill(); for (let k = 0; k < 14; k++) { const z = -th + k * TAU / 14; cv.dot(cx + r * 0.59 * Math.cos(z), cy + r * 0.59 * Math.sin(z), r * 0.05, k ? '#d98a5a' : C.band); } cv.dot(cx, cy, r * 0.13, C.panel);
      const tx = cx + r + (W < 420 ? 14 : 26); cv.text('Field  ' + EE.fix(M.ws * 60 / TAU, 4) + ' rpm', tx, cy - 24, { z: 16, w: 600 }); cv.text('Rotor  ' + EE.fix(rpm(), 4) + ' rpm', tx, cy, { z: 16, w: 600 }); cv.text('slowed 50 times', tx, cy + 24, { z: 13, c: C.muted });
      let pk = 0; for (let k = 1; k <= 100; k++) pk = Math.max(pk, M.tq(k / 100)); ch.draw({ y: [0, Math.max(pk * 1.12, L() * 1.1)], series: [{ n: 'Motor', c: 'P', f: v => v < M.ws * 60 / TAU ? M.tq(1 - v / 60 * TAU / M.ws) : NaN }, { n: 'Load', c: 'I', dash: 1, f: () => L() }], pts: [{ x: rpm(), y: M.tq(s()), c: 'P', n: 'now' }] });
    });
  },
  tr: ['Press Start from rest. Torque climbs to its peak, then falls away steeply until it meets the load line. That is the running point.', 'Load it past the peak. The motor stalls and draws several times its normal current: this is how motors burn out.', 'Raise the rotor resistance. Starting torque improves but slip and heat rise. Then put it back and lower the frequency: a drive gives full torque at any speed.'],
  b: T`**Induction motor.** The stator field sweeps past copper or aluminium bars in the rotor and induces currents in them. Those currents feel a force that drags the rotor round after the field. If the rotor ever caught up there would be no relative motion, no current and no torque. So it always runs slightly slow. The shortfall is **slip**, typically 2 to 5% at full load.

There are no brushes and no magnets, and almost nothing to wear out.

**DC motor.** Torque is proportional to current and speed sets a back-EMF: $V=IR+K\omega$. At standstill there is no back-EMF, so the starting current is enormous. Simple to control, but the brushes wear.

**Brushless and permanent-magnet motors.** Magnets on the rotor, electronics in place of brushes. The best efficiency and power for their size, so they power drones, electric cars and disk drives.

**Stepper.** Moves a fixed angle per pulse, with no sensor needed until it skips a step.

## Drives

A variable-frequency drive rectifies the mains to DC, then switches it into three-phase at any frequency. Keeping volts per hertz constant keeps the flux constant, so full torque is available from a crawl upwards. Since fan power goes with the cube of speed, running a fan at 80% speed takes about half the energy.`,
  f: [[T`s=\dfrac{n_s-n}{n_s}`, 'Slip'], [T`P_{rotor\ loss}=s\,P_{gap}`, 'Rotor heat'], [T`T=\dfrac{P}{\omega}`, 'Torque from power'], [T`V=IR+K\omega,\ T=KI`, 'DC motor'], [T`P\propto n^3`, 'Fans and pumps']],
  x: ['A 4-pole, 50 Hz motor delivers 7.5 kW at 1440 rpm. Find the slip and the torque.', T`$n_s=1500$, so $s=60/1500=4\%$. $\omega=1440\times2\pi/60=150.8$ rad/s, and $T=7500/150.8=49.7$ N·m. At least 4% of the power crossing the gap heats the rotor.`],
  m: 'Starting a large motor direct on line without thinking. It draws five to eight times rated current for seconds and can dip the supply. Use star-delta, a soft starter, or a drive.',
  deep: T`High-performance drives use **field-oriented control**. The Clarke and Park transforms convert three AC currents into two DC quantities in a frame that turns with the rotor: one makes flux, the other torque. Two PI loops then control an AC motor as simply as a DC one. Above base speed the voltage runs out, so the flux is weakened and the motor moves from constant torque to constant power, which is why an electric car pulls hard from rest and less so at motorway speed.`,
  d: [
    () => { const n = pick([1000, 1500, 3000]), s = pick([2, 3, 4, 5]); return { q: `An induction motor with a synchronous speed of ${n} rpm runs at ${n * (1 - s / 100)} rpm. What is its slip?`, a: s, u: '%', s: T`$\dfrac{${n}-${n * (1 - s / 100)}}{${n}}=${s}\%$` }; },
    () => { const P = pick([0.75, 1.5, 4, 7.5, 15]), n = pick([960, 1440, 2880]), t = P * 1000 / (n * TAU / 60); return { q: `A motor delivers ${P} kW at ${n} rpm. What is its torque?`, a: t, u: 'N·m', s: T`$T=P/\omega=\dfrac{${P * 1000}}{${EE.fix(n * TAU / 60, 4)}}=${EE.fix(t)}$ N·m` }; },
    () => { const V = pick([12, 24, 48]), R = pick([0.2, 0.5, 1]), K = pick([0.02, 0.05, 0.1]), I = pick([2, 4, 5]); return { q: T`A DC motor on ${V} V has $R=${R}$ Ω and $K=${K}$ V·s/rad. It draws ${I} A. How fast does it turn?`, a: (V - I * R) / K, u: 'rad/s', s: T`$\omega=\dfrac{V-IR}{K}=\dfrac{${V}-${EE.fix(I * R)}}{${K}}=${EE.fix((V - I * R) / K)}$ rad/s` }; }]
});

lesson({
  id: 'transmission-lines', t: 'Transmission lines', g: 'When a wire is long compared with the edge travelling on it, signals bounce. Match the ends and they stop.',
  sim(ui) {
    const S = ui.choice('S', 'Send', [['s', 'Step'], ['p', 'Pulse'], ['w', 'Sine, 60 MHz']]), Z = ui.slider('Z', 'Load resistance', { min: 1, max: 2500, v: 200, log: 1, u: 'Ω' }), R = ui.slider('R', 'Source resistance', { min: 5, max: 500, v: 50, log: 1, u: 'Ω' });
    const N = 200, Z0 = 50, tx = 50e-9, dtS = tx / N; let f, b, mx, n, src, ld; const gl = () => (Z() - Z0) / (Z() + Z0), gs = () => (R() - Z0) / (R() + Z0);
    const reset = () => { f = new Float32Array(N); b = new Float32Array(N); mx = new Float32Array(N); n = 0; src = []; ld = []; }; reset(); ui.on(reset);
    const step = () => { const t = n * dtS, v = S() === 's' ? 1 : S() === 'p' ? (t < 12e-9 ? 1 : 0) : Math.sin(TAU * 6e7 * t), fl = f[N - 1], b0 = b[0]; f.copyWithin(1, 0, N - 1); b.copyWithin(0, 1, N); f[0] = v * Z0 / (Z0 + R()) + gs() * b0; b[N - 1] = gl() * fl; n++; for (let i = 0; i < N; i++) mx[i] = Math.max(mx[i] * (n > 6 * N ? 0.9999 : 1), Math.abs(f[i] + b[i])); if (n % 2 === 0) { src.push([t, f[0] + b0]); ld.push([t, fl * (1 + gl())]); } };
    const a = ui.chart({ title: 'Voltage along 10 m of 50 Ω cable, now', x: [0, 10], y: [-1.1, 1.3], ux: 'm', uy: 'V', min: 200, ratio: 0.36 }), c = ui.chart({ title: 'Voltage at each end over time', x: [0, 4e-7], y: [-1.1, 1.3], ux: 's', uy: 'V', min: 160, ratio: 0.28 }); let owe = 0;
    ui.button('Match the load', () => Z.set(50), 'main'); ui.button('Open end', () => Z.set(2500)); ui.button('Short', () => Z.set(1));
    ui.read('Reflection at the load', () => EE.fix(gl(), 2)); ui.read('Reflection at the source', () => EE.fix(gs(), 2)); ui.read('Standing wave ratio', () => EE.fix((1 + Math.abs(gl())) / (1 - Math.abs(gl())))); ui.read('One-way delay', () => '50 ns'); ui.read('Final voltage for a step', () => eng(Z() / (Z() + R()), 'V'), 'V');
    ui.animate(dt => {
      owe += dt * N / 1.6; while (owe >= 1) { step(); owe--; } if (n * dtS > (S() === 'w' ? 2e-6 : 4.2e-7)) reset(); const v = Array.from(f, (x, i) => x + b[i]), lo = S() === 's' && gl() > -0.1 && gs() > -0.1 ? -0.2 : -1.1; a.draw({ y: [lo, 1.3], series: [{ n: 'Total', c: 'V', y: v, w: 3 }, { n: 'Going right', c: 'T', dash: 1, y: f }, { n: 'Coming back', c: 'I', dash: 1, y: b }, ...(S() === 'w' ? [{ n: 'Envelope', c: 'P', w: 1.5, y: mx }] : [])] });
      const t1 = Math.max(4e-7, n * dtS); c.draw({ x: [t1 - 4e-7, t1], y: [lo, 1.3], series: [{ n: 'Source end', c: 'V', p: src.filter(p => p[0] >= t1 - 4e-7) }, { n: 'Load end', c: 'I', p: ld.filter(p => p[0] >= t1 - 4e-7) }] });
    }, reset);
  },
  tr: ['Send a step into 200 Ω. The load end jumps too high, and the echo needs a full round trip before the source finds out.', 'Press Short. The pulse comes back upside down.', 'Press Match the load. Everything sent is absorbed and nothing returns. Then try the sine with a mismatch and see the standing wave.'],
  b: T`Kirchhoff's laws assume signals arrive instantly. They do not: on a cable they travel at about two thirds of light speed, 5 ns per metre. Once an edge is shorter than the round trip, the wire must be treated as a place where waves travel.

## Characteristic impedance

At the moment a wave enters, it cannot know what is at the far end. It sees only the cable, which looks like a resistance set by its inductance and capacitance per metre:

$$Z_0=\sqrt{\frac LC}$$

Common values are 50 Ω for radio and test gear, 75 Ω for video and 100 Ω for differential pairs such as Ethernet.

## Reflection

If the load is not $Z_0$, voltage over current at the end cannot match the wave, so part of it bounces:

$$\Gamma=\frac{Z_L-Z_0}{Z_L+Z_0}$$

An open end gives +1, a short −1, a match 0.

## In practice

Treat a trace as a transmission line when its one-way delay is more than about one sixth of the rise time. A 1 ns edge makes that only 2.5 cm on a circuit board. Terminate with a series resistor at the driver, or a resistor equal to $Z_0$ at the receiver.`,
  f: [[T`Z_0=\sqrt{L/C}`, 'Characteristic impedance'], [T`\Gamma=\dfrac{Z_L-Z_0}{Z_L+Z_0}`, 'Reflection coefficient'], [T`VSWR=\dfrac{1+|\Gamma|}{1-|\Gamma|}`, 'Standing wave ratio'], [T`v=\dfrac c{\sqrt{\varepsilon_r}}`, 'Speed on the line'], [T`Z_{in}=\dfrac{Z_0^2}{Z_L}`, 'Quarter-wave line']],
  x: ['A cable tester sends a pulse and sees an inverted echo 180 ns later. What is wrong, and where?', T`Inverted means $\Gamma<0$: a short. One-way time is 90 ns, and at 5 ns per metre the fault is 18 m away. This is time-domain reflectometry.`],
  m: 'Terminating at both the middle and the end of a line, or splitting it into stubs. Each branch is a mismatch. Run the trace past each receiver in turn and terminate once, at the last.',
  deep: T`At one frequency, impedance seen along a line repeats every half wavelength: $Z_{in}=Z_0\dfrac{Z_L+jZ_0\tan\beta\ell}{Z_0+jZ_L\tan\beta\ell}$. The **Smith chart** turns this formula into a rotation, so matching networks can be designed with a pencil. At microwave frequencies voltages are awkward to measure, so engineers use **S-parameters**: $S_{11}$ is the reflection and $S_{21}$ the gain. Losses come from skin effect, which crowds current into a depth of $\sqrt{\rho/\pi f\mu}$ (2 µm for copper at 1 GHz), and from the dielectric.`,
  d: [
    () => { const z = pick([25, 75, 100, 150, 200, 300]); return { q: `A 50 Ω cable ends in ${z} Ω. What is the reflection coefficient?`, a: (z - 50) / (z + 50), u: '', s: T`$\dfrac{${z}-50}{${z}+50}=${EE.fix((z - 50) / (z + 50))}$` }; },
    () => { const t = pick([40, 60, 100, 150, 250]); return { q: `An echo returns after ${t} ns on a cable with 5 ns per metre of delay. How far away is the fault?`, a: t / 10, u: 'm', s: T`Half the time each way: ${t / 2} ns ÷ 5 = ${t / 10} m` }; },
    () => { const g = pick([0.2, 0.33, 0.5, 0.6]), s = (1 + g) / (1 - g); return { q: T`What is the standing wave ratio when $|\Gamma|=${g}$?`, a: s, u: '', s: T`$\dfrac{1+${g}}{1-${g}}=${EE.fix(s)}$` }; }]
});

part('Power and professional practice', 'Converters, the grid, and designing things that still work when built a thousand times.');

lesson({
  id: 'converters', t: 'Switching power converters', g: 'Switch fast, store energy in an inductor, and change voltage while wasting almost nothing.',
  sim(ui) {
    const D = ui.slider('D', 'Duty cycle', { min: 0.05, max: 0.95, v: 0.42, step: 0.01, fmt: v => Math.round(v * 100) + '%' }), f = ui.slider('f', 'Switching frequency', { min: 20000, max: 500000, v: 100000, log: 1, u: 'Hz' }), L = ui.slider('L', 'Inductor', { min: 1e-5, max: 2.2e-4, v: 4.7e-5, log: 1, u: 'H' }), R = ui.slider('R', 'Load', { min: 1, max: 200, v: 5, log: 1, u: 'Ω' }), T0 = () => 1 / f();
    const s = ui.circuit({ src: `V 0 6 0 0 12 id=Vin ls=-1
      PS 0 0 5 0 f=100k duty=0.42 id=Q1
      D 5 6 5 0 id=D1
      L 5 0 11 0 47u id=L1
      C 11 0 11 6 47u id=Cout
      W 11 0 15 0
      R 15 0 15 6 5 id=Load
      P 13 0 id=Vout
      W 0 6 15 6
      G 5 6`, h: () => T0() / 250, speed: () => T0() / 1.6, win: () => 3 * T0(), wipe: 1, isc: 1.5, max: 270, pad: [3, 1.9, 2.8, 1.3], warm: [6e-3, 1e-7], settle: [2.5e-3, 1e-7],
      apply: s => { s.set('Q1', 'duty', D()); s.set('Q1', 'f', f()); s.set('L1', 'v', L()); s.set('Load', 'v', R()); },
      charts: [{ title: 'Inductor current', u: 'A', tr: [{ c: 'I', f: s => s.el('L1').i }] }, { title: 'Voltage', tr: [{ n: 'Switching node', c: 'T', dash: 1, f: s => -s.el('D1').vd }, { n: 'Output', c: 'V', f: s => s.v('Vout') }] }] });
    const il = () => s.scope.tr[0].y;
    ui.read('Output voltage', () => eng(s.v('Vout'), 'V'), 'V'); ui.read('Ideal D × Vin', () => eng(12 * D(), 'V')); ui.read('Ripple current', () => { let a = Infinity, b = -Infinity; for (const v of il()) { if (v < a) a = v; if (v > b) b = v; } return eng(b - a, 'A'); }, 'I'); ui.read('Mode', () => { let z = 0; for (const v of il()) if (Math.abs(v) < 0.004) z++; return z > 25 ? 'Discontinuous' : 'Continuous'; }); ui.read('A linear regulator would waste', () => { const v = s.v('Vout'); return eng((12 - v) * v / R(), 'W'); }, 'P');
  },
  tr: ['Change the duty cycle. Output follows $D\\times V_{in}$, a little low because of the diode drop.', 'Raise the load resistance to 200 Ω. Inductor current touches zero, the simple formula fails, and the output climbs.', 'Halve the inductor and double the frequency. Ripple stays the same with a smaller part, which is why chargers keep shrinking.'],
  b: T`A linear regulator drops voltage by burning the difference as heat. From 12 V to 3.3 V, 72% of the energy is wasted. A switch that is fully on or fully off wastes almost nothing, so chop the input and smooth the result.

## The buck converter, in two states

1. **Switch closed**: the inductor sees $V_{in}-V_{out}$ and its current ramps up.
2. **Switch open**: the current cannot stop, so it continues through the diode and ramps down.

In steady state the inductor current must end each cycle where it began, so the average voltage across the inductor is zero. This is **volt-second balance**, and it solves every converter:

$$(V_{in}-V_{out})D=V_{out}(1-D)\ \Rightarrow\ V_{out}=DV_{in}$$

## The family

- **Buck**: steps down. $V_{out}=DV_{in}$
- **Boost**: steps up. $V_{out}=V_{in}/(1-D)$
- **Buck-boost**: either, inverted. $V_{out}=-V_{in}D/(1-D)$
- **Flyback**: a buck-boost whose inductor is a transformer, which adds isolation. Most phone chargers.

Replacing the diode with a second MOSFET (synchronous rectification) lifts efficiency past 95%.`,
  f: [[T`V_{out}=DV_{in}`, 'Buck'], [T`V_{out}=\dfrac{V_{in}}{1-D}`, 'Boost'], [T`\Delta I_L=\dfrac{V_{out}(1-D)}{Lf}`, 'Buck ripple current'], [T`\Delta V=\dfrac{\Delta I_L}{8fC}`, 'Buck output ripple'], [T`\langle v_L\rangle=0`, 'Volt-second balance']],
  x: ['Design a 12 V to 3.3 V, 2 A buck at 500 kHz with 30% ripple current.', T`$D=3.3/12=0.275$ and $\Delta I=0.6$ A. $L=\dfrac{3.3\times0.725}{0.6\times500\,000}=8.0\ \mu$H, so choose 8.2 µH with a saturation current above $2+0.3=2.3$ A, ideally 3 A.`],
  m: 'A careless board layout. The loop from input capacitor through switch and diode carries current that stops and starts in nanoseconds. Keep that loop tiny, or the supply becomes a radio transmitter.',
  deep: T`A boost converter has a **right-half-plane zero**: ask for more output and the voltage first dips, because the switch stays on longer and the diode delivers less. That limits how fast its control loop can be. Most controllers use **current-mode control**, which turns the inductor into a current source and removes one pole, but needs slope compensation above 50% duty to avoid subharmonic oscillation. **Resonant** converters such as the LLC switch at zero voltage and nearly eliminate switching loss.`,
  d: [
    () => { const V = pick([12, 24, 48]), o = pick([1.8, 3.3, 5]); return { q: `What duty cycle does an ideal buck need to make ${o} V from ${V} V?`, a: 100 * o / V, u: '%', s: T`$${o}/${V}=${EE.fix(100 * o / V)}\%$` }; },
    () => { const V = pick([3.3, 5, 12]), d = pick([0.4, 0.5, 0.6, 0.75]); return { q: `An ideal boost runs from ${V} V at ${d * 100}% duty. What is the output?`, a: V / (1 - d), u: 'V', s: T`$\dfrac{${V}}{1-${d}}=${EE.fix(V / (1 - d))}$ V` }; },
    () => { const L = pick([10, 22, 47]), k = pick([100, 200, 500]), d = pick([0.25, 0.5]), o = 12 * d, r = o * (1 - d) / (L * 1e-6 * k * 1e3); return { q: `A 12 V buck makes ${o} V with ${L} µH at ${k} kHz. What is the peak-to-peak inductor ripple?`, a: r, u: 'A', s: T`$\dfrac{${o}\times${1 - d}}{${L}\times10^{-6}\times${k}\times10^3}=${EE.fix(r)}$ A` }; }]
});

// One generator swinging against a large grid. A fault cuts power to zero, then one of two lines is lost.
const swing = (Pm, H, tc) => {
  const P1 = 2, P2 = 1.5, k = Math.PI * 50 / H, d0 = Math.asin(Pm / P1), dm = Math.PI - Math.asin(Pm / P2), cc = Pm * (dm - d0) / P2 + Math.cos(dm), dc = cc < -1 ? dm : Math.acos(Math.min(1, cc)), tcr = Math.sqrt(2 * Math.max(0, dc - d0) / (k * Pm));
  let d = d0, w = 0, out = false; const p = [], h = 0.001; for (let i = 0; i <= 4000; i++) { const t = i * h - 0.5; if (i % 5 === 0) p.push([t, d * 180 / Math.PI]); const pe = t < 0 ? P1 * Math.sin(d) : t < tc ? 0 : P2 * Math.sin(d); w += h * (k * (Pm - pe) - (t < 0 ? 0 : 0.6 * w)); d += h * w; if (d > Math.PI * 1.15) out = true; if (out && d > 7) break; }
  return { P1, P2, d0, dm, dc, tcr, p, out, dcl: d0 + k * Pm * tc * tc / 2 };
};
EE.swing = swing;
lesson({
  id: 'power-grid', t: 'The power grid', g: 'Supply must equal demand every second. Spinning mass buys the time to fix it when something breaks.',
  sim(ui) {
    const P = ui.slider('P', 'Generator output', { min: 0.3, max: 1.3, v: 0.9, step: 0.05, fmt: v => EE.fix(v) + ' pu' }), H = ui.slider('H', 'Inertia constant H', { min: 1, max: 10, v: 4, step: 0.5, u: 's', fmt: v => EE.fix(v) + ' s' }), tc = ui.slider('tc', 'Breakers clear the fault after', { min: 0.02, max: 0.6, v: 0.15, step: 0.01, fmt: v => Math.round(v * 1000) + ' ms' });
    const a = ui.chart({ title: 'Rotor angle after a short circuit at 0 s', x: [-0.5, 3.5], y: [0, 180], ux: 's', fy: v => EE.fix(v) + '°', min: 200, ratio: 0.38 }), b = ui.chart({ title: 'Power against angle', x: [0, 180], y: [0, 2.2], fx: v => v + '°', fy: v => EE.fix(v) + ' pu', min: 200, ratio: 0.36 }); let s; const g = () => s || (s = swing(P(), H(), tc()));
    ui.on(() => { s = null; }); ui.button('Set to the critical time', () => tc.set(+(Math.floor(g().tcr * 100) / 100).toFixed(2)));
    ui.read('Result', () => g().out ? 'Lost synchronism: trips' : 'Stable: swings and settles'); ui.read('Critical clearing time', () => EE.fix(g().tcr * 1000) + ' ms'); ui.read('Margin', () => { const m = (g().tcr - tc()) * 1000; return m > 0 ? EE.fix(m, 2) + ' ms to spare' : EE.fix(-m, 2) + ' ms too late'; }); ui.read('Angle before the fault', () => EE.fix(g().d0 * 180 / Math.PI) + '°');
    ui.draw(() => {
      s = null; const r = g(), D = 180 / Math.PI, c = Math.min(Math.PI, r.dcl), arc = (k, x0, x1) => { const o = []; for (let i = 0; i <= 40; i++) { const x = x0 + (x1 - x0) * i / 40; o.push([x * D, k * Math.sin(x)]); } return o; };
      a.draw({ y: [0, r.out ? 360 : 180], series: [{ c: r.out ? 'I' : 'V', p: r.p }], vl: [{ x: 0, n: 'fault', left: 1 }, { x: tc(), n: 'cleared', dy: 18 }] }); let m = c; if (!r.out) m = Math.max(...r.p.map(p => p[1])) / D; else m = r.dm;
      b.draw({ areas: [{ c: 'I', p: [[r.d0 * D, 0], [r.d0 * D, P()], [c * D, P()], [c * D, 0]] }, ...(c < r.dm ? [{ c: 'T', p: [[c * D, P()], ...arc(r.P2, c, Math.min(m, r.dm)), [Math.min(m, r.dm) * D, P()]] }] : [])], series: [{ n: 'Before the fault', c: 'V', f: x => r.P1 * Math.sin(x / D) }, { n: 'After, one line lost', c: 'T', f: x => r.P2 * Math.sin(x / D) }], hl: [{ y: P(), n: 'mechanical input' }], pts: [{ x: r.d0 * D, y: P(), c: 'V' }] });
    });
  },
  tr: ['Press Set to the critical time, then add 20 ms. The rotor no longer swings back: it slips out of step and must be disconnected.', 'Halve the inertia. Critical time drops by about 30%. Wind and solar bring no spinning mass of their own, which is why grids now add batteries that respond in milliseconds.', 'On the lower chart, red is energy gained during the fault and teal is energy given back. Stability means teal can match red.'],
  b: T`## Why such high voltage

A line's loss is $I^2R$. For the same power, ten times the voltage means a tenth of the current and a hundredth of the loss. So power is generated at around 20 kV, stepped up to 220 to 765 kV for distance, and stepped down in stages to your socket.

## Balance

The grid stores almost nothing in its wires. If load exceeds generation, every generator slows slightly and the frequency falls. Frequency is therefore the grid's own supply-and-demand gauge. Control acts in layers: spinning inertia in the first seconds, governors within about 30 seconds, then operators dispatching reserves.

## How power flows

Between two points joined by a mostly inductive line,

$$P=\frac{V_1V_2}{X}\sin\delta$$

Real power follows the **angle** difference $\delta$, and reactive power follows the **voltage** difference. At 90° the line can carry no more.

## When a fault strikes

A short circuit stops electrical output at once, but the turbine keeps pushing. The rotor speeds up and $\delta$ grows. Breakers must clear the fault before the angle passes the point of no return. Modern protection does this in 60 to 100 ms.`,
  f: [[T`P_{loss}=\left(\dfrac{P}{V\cos\phi}\right)^2R`, 'Line loss'], [T`P=\dfrac{V_1V_2}{X}\sin\delta`, 'Power-angle equation'], [T`\dfrac{2H}{\omega_s}\ddot\delta=P_m-P_e`, 'Swing equation (pu)'], [T`I_{fault}=\dfrac{I_{rated}}{Z_{pu}}`, 'Fault current'], [T`Z_{base}=\dfrac{V_{base}^2}{S_{base}}`, 'Per-unit base']],
  x: ['A 100 MW line of 10 Ω per phase runs at unity power factor. Compare its loss at 132 kV and 400 kV.', T`Three-phase current is $P/\sqrt3V$: 437 A and 144 A. Loss is $3I^2R$: 5.7 MW against 0.62 MW. Three times the voltage gives one ninth of the loss.`],
  m: 'Ignoring reactive power. A heavily loaded line absorbs vars, voltage sags, loads draw more current, and the sag deepens. That runaway is voltage collapse, and it has been behind several large blackouts.',
  deep: T`Grid operators solve the **power flow** problem every few minutes: given loads and generator outputs, find every bus voltage and angle. The equations are non-linear, so Newton–Raphson is used, the same method that runs the circuits on this page. Economic dispatch then equalises marginal cost, and **security-constrained** optimisation makes sure any single failure (the "N−1" rule) leaves the grid standing. Inverter-based sources have no natural inertia, so **grid-forming** inverters are being built to imitate it.`,
  d: [
    () => { const k = pick([2, 3, 4, 5, 10]); return { q: `Transmission voltage is raised ${k} times for the same power. By what factor is the line loss divided?`, a: k * k, u: '', s: T`Current falls ${k} times and loss goes with its square: ${k * k}` }; },
    () => { const x = pick([0.2, 0.4, 0.5]), d = pick([10, 20, 30, 45]), p = Math.sin(d * Math.PI / 180) / x; return { q: `Two 1.0 pu buses are joined by X = ${x} pu with ${d}° between them. How much power flows?`, a: p, u: 'pu', s: T`$\dfrac{\sin${d}°}{${x}}=${EE.fix(p)}$ pu` }; },
    () => { const S = pick([500, 1000, 1600]), z = pick([4, 5, 6]), I = S / Math.sqrt(3) / 0.4, f = I / z * 100 / 1000; return { q: `A ${S} kVA, 400 V three-phase transformer has ${z}% impedance. Estimate the fault current at its terminals.`, a: f, u: 'kA', s: T`$I_{rated}=\dfrac{${S}}{\sqrt3\times0.4}=${EE.fix(I, 4)}$ A. Divide by ${z / 100}: ${EE.fix(f)} kA` }; }]
});

lesson({
  id: 'design', t: 'Designing for the real world', g: 'Every part has tolerance. Build a thousand in software before you build one in metal.',
  sim(ui) {
    const K = ui.choice('K', 'Circuit', [['d', '2.5 V divider'], ['f', '1 kHz RC filter']]), a = ui.choice('a', 'Resistor tolerance', [[0.1, '0.1%'], [1, '1%'], [5, '5%']], 1), c = ui.choice('c', 'Capacitor tolerance', [[2, '2%'], [5, '5%'], [20, '20%']], 5), L = ui.slider('L', 'Specification limit', { min: 0.2, max: 20, v: 2, log: 1, fmt: v => '±' + EE.fix(v) + '%' }); let seed = 7, r;
    const calc = () => { let s = seed * 7919 + 13; const u = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 * 2 - 1; }, v = []; for (let i = 0; i < 10000; i++) { const x = 1 + u() * a() / 100, y = 1 + u() * (K() === 'd' ? a() : c()) / 100; v.push(K() === 'd' ? (2 * y / (x + y) - 1) * 100 : (1 / x / y - 1) * 100); } const w = K() === 'd' ? a() : a() + c(), lim = Math.max(w * 1.25, L() * 1.3), n = 41, h = new Array(n).fill(0); let ok = 0, m = 0, q = 0; for (const z of v) { const k = Math.floor((z + lim) / (2 * lim) * n); if (k >= 0 && k < n) h[k]++; if (Math.abs(z) <= L()) ok++; m += z; q += z * z; } m /= v.length; return { h, n, lim, ok: ok / v.length, sd: Math.sqrt(q / v.length - m * m), worst: w }; };
    const ch = ui.chart({ title: '10,000 simulated units: error from the design value', x: [-5, 5], y: [0, 1000], fx: v => EE.fix(v) + '%', fy: v => EE.fix(v, 4), min: 280, max: 400, ratio: 0.5 });
    ui.button('Build another 10,000', () => { seed++; }, 'main'); ui.read('Units within spec', () => EE.fix(r.ok * 100, 4) + '%'); ui.read('Scrap per 1000 built', () => EE.fix((1 - r.ok) * 1000)); ui.read('Standard deviation', () => EE.fix(r.sd) + '%'); ui.read('Worst case, all at their limits', () => '±' + EE.fix(r.worst) + '%');
    ui.draw(() => { r = calc(); const w = 2 * r.lim / r.n; ch.draw({ x: [-r.lim, r.lim], y: [0, Math.max(...r.h) * 1.15], series: [], bars: r.h.map((y, i) => { const x = -r.lim + w * (i + 0.5); return { x, y, w, c: Math.abs(x) <= L() ? 'V' : 'I' }; }), vl: [{ x: -L(), n: 'limit' }, { x: L(), n: 'limit' }] }); });
  },
  tr: ['Keep 1% resistors and tighten the limit to ±0.5%. Nearly half the divider units now fail. Change one thing to fix it.', 'Open the RC filter with a 20% capacitor. The resistor tolerance hardly matters: the worst part dominates.', 'Compare the worst case with the spread. Few units get near the limits, because errors rarely all line up.'],
  b: T`Schematics show exact values. Reels of parts do not. Professional design means deciding, with numbers, how much variation the product can take.

## Three levels of analysis

1. **Worst case**: every part at its limit in the unluckiest combination. Required when safety depends on it.
2. **Root-sum-square**: independent errors combine as $\sqrt{e_1^2+e_2^2+\cdots}$. A realistic estimate.
3. **Monte Carlo**: draw random values, simulate, repeat. Works for any circuit and gives the yield directly.

## Habits that separate professionals

- **Derate.** Run capacitors at no more than half to two thirds of rated voltage, resistors at half their power, and semiconductors well below maximum temperature. Life roughly doubles for every 10 °C cooler.
- **Check heat.** $T_j=T_a+P\,R_{\theta JA}$. Do it for every part that carries real power.
- **Mind the return path.** Current goes out and must come back. A solid ground plane under every signal prevents most noise trouble.
- **Design for test.** Add test points, and decide how each board will be proved good.
- **Read the datasheet to the end**, including the footnotes and the conditions under which each number was measured.

## Safety

Above about 50 V AC or 120 V DC, treat a circuit as able to kill. It takes only around 30 mA through the chest. Isolate, lock off, prove dead with a tested meter, and discharge capacitors through a resistor. Work on mains wiring belongs to people licensed for it where you live.`,
  f: [[T`e_{total}=\sqrt{e_1^2+e_2^2+\cdots}`, 'Independent errors'], [T`T_j=T_a+P\,R_{\theta JA}`, 'Junction temperature'], [T`L_2=L_1\,2^{(T_1-T_2)/10}`, 'Life and temperature'], [T`C_{pk}=\dfrac{\min(USL-\mu,\ \mu-LSL)}{3\sigma}`, 'Process capability']],
  x: [T`A regulator drops 12 V to 5 V at 200 mA in a package with $R_{\theta JA}=65$ °C/W. Is it safe in a 40 °C enclosure?`, T`$P=(12-5)\times0.2=1.4$ W, a rise of 91 °C, so $T_j=131$ °C. The usual limit is 125 °C: it fails. Add copper or a heatsink to bring $R_{\theta JA}$ below 45 °C/W, or use a buck converter.`],
  m: 'Testing one prototype and calling the design finished. One unit tells you it can work. Simulation and a pilot batch tell you that it will.',
  deep: T`Electromagnetic compatibility is where many products fail late. Three parts are needed for interference: a source, a path and a victim. Attack the source first by slowing edges and shrinking loops, since emission from a loop goes as $f^2\times\text{area}\times I$. Then the path, with filters and shielding, and last the victim. For reliability, a **failure mode and effects analysis** asks of each part: what if it opens, shorts or drifts? Any single answer that ends in fire or injury must be designed out.`,
  d: [
    () => { const P = pick([0.5, 1, 1.5, 2]), r = pick([30, 40, 50, 62]), t = pick([25, 40, 50]); return { q: T`A chip dissipates ${P} W with $R_{\theta JA}=${r}$ °C/W in ${t} °C air. What is the junction temperature?`, a: t + P * r, u: '°C', s: T`$${t}+${P}\times${r}=${t + P * r}$ °C` }; },
    () => { const [a, b, c] = pick([[3, 4, 5], [1, 1, Math.SQRT2], [5, 12, 13], [1, 5, Math.sqrt(26)], [2, 2, 2 * Math.SQRT2]]); return { q: `Two independent error sources contribute ${a}% and ${b}%. What is the root-sum-square total?`, a: c, u: '%', s: T`$\sqrt{${a}^2+${b}^2}=${EE.fix(c)}\%$` }; },
    () => { const h = pick([2000, 5000]), d = pick([10, 20, 30, 40]); return { q: `An electrolytic capacitor is rated ${h} hours at 105 °C. Estimate its life at ${105 - d} °C.`, a: h * 2 ** (d / 10), u: 'hours', s: T`$${h}\times2^{${d}/10}=${h * 2 ** (d / 10)}$ hours` }; }]
});
})();
