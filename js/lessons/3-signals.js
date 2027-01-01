(function () {
'use strict';
const EE = window.EE, { eng, C, alpha, mix, pick, rnd, choose, part, lesson } = EE, T = String.raw;

part('Signals, control and communication', 'See signals by frequency, predict systems from their poles, and use feedback to make machines behave.');

lesson({
  id: 'fourier', t: 'Fourier series and spectra', g: 'Any repeating wave is a sum of sines. The list of their sizes is its spectrum.',
  sim(ui) {
    const W = ui.choice('W', 'Wave', [['sq', 'Square'], ['tr', 'Triangle'], ['sw', 'Sawtooth'], ['pu', 'Narrow pulse']]), N = ui.slider('N', 'Harmonics added', { min: 1, max: 60, v: 7, step: 1, fmt: v => String(v) }), LP = ui.toggle('LP', 'Pass it through a low-pass filter', false), fc = ui.slider('fc', 'Filter cut-off', { min: 1, max: 60, v: 6, step: 1, fmt: v => v + ' × fundamental' });
    const P = Math.PI, d = 0.15, amp = n => ({ sq: n % 2 ? 4 / P / n : 0, tr: n % 2 ? 8 / P / P / n / n * ((n - 1) / 2 % 2 ? -1 : 1) : 0, sw: 2 / P / n * (n % 2 ? 1 : -1), pu: 2 / P / n * Math.sin(n * P * d) })[W()], dc = () => W() === 'pu' ? d : 0;
    const ideal = x => { x -= Math.floor(x); return { sq: x < 0.5 ? 1 : -1, tr: x < 0.25 ? 4 * x : x < 0.75 ? 2 - 4 * x : 4 * x - 4, sw: x < 0.5 ? 2 * x : 2 * x - 2, pu: x < d / 2 || x > 1 - d / 2 ? 1 : 0 }[W()]; };
    const g = n => LP() ? 1 / Math.hypot(1, n / fc()) : 1, ph = n => LP() ? -Math.atan(n / fc()) : 0;
    const sum = x => { let s = dc(); for (let n = 1; n <= N(); n++) { const a = amp(n); if (a) s += a * g(n) * (W() === 'pu' ? Math.cos(2 * P * n * x + ph(n)) : Math.sin(2 * P * n * x + ph(n))); } return s; };
    const a = ui.chart({ title: 'Wave over two cycles', x: [0, 2], y: [-1.45, 1.45], min: 200, ratio: 0.36, fx: v => EE.fix(v) + ' T' }), b = ui.chart({ title: 'Spectrum: size of each harmonic', x: [0, 31], y: [0, 1.35], min: 150, ratio: 0.26, fx: v => v ? v + '×' : '0' });
    let ac; ui.button('Listen at 220 Hz', () => { try { ac = ac || new AudioContext(); const re = new Float32Array(62), im = new Float32Array(62); for (let n = 1; n <= N(); n++) { im[n] = amp(n) * g(n); } const o = ac.createOscillator(), v = ac.createGain(); o.setPeriodicWave(ac.createPeriodicWave(re, im)); o.frequency.value = 220; v.gain.setValueAtTime(0.0001, ac.currentTime); v.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.03); v.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.2); o.connect(v).connect(ac.destination); o.start(); o.stop(ac.currentTime + 1.25); } catch { /* no audio here */ } });
    ui.read('Terms that are not zero', () => { let k = 0; for (let n = 1; n <= N(); n++) if (Math.abs(amp(n)) > 1e-9) k++; return String(k); }); ui.read('Power captured', () => { let s = dc() ** 2, t = { sq: 1, tr: 1 / 3, sw: 1 / 3, pu: d }[W()]; for (let n = 1; n <= N(); n++) s += amp(n) ** 2 / 2; return EE.fix(100 * s / t, 4) + '%'; }); ui.read('Peak of the sum', () => { let m = 0; for (let i = 0; i < 800; i++) m = Math.max(m, Math.abs(sum(i / 800))); return EE.fix(m); });
    ui.draw(() => { a.draw({ series: [{ n: 'Ideal', c: 'T', dash: 1, f: ideal }, { n: 'Sum of harmonics', c: 'V', f: sum }] }); const bars = []; for (let n = 1; n <= 30; n++) bars.push({ x: n, y: Math.abs(amp(n)) * g(n), w: 0.75, c: 'V', dim: n > N() }); b.draw({ series: LP() ? [{ n: 'Filter gain', c: 'I', f: x => 1 / Math.hypot(1, x / fc()) }] : [], bars }); });
  },
  tr: ['Add harmonics to the square wave one at a time. Edges sharpen, but the ear at each corner never shrinks below 9%. That is the Gibbs effect.', 'Compare spectra. The triangle fades as $1/n^2$, so it needs few harmonics. The narrow pulse spreads its energy widely.', 'Switch on the filter at 3×. The square wave rounds off: removing high harmonics and slowing the edges are the same thing.'],
  b: T`Joseph Fourier's claim sounded absurd in 1807: any repeating wave, corners and jumps included, is a sum of sines at whole-number multiples of its frequency.

$$x(t)=a_0+\sum_{n=1}^{\infty}\left(a_n\cos n\omega_0t+b_n\sin n\omega_0t\right)$$

To find how much of a given sine is inside a wave, multiply the two and average over a cycle. Every other harmonic averages to zero, and only the match survives.

## Why it is worth the trouble

A linear circuit treats each sine separately: it scales it and shifts it, nothing else. So break the input into sines, apply the filter's gain and phase to each, and add them up. The Bode plot from part 3 tells you everything.

## Reading spectra

- Sharp edges mean strong high harmonics. A 1 ns edge contains energy to about 350 MHz, whatever the clock rate.
- Symmetric waves such as the square have only odd harmonics.
- Short pulses are wide in frequency. Time and bandwidth trade against each other, and no design escapes that.

For signals that never repeat, the sum becomes an integral: the **Fourier transform**. Computers use the fast version, the **FFT**, on blocks of samples.`,
  f: [[T`b_n=\dfrac2T\int_0^Tx(t)\sin(n\omega_0t)\,dt`, 'Sine coefficient'], [T`\text{square: }\dfrac{4}{\pi n},\ n\text{ odd}`, 'Square wave of ±1'], [T`X(f)=\int x(t)e^{-j2\pi ft}dt`, 'Fourier transform'], [T`f_{knee}\approx\dfrac{0.35}{t_r}`, 'Bandwidth of an edge'], [T`\Delta f=\dfrac{f_s}{N}`, 'FFT resolution']],
  x: ['A ±5 V, 1 kHz square wave feeds a sharp filter that passes only up to 2 kHz. What comes out?', T`Only the fundamental survives. Its peak is $4\times5/\pi=6.37$ V. A sine larger than the square wave it came from: the missing harmonics were holding the top flat.`],
  m: 'Running an FFT on a block that does not hold a whole number of cycles. The ends do not meet, and the jump smears energy across the spectrum. Apply a window such as Hann first.',
  deep: T`**Convolution** is the time-domain twin of multiplying spectra: $y=x*h$, where $h$ is the response to an impulse. A digital **FIR** filter is precisely this sum, $y[n]=\sum h[k]x[n-k]$. Long filters are faster through the FFT. An **IIR** filter also feeds back past outputs, giving sharp responses with few terms, at the cost of possible instability. Its behaviour is read from poles in the z-plane, where "stable" means inside the unit circle.`,
  d: [
    () => { const A = pick([1, 2, 5, 10]), n = pick([1, 3, 5, 7]); return { q: `What is the peak of harmonic ${n} in a ±${A} V square wave?`, a: 4 * A / Math.PI / n, u: 'V', s: T`$\dfrac{4\times${A}}{${n}\pi}=${EE.fix(4 * A / Math.PI / n)}$ V` }; },
    () => { const t = pick([0.5, 1, 2, 5, 10]); return { q: `A logic edge rises in ${t} ns. Up to roughly what frequency does it hold significant energy?`, a: 350 / t, u: 'MHz', s: T`$0.35/t_r=${EE.fix(350 / t)}$ MHz` }; },
    () => { const s = pick([8, 44.1, 48, 100]), n = pick([256, 1024, 4096]); return { q: `An FFT uses ${n} samples taken at ${s} kHz. How far apart are its frequency bins?`, a: s * 1000 / n, u: 'Hz', s: T`$f_s/N=${EE.fix(s * 1000 / n)}$ Hz` }; }]
});

lesson({
  id: 'laplace', t: 'Laplace, poles and stability', g: 'Two points on a map tell you whether a system rings, crawls or blows up.',
  sim(ui) {
    const S = ui.slider('S', 'Real part σ (decay)', { min: -10, max: 2, v: -1.5, step: 0.1, fmt: v => EE.fix(v) + ' /s' }), W = ui.slider('W', 'Imaginary part ω (ringing)', { min: 0, max: 15, v: 6, step: 0.1, u: '', fmt: v => EE.fix(v) + ' rad/s' });
    const wn = () => Math.hypot(S(), W()), z = () => wn() ? -S() / wn() : 0, y = t => { const s = S(), w = W(); if (wn() < 1e-6) return 0; return w < 0.01 ? 1 - Math.exp(s * t) * (1 - s * t) : 1 - Math.exp(s * t) * (Math.cos(w * t) - s / w * Math.sin(w * t)); };
    const cv = ui.canvas({ ratio: 0.46, max: 330, aria: 'The s-plane with two poles you can drag' }), a = ui.chart({ title: 'Step response', x: [0, 5], y: [-0.2, 2.1], ux: 's', min: 160 }), b = ui.chart({ title: 'Frequency response', x: [0.1, 100], logx: 1, y: [-60, 30], uy: 'dB', fx: v => v + ' rad/s', min: 150 });
    const G = () => { const { w, h } = cv, k = Math.min(w / 15, h / 33); return { x: v => w * 0.78 + v * w / 16, y: v => h / 2 - v * k, ix: p => (p - w * 0.78) / (w / 16), iy: p => (h / 2 - p) / k }; }; let drag = false; cv.el.style.touchAction = 'none'; cv.el.style.cursor = 'grab';
    const mv = e => { const g = G(), [x, yy] = cv.pos(e); S.set(+Math.max(-10, Math.min(2, g.ix(x))).toFixed(1)); W.set(+Math.min(15, Math.abs(g.iy(yy))).toFixed(1)); };
    cv.el.addEventListener('pointerdown', e => { drag = true; cv.el.setPointerCapture(e.pointerId); mv(e); }); cv.el.addEventListener('pointermove', e => { if (drag) mv(e); }); cv.el.addEventListener('pointerup', () => { drag = false; }); cv.el.addEventListener('pointercancel', () => { drag = false; });
    ui.read('Verdict', () => S() > 0 ? 'Unstable: grows for ever' : S() === 0 ? 'Oscillates for ever' : z() > 0.999 ? 'Stable, no ringing' : 'Stable, rings'); ui.read('Damping ratio', () => EE.fix(z())); ui.read('Natural frequency', () => EE.fix(wn()) + ' rad/s'); ui.read('Overshoot', () => S() >= 0 ? '–' : W() < 0.01 ? 'none' : EE.fix(100 * Math.exp(Math.PI * S() / W()), 2) + '%'); ui.read('Settles within 2% in', () => S() < 0 ? eng(4 / -S(), 's') : 'never');
    ui.draw(() => {
      const q = cv.clear(), { w, h } = cv, g = G(); q.fillStyle = alpha(C.I, 0.14); q.fillRect(g.x(0), 0, w, h); q.strokeStyle = C.line; q.lineWidth = 1; for (let v = -10; v <= 2; v += 2) { q.beginPath(); q.moveTo(g.x(v), 0); q.lineTo(g.x(v), h); q.stroke(); if (v) cv.text(EE.fix(v), g.x(v), h / 2 + 13, { a: 'center', z: 13, c: C.muted }); } for (const v of [-10, 10]) { q.beginPath(); q.moveTo(0, g.y(v)); q.lineTo(w, g.y(v)); q.stroke(); cv.text(EE.fix(v), g.x(0) + 6, g.y(v) - 8, { z: 13, c: C.muted }); }
      q.strokeStyle = C.ink; q.lineWidth = 1.6; q.beginPath(); q.moveTo(0, h / 2); q.lineTo(w, h / 2); q.moveTo(g.x(0), 0); q.lineTo(g.x(0), h); q.stroke(); cv.text('unstable side', Math.min(w - 50, g.x(1.6)), 16, { a: 'center', z: 13 }); cv.text('stable: every response dies away', g.x(-9.8), 16, { z: 13 });
      q.setLineDash([3, 5]); q.strokeStyle = C.muted; q.beginPath(); q.moveTo(g.x(0), h / 2); q.lineTo(g.x(S()), g.y(W())); q.stroke(); q.setLineDash([]); for (const s of [1, -1]) { const x = g.x(S()), yy = g.y(s * W()); q.strokeStyle = C.I; q.lineWidth = 4; q.beginPath(); q.moveTo(x - 8, yy - 8); q.lineTo(x + 8, yy + 8); q.moveTo(x + 8, yy - 8); q.lineTo(x - 8, yy + 8); q.stroke(); }
      a.draw({ y: S() > 0 ? [-4, 6] : [-0.2, 2.1], series: [{ c: 'V', f: y }], hl: [{ y: 1, n: 'target', c: 'muted' }] }); const n2 = wn() ** 2 || 1e-9; b.draw({ series: [{ c: 'P', f: x => 20 * Math.log10(n2 / Math.hypot(n2 - x * x, 2 * S() * x)) }] });
    });
  },
  tr: ['Drag the cross straight left. Ringing dies faster, but its frequency stays the same.', 'Drag it up. The ringing speeds up and the overshoot grows.', 'Cross to the right of the axis. The slightest nudge now grows without limit: an oscillator, or a disaster.'],
  b: T`Phasors handle steady sines. To handle switch-on, decay and growth as well, allow the frequency itself to be complex: $s=\sigma+j\omega$. Then $e^{st}$ covers every kind of motion, with $\sigma$ setting growth or decay and $\omega$ the oscillation.

The **Laplace transform** turns functions of time into functions of $s$. Its gift is that differentiation becomes multiplication by $s$, so differential equations turn into fractions of polynomials:

- Resistor: $R$
- Inductor: $sL$
- Capacitor: $1/(sC)$

Use these in any divider or nodal equation and you get the **transfer function** $H(s)=V_{out}/V_{in}$ with ordinary algebra.

## Poles and zeros

Values of $s$ that make the denominator zero are **poles**. Each is a natural motion of the system, $e^{pt}$.

- Left half: decays. The system is stable.
- Right half: grows. Unstable.
- Off the real axis: poles come in pairs, and the system rings.
- Nearest the axis: slowest, so it dominates what you see.

Roots of the numerator are **zeros**: frequencies the system blocks.

Set $s=j\omega$ and you are back to the frequency response. Walking up the imaginary axis past a nearby pole is what makes a resonance peak.`,
  f: [[T`\mathcal L\{\dot x\}=sX(s)-x(0)`, 'Differentiation'], [T`H(s)=\dfrac{\omega_n^2}{s^2+2\zeta\omega_ns+\omega_n^2}`, 'Standard second order'], [T`p=-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2}`, 'Its poles'], [T`t_s\approx\dfrac4{|\sigma|}`, 'Settling to 2%'], [T`\lim_{t\to\infty}x=\lim_{s\to0}sX(s)`, 'Final value, if stable']],
  x: ['A series RLC has R = 30 Ω, L = 10 mH, C = 1 µF. Where are its poles?', T`$\sigma=-R/2L=-1500$ /s and $\omega_0=1/\sqrt{LC}=10^4$ rad/s. So $\omega_d=\sqrt{10^8-1500^2}=9887$ rad/s. Poles: $-1500\pm j9887$. It rings at 1.57 kHz and settles in $4/1500=2.7$ ms.`],
  m: 'Using the final value theorem on an unstable system. It returns a tidy number even as the real output runs away. Check the poles first.',
  deep: T`A higher-order system is a sum of first and second-order parts, found by **partial fractions**. If one pair of poles is five or more times closer to the axis than the rest, design as if it were the only pair. To test stability without finding roots use the **Routh array**, or the **Nyquist plot**, which counts how often the loop response circles the point −1 and, unlike pole calculations, works from measured data and handles time delay exactly.`,
  d: [
    () => { const s = pick([1, 2, 4, 5, 8, 20]); return { q: `The dominant poles sit at −${s} ± j10. Roughly how long until the response settles to 2%?`, a: 4 / s, u: 's', s: T`$4/|\sigma|=4/${s}=${EE.fix(4 / s)}$ s` }; },
    () => { const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 6, 10]]); return { q: `Poles are at −${a} ± j${b}. What is the damping ratio?`, a: a / c, u: '', s: T`$\omega_n=\sqrt{${a}^2+${b}^2}=${c}$, so $\zeta=${a}/${c}=${EE.fix(a / c)}$` }; },
    () => choose('Which pole positions give a stable system?', ['−2 ± j5 and −10', '+1 ± j5 and −10', '0 ± j5 and +0.1', '−3 and +0.5'], 'Every pole must be strictly in the left half. One on the right is enough to ruin it.')]
});

// A DC motor position loop: plant theta'' = (K u - theta') / tau, 12 V limit, 15 ms sensor delay.
const pid = (kp, ki, kd, dist, T = 5) => {
  const dt = 1e-3, n = Math.round(T / dt), K = 2, tau = 0.25, N = 15, past = new Float64Array(N), y = new Float32Array(n + 1), u = new Float32Array(n + 1); let th = 0, w = 0, I = 0, dm = 0, pm = 0;
  for (let i = 0; i <= n; i++) {
    const t = i * dt, m = past[i % N]; past[i % N] = th; const e = 1 - m; dm += ((m - pm) / dt - dm) * 0.1; pm = m;
    const v = kp * e + I - kd * dm, c = Math.max(-12, Math.min(12, v)); if (v === c || v * e < 0) I += ki * e * dt; y[i] = th; u[i] = c;
    const a = (K * (c - (t > 2.5 ? dist : 0)) - w) / tau; w += a * dt; th += w * dt; if (Math.abs(th) > 1e4) { th = Math.sign(th) * 1e4; w = 0; }
  }
  return { y, u };
};
EE.pid = pid;
lesson({
  id: 'control', t: 'Feedback and PID control', g: 'Measure, compare, correct. Three terms handle the present, the past and the future of the error.',
  sim(ui) {
    const p = ui.slider('p', 'Proportional Kp', { min: 0, max: 60, v: 12, step: 0.5, fmt: v => EE.fix(v) }), i = ui.slider('i', 'Integral Ki', { min: 0, max: 80, v: 0, step: 1, fmt: v => EE.fix(v) }), d = ui.slider('d', 'Derivative Kd', { min: 0, max: 5, v: 0, step: 0.05, fmt: v => EE.fix(v) }), L = ui.slider('L', 'Load push at 2.5 s', { min: 0, max: 6, v: 3, step: 0.5, u: 'V' });
    const cv = ui.canvas({ ratio: 0.3, max: 210, aria: 'A motor arm following its target' }), a = ui.chart({ title: 'Arm position', x: [0, 5], y: [-0.1, 2], ux: 's', fy: v => EE.fix(v) + ' rad', min: 180, ratio: 0.32 }), b = ui.chart({ title: 'Motor voltage', x: [0, 5], y: [-13, 13], ux: 's', uy: 'V', min: 120, ratio: 0.2 });
    let r, key = '', t = 0; const calc = () => { const k = [p(), i(), d(), L()].join(); if (k !== key) { key = k; r = pid(p(), i(), d(), L()); t = 0; } return r; };
    for (const [n, v] of [['P only', [12, 0, 0]], ['PD', [20, 0, 2]], ['PID, tuned', [25, 40, 2.5]]]) ui.button(n, () => { p.set(v[0]); i.set(v[1]); d.set(v[2]); });
    const pk = () => Math.max(...calc().y.slice(0, 2400)); ui.read('Overshoot', () => { const o = (pk() - 1) * 100; return o > 300 ? 'unstable' : o > 0.5 ? EE.fix(o, 2) + '%' : 'none'; }); ui.read('Settles to 2% in', () => { const y = calc().y; let k = 0; for (let j = 0; j < 2450; j++) if (Math.abs(y[j] - 1) > 0.02) k = j; return k > 2400 ? 'not before the push' : eng(k / 1000, 's'); }); ui.read('Error after the push', () => { const e = 1 - calc().y[5000]; return Math.abs(e) > 5 ? 'unstable' : EE.fix(Math.abs(e) < 5e-4 ? 0 : e, 2) + ' rad'; }); ui.read('Motor voltage limit', () => '±12 V');
    ui.animate(dt => {
      const { y, u } = calc(); t = (t + dt) % 5.6; const k = Math.min(5000, Math.round(t * 1000)), q = cv.clear(), { w, h } = cv, cx = w * 0.32, cy = h * 0.84, R = Math.min(h * 0.7, w * 0.26), A = v => -Math.PI + 0.35 + v * 1.2;
      q.strokeStyle = C.line; q.lineWidth = 10; q.beginPath(); q.arc(cx, cy, R, -Math.PI, 0); q.stroke(); const tip = (v, r) => [cx + r * Math.cos(A(v)), cy + r * Math.sin(A(v))]; const [tx, ty] = tip(1, R); cv.dot(tx, ty, 9, C.T); cv.text('target', ...tip(1, R + 20), { a: 'center', z: 14 });
      q.strokeStyle = C.ink; q.lineWidth = 9; q.beginPath(); q.moveTo(cx, cy); q.lineTo(...tip(Math.max(-0.2, Math.min(2.2, y[k])), R * 0.9)); q.stroke(); cv.dot(cx, cy, 15, C.ink); cv.dot(cx, cy, 5, C.panel);
      cv.text(t < 2.5 ? 'Moving to target' : 'Load is pushing', w * 0.62, h * 0.3, { w: 600, z: 15 }); q.fillStyle = C.line; q.fillRect(w * 0.62, h * 0.5, w * 0.32, 14); q.fillStyle = C.I; q.fillRect(w * 0.78, h * 0.5, w * 0.16 * u[k] / 12, 14); cv.text('motor effort ' + eng(u[k], 'V'), w * 0.62, h * 0.5 + 32, { z: 14 });
      const m = Math.min(4, Math.max(1.6, pk() * 1.1)), at = [{ x: k / 1000, c: 'muted' }]; a.draw({ y: [Math.min(-0.1, pk() > 2.5 ? -2 : -0.1), m], series: [{ n: 'Arm', c: 'V', y }, { n: 'Target', c: 'T', dash: 1, f: () => 1 }], vl: at }); b.draw({ series: [{ c: 'I', y: u }], vl: at });
    });
  },
  tr: ['Start with P only. It reaches the target, rings, and then settles short once the load pushes.', 'Press PD. Derivative acts like a shock absorber and kills the ringing, but the push still leaves an error.', 'Press PID. The integral keeps growing until the error is gone. Then raise Ki to 80 and see the price: overshoot.'],
  b: T`Open-loop control sends a command and hopes. Closed-loop control measures the result and corrects it, so it copes with loads, wear and parts that are not quite what the datasheet said.

The PID controller computes its output from the error $e$ in three ways:

$$u=K_pe+K_i\int e\,dt+K_d\frac{de}{dt}$$

- **Proportional**: push in proportion to the error. More gain is faster but rings.
- **Integral**: push harder the longer the error lasts. Removes steady error, but adds lag and overshoot.
- **Derivative**: resist fast change. Adds damping, but amplifies sensor noise.

## Tuning by hand

1. Set Ki and Kd to zero. Raise Kp until the system rings a little.
2. Raise Kd until the ringing stops.
3. Raise Ki until steady errors vanish quickly enough. If it starts to overshoot, step back.

## Why feedback can go wrong

Every real loop has delay. If a correction arrives half a cycle late it pushes the wrong way, and with enough gain the oscillation grows. **Phase margin** measures how much extra lag you could tolerate. Aim for 45° to 60°.`,
  f: [[T`u=K_pe+K_i\int e\,dt+K_d\dot e`, 'PID law'], [T`\dfrac YR=\dfrac{GC}{1+GC}`, 'Closed loop'], [T`e_{ss}=\dfrac1{1+K}`, 'Steady error, type 0 loop'], [T`\phi_{delay}=-360°\,f\,T_d`, 'Lag from delay'], [T`PM=180°+\angle L(j\omega_c)`, 'Phase margin']],
  x: ['A heater loop has a DC loop gain of 19 and no integral term. The set-point is 100 °C above ambient. Where does it settle?', T`The error is $100/(1+19)=5$ °C, so it sits at 95 °C. Raising the gain shrinks the error but never removes it. An integral term does.`],
  m: 'Ignoring actuator limits. While the motor is flat out the integral keeps growing, and the arm then overshoots wildly. This is **integral windup**. Stop integrating whenever the output is saturated.',
  deep: T`PID is enough for most loops, and beyond it lies **state-space** design: write $\dot{\mathbf x}=\mathbf{Ax}+\mathbf{Bu}$ and feed back every state, $\mathbf u=-\mathbf{Kx}$, placing the poles wherever you wish if the system is controllable. **LQR** picks $\mathbf K$ by minimising a cost that balances error against effort. A **Kalman filter** estimates states you cannot measure, weighing a model against noisy sensors. Together they fly drones and land rockets. In practice, motor drives nest simple loops: current inside speed inside position, each about ten times slower than the one within it.`,
  d: [
    () => { const K = pick([4, 9, 19, 24, 49, 99]), r = pick([50, 100, 200]); return { q: `A proportional-only loop has a DC loop gain of ${K}. For a set-point of ${r}, what is the steady-state error?`, a: r / (1 + K), u: '', s: T`$\dfrac{${r}}{1+${K}}=${EE.fix(r / (1 + K))}$` }; },
    () => { const f = pick([5, 10, 20, 50]), t = pick([1, 2, 5]); return { q: `A loop crosses unity gain at ${f} Hz and has ${t} ms of delay. How many degrees of phase margin does the delay cost?`, a: 0.36 * f * t, u: '°', s: T`$360\times${f}\times${t / 1000}=${EE.fix(0.36 * f * t)}°$` }; },
    () => choose('A robot arm stops 3° short of its target whenever it carries a load. Which term fixes that?', ['Integral', 'Proportional', 'Derivative', 'None: it needs a bigger motor'], 'The integral keeps building until the error is exactly zero, which supplies the steady push the load needs.')]
});

const Qf = x => { const t = 1 / (1 + 0.2316419 * x); return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); };
const ber = (M, db) => { const g = 10 ** (db / 10), k = Math.log2(M); return 4 / k * (1 - 1 / Math.sqrt(M)) * Qf(Math.sqrt(3 * k / (M - 1) * g)); };
EE.ber = ber;
lesson({
  id: 'communications', t: 'Modulation, noise and capacity', g: 'To send bits by radio, move a carrier to one of a set of points. Noise decides how close together they can sit.',
  sim(ui) {
    const M = ui.choice('M', 'Modulation', [[4, 'QPSK'], [16, '16-QAM'], [64, '64-QAM']]), E = ui.slider('E', 'Energy per bit to noise, Eb/N0', { min: 0, max: 20, v: 9, step: 0.5, u: 'dB', fmt: v => EE.fix(v) + ' dB' });
    const cv = ui.canvas({ ratio: 0.62, max: 400, aria: 'Received constellation' }), ch = ui.chart({ title: 'Bit error rate', x: [0, 20], y: [-6, 0], ux: 'dB', fy: v => v > -0.01 ? '1' : '10' + String(Math.round(v * 10) / 10).replace(/[-\d.]/g, c => ({ '-': '⁻', '.': '·' }[c] || '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])), fx: v => EE.fix(v) + ' dB', min: 170 });
    let pts = [], bits = 0, bad = 0, key = ''; const gray = n => n ^ (n >> 1), pop = n => { let c = 0; while (n) { c += n & 1; n >>= 1; } return c; }, gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
    const send = n => { const m = Math.sqrt(M()), k = Math.log2(M()), es = 2 * (M() - 1) / 3, sd = Math.sqrt(es / k / 10 ** (E() / 10) / 2); for (let i = 0; i < n; i++) { let wrong = false; const r = [0, 1].map(() => { const s = Math.floor(Math.random() * m), x = 2 * s - m + 1 + gauss() * sd, d = Math.max(0, Math.min(m - 1, Math.round((x + m - 1) / 2))), e = pop(gray(s) ^ gray(d)); bad += e; if (e) wrong = true; return x; }); bits += k; pts.push([r[0], r[1], wrong]); } if (pts.length > 1400) pts.splice(0, pts.length - 1400); };
    ui.read('Bits per symbol', () => String(Math.log2(M()))); ui.read('Predicted error rate', () => { const b = ber(M(), E()); return b < 1e-12 ? 'below 10⁻¹²' : b.toExponential(1).replace('e-', ' × 10⁻').replace(/⁻(\d+)/, (_, d) => '⁻' + [...d].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')); }); ui.read('Measured here', () => `${bad.toLocaleString('en-US')} in ${bits.toLocaleString('en-US')} bits`); ui.read('Data rate in a 20 MHz channel', () => Math.log2(M()) * 20 + ' Mbit/s');
    ui.animate(dt => {
      const k = M() + '/' + E(); if (k !== key) { key = k; pts = []; bits = bad = 0; send(700); } if (dt) send(25); const q = cv.clear(), { w, h } = cv, m = Math.sqrt(M()), s = h / 2 / (m + 0.6), X = x => w / 2 + x * s, Y = y => h / 2 - y * s;
      q.strokeStyle = C.line; q.lineWidth = 1.2; for (let i = -m + 2; i < m; i += 2) { q.beginPath(); q.moveTo(X(i), 0); q.lineTo(X(i), h); q.moveTo(X(-m - 0.6), Y(i)); q.lineTo(X(m + 0.6), Y(i)); q.stroke(); }
      for (const p of pts) { q.fillStyle = p[2] ? C.I : alpha(C.V, 0.42); q.beginPath(); q.arc(X(p[0]), Y(p[1]), p[2] ? 3 : 2.2, 0, 7); q.fill(); } q.strokeStyle = C.ink; q.lineWidth = 2; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { const x = X(2 * i - m + 1), y = Y(2 * j - m + 1); q.beginPath(); q.moveTo(x - 5, y); q.lineTo(x + 5, y); q.moveTo(x, y - 5); q.lineTo(x, y + 5); q.stroke(); }
      if (w > h * 1.5) { cv.text('received symbol', 24, 22, { z: 14 }); cv.dot(12, 22, 4, C.V); cv.text('decoded wrongly', 24, 44, { z: 14 }); cv.dot(12, 44, 4, C.I); cv.text('in phase →', w - 10, h / 2 - 12, { a: 'right', z: 13, c: C.muted }); }
      const lg = n => x => Math.log10(Math.max(1e-30, ber(n, x))); ch.draw({ series: [{ n: 'QPSK', c: 'V', f: lg(4) }, { n: '16-QAM', c: 'T', f: lg(16) }, { n: '64-QAM', c: 'P', f: lg(64) }], pts: [{ x: E(), y: Math.max(-6, lg(M())(E())), c: 'I', n: 'now' }] });
    });
  },
  tr: ['Lower Eb/N0 until the clouds touch. The red points crossed a boundary and were decoded as the wrong symbol.', 'Switch from QPSK to 64-QAM at 9 dB. Three times the data rate, and hopeless errors.', 'Find the Eb/N0 each scheme needs for one error in a hundred thousand. Your Wi-Fi makes this choice many times a second as you walk around.'],
  b: T`Antennas must be a fair fraction of a wavelength long, and everyone must share the air, so information rides on a high-frequency **carrier**. Changing the carrier to carry a message is modulation.

- **AM** varies amplitude. Simple, and easily spoiled by noise.
- **FM** varies frequency. It uses more bandwidth and resists noise well.
- **QAM** varies amplitude and phase together. Every state is a point on a plane, and each point stands for a group of bits.

## The constellation

Any narrow-band signal is $I\cos\omega t-Q\sin\omega t$. Plot $I$ against $Q$ and noise turns each point into a cloud. The receiver picks the nearest ideal point. Gray coding gives neighbours labels that differ in one bit, so most mistakes cost only one.

## Shannon's limit

In 1948 Claude Shannon proved that a channel has a maximum error-free rate:

$$C=B\log_2\left(1+\frac SN\right)$$

Bandwidth counts directly, while signal power counts only through the logarithm. Modern error-correcting codes (LDPC, turbo, polar) come within a fraction of a decibel of this limit.`,
  f: [[T`C=B\log_2(1+S/N)`, 'Shannon capacity'], [T`\lambda=c/f`, 'Wavelength'], [T`BER_{QPSK}=Q\!\left(\sqrt{2E_b/N_0}\right)`, 'QPSK errors'], [T`P_r=P_tG_tG_r\left(\dfrac{\lambda}{4\pi d}\right)^2`, 'Free-space link (Friis)'], [T`N=kTB`, 'Thermal noise power']],
  x: ['A 20 MHz channel has a 25 dB signal-to-noise ratio. What is the most it can carry?', T`25 dB is a ratio of 316. $C=20\times10^6\times\log_2(317)=166$ Mbit/s. A real 64-QAM link with coding might reach 100 to 120.`],
  m: 'Adding milliwatts and decibels together. Decibels are ratios and add. Powers in watts multiply. dBm is a real power, decibels above 1 mW: 20 dBm is 100 mW.',
  deep: T`City signals arrive by many paths, which smears symbols together. **OFDM**, used in Wi-Fi, 4G and 5G, splits the channel into hundreds of slow subcarriers, each with its own small constellation, and guards them with a cyclic prefix. An FFT does all the modulating. **MIMO** uses several antennas to send different streams at once. Capacity then grows with the number of antennas, which Shannon's single-channel formula does not allow. Link budgets start from thermal noise: −174 dBm per hertz at room temperature.`,
  d: [
    () => { const B = pick([1, 5, 10, 20, 40]), d = pick([10, 20, 30]), c = B * Math.log2(1 + 10 ** (d / 10)); return { q: `What is the Shannon capacity of a ${B} MHz channel at ${d} dB signal-to-noise?`, a: c, u: 'Mbit/s', s: T`$${B}\log_2(1+${10 ** (d / 10)})=${EE.fix(c)}$ Mbit/s` }; },
    () => { const f = pick([0.1, 0.433, 0.9, 2.4, 5.8]); return { q: `How long is a quarter-wave antenna for ${f} GHz?`, a: 30 / f / 4, u: 'cm', s: T`$\lambda=c/f=${EE.fix(30 / f)}$ cm, and a quarter of it is ${EE.fix(7.5 / f)} cm` }; },
    () => { const p = pick([10, 13, 17, 20, 23, 30]); return { q: `Convert ${p} dBm to milliwatts.`, a: 10 ** (p / 10), u: 'mW', s: T`$10^{${p}/10}=${EE.fix(10 ** (p / 10))}$ mW` }; }]
});
})();
