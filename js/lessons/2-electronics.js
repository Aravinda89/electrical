(function () {
'use strict';
const EE = window.EE, { eng, C, alpha, mix, pick, rnd, choose, part, lesson, $ } = EE, T = String.raw;
const pp = a => { let lo = Infinity, hi = -Infinity; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo; };

part('Semiconductors and amplifiers', 'Parts that do not obey Ohm: one-way valves, electronic switches, and circuits that make small signals large.');

lesson({
  id: 'diodes', t: 'Diodes and rectifiers', g: 'A diode is a one-way valve that costs about 0.7 V to open. Four of them turn AC into DC.',
  sim(ui) {
    const K = ui.choice('K', 'Circuit', [['b', 'Full bridge'], ['h', 'Half-wave']]), V = ui.slider('V', 'Peak input', { min: 3, max: 30, v: 12, step: 0.5, u: 'V' }), c = ui.slider('C', 'Smoothing capacitor', { min: 1e-6, max: 4.7e-3, v: 2.2e-4, log: 1, u: 'F' }), R = ui.slider('R', 'Load', { min: 20, max: 5000, v: 200, log: 1, u: 'Ω' });
    const s = ui.circuit({ src: () => (K() === 'b' ? `D 3 8 3 4 id=D2 ls=-1
      D 3 4 3 0 id=D1 ls=-1
      D 9 8 9 4 id=D4
      D 9 4 9 0 id=D3
      V 9 4 3 4 12 w=sin f=50 id=Vin
      W 3 0 18 0
      W 3 8 18 8` : `V 3 8 3 0 12 w=sin f=50 id=Vin ls=-1
      D 3 0 9 0 id=D1
      W 9 0 18 0
      W 3 8 18 8`) + `
      C 13 0 13 8 220u id=C
      R 18 0 18 8 200 id=Load
      G 13 8`, h: 1e-4, speed: 0.022, win: 0.06, isc: 0.12, pad: [3.4, 0.9, 3.4, 1.4], max: 340, grid: 18,
      apply: s => { s.set('Vin', 'v', V()); s.set('C', 'v', c()); s.set('Load', 'v', R()); },
      charts: [{ title: 'Voltage', tr: [{ n: 'AC input', c: 'T', dash: 1, f: s => -s.el('Vin').vd }, { n: 'Output', c: 'V', f: s => s.el('C').vd }] }, { title: 'Current in diode D1', u: 'A', tr: [{ c: 'I', f: s => s.el('D1').i }] }] });
    const out = () => s.scope.tr[1].y; ui.read('Output now', () => eng(s.el('C').vd, 'V'), 'V'); ui.read('Ripple, peak to peak', () => eng(pp(out()), 'V')); ui.read('Ripple predicted by I/(fC)', () => { const i = (V() - (K() === 'b' ? 1.5 : 0.75)) / R(); return eng(i / ((K() === 'b' ? 100 : 50) * c()), 'V'); }); ui.read('Ripple frequency', () => K() === 'b' ? '100 Hz' : '50 Hz');
  },
  tr: ['Cut the capacitor to 1 µF. You see the raw rectified humps.', 'Raise it to 2 mF. The output turns flat, and the diode current shrinks to short, tall spikes. That is the price of a bigger capacitor.', 'Compare bridge and half-wave with the same capacitor. The bridge refills twice per cycle, so its ripple is about half.'],
  b: T`Join silicon doped with phosphorus (n-type, spare electrons) to silicon doped with boron (p-type, missing electrons, called holes). At the boundary the two cancel and leave a **depletion region** with a built-in field of about 0.7 V.

Push from the p side with more than that and current pours through. Push the other way and the region just widens: almost nothing flows until the diode breaks down.

The exact law is exponential:

$$I=I_S\left(e^{V/nV_T}-1\right),\qquad V_T\approx26\text{ mV at room temperature}$$

Every extra 60 mV or so gives ten times the current, which is why "0.7 V" is a good enough model over a wide range.

## Making DC from AC

A single diode passes the positive halves. A bridge of four steers both halves the same way through the load. A capacitor then fills at each peak and feeds the load between peaks.

## Special types

- **Zener**: designed to break down at a set voltage. Used for references and clamps.
- **Schottky**: drops only 0.2 to 0.4 V and switches fast. Used in power supplies.
- **LED**: gives off light when it conducts. The colour sets the drop, about 1.8 V for red and 3 V for blue.
- **Photodiode**: light makes current. A solar panel is a very large one.`,
  f: [[T`I=I_S(e^{V/nV_T}-1)`, 'Diode equation'], [T`r_d=\dfrac{nV_T}{I}`, 'Small-signal resistance'], [T`V_{ripple}\approx\dfrac{I}{f_{ripple}C}`, 'Smoothing ripple'], [T`V_{out}\approx V_p-1.4`, 'Bridge, silicon diodes']],
  x: ['A 12 V RMS transformer feeds a bridge and a 1000 µF capacitor at 50 Hz. The load takes 500 mA. What is the output?', T`The peak is $12\sqrt2=17.0$ V, less 1.4 V for two diodes: 15.6 V. Ripple is $0.5/(100\times10^{-3})=5$ V, so the output swings from 15.6 V down to about 10.6 V. A 12 V regulator would drop out, so use at least 3300 µF.`],
  m: 'Connecting an LED or diode straight across a supply. The curve is so steep that nothing limits the current. Always include a series resistor or a current source.',
  deep: T`Diodes do not stop instantly. Stored charge lets them conduct backwards for a moment, the **reverse recovery time**: microseconds for a mains rectifier, tens of nanoseconds for a fast type, near zero for Schottky. In a converter switching at 100 kHz an ordinary 1N4007 overheats for this reason. The forward drop also falls about 2 mV per °C, which makes a diode a usable thermometer and makes paralleled diodes share current badly.`,
  d: [
    () => { const v = pick([6, 9, 12, 15, 24]); return { q: `A bridge rectifier with a large capacitor is fed ${v} V RMS. Estimate the output with no load, allowing 0.7 V per diode.`, a: v * Math.SQRT2 - 1.4, u: 'V', s: T`$${v}\sqrt2-2(0.7)=${EE.fix(v * Math.SQRT2 - 1.4)}$ V` }; },
    () => { const I = pick([0.1, 0.25, 0.5, 1]), k = pick([470, 1000, 2200, 4700]), f = pick([50, 60]); return { q: `A full-wave supply on ${f} Hz mains has ${k} µF and a ${I * 1000} mA load. Estimate the ripple.`, a: I / (2 * f * k * 1e-6), u: 'V', s: T`$\dfrac{I}{2fC}=\dfrac{${I}}{${2 * f}\times${k}\times10^{-6}}=${EE.fix(I / (2 * f * k * 1e-6))}$ V` }; },
    () => choose('Why does a bridge rectifier need only about half the smoothing capacitor of a half-wave one?', ['It refills the capacitor twice each cycle', 'It has twice as many diodes to store charge', 'Its output voltage is twice as high', 'Its diodes drop half the voltage'], 'The gap between peaks is half as long, so the capacitor discharges half as far.')]
});

lesson({
  id: 'bjt', t: 'Bipolar transistor amplifiers', g: 'A small base current controls a collector current a hundred times larger. Bias it in the middle and signals grow.',
  sim(ui) {
    const A = ui.slider('A', 'Input amplitude', { min: 1, max: 60, v: 8, step: 1, fmt: v => v + ' mV' }), c = ui.slider('c', 'Collector resistor', { min: 1000, max: 10000, v: 4700, log: 1, u: 'Ω' }), b = ui.slider('b', 'R2 (sets the bias)', { min: 5000, max: 20000, v: 10000, log: 1, u: 'Ω' });
    const s = ui.circuit({ src: `V -3 12 -3 0 12 id=Vcc ls=-1
      W -3 0 12 0
      V 0.5 12 0.5 5 8m w=sin f=1000 id=Vin
      C 0.5 5 7 5 10u id=Cin
      R 7 0 7 5 47k id=R1
      R 7 5 7 12 10k id=R2
      W 7 5 10 5
      NPN 10 5 id=Q1
      R 12 0 12 3 4.7k id=Rc
      R 12 7 12 12 1k id=Re
      W 12 7 16 7
      SW 16 7 16 9 on=1 id=S1
      C 16 9 16 12 100u id=Ce
      C 12 3 20 3 10u id=Cout ls=-1
      R 20 3 20 12 10k id=RL
      W -3 12 20 12
      G -3 12`, h: 5e-6, speed: 1.2e-3, win: 3e-3, isc: 2e-3, warm: [0.35, 2e-5], settle: [0.12, 2e-5], ratio: 0.55, max: 440, grid: 18, pad: [3, 0.8, 3, 1.4],
      apply: s => { s.set('Vin', 'v', A() / 1000); s.set('Rc', 'v', c()); s.set('R2', 'v', b()); },
      charts: [{ title: 'Input', tr: [{ c: 'T', f: s => -s.el('Vin').vd }] }, { title: 'Output at the load', zero: false, tr: [{ c: 'V', f: s => s.el('RL').vd }] }] });
    ui.button('Flip S1 (bypass capacitor)', () => s.flip('S1'), 'main'); const q = () => s.el('Q1');
    ui.read('Collector current', () => eng(s.el('Rc').i, 'A'), 'I'); ui.read('Collector to emitter', () => eng(q().vd, 'V'), 'V'); ui.read('Measured gain', () => { const v = pp(s.scope.tr[1].y); return Number.isFinite(v) ? '×' + EE.fix(v / (2 * A() / 1000), 2) : '–'; }); ui.read('State', () => q().vd < 0.3 ? 'Saturated' : q().vd < 1.2 ? 'Near saturation' : 'Active');
  },
  tr: ['Output goes down when input goes up. A common-emitter stage inverts.', 'Raise the input to 40 mV. The output flattens and becomes lopsided: it has run out of supply, and the exponential shows.', 'Open S1. Gain collapses from over 100 to about 3, but the waveform is clean even at 60 mV. You have traded gain for linearity.'],
  b: T`A bipolar transistor is two junctions back to back with a very thin middle layer, the base. Forward-bias base to emitter and electrons flood in from the emitter. The base is so thin that about 99% shoot straight through to the collector. So the collector current is $\beta$ times the base current, with $\beta$ typically 100 to 300.

$$I_C=\beta I_B=I_S\,e^{V_{BE}/V_T}$$

## Three regions

- **Cut-off**: $V_{BE}<0.6$ V, no current. An open switch.
- **Active**: collector current set by the base. Used for amplifiers.
- **Saturation**: fully on, $V_{CE}\approx0.2$ V. A closed switch.

## Biasing

An amplifier must idle mid-way so the signal can swing both directions. R1 and R2 set the base voltage, and the emitter resistor turns that into a predictable current: $I_E\approx(V_B-0.7)/R_E$. The design works for any transistor because $\beta$ barely appears.

## Gain

For small signals the transistor turns input voltage into current with **transconductance** $g_m=I_C/V_T$. That current through the collector load makes the output:

$$A_v=-g_m(R_C\parallel R_L)$$

With the emitter resistor not bypassed, it becomes roughly $-(R_C\parallel R_L)/R_E$: lower, but set by two resistors and not by the transistor.`,
  f: [[T`I_C=\beta I_B`, 'Current gain'], [T`g_m=\dfrac{I_C}{V_T}\approx\dfrac{I_C}{26\text{ mV}}`, 'Transconductance'], [T`A_v=-g_m(R_C\parallel R_L)`, 'Gain, emitter bypassed'], [T`A_v\approx-\dfrac{R_C\parallel R_L}{R_E}`, 'Gain, not bypassed'], [T`r_\pi=\dfrac{\beta}{g_m}`, 'Input resistance at the base']],
  x: ['A microcontroller pin (3.3 V) must switch a 100 mA relay through an NPN with β of at least 100. Choose the base resistor.', T`Minimum base current is 1 mA. Use five times that to be sure it saturates: 5 mA. $R_B=(3.3-0.7)/0.005=520\ \Omega$, so fit 470 Ω. Add a flyback diode across the relay coil.`],
  m: T`Designing around a particular $\beta$. It varies three to one between parts of the same type and changes with temperature. Good circuits work for any reasonable value.`,
  deep: T`At high frequency the base-collector capacitance $C_\mu$ is multiplied by the gain, the **Miller effect**: it looks like $C_\mu(1+|A_v|)$ at the input and sets the bandwidth. The **cascode** cures it by holding the collector at a fixed voltage with a second transistor. Two other building blocks to know are the **differential pair**, which amplifies only the difference of two inputs, and the **current mirror**, which copies a current. An op-amp is those three ideas in sequence.`,
  d: [
    () => { const I = pick([0.5, 1, 2, 5]), R = pick([1, 2.2, 3.3, 4.7]), g = I / 26; return { q: T`A stage runs at ${I} mA with a total collector load of ${R} kΩ and a bypassed emitter. What is the size of its voltage gain? Use $V_T=26$ mV.`, a: g * R * 1000, u: '', s: T`$g_m=${I}/26=${EE.fix(g * 1000)}$ mS, so $|A_v|=g_mR=${EE.fix(g * R * 1000)}$` }; },
    () => { const Vb = pick([1.7, 2.2, 2.7, 3.2]), R = pick([0.5, 1, 2]); return { q: `The base sits at ${Vb} V and the emitter resistor is ${R} kΩ. Estimate the emitter current.`, a: (Vb - 0.7) / R, u: 'mA', s: T`$(${Vb}-0.7)/${R}\text{k}=${EE.fix((Vb - 0.7) / R)}$ mA` }; },
    () => { const Ic = pick([50, 100, 200, 300]), b = pick([50, 100]), V = pick([3.3, 5]), R = (V - 0.7) / (5 * Ic / b) * 1000; return { q: T`An NPN with minimum $\beta=${b}$ must switch ${Ic} mA from a ${V} V logic pin. What base resistor gives five times the minimum base current?`, a: R, u: 'Ω', s: T`$I_B=5\times${Ic}/${b}=${5 * Ic / b}$ mA, $R=(${V}-0.7)/${5 * Ic / b}\text{ mA}=${EE.fix(R)}\ \Omega$` }; }]
});

lesson({
  id: 'mosfet', t: 'MOSFETs', g: 'Voltage on an insulated gate opens a channel. No steady gate current is needed, so they run everything from phones to trains.',
  sim(ui) {
    const G = ui.slider('G', 'Gate voltage', { min: 0, max: 8, v: 4, step: 0.05, u: 'V' }), D = ui.slider('D', 'Supply', { min: 1, max: 24, v: 12, step: 0.5, u: 'V' }), R = ui.slider('R', 'Load resistor', { min: 2, max: 200, v: 20, log: 1, u: 'Ω' });
    const k = 0.2, Vt = 2, id = (v, g = G()) => { const o = g - Vt; return o <= 0 ? 0 : v < o ? k * (o * v - v * v / 2) : k / 2 * o * o; };
    const op = () => { let a = 0, b = D(); for (let i = 0; i < 50; i++) { const m = (a + b) / 2; id(m) < (D() - m) / R() ? a = m : b = m; } return a; };
    const cv = ui.canvas({ ratio: 0.34, max: 250, aria: 'Cross-section of a MOSFET showing its channel' }), ch = ui.chart({ title: 'Drain current against drain voltage', x: [0, 24], y: [0, 1], ux: 'V', uy: 'A', min: 190 });
    ui.read('Region', () => G() <= Vt ? 'Off' : op() < G() - Vt ? 'Triode: a closed switch' : 'Saturation: a current source'); ui.read('Drain current', () => eng(id(op()), 'A'), 'I'); ui.read('Drain to source', () => eng(op(), 'V'), 'V'); ui.read('Heat in the MOSFET', () => eng(op() * id(op()), 'W'), 'P'); ui.read('Power in the load', () => eng(id(op()) ** 2 * R(), 'W'));
    let ph = 0; ui.animate(dt => {
      const q = cv.clear(), { w, h } = cv, v = op(), i = id(v), o = G() - Vt, top = h * 0.42, x1 = w * 0.3, x2 = w * 0.7; ph = (ph + dt * i * 1.6) % 1;
      q.fillStyle = mix(C.panel, C.T, 0.22); q.beginPath(); q.roundRect(w * 0.08, top, w * 0.84, h * 0.5, 6); q.fill(); cv.text('p-type silicon', w * 0.5, top + h * 0.4, { a: 'center' });
      q.fillStyle = mix(C.panel, C.V, 0.45); for (const x of [w * 0.12, x2]) { q.beginPath(); q.roundRect(x, top, x1 - w * 0.12, h * 0.24, [0, 0, 12, 12]); q.fill(); } cv.text('n', w * 0.21, top + h * 0.13, { a: 'center', w: 700 }); cv.text('n', w * 0.79, top + h * 0.13, { a: 'center', w: 700 });
      const d = x => o <= 0 ? 0 : Math.max(0, o - Math.min(v, 1e9) * x) / 6; // channel thickness shrinks towards the drain
      if (o > 0) { q.fillStyle = C.V; q.beginPath(); q.moveTo(x1, top); for (let j = 0; j <= 30; j++) q.lineTo(x1 + (x2 - x1) * j / 30, top + Math.min(h * 0.2, d(j / 30) * h * 0.22)); q.lineTo(x2, top); q.fill(); }
      q.fillStyle = mix(C.panel, C.band, 0.55); q.fillRect(x1 - 4, top - h * 0.09, x2 - x1 + 8, h * 0.09); q.fillStyle = C.muted; q.fillRect(x1 - 4, top - h * 0.17, x2 - x1 + 8, h * 0.08); cv.text('insulator', w * 0.5, top - h * 0.04, { a: 'center', z: 13, c: '#161512' });
      for (const [x, t, u] of [[w * 0.21, 'Source', '0 V'], [w * 0.79, 'Drain', eng(v, 'V')]]) { q.fillStyle = C.muted; q.fillRect(x - 16, top - h * 0.07, 32, h * 0.07); cv.text(t, x, top - h * 0.07 - 29, { a: 'center', w: 600 }); cv.text(u, x, top - h * 0.07 - 12, { a: 'center' }); } cv.text('Gate ' + eng(G(), 'V'), w * 0.5, top - h * 0.24, { a: 'center', w: 600 });
      if (i > 0) for (let j = 0; j < 12; j++) { const t = (j / 12 + ph) % 1; cv.dot(w * 0.2 + w * 0.6 * t, top + 5, 3.4, C.I); }
      const ym = Math.max(0.25, D() / R() * 1.1, id(99) * 1.1); ch.draw({ x: [0, Math.max(6, D() * 1.05)], y: [0, Math.min(ym, Math.max(id(99) * 1.35, 0.25))], series: [...[3, 4, 5, 6, 7].map(g => ({ n: '', c: 'line', w: 1.5, f: x => id(x, g) })), { n: 'This gate voltage', c: 'I', f: x => id(x), w: 2.5 }, { n: 'Load line', c: 'V', dash: 1, f: x => x <= D() ? (D() - x) / R() : NaN }], pts: [{ x: v, y: i, c: 'P', n: 'operating point' }] });
    });
  },
  tr: ['Raise the gate slowly from 0. Nothing happens until 2 V, the threshold.', 'Watch the channel thin out towards the drain. When it pinches off, current stops rising with drain voltage.', 'Find the gate voltage that heats the MOSFET most, then go higher. Heat is worst half-on and small when fully on, which is why power circuits switch.'],
  b: T`The gate sits on a thin layer of glass, so no steady current flows into it. A positive gate voltage attracts electrons to the surface of the p-type silicon. Above the **threshold** $V_{th}$ they form a thin conducting channel between source and drain.

Write the excess as $V_{ov}=V_{GS}-V_{th}$.

- **Off**: $V_{ov}\le0$.
- **Triode**: $V_{DS}<V_{ov}$. The channel runs the whole way and acts as a resistor $R_{on}\approx1/(kV_{ov})$.
- **Saturation**: $V_{DS}\ge V_{ov}$. The channel pinches off at the drain and the current levels out at $\tfrac k2V_{ov}^2$.

The names clash with bipolar transistors, where "saturated" means fully on. For a MOSFET, fully on is triode.

## As a switch

Heat when on is $I^2R_{on}$. A modern part has an $R_{on}$ of a few milliohms, so 10 A costs under a watt. Use an N-channel device between load and ground, and check that the datasheet gives $R_{on}$ at your gate voltage. A "4 V threshold" part does not turn on properly from 5 V logic.

## As logic

Pair an N-channel with a P-channel and one is always off, so current flows only while switching. That is **CMOS**, and it is how billions fit on one chip without melting it.`,
  f: [[T`I_D=k\left(V_{ov}V_{DS}-\tfrac12V_{DS}^2\right)`, 'Triode'], [T`I_D=\tfrac k2V_{ov}^2`, 'Saturation'], [T`R_{on}\approx\dfrac1{kV_{ov}}`, 'Fully on'], [T`P\approx I^2R_{on}+\tfrac12VI(t_r+t_f)f`, 'Loss in a switch'], [T`P_{CMOS}=\alpha CV^2f`, 'Logic power']],
  x: [T`A MOSFET with $R_{on}=8$ mΩ switches 10 A from 24 V at 100 kHz, with 30 ns rise and 30 ns fall. Find its loss.`, T`Conduction at 50% duty: $0.5\times10^2\times0.008=0.4$ W. Switching: $\tfrac12\times24\times10\times60\times10^{-9}\times10^5=0.72$ W. Total about 1.1 W, and the larger part comes from switching.`],
  m: 'Leaving a gate unconnected. It is a tiny capacitor with no discharge path, so it floats half-on and overheats. Fit a 10 kΩ to 100 kΩ resistor from gate to source.',
  deep: T`The gate is a capacitor, so switching fast needs amps for nanoseconds: $I_g=Q_g/t$. While the drain voltage falls, the gate voltage sticks at the **Miller plateau** as drive current goes into $C_{gd}$, and most switching loss happens there. High-side N-channel devices need a gate voltage above the supply, made by a bootstrap capacitor. For very high voltages designers turn to IGBTs or silicon carbide, and for very high frequency to gallium nitride.`,
  d: [
    () => { const I = pick([2, 5, 10, 20]), r = pick([2, 5, 8, 20]); return { q: T`A MOSFET with $R_{on}=${r}$ mΩ carries a steady ${I} A. How much heat does it make?`, a: I * I * r / 1000, u: 'W', s: T`$I^2R=${I}^2\times${r / 1000}=${EE.fix(I * I * r / 1000)}$ W` }; },
    () => { const k = pick([0.1, 0.2, 0.5]), g = pick([3, 4, 5]), t = pick([1, 2]); return { q: T`In saturation, with $k=${k}$ A/V², $V_{GS}=${g}$ V and $V_{th}=${t}$ V, what is the drain current?`, a: k / 2 * (g - t) ** 2, u: 'A', s: T`$\tfrac k2V_{ov}^2=${k / 2}\times${g - t}^2=${EE.fix(k / 2 * (g - t) ** 2)}$ A` }; },
    () => { const q = pick([10, 20, 50, 100]), t = pick([20, 50, 100]); return { q: `A gate needs ${q} nC of charge. What drive current switches it in ${t} ns?`, a: q / t, u: 'A', s: T`$I=Q/t=${q}/${t}=${EE.fix(q / t)}$ A` }; }]
});

lesson({
  id: 'op-amps', t: 'Op-amps', g: 'An op-amp has enormous gain. Wrap it in feedback and the resistors, not the chip, decide what it does.',
  sim(ui) {
    const K = ui.choice('K', 'Circuit', [['i', 'Inverting'], ['n', 'Non-inverting'], ['t', 'Integrator']]), A = ui.slider('A', 'Input amplitude', { min: 0.05, max: 5, v: 0.5, log: 1, u: 'V' }), a = ui.slider('a', 'Rin', { min: 1000, max: 100000, v: 10000, log: 1, u: 'Ω' }), f = ui.slider('f', 'Feedback resistor Rf', { min: 1000, max: 1000000, v: 100000, log: 1, u: 'Ω' }), g = ui.slider('g', 'Input frequency', { min: 20, max: 200000, v: 100, log: 1, u: 'Hz' });
    const inv = fb => `V 0 8 0 3 0.5 w=${K() === 't' ? 'sqr' : 'sin'} f=100 id=Vin ls=-1
      R 0 3 5 3 10k id=Rin
      OA 5 4 v=12 id=U1
      W 5 5 5 8
      W 5 3 5 0
      ${fb}
      W 9 0 9 4
      W 9 4 13 4
      P 11 4 id=Vout
      R 13 4 13 8 10k id=RL
      W 0 8 13 8
      G 5 8`;
    const src = () => K() === 'n' ? `V 0 10 0 3 0.5 w=sin f=100 id=Vin ls=-1
      W 0 3 5 3
      OA 5 4 v=12 fl=1 id=U1
      W 5 5 5 7
      R 5 7 9 7 100k id=Rf ls=-1
      W 9 7 9 4
      R 5 7 5 10 10k id=Rin ls=-1
      W 9 4 13 4
      P 11 4 id=Vout
      R 13 4 13 10 10k id=RL
      W 0 10 13 10
      G 5 10` : K() === 't' ? inv(`C 5 0 9 0 100n id=Cf
      W 5 0 5 -2
      W 9 0 9 -2
      R 5 -2 9 -2 1meg id=Rleak`) : inv('R 5 0 9 0 100k id=Rf');
    const T0 = () => 1 / g(), gain = () => K() === 'i' ? -f() / a() : 1 + f() / a();
    const s = ui.circuit({ src, h: () => T0() / 500, speed: () => T0() / 1.3, win: () => 3 * T0(), wipe: 1, isc: 2e-4, max: 330, pad: [4.4, 1.3, 2.9, 1.3], warm: [0.3, 2e-5],
      apply: s => { s.set('Vin', 'v', A()); s.set('Vin', 'f', g()); s.set('Rin', 'v', a()); s.set('Rf', 'v', f()); },
      charts: [{ title: 'Voltage', tr: [{ n: 'Input', c: 'T', f: s => -s.el('Vin').vd }, { n: 'Output', c: 'V', f: s => s.v('Vout') }] }] });
    ui.read('Designed gain', () => K() === 't' ? 'slope ' + EE.fix(-A() / (a() * 1e-7)) + ' V/s' : '×' + EE.fix(gain())); ui.read('Measured swing', () => eng(pp(s.scope.tr[1].y), 'V') + ' p-p', 'V'); ui.read('Difference between inputs', () => { const n = s.el('U1').n; return eng(s.c.sim.v(n[1]) - s.c.sim.v(n[0]), 'V'); }); ui.read('Status', () => s.el('U1').reg ? 'Clipping at the supply' : 'Linear');
  },
  tr: ['Raise the input until the output clips at ±12 V. Look at the input difference: it is no longer near zero, so the golden rules have failed.', 'Set the gain to ×100, then raise the frequency past 10 kHz. Output shrinks, because gain times bandwidth is fixed at 1 MHz.', 'Choose Integrator. A square wave goes in and a triangle comes out.'],
  b: T`An op-amp outputs its gain, $10^5$ or more, times the difference between its inputs. Alone that is useless, because microvolts slam it to the supply. Feed part of the output back to the **inverting** input and it settles where the two inputs are almost equal.

## Two golden rules, with negative feedback

1. The inputs draw no current.
2. The output does whatever it takes to keep the two input voltages equal.

## Use them on the inverting amplifier

The + input is at ground, so rule 2 holds the − input at 0 V too, a "virtual ground". Current $V_{in}/R_{in}$ flows in. By rule 1 it cannot enter the op-amp, so it goes through $R_f$. Therefore

$$V_{out}=-\frac{R_f}{R_{in}}V_{in}$$

The non-inverting version has gain $1+R_f/R_g$ and hardly loads its source. Connect the output directly to − and the gain is 1: a **buffer**, the fix for every loading problem in part 1.

## What ends the ideal

- Output stops at or before the supply rails.
- Gain × bandwidth is constant: 1 MHz means gain 100 works only to 10 kHz.
- Slew rate caps how fast the output moves.
- Input offset, a millivolt or so, is multiplied by the gain.`,
  f: [[T`A_v=-\dfrac{R_f}{R_{in}}`, 'Inverting'], [T`A_v=1+\dfrac{R_f}{R_g}`, 'Non-inverting'], [T`V_{out}=-\dfrac1{RC}\int V_{in}\,dt`, 'Integrator'], [T`V_{out}=\dfrac{R_2}{R_1}(V_2-V_1)`, 'Difference amplifier'], [T`f_{-3dB}=\dfrac{GBW}{\text{noise gain}}`, 'Bandwidth']],
  x: ['A sensor gives 0 to 50 mV. You need 0 to 2.5 V for an ADC, up to 5 kHz. Design the stage.', T`Gain is $2.5/0.05=50$, so use a non-inverting stage with $R_g=1$ kΩ and $R_f=49$ kΩ (49.9 kΩ is a standard 1% value, giving 50.9). Bandwidth needs $GBW\ge50\times5\text{ kHz}=250$ kHz just to be 3 dB down, so choose at least 2.5 MHz. At gain 50 a 1 mV offset becomes 50 mV, so pick a low-offset part.`],
  m: 'Feeding back to the + input by accident. That is positive feedback: the output latches at a rail. It is useful for a comparator with hysteresis and useless for an amplifier.',
  deep: T`Closed-loop gain is $\dfrac{A}{1+A\beta}$, where $\beta$ is the fraction fed back. With $A\beta\gg1$ it becomes $1/\beta$, and the error is $1/(A\beta)$. The quantity $A\beta$ is the **loop gain**. If its phase reaches −180° while its size is still above 1, the amplifier oscillates. **Phase margin** is how far short of that you are, and 60° is a comfortable target. Driving a long cable adds a pole and eats that margin, which is why a small resistor at the output cures ringing.`,
  d: [
    () => { const a = pick([1, 2, 4.7, 10]), f = pick([10, 22, 47, 100]), v = pick([0.05, 0.1, 0.2]); return { q: T`An inverting amplifier has $R_{in}=${a}$ kΩ and $R_f=${f}$ kΩ. What is the output for ${v} V in?`, a: -f / a * v, u: 'V', s: T`$-\dfrac{${f}}{${a}}\times${v}=${EE.fix(-f / a * v)}$ V. Mind the minus sign.` }; },
    () => { const g = pick([1, 2, 4.7, 10]), f = pick([10, 22, 47, 100]); return { q: T`What is the gain of a non-inverting amplifier with $R_g=${g}$ kΩ and $R_f=${f}$ kΩ?`, a: 1 + f / g, u: '', s: T`$1+${f}/${g}=${EE.fix(1 + f / g)}$` }; },
    () => { const G = pick([1, 3, 10]), g = pick([10, 20, 50, 100]); return { q: `An op-amp has a ${G} MHz gain-bandwidth product. What bandwidth is left at a non-inverting gain of ${g}?`, a: G * 1000 / g, u: 'kHz', s: T`$${G * 1000}/${g}=${EE.fix(G * 1000 / g)}$ kHz` }; }]
});

lesson({
  id: 'oscillators', t: 'Oscillators and hysteresis', g: 'Feed a signal back so that it reinforces itself and a circuit makes its own clock.',
  sim(ui) {
    const R = ui.slider('R', 'Timing resistor R', { min: 2000, max: 100000, v: 10000, log: 1, u: 'Ω' }), c = ui.slider('C', 'Timing capacitor C', { min: 1e-8, max: 1e-6, v: 1e-7, log: 1, u: 'F' }), B = ui.slider('B', 'Feedback fraction β', { min: 0.1, max: 0.9, v: 0.5, step: 0.01, fmt: v => v.toFixed(2) });
    const P = () => 2 * R() * c() * Math.log((1 + B()) / (1 - B())); let last = 0, per = NaN, was = 0;
    const s = ui.circuit({ src: `W 4 3 4 0
      W 4 0 1 0
      C 1 0 1 5 100n id=C ic=0.1
      G 1 5
      R 4 0 9 0 10k id=R
      W 9 0 9 8
      OA 4 4 v=12 id=U1
      W 8 4 9 4
      W 9 4 12 4
      P 12 4 id=Vout
      P 2 0 id=Vc
      W 4 5 4 8
      R 4 8 9 8 10k id=R1 ls=-1
      R 4 8 4 12 10k id=R2
      G 4 12`, h: () => P() / 1000, speed: () => P() / 1.4, win: () => 3 * P(), wipe: 1, warm: () => [2.2 * P(), P() / 1000], isc: 1.2e-3, max: 400, ratio: 0.5, grid: 19, pad: [2.4, 1.8, 2, 1.3],
      apply: s => { s.set('R', 'v', R()); s.set('C', 'v', c()); s.set('R1', 'v', 20000 * (1 - B())); s.set('R2', 'v', 20000 * B()); },
      each: s => { const v = s.v('Vout'); if (was < 0 && v >= 0) { const t = s.c.sim.t; per = t - last; last = t; } was = v; },
      charts: [{ title: 'Voltage', y: [-14, 14], tr: [{ n: 'Output', c: 'V', f: s => s.v('Vout') }, { n: 'Capacitor', c: 'T', f: s => s.v('Vc') }], hl: () => [{ y: 12 * B(), n: 'upper trip point', c: 'muted' }, { y: -12 * B(), n: 'lower trip point', c: 'muted' }] }] });
    ui.read('Predicted frequency', () => eng(1 / P(), 'Hz')); ui.read('Measured frequency', () => Number.isFinite(per) && per > 0 ? eng(1 / per, 'Hz') : 'waiting'); ui.read('Trip points', () => '±' + EE.fix(12 * B()) + ' V');
  },
  tr: ['Follow the capacitor: it heads for the output voltage, hits a trip point, the output flips, and it turns round.', 'Raise β. The trip points move apart, so each trip takes longer and the frequency falls.', 'Halve C and the frequency doubles. Almost every clock you own is some version of "wait for RC".'],
  b: T`A comparator with positive feedback has **two** switching points, not one. Once the output goes high it raises its own threshold, so the input must fall a good way before it flips back. This gap is **hysteresis**. It stops a noisy signal from making the output chatter, which is why thermostats and logic inputs (Schmitt triggers) use it.

## A relaxation oscillator

Now let the output charge a capacitor, and let the comparator watch that capacitor. The capacitor chases the output. When it reaches the trip point the output flips and the chase reverses, for ever.

$$T=2RC\ln\frac{1+\beta}{1-\beta}$$

With $\beta=0.5$ the log is 1.10, so the period is about $2.2RC$. The famous 555 timer works the same way, with trip points at one third and two thirds of the supply.

## Sine-wave oscillators

For a clean sine you need feedback that reinforces one frequency only. The **Barkhausen condition** says oscillation is sustained when the gain around the loop is exactly 1 and the phase shift is 0° or a multiple of 360°. The Wien bridge uses RC parts, Colpitts and Hartley use LC, and a **quartz crystal** is a mechanical resonator with a Q of 10 000 or more. That is why a cheap watch is right to seconds per week.`,
  f: [[T`T=2RC\ln\dfrac{1+\beta}{1-\beta}`, 'This oscillator'], [T`A\beta=1\angle0°`, 'Barkhausen condition'], [T`f=\dfrac1{2\pi RC},\ A=3`, 'Wien bridge'], [T`f\approx\dfrac{1.44}{(R_A+2R_B)C}`, '555 timer, astable']],
  x: ['Design a 1 kHz relaxation oscillator with β = 0.5 and a 10 nF capacitor.', T`$T=1$ ms $=2.197RC$, so $R=10^{-3}/(2.197\times10^{-8})=45.5$ kΩ. The nearest 1% value is 45.3 kΩ. The capacitor's 5% tolerance will dominate the error.`],
  m: 'Expecting accuracy from RC timing. Resistors are 1%, capacitors 5 to 20%, and both drift with temperature. For anything that talks to another device, use a crystal.',
  deep: T`Start-up needs loop gain slightly **above** 1, so noise can grow. Something must then bring it back to exactly 1, or the sine clips. Wien bridges use a lamp or a JFET for this, and crystal oscillators rely on gentle transistor non-linearity. A **phase-locked loop** compares an oscillator with a reference and steers it, so one crystal can make any multiple of its frequency. Your processor's gigahertz clock comes from a crystal near 25 MHz this way.`,
  d: [
    () => { const R = pick([4.7, 10, 22, 47]), k = pick([1, 10, 100]), t = 2 * R * 1e3 * k * 1e-9 * Math.log(3); return { q: T`A relaxation oscillator has β = 0.5, R = ${R} kΩ and C = ${k} nF. What is its frequency? ($\ln3=1.0986$)`, a: 1 / t, u: 'Hz', s: T`$T=2RC\ln3=${eng(t, 's')}$, so $f=${EE.fix(1 / t, 4)}$ Hz` }; },
    () => { const a = pick([1, 2.2, 4.7]), b = pick([10, 47, 100]), k = pick([10, 100]), f = 1.44 / ((a + 2 * b) * 1e3 * k * 1e-9); return { q: T`A 555 has $R_A=${a}$ kΩ, $R_B=${b}$ kΩ and C = ${k} nF. What frequency does it run at?`, a: f, u: 'Hz', s: T`$\dfrac{1.44}{(${a}+${2 * b})\times10^3\times${k}\times10^{-9}}=${EE.fix(f, 4)}$ Hz` }; },
    () => choose('What does hysteresis do for a comparator with a noisy input?', ['Stops the output chattering when the input is near the threshold', 'Increases the supply voltage', 'Removes the noise from the input', 'Makes the output a sine wave'], 'With two separate trip points, noise smaller than the gap cannot flip the output back.')]
});

part('Digital electronics', 'Voltages become ones and zeros, gates become arithmetic, and clocks give circuits memory.');

lesson({
  id: 'logic', t: 'Logic gates', g: 'A few kinds of gate, wired together, can compute anything that can be computed.',
  sim(ui) {
    const NET = {
      fa: { n: 'Full adder', in: [['A', 1, 2], ['B', 2.2, 2.6], ['Cin', 4.7, 7]], g: [['x', 'XOR', 4, 1.6, 'A', 'B', 6.2], ['Sum', 'XOR', 8.2, 2, 'x', 'Cin', 0], ['p', 'AND', 8.2, 4.4, 'x', 'Cin', 10.2], ['r', 'AND', 8.2, 6.4, 'A', 'B', 10.2], ['Carry', 'OR', 10.8, 5.4, 'p', 'r', 0]], out: ['Carry', 'Sum'] },
      mx: { n: 'Selector', in: [['D0', 1.2, 2], ['S', 3.6, 2.4], ['D1', 5.6, 2]], g: [['ns', 'NOT', 3.6, 2.4, 'S', null, 5.9], ['a', 'AND', 7, 1.5, 'D0', 'ns', 9.3], ['b', 'AND', 7, 5.3, 'S', 'D1', 9.3], ['Y', 'OR', 10, 3.4, 'a', 'b', 0]], out: ['Y'] },
      xn: { n: 'XOR from NANDs', in: [['A', 1.5, 2], ['B', 5.5, 2]], g: [['m', 'NAND', 3.4, 3.5, 'A', 'B', 6], ['a', 'NAND', 7, 1.8, 'A', 'm', 9.3], ['b', 'NAND', 7, 5.2, 'm', 'B', 9.3], ['Y', 'NAND', 10, 3.5, 'a', 'b', 0]], out: ['Y'] }
    };
    const K = ui.choice('K', 'Circuit', Object.keys(NET).map(k => [k, NET[k].n])), I = [0, 1, 2].map(i => ui.toggle('i' + i, 'Input', i < 2)), lab = [...ui.ctl.querySelectorAll('.tg')];
    const F = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b, NAND: (a, b) => 1 - (a & b), NOT: a => 1 - a };
    const evalN = (N, v) => { const o = {}; N.in.forEach((q, i) => { o[q[0]] = v[i] ? 1 : 0; }); for (const g of N.g) o[g[0]] = F[g[1]](o[g[4]], o[g[5]]); return o; };
    const cv = ui.canvas({ ratio: 0.5, min: 236, max: 380, minw: 446, aria: 'Logic gate diagram' }), tb = ui.box('panel tt'); let hits = [];
    cv.el.addEventListener('click', e => { const [x, y] = cv.pos(e); hits.forEach((h, i) => { if (Math.abs(x - h[0]) < 34 && Math.abs(y - h[1]) < 24) I[i].set(!I[i]()); }); });
    cv.el.addEventListener('pointermove', e => { const [x, y] = cv.pos(e); cv.el.style.cursor = hits.some(h => Math.abs(x - h[0]) < 34 && Math.abs(y - h[1]) < 24) ? 'pointer' : ''; });
    ui.read('Result', () => { const N = NET[K()], o = evalN(N, I.map(f => f())); return N.out.map(k => `${k} = ${o[k]}`).join(', '); }); ui.read('In words', () => { const v = I.map(f => +f()); return K() === 'fa' ? `${v[0]} + ${v[1]} + ${v[2]} = ${v[0] + v[1] + v[2]}` : K() === 'mx' ? `S picks D${v[1]}` : v[0] === v[1] ? 'inputs match' : 'inputs differ'; });
    ui.draw(() => {
      const N = NET[K()], v = I.map(f => f()), o = evalN(N, v), q = cv.clear(), s = Math.min(cv.w / 14.4, cv.h / 7.6), ox = (cv.w - 14.4 * s) / 2 + 0.42 * s, oy = (cv.h - 7.6 * s) / 2, X = x => ox + x * s, Y = y => oy + y * s, col = b => b ? C.I : C.muted;
      lab.forEach((l, i) => { l.hidden = i >= N.in.length; if (N.in[i]) l.lastChild.textContent = 'Input ' + N.in[i][0]; });
      const src = {}; N.in.forEach(i => { src[i[0]] = [1.1, i[1], i[2]]; }); N.g.forEach(g => { src[g[0]] = [g[2] + (g[1] === 'NOT' ? 1.15 : g[1] === 'NAND' ? 1.65 : 1.4), g[3], g[6]]; });
      const line = (b, ...p) => { q.strokeStyle = col(b); q.lineWidth = b ? 3 : 2; q.beginPath(); p.forEach((k, i) => i ? q.lineTo(X(k[0]), Y(k[1])) : q.moveTo(X(k[0]), Y(k[1]))); q.stroke(); };
      const fan = {}; for (const g of N.g) [g[4], g[5]].forEach((n, i) => { if (!n) return; const [x, y, vx] = src[n], py = g[1] === 'NOT' ? g[3] : g[3] + (i ? 0.3 : -0.3), xe = g[2] + (g[1] === 'OR' || g[1] === 'XOR' ? 0.14 : 0); line(o[n], [x, y], [vx, y], [vx, py], [xe, py]); (fan[n] = fan[n] || []).push(py); });
      for (const n in fan) if (fan[n].length > 1) { const [, y, vx] = src[n]; cv.dot(X(vx), Y(y), 4, col(o[n])); }
      for (const n of N.out) { const [x, y] = src[n]; line(o[n], [x, y], [12.9, y]); cv.text(`${n} ${o[n]}`, X(12.9), Y(y) - 13, { a: 'center', z: 15, w: 700 }); cv.dot(X(12.9), Y(y), 6, col(o[n])); }
      for (const g of N.g) {
        const [, k, x, y] = g, w = k === 'NOT' ? 0.95 : 1.4, h = 0.62; q.strokeStyle = C.ink; q.fillStyle = C.panel; q.lineWidth = 2.2; q.beginPath();
        if (k === 'AND' || k === 'NAND') { q.moveTo(X(x), Y(y - h)); q.lineTo(X(x + w - h), Y(y - h)); q.arc(X(x + w - h), Y(y), h * s, -Math.PI / 2, Math.PI / 2); q.lineTo(X(x), Y(y + h)); }
        else if (k === 'NOT') { q.moveTo(X(x), Y(y - 0.45)); q.lineTo(X(x + w), Y(y)); q.lineTo(X(x), Y(y + 0.45)); }
        else { q.moveTo(X(x), Y(y - h)); q.quadraticCurveTo(X(x + w * 0.65), Y(y - h), X(x + w), Y(y)); q.quadraticCurveTo(X(x + w * 0.65), Y(y + h), X(x), Y(y + h)); q.quadraticCurveTo(X(x + 0.35), Y(y), X(x), Y(y - h)); }
        q.closePath(); q.fill(); q.stroke(); if (k === 'XOR') { q.beginPath(); q.moveTo(X(x - 0.16), Y(y - h)); q.quadraticCurveTo(X(x + 0.19), Y(y), X(x - 0.16), Y(y + h)); q.stroke(); }
        if (k === 'NAND' || k === 'NOT') { q.beginPath(); q.arc(X(x + w + 0.12), Y(y), 0.12 * s, 0, 7); q.fill(); q.stroke(); } if (k !== 'NOT') cv.text(k, X(x + w * 0.5), Y(y) + 1, { a: 'center', z: Math.max(11, s * 0.3), w: 600 });
      }
      hits = N.in.map((n, i) => { const x = X(0.55), y = Y(n[1]), b = o[n[0]]; q.fillStyle = b ? C.I : C.panel; q.strokeStyle = b ? C.I : C.ink; q.lineWidth = 2; q.beginPath(); q.roundRect(x - 27, y - 11, 54, 22, 11); q.fill(); q.stroke(); cv.text(`${n[0]} ${b}`, x, y + 1, { a: 'center', z: 14, w: 700, c: b ? C.panel : C.ink }); return [x, y]; });
      const n = N.in.length, rows = [...Array(2 ** n).keys()].map(r => { const b = N.in.map((_, i) => r >> (n - 1 - i) & 1), e = evalN(N, b); return [b.every((x, i) => x === +v[i]), ...b, ...N.out.map(k => e[k])]; });
      tb.replaceChildren($('table', { class: 'truth', html: `<caption>Truth table</caption><thead><tr>${[...N.in.map(i => i[0]), ...N.out].map((h, i) => `<th scope="col"${i >= n ? ' class="o"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r[0] ? ' class="on"' : ''}>${r.slice(1).map((c, i) => `<td${i >= n ? ' class="o"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody>` }));
    });
  },
  tr: ['Click the inputs of the full adder. Carry and Sum together spell the total in binary.', 'In the selector, toggle S and see which data input reaches the output. This is how a processor chooses between registers.', 'Open XOR from NANDs. Every gate can be built from NANDs alone, so a chip needs only one kind.'],
  b: T`Digital circuits treat a low voltage as 0 and a high voltage as 1. Anything in between is illegal and passes quickly. The reward is immunity to noise: each gate restores a clean level, so errors do not build up along a chain.

- **AND**: 1 only if both inputs are 1.
- **OR**: 1 if either input is 1.
- **NOT**: flips.
- **XOR**: 1 if the inputs differ.
- **NAND** and **NOR**: AND and OR with the output flipped. Either one alone can build everything.

## From truth table to gates

Write a 1-row as a product of inputs (inverted where the input is 0), then OR the products. That always works, and the result can usually be simplified with Boolean algebra or a Karnaugh map, which groups neighbouring 1s.

**De Morgan's laws** let you swap AND for OR: $\overline{AB}=\bar A+\bar B$ and $\overline{A+B}=\bar A\bar B$.

## Adding numbers

A full adder takes two bits and a carry and produces a sum and a carry. Chain 64 of them and you can add 64-bit numbers. Subtraction uses the same hardware: invert one number, set the first carry to 1 (two's complement), and add.`,
  f: [[T`S=A\oplus B\oplus C_{in}`, 'Sum bit'], [T`C_{out}=AB+C_{in}(A\oplus B)`, 'Carry bit'], [T`\overline{AB}=\bar A+\bar B`, 'De Morgan'], [T`-x=\bar x+1`, "Two's complement"]],
  x: [T`Simplify $Y=AB+A\bar B+\bar AB$.`, T`Group the first two: $A(B+\bar B)=A$. Then $Y=A+\bar AB=A+B$. Three ANDs, two inverters and an OR become a single OR gate.`],
  m: 'Leaving unused CMOS inputs unconnected. They drift to the middle, both transistors conduct, and the chip wastes power or oscillates. Tie them high or low.',
  deep: T`Real gates take time, so a 64-bit ripple adder waits for the carry to crawl through 64 stages. **Carry-lookahead** computes generate ($AB$) and propagate ($A\oplus B$) for groups and finishes in about $\log_2n$ steps. Unequal path delays also cause **glitches**, brief wrong outputs while signals settle. That is harmless in clocked designs, which only look once everything has settled, and it leads straight to the next lesson.`,
  d: [
    () => { const n = rnd(9, 250); return { q: `Write the binary number ${n.toString(2)} in decimal.`, a: n, u: '', s: `The place values add up to ${n}.` }; },
    () => { const a = pick([0, 1]), b = pick([0, 1]), c = pick([0, 1]), s = a + b + c; return choose(`A full adder has A = ${a}, B = ${b}, carry-in = ${c}. What are carry-out and sum?`, [`Carry ${s >> 1}, sum ${s & 1}`, ...[[0, 0], [0, 1], [1, 0], [1, 1]].filter(p => p[0] !== s >> 1 || p[1] !== (s & 1)).map(p => `Carry ${p[0]}, sum ${p[1]}`)], `${a} + ${b} + ${c} = ${s}, which is ${s.toString(2).padStart(2, '0')} in binary.`); },
    () => { const n = pick([4, 6, 8, 10, 12, 16]); return { q: `How many different values can ${n} bits represent?`, a: 2 ** n, u: '', s: T`$2^{${n}}=${2 ** n}$` }; }]
});

lesson({
  id: 'sequential', t: 'Flip-flops, counters and state', g: 'A flip-flop copies its input once per clock tick and holds it. Memory plus logic makes a machine.',
  sim(ui) {
    const K = ui.choice('K', 'Next-state logic', [['c', 'Count up'], ['s', 'Shift register'], ['j', 'Johnson ring'], ['l', 'LFSR (random)']]), F = ui.slider('F', 'Clock', { min: 0.5, max: 10, v: 2, step: 0.5, u: 'Hz' }), D = ui.toggle('D', 'Serial input (shift register)', true);
    const next = q => { const n = (q << 1) & 15, t = q >> 3 & 1; return { c: (q + 1) & 15, s: n | +D(), j: n | (1 - t), l: q ? n | (t ^ (q >> 2 & 1)) : 1 }[K()]; };
    let q = 1, hist = [1], acc = 0, ticks = 0, flash = 0; const tick = () => { q = next(q); hist.push(q); if (hist.length > 25) hist.shift(); ticks++; flash = 1; };
    const cv = ui.canvas({ ratio: 0.34, max: 240, aria: 'Four flip-flops and their states' }), tm = ui.canvas({ ratio: 0.36, max: 260, aria: 'Timing diagram' });
    ui.animate(dt => {
      acc += dt * F(); while (acc >= 1) { acc -= 1; tick(); } flash = Math.max(0, flash - dt * 5);
      let c = cv.clear(), { w, h } = cv; const bw = Math.min(92, w * 0.17), g = (w - bw * 4) / 5, y = h * 0.2, bh = h * 0.5, nx = next(q);
      c.strokeStyle = mix(C.muted, C.I, flash); c.lineWidth = 2 + flash * 2; c.beginPath(); c.moveTo(g * 0.4, h - 22); c.lineTo(w - g, h - 22); c.stroke(); cv.text('clock', g * 0.4, h - 36, { z: 14 });
      for (let i = 0; i < 4; i++) {
        const b = 3 - i, x = g + i * (bw + g), v = q >> b & 1, d = nx >> b & 1; c.strokeStyle = mix(C.muted, C.I, flash); c.lineWidth = 2; c.beginPath(); c.moveTo(x + bw / 2, h - 22); c.lineTo(x + bw / 2, y + bh); c.stroke();
        c.fillStyle = v ? C.I : C.panel; c.strokeStyle = C.ink; c.lineWidth = 2.2; c.beginPath(); c.roundRect(x, y, bw, bh, 4); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + bw / 2 - 8, y + bh); c.lineTo(x + bw / 2, y + bh - 11); c.lineTo(x + bw / 2 + 8, y + bh); c.stroke();
        cv.text(v, x + bw / 2, y + bh * 0.34, { a: 'center', z: 34, w: 700, c: v ? C.panel : C.ink }); cv.text('Q' + b, x + bw / 2, y - 13, { a: 'center', w: 600 }); cv.text('next ' + d, x + bw / 2, y + bh * 0.67, { a: 'center', z: 14, c: v ? C.panel : C.ink });
      }
      c = tm.clear(); w = tm.w; h = tm.h; const L = 52, n = 24, sx = (w - L - 8) / n, rh = (h - 12) / 5; for (let r = 0; r < 5; r++) {
        const y0 = 6 + rh * (r + 0.82), up = rh * 0.6; cv.ctx && tm.text(r ? 'Q' + (4 - r) : 'clock', 4, y0 - up / 2, { z: 14, w: 600 }); c.strokeStyle = r ? C.V : C.muted; c.lineWidth = 2; c.beginPath(); let pv = null;
        hist.slice(0, n + 1).forEach((s, i) => { if (i >= n) return; const x = L + i * sx; if (!r) { c.moveTo(x, y0); c.lineTo(x, y0 - up); c.lineTo(x + sx / 2, y0 - up); c.lineTo(x + sx / 2, y0); c.lineTo(x + sx, y0); } else { const yy = y0 - (s >> (4 - r) & 1) * up; if (pv === null) c.moveTo(x, yy); else c.lineTo(x, yy); c.lineTo(x + sx, yy); pv = yy; } }); c.stroke();
      }
    });
    ui.button('Tick once', tick, 'main'); ui.button('Reset to 0001', () => { q = 1; hist = [1]; ticks = 0; });
    ui.read('State', () => q.toString(2).padStart(4, '0') + ' = ' + q); ui.read('Ticks', () => String(ticks)); ui.read('Repeats every', () => ({ c: '16 ticks', s: 'set by the input', j: '8 ticks', l: '15 ticks' }[K()]));
  },
  tr: ['Pause, then press Tick once. Only the clock edge changes the state; "next" shows what each flip-flop is about to copy.', 'In counter mode, compare the rows of the timing diagram. Each bit runs at half the speed of the one below it: a counter divides frequency.', 'Choose LFSR. Two XORed bits give a sequence that looks random and visits all 15 non-zero states.'],
  b: T`Gates forget as soon as their inputs change. A **D flip-flop** remembers. On each rising clock edge it copies D to Q, and until the next edge it ignores D entirely.

Put a bank of flip-flops in a loop with some gates and you have a **finite state machine**. The flip-flops hold the present state, the gates compute the next one, and the clock moves the machine forward. Traffic lights, USB ports and whole processors are this picture at different sizes.

## Designing one

1. List the states and draw arrows between them.
2. Give each state a binary code.
3. Write the next-state table.
4. Turn each column into gates, or describe it in Verilog or VHDL and let a tool do it.

## Why everything waits for the clock

Signals race through gates at different speeds and the outputs glitch before settling. Sampling only at clock edges hides all of that, as long as the slowest path finishes in time. That slowest path sets the top clock speed:

$$T_{clk}\ge t_{clk\to Q}+t_{logic}+t_{setup}$$`,
  f: [[T`Q_{n+1}=D`, 'D flip-flop'], [T`f_{max}=\dfrac1{t_{cq}+t_{logic}+t_{su}}`, 'Fastest clock'], [T`f_{out}=\dfrac{f_{clk}}{2^n}`, 'Divide by n stages'], [T`t_{cq}+t_{logic,min}\ge t_{hold}`, 'Hold condition']],
  x: ['Clock-to-Q is 0.5 ns, the slowest logic path 3.2 ns, and setup time 0.3 ns. How fast can the clock run?', T`$T\ge0.5+3.2+0.3=4.0$ ns, so $f_{max}=250$ MHz. To go faster, split the logic in two with another row of flip-flops. That is **pipelining**.`],
  m: 'Wiring a push-button straight to a clock input. Contacts bounce for a few milliseconds, so one press becomes dozens of ticks. Filter it with RC and a Schmitt trigger, or sample it slowly.',
  deep: T`If D changes right at the clock edge, the flip-flop can hang between 0 and 1: **metastability**. It cannot be prevented when a signal comes from another clock domain, only made rare. Two flip-flops in series give it a full clock period to resolve, and the mean time between failures, $\dfrac{e^{t_r/\tau}}{T_0f_{clk}f_{data}}$, grows exponentially with that waiting time. For multi-bit values cross with a Gray-coded pointer or a handshake, never bit by bit.`,
  d: [
    () => { const f = pick([1, 8, 16, 32]), n = pick([2, 3, 4, 5]); return { q: `A ${f} MHz clock feeds a ${n}-bit counter. What frequency is on its top bit?`, a: f * 1000 / 2 ** n, u: 'kHz', s: T`$${f * 1000}/2^{${n}}=${EE.fix(f * 1000 / 2 ** n, 5)}$ kHz` }; },
    () => { const a = pick([0.2, 0.5, 1]), b = pick([2, 3.5, 5, 8]), c = pick([0.1, 0.3, 0.5]), t = a + b + c; return { q: `Clock-to-Q is ${a} ns, logic ${b} ns and setup ${c} ns. What is the fastest clock?`, a: 1000 / t, u: 'MHz', s: T`$1/(${EE.fix(t)}\text{ ns})=${EE.fix(1000 / t)}$ MHz` }; },
    () => { const n = pick([5, 10, 12, 20, 60, 100]); return { q: `How many flip-flops does a counter with ${n} states need at least?`, a: Math.ceil(Math.log2(n)), u: '', s: T`$2^{${Math.ceil(Math.log2(n))}}=${2 ** Math.ceil(Math.log2(n))}\ge${n}$` }; }]
});

lesson({
  id: 'sampling', t: 'Sampling, ADCs and aliasing', g: 'To turn a wave into numbers, sample more than twice per cycle. Too slow, and a false wave appears.',
  sim(ui) {
    const f = ui.slider('f', 'Signal frequency', { min: 0.2, max: 20, v: 3, step: 0.1, u: 'kHz', fmt: v => EE.fix(v) + ' kHz' }), s = ui.slider('s', 'Sampling rate', { min: 1, max: 48, v: 20, step: 0.5, fmt: v => EE.fix(v) + ' kHz' }), b = ui.slider('b', 'ADC resolution', { min: 1, max: 12, v: 4, step: 1, fmt: v => v + ' bits' });
    const fa = () => f() - s() * Math.round(f() / s()), lsb = () => 2 / 2 ** b(), Q = v => Math.max(-1 + lsb() / 2, Math.min(1 - lsb() / 2, (Math.floor(v / lsb()) + 0.5) * lsb()));
    const a = ui.chart({ title: 'Signal and samples', x: [0, 0.002], y: [-1.25, 1.25], ux: 's', uy: 'V', min: 200, ratio: 0.38 }), e = ui.chart({ title: 'Rounding error of each sample', x: [0, 0.002], y: [-1, 1], ux: 's', uy: 'V', min: 120, ratio: 0.2 });
    ui.button('Show aliasing', () => { f.set(9); s.set(10); }, 'main'); ui.button('CD audio', () => { s.set(44); f.set(20); b.set(12); });
    ui.read('Highest safe frequency', () => EE.fix(s() / 2) + ' kHz'); ui.read('What the samples show', () => eng(Math.abs(fa()) * 1000, 'Hz') + (Math.abs(f()) > s() / 2 + 1e-9 ? ' (false)' : '')); ui.read('Step size', () => eng(lsb(), 'V')); ui.read('Best signal to noise', () => EE.fix(6.02 * b() + 1.76) + ' dB');
    ui.draw(() => {
      const w = 2 * Math.PI, g = t => Math.sin(w * f() * 1000 * t), pts = [], err = []; for (let n = 0; n / (s() * 1000) <= 0.002 + 1e-9; n++) { const t = n / (s() * 1000), v = g(t), q = Q(v); pts.push({ x: t, y: q, c: 'I', r: 4 }); err.push({ x: t, y: q - v, w: 0.00002 * Math.min(1.4, 20 / s() + 0.4), c: 'I' }); }
      a.draw({ series: [{ n: 'Real signal', c: 'T', f: g, dash: 1 }, { n: 'Rebuilt from samples', c: 'V', f: t => Math.sin(w * fa() * 1000 * t) }, { n: 'Samples', c: 'I', p: [] }], pts }); const m = Math.max(lsb() * 0.7, 1e-4); e.draw({ y: [-m, m], series: [], bars: err });
    });
  },
  tr: ['Press Show aliasing. A 9 kHz tone sampled at 10 kHz gives exactly the samples of a 1 kHz tone. Nothing done afterwards can tell them apart.', 'Set the signal to just under half the sampling rate. Few samples per cycle, yet the rebuilt wave is right.', 'Drop to 2 bits, then climb. Every extra bit halves the error.'],
  b: T`An analogue-to-digital converter does two separate things: it **samples** at regular instants and **quantises** each sample to the nearest of $2^N$ levels.

## Sampling

The sampling theorem says a signal with nothing above $f_s/2$ can be rebuilt perfectly from its samples. That limit is the **Nyquist frequency**. Anything above it folds down and appears as a lower, false frequency:

$$f_{alias}=|f-kf_s|,\quad k\text{ the nearest whole number to }f/f_s$$

This is why wheels seem to spin backwards on film. After sampling, an alias is indistinguishable from a real signal, so an analogue low-pass **anti-alias filter** must go before the converter.

## Quantising

Rounding adds an error of up to half a step. For a full-scale sine the best signal-to-noise ratio is $6.02N+1.76$ dB: about 6 dB for each bit.

## Kinds of converter

- **SAR**: a binary search, one bit per step. 8 to 18 bits at up to a few million samples a second. Inside most microcontrollers.
- **Delta-sigma**: samples very fast at low resolution and averages. 16 to 24 bits, slow. Audio and weighing scales.
- **Flash and pipeline**: fastest, lowest resolution. Oscilloscopes and radio.`,
  f: [[T`f_s>2f_{max}`, 'Sampling theorem'], [T`f_{alias}=|f-kf_s|`, 'Where it folds to'], [T`\text{LSB}=\dfrac{V_{ref}}{2^N}`, 'Step size'], [T`SNR=6.02N+1.76\text{ dB}`, 'Ideal converter']],
  x: ['A 10-bit ADC with a 3.3 V reference reads 412 from a sensor that gives 10 mV per °C. What is the temperature?', T`$V=412\times3.3/1024=1.328$ V, so 132.8 °C. One step is 3.2 mV, or 0.32 °C, so quoting more decimals would be false precision.`],
  m: 'Believing the specified bits. Noise, a poor reference and a rushed sampling time cost real resolution. Look for "effective number of bits" (ENOB): a 12-bit microcontroller ADC often manages about 10.',
  deep: T`**Oversampling** by 4 and averaging gains one bit, because quantisation noise spreads over a wider band and the filter removes most of it. Delta-sigma converters add feedback that pushes the noise to high frequencies, gaining far more. Clock **jitter** sets a separate ceiling: $SNR=-20\log_{10}(2\pi f\,t_j)$. Sampling a 100 MHz signal with 1 ps of jitter limits you to 64 dB, about 10.3 bits, no matter how good the converter.`,
  d: [
    () => { const s = pick([8, 10, 20, 44]), k = pick([1, 2, 3]), u = pick([1, -1]), f = s * pick([1, 2]) + u * k; return { q: `A ${f} kHz tone is sampled at ${s} kHz with no filter. What frequency appears?`, a: k, u: 'kHz', s: T`$|${f}-${Math.round(f / s)}\times${s}|=${k}$ kHz` }; },
    () => { const n = pick([8, 10, 12, 16]), v = pick([2.5, 3.3, 5]), l = v / 2 ** n * 1000; return { q: `What is the step size of a ${n}-bit ADC with a ${v} V reference?`, a: l, u: 'mV', s: T`$${v}/2^{${n}}=${EE.fix(l)}$ mV` }; },
    () => { const d = pick([50, 62, 74, 86, 98]), n = Math.ceil((d - 1.76) / 6.02); return { q: `You need ${d} dB of signal-to-noise. How many bits must an ideal ADC have?`, a: n, u: 'bits', s: T`$(${d}-1.76)/6.02=${EE.fix((d - 1.76) / 6.02)}$, so round up to ${n}` }; }]
});
})();
