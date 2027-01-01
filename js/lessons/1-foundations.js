(function () {
'use strict';
const EE = window.EE, { eng, C, alpha, mix, pick, rnd, choose, part, lesson } = EE, T = String.raw;

part('Charge and circuits', 'What voltage and current are, and the handful of laws that solve any resistor network.');

lesson({
  id: 'current', t: 'Charge, current and voltage', g: 'Current is charge drifting past a point. Voltage is the push that makes it drift.',
  sim(ui) {
    const V = ui.slider('V', 'Voltage across the wire', { min: 0, max: 12, v: 3, step: 0.1, u: 'V' }), L = ui.slider('L', 'Length', { min: 1, max: 100, v: 20, step: 1, u: 'm' }), A = ui.slider('A', 'Cross-section', { min: 0.1, max: 4, v: 0.5, step: 0.1, fmt: v => EE.fix(v) + ' mm²' });
    const M = ui.choice('M', 'Material', [['cu', 'Copper'], ['al', 'Aluminium'], ['ni', 'Nichrome']]);
    const P = { cu: [1.68e-8, 8.5e28], al: [2.65e-8, 1.81e29], ni: [1.1e-6, 9e28] };
    const R = () => P[M()][0] * L() / (A() * 1e-6), I = () => V() / R(), vd = () => I() / (P[M()][1] * 1.602e-19 * A() * 1e-6);
    const cv = ui.canvas({ ratio: 0.45, max: 330, aria: 'Electrons drifting through a wire' }), N = 130, e = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random() * 2 - 1, a: Math.random() * 7 }));
    ui.read('Resistance', () => eng(R(), 'Ω')); ui.read('Current', () => eng(I(), 'A'), 'I'); ui.read('Electrons per second', () => (I() / 1.602e-19 || 0).toExponential(1).replace('e+', ' × 10^').replace(/\^(\d+)/, (_, d) => [...d].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''))); ui.read('Average drift speed', () => EE.fix(vd() * 1000) + ' mm/s');
    ui.animate(dt => {
      const q = cv.clear(), { w, h } = cv, r = h * (0.13 + 0.17 * Math.sqrt(A() / 4)), y0 = h * 0.5, x0 = w * 0.06, x1 = w * 0.94, W = x1 - x0, sp = vd() > 0 ? 0.03 + 0.1 * Math.log10(1 + vd() * 1e5) : 0;
      const g = q.createLinearGradient(0, y0 - r, 0, y0 + r), base = { cu: ['#f0b48c', '#b5623a'], al: ['#dfe3e6', '#9aa3a9'], ni: ['#c9bfb2', '#857a6c'] }[M()]; g.addColorStop(0, base[0]); g.addColorStop(1, base[1]);
      q.fillStyle = g; q.beginPath(); q.ellipse(x0, y0, r * 0.28, r, 0, 0, 7); q.rect(x0, y0 - r, W, 2 * r); q.ellipse(x1, y0, r * 0.28, r, 0, 0, 7); q.fill();
      q.fillStyle = base[0]; q.beginPath(); q.ellipse(x1, y0, r * 0.28, r, 0, 0, 7); q.fill();
      q.strokeStyle = 'rgba(60,25,10,.35)'; q.lineWidth = 1.5; for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) { const x = x0 + W * (i + 0.5 + (j % 2) * 0.4) / 14.6, y = y0 + (j - 1) * r * 0.6; q.beginPath(); q.arc(x, y, Math.min(9, r * 0.16), 0, 7); q.stroke(); q.beginPath(); q.moveTo(x - 3, y); q.lineTo(x + 3, y); q.moveTo(x, y - 3); q.lineTo(x, y + 3); q.stroke(); }
      for (const k of e) { k.a += (Math.random() - 0.5) * 30 * dt; k.x -= sp * dt - Math.cos(k.a) * 0.09 * dt; k.y += Math.sin(k.a) * 0.9 * dt; if (k.y > 0.92 || k.y < -0.92) { k.y = Math.max(-0.92, Math.min(0.92, k.y)); k.a = -k.a; } k.x = (k.x + 1) % 1; cv.dot(x0 + k.x * W, y0 + k.y * r, 3.4, '#1547a8'); }
      cv.text('electrons drift this way', w * 0.5, y0 + r + 24, { a: 'center' }); if (sp) cv.arrow(w * 0.5 + 96, y0 + r + 42, w * 0.5 - 96, y0 + r + 42, C.V);
      cv.text('conventional current', w * 0.5, y0 - r - 40, { a: 'center' }); if (sp) cv.arrow(w * 0.5 - 90, y0 - r - 20, w * 0.5 + 90, y0 - r - 20, C.I);
      cv.text('+', x0 - 2, y0 - r - 18, { a: 'center', z: 24, w: 700 }); cv.text('−', x1 + 2, y0 - r - 18, { a: 'center', z: 24, w: 700 });
    });
  },
  tr: ['Raise the voltage. The current rises in step, yet the drift speed stays at millimetres per second or less.', 'Double the length, then double the cross-section. The two changes cancel: resistance depends on their ratio.', 'Switch copper to nichrome. Resistance jumps about 65 times, which is why heaters use it and house wiring does not.'],
  b: T`Metals hold a sea of electrons that are free to move. They jitter randomly at enormous speed and go nowhere on average. Connect a battery and every electron gains a tiny average drift on top of the jitter. That drift is **current**: the charge passing a point each second. One ampere is one coulomb per second, about $6.24\times10^{18}$ electrons.

**Voltage** is energy per unit charge between two points. One volt means each coulomb gives up one joule as it travels. A voltage always has two ends, so "the voltage at this point" silently means "compared with ground".

**Resistance** is how strongly the material opposes the drift. It comes from the material's resistivity $\rho$ and the shape: longer wires resist more, thicker wires resist less.

## Why the light comes on at once

Electrons drift slower than a snail, yet a lamp lights instantly. The wire is already full of electrons, and the electric field that pushes them travels along the circuit at close to the speed of light. They all start moving together, like water in a full hose.

## The direction convention

Current arrows point the way positive charge would move, from + to −. Electrons go the other way. Every equation in this course works with the conventional direction, and so does every symbol you will meet.`,
  f: [[T`I=\dfrac{Q}{t}`, 'Current: coulombs per second'], [T`V=\dfrac{W}{Q}`, 'Voltage: joules per coulomb'], [T`R=\dfrac{\rho L}{A}`, 'Resistance from material and shape'], [T`v_d=\dfrac{I}{nqA}`, 'Drift speed of the carriers']],
  x: ['A phone battery is rated 4000 mAh. How much charge is that, and how long does it run a 250 mA load?', T`$4000\text{ mAh}=4\text{ A}\times3600\text{ s}=14\,400\text{ C}$. At 250 mA it lasts $4000/250=16$ hours.`],
  m: 'Saying current is "used up" by a component. The same current leaves as enters. What the component takes is energy, which shows up as a voltage drop.',
  deep: T`Ohm's law at a point reads $\mathbf J=\sigma\mathbf E$: current density is conductivity times electric field. Resistance is that equation integrated over a shape. Resistivity also changes with temperature, $\rho=\rho_0[1+\alpha(T-T_0)]$, with $\alpha\approx0.0039$ per °C for copper. A motor winding that heats by 80 °C gains about 31% resistance, which engineers use to measure winding temperature without a sensor.`,
  d: [
    () => { const I = rnd(0.5, 6, 0.5), t = pick([10, 20, 30, 60, 120]); return { q: T`A current of ${I} A flows for ${t} s. How much charge passes?`, a: I * t, u: 'C', s: T`$Q=It=${I}\times${t}=${+(I * t).toFixed(2)}$ C` }; },
    () => { const L = pick([10, 25, 50, 80]), A = pick([0.5, 1, 1.5, 2.5, 4]), R = 1.68e-8 * L / (A * 1e-6); return { q: T`Find the resistance of ${L} m of copper wire with a ${A} mm² cross-section. Copper has $\rho=1.68\times10^{-8}\ \Omega\text{m}$.`, a: R, u: 'Ω', s: T`$R=\rho L/A=1.68\times10^{-8}\times${L}/(${A}\times10^{-6})=${EE.fix(R)}\ \Omega$` }; },
    () => { const Q = rnd(2, 20), V = pick([1.5, 3, 5, 9, 12]); return { q: `${Q} C of charge moves through a ${V} V battery. How much energy does it receive?`, a: Q * V, u: 'J', s: T`$W=QV=${Q}\times${V}=${Q * V}$ J` }; }]
});

lesson({
  id: 'ohms-law', t: "Ohm's law and power", g: 'For a resistor, voltage and current rise together. Their product is the heat it must shed.',
  sim(ui) {
    const V = ui.slider('V', 'Battery', { min: 0, max: 24, v: 9, step: 0.5, u: 'V' }), R = ui.slider('R', 'Resistor', { min: 10, max: 10000, v: 330, log: 1, u: 'Ω' }), W = ui.choice('W', 'Resistor power rating', [[0.25, '¼ W'], [0.5, '½ W'], [2, '2 W']]);
    const s = ui.circuit({ src: `V 0 5 0 0 9 id=Battery ls=-1
      AM 0 0 5 0 id=Meter
      W 5 0 8 0
      R 8 0 8 5 330 id=R
      W 8 5 0 5`, h: 1e-4, speed: 0.01, isc: 0.03, pn: 1, pad: [3.6, 1.5, 3, 0.9], manual: 1, max: 300, apply: s => { s.set('Battery', 'v', V()); s.set('R', 'v', R()); } });
    const ch = ui.chart({ title: 'Current against voltage for this resistor', x: [0, 24], y: [0, 0.1], ux: 'V', uy: 'A' });
    ui.animate(dt => { s.frame(dt); const m = Math.max(0.001, 24 / R()); ch.draw({ y: [0, m * 1.08], series: [{ c: 'I', f: x => x / R() }], pts: [{ x: V(), y: V() / R(), c: 'I', n: eng(V() / R(), 'A') }] }); });
    ui.read('Current', () => eng(V() / R(), 'A'), 'I'); ui.read('Power as heat', () => eng(V() ** 2 / R(), 'W'), 'P'); ui.read('Resistor', () => { const k = V() ** 2 / R() / W(); return k > 1 ? `Burning: ${EE.fix(k * 100, 2)}% of rating` : k > 0.5 ? `Hot: ${EE.fix(k * 100, 2)}% of rating` : `Fine: ${EE.fix(k * 100, 2)}% of rating`; });
  },
  tr: ['Keep the resistor fixed and double the voltage. Current doubles but power goes up four times.', 'At 9 V, find the smallest resistance a ¼ W part survives. Check it: $9^2/0.25=324\\ \\Omega$.', 'Point at any part of the circuit to read its voltage, current and power.'],
  b: T`For a resistor, the current is proportional to the voltage across it. The constant of proportionality is the resistance:

$$V=IR$$

On a graph of current against voltage a resistor is a straight line through the origin, and its slope is $1/R$. Parts that draw a curve instead, such as diodes, do not obey Ohm's law, and you will meet them in part 4.

## Power

Each coulomb loses $V$ joules, and $I$ coulombs pass each second, so the resistor turns $P=VI$ joules per second into heat. Substituting Ohm's law gives two more forms. Use $I^2R$ when parts share a current and $V^2/R$ when they share a voltage.

## Ratings

A resistor's wattage rating says how much heat it can lose before it is damaged. Designers normally stay below half the rating, because a part rated in open air runs hotter inside a closed box.`,
  f: [[T`V=IR`, "Ohm's law"], [T`P=VI=I^2R=\dfrac{V^2}{R}`, 'Power turned to heat'], [T`E=Pt`, 'Energy; 1 kWh is 3.6 MJ']],
  x: ['You want 15 mA through an LED that drops 2 V, from a 5 V supply. Which resistor, and how much heat?', T`The resistor takes what is left: $5-2=3$ V. So $R=3/0.015=200\ \Omega$. It burns $3\times0.015=45$ mW, comfortable for any ¼ W part.`],
  m: 'Using the full supply voltage in $V=IR$ when several parts share it. $V$ is the voltage across that one resistor, not the battery voltage.',
  deep: T`The **small-signal resistance** of any part is the slope of its curve at the operating point, $r=dV/dI$. For a resistor it equals $R$ everywhere. For a diode it falls as current rises. This idea turns curved devices into resistors for small changes, and it is the basis of all amplifier analysis.`,
  d: [
    () => { const R = pick([100, 220, 330, 470, 680, 1000, 2200, 4700]), V = pick([3.3, 5, 9, 12, 24]); return { q: T`${V} V is across a ${eng(R, 'Ω')} resistor. What current flows?`, a: V / R * 1000, u: 'mA', s: T`$I=V/R=${V}/${R}=${EE.fix(V / R * 1000)}$ mA` }; },
    () => { const R = pick([10, 22, 47, 100, 150]), I = pick([0.05, 0.1, 0.2, 0.5]); return { q: T`${I * 1000} mA flows in a ${R} Ω resistor. How much power does it dissipate?`, a: I * I * R, u: 'W', s: T`$P=I^2R=${I}^2\times${R}=${EE.fix(I * I * R)}$ W` }; },
    () => { const Vs = pick([5, 9, 12]), Vf = pick([1.8, 2, 3.1]), I = pick([5, 10, 15, 20]); return { q: `An LED drops ${Vf} V and should carry ${I} mA from a ${Vs} V supply. What series resistor do you need?`, a: (Vs - Vf) / I * 1000, u: 'Ω', s: T`$R=(${Vs}-${Vf})/${I / 1000}=${EE.fix((Vs - Vf) / I * 1000)}\ \Omega$` }; }]
});

lesson({
  id: 'series-parallel', t: 'Series and parallel', g: 'Parts in series share one current. Parts in parallel share one voltage.',
  sim(ui) {
    const V = ui.slider('V', 'Battery', { min: 1, max: 24, v: 12, step: 0.5, u: 'V' }), a = ui.slider('a', 'R1', { min: 10, max: 1000, v: 100, log: 1, u: 'Ω' }), b = ui.slider('b', 'R2', { min: 10, max: 1000, v: 200, log: 1, u: 'Ω' }), c = ui.slider('c', 'R3', { min: 10, max: 1000, v: 200, log: 1, u: 'Ω' });
    let s = ui.circuit({ src: `V 0 6 0 0 12 id=Battery ls=-1
      R 0 0 6 0 100 id=R1
      W 6 0 12 0
      R 6 0 6 6 200 id=R2
      SW 12 0 12 3 on=1 id=S1
      R 12 3 12 6 200 id=R3
      W 0 6 12 6`, h: 1e-4, speed: 0.01, isc: 0.05, pn: 1.5, pad: [3.6, 1.5, 3, 0.9], apply: s => { s.set('Battery', 'v', V()); s.set('R1', 'v', a()); s.set('R2', 'v', b()); s.set('R3', 'v', c()); }, onflip: () => 0 });
    ui.button('Flip switch S1', () => s.flip('S1'), 'main');
    const on = () => s.el('S1').on, req = () => a() + (on() ? b() * c() / (b() + c()) : b());
    ui.read('Total resistance', () => eng(req(), 'Ω')); ui.read('Battery current', () => eng(V() / req(), 'A'), 'I'); ui.read('Voltage across R2', () => eng(s.el('R2').vd, 'V'), 'V'); ui.read('Current split R2 : R3', () => eng(s.el('R2').i, 'A') + ' : ' + eng(Math.abs(s.el('R3').i), 'A'));
  },
  tr: ['Open S1. Total resistance goes up and battery current falls, yet the current in R2 rises. Work out why before reading on.', 'Make R3 ten times smaller than R2. Nearly all the current takes the easy path.', 'Set all three equal to 300 Ω. Predict the battery current at 9 V, then check: $9/450=20$ mA.'],
  b: T`**Series** parts sit one after another, so the same current runs through each. Their voltages add up to the total, and their resistances add.

**Parallel** parts connect to the same two points, so they share a voltage. Their currents add. Each extra path makes it easier for current to flow, so the combined resistance is always smaller than the smallest branch.

To reduce a network, work from the far end towards the source. Replace each series or parallel group with one resistor, redraw, and repeat until one remains. Then go back outwards to find each voltage and current.

## The switch puzzle

With S1 open, R3 no longer loads the junction. Less total current means a smaller drop across R1, so more voltage is left for R2. This effect, one load disturbing another through a shared resistance, is why lights dim when a big motor starts.`,
  f: [[T`R_s=R_1+R_2+\cdots`, 'Series'], [T`\dfrac1{R_p}=\dfrac1{R_1}+\dfrac1{R_2}+\cdots`, 'Parallel'], [T`R_p=\dfrac{R_1R_2}{R_1+R_2}`, 'Two in parallel'], [T`I_1=I\,\dfrac{R_2}{R_1+R_2}`, 'Current divider']],
  x: ['Find the resistance of 6 kΩ in parallel with 3 kΩ, all in series with 1 kΩ.', T`$6\parallel3=\dfrac{6\times3}{6+3}=2$ kΩ. Adding the series part gives 3 kΩ.`],
  m: T`Inverting too late: $1/R_1+1/R_2$ is not the answer, its reciprocal is. Check that your parallel result is below the smallest resistor.`,
  deep: T`Some networks, such as an unbalanced bridge, have no series or parallel pairs at all. The **delta-to-wye** transform handles them: $R_1=\dfrac{R_bR_c}{R_a+R_b+R_c}$, and likewise for the other two legs. Or skip the tricks and use nodal analysis, which always works and is the next lesson.`,
  d: [
    () => { const a = pick([2, 3, 4, 6, 12]), b = pick([2, 3, 4, 6, 12]); return { q: `What is ${a} kΩ in parallel with ${b} kΩ?`, a: a * b / (a + b), u: 'kΩ', s: T`$\dfrac{${a}\times${b}}{${a}+${b}}=${EE.fix(a * b / (a + b))}$ kΩ` }; },
    () => { const r = pick([100, 200, 300]), p = pick([200, 400, 600]), V = pick([6, 12, 24]), t = r + p / 2; return { q: `A ${V} V battery feeds ${r} Ω in series with two ${p} Ω resistors in parallel. What current does the battery supply?`, a: V / t * 1000, u: 'mA', s: T`Parallel pair: ${p / 2} Ω. Total: ${t} Ω. $I=${V}/${t}=${EE.fix(V / t * 1000)}$ mA` }; },
    () => { const I = pick([6, 9, 12, 30]), a = pick([1, 2, 4]), b = pick([2, 3, 5]); return { q: `${I} mA splits between ${a} kΩ and ${b} kΩ in parallel. How much flows in the ${a} kΩ?`, a: I * b / (a + b), u: 'mA', s: T`$I\cdot\dfrac{R_{other}}{R_1+R_2}=${I}\times\dfrac{${b}}{${a + b}}=${EE.fix(I * b / (a + b))}$ mA` }; }]
});

lesson({
  id: 'kirchhoff', t: "Kirchhoff's laws", g: 'Charge cannot pile up at a junction, and voltage round any loop returns to zero. Everything else follows.',
  sim(ui) {
    const A = ui.slider('A', 'Source V1', { min: -12, max: 12, v: 12, step: 0.5, u: 'V' }), B = ui.slider('B', 'Source V2', { min: -12, max: 12, v: 6, step: 0.5, u: 'V' }), a = ui.slider('a', 'R1', { min: 10, max: 1000, v: 100, log: 1, u: 'Ω' }), b = ui.slider('b', 'R2', { min: 10, max: 1000, v: 50, log: 1, u: 'Ω' }), c = ui.slider('c', 'R3', { min: 10, max: 1000, v: 200, log: 1, u: 'Ω' });
    const s = ui.circuit({ src: `V 0 6 0 0 12 id=V1 ls=-1
      R 0 0 6 0 100 id=R1
      P 6 0 id=A
      R 6 0 6 6 200 id=R3
      R 12 0 6 0 50 id=R2
      V 12 6 12 0 6 id=V2
      W 0 6 12 6
      G 6 6`, h: 1e-4, speed: 0.01, isc: 0.06, pad: [3, 1.8, 2.8, 1.6], apply: s => { s.set('V1', 'v', A()); s.set('V2', 'v', B()); s.set('R1', 'v', a()); s.set('R2', 'v', b()); s.set('R3', 'v', c()); } });
    ui.read('Node voltage A', () => eng(s.v('A'), 'V'), 'V'); ui.read('Into A from R1', () => eng(s.el('R1').i, 'A'), 'I'); ui.read('Into A from R2', () => eng(s.el('R2').i, 'A'), 'I'); ui.read('Out of A through R3', () => eng(s.el('R3').i, 'A'), 'I');
    ui.read('In minus out', () => eng(Math.round((s.el('R1').i + s.el('R2').i - s.el('R3').i) * 1e9) / 1e9, 'A'));
  },
  tr: ['Drag both sources around. The last reading never leaves zero: that is the current law.', 'Lower V2 until its current reverses. V2 is now being charged by V1.', 'Set V1 = V2 = 10 V. The node voltage sits just below both, pulled down by R3.'],
  b: T`**Current law (KCL).** The currents into any node add up to the currents out. Charge is conserved and a wire junction has nowhere to store it.

**Voltage law (KVL).** Walk round any closed loop, adding rises and subtracting drops. You return to where you started, so the sum is zero.

With Ohm's law, these two solve every resistive circuit that exists.

## Nodal analysis, step by step

1. Pick a ground node and call it 0 V.
2. Name the voltage of every other node.
3. At each unknown node, write "sum of currents leaving = 0", with each current as (this node − neighbour) ÷ resistance.
4. Solve the simultaneous equations.

For the circuit above there is one unknown, $V_A$:

$$\frac{V_A-V_1}{R_1}+\frac{V_A-V_2}{R_2}+\frac{V_A}{R_3}=0$$

Every circuit simulator, including the one running on this page, does exactly this with a matrix.

## Mesh analysis

The dual method writes KVL round each window of the circuit in terms of loop currents. Choose whichever gives fewer unknowns: nodal when there are few nodes, mesh when there are few loops.`,
  f: [[T`\sum I_{in}=\sum I_{out}`, 'Current law at a node'], [T`\sum_{loop}V=0`, 'Voltage law round a loop'], [T`V_A=\dfrac{V_1/R_1+V_2/R_2}{1/R_1+1/R_2+1/R_3}`, 'Node A, solved']],
  x: ['Use the default values: 12 V through 100 Ω, 6 V through 50 Ω, 200 Ω to ground. Find node A.', T`$V_A=\dfrac{12/100+6/50}{1/100+1/50+1/200}=\dfrac{0.24}{0.035}=6.86$ V. Then V2 takes in $(6.86-6)/50=17$ mA, so it is being charged.`],
  m: 'Agonising over which way a current "really" flows. Pick any direction and stay consistent. A negative answer simply means it flows the other way.',
  deep: T`In matrix form, nodal analysis is $\mathbf G\mathbf v=\mathbf i$, where the diagonal of $\mathbf G$ holds the conductances touching each node and the off-diagonal terms are minus the conductance between node pairs. Voltage sources add extra rows, which gives *modified* nodal analysis. **Superposition** follows because the equations are linear: solve with one source on at a time (others replaced by a wire if voltage, a gap if current), then add the results.`,
  d: [
    () => { const a = rnd(2, 9), b = rnd(2, 9), c = rnd(1, a + b - 1); return { q: `${a} mA and ${b} mA flow into a node. ${c} mA leaves on one wire. How much leaves on the only other wire?`, a: a + b - c, u: 'mA', s: T`$${a}+${b}=${c}+I$, so $I=${a + b - c}$ mA` }; },
    () => { const V1 = pick([10, 12, 20]), V2 = pick([4, 5, 6]), a = pick([1, 2]), b = pick([1, 2, 4]), c = pick([2, 4]), v = (V1 / a + V2 / b) / (1 / a + 1 / b + 1 / c); return { q: `Node A connects to ${V1} V through ${a} kΩ, to ${V2} V through ${b} kΩ, and to ground through ${c} kΩ. Find its voltage.`, a: v, u: 'V', s: T`$V_A=\dfrac{${V1}/${a}+${V2}/${b}}{1/${a}+1/${b}+1/${c}}=${EE.fix(v)}$ V` }; },
    () => { const V = pick([9, 12, 15]), a = rnd(2, 4), b = rnd(1, 3); return { q: `A loop holds a ${V} V battery and three resistors. Two of them drop ${a} V and ${b} V. What does the third drop?`, a: V - a - b, u: 'V', s: T`$${V}-${a}-${b}=${V - a - b}$ V` }; }]
});

lesson({
  id: 'thevenin', t: 'Dividers, Thévenin and loading', g: 'Any two terminals of a linear circuit look like one source behind one resistor.',
  sim(ui) {
    const V = ui.slider('V', 'Supply', { min: 1, max: 24, v: 12, step: 0.5, u: 'V' }), a = ui.slider('a', 'R1 (top)', { min: 100, max: 100000, v: 2000, log: 1, u: 'Ω' }), b = ui.slider('b', 'R2 (bottom)', { min: 100, max: 100000, v: 1000, log: 1, u: 'Ω' }), c = ui.slider('c', 'Load', { min: 50, max: 1000000, v: 10000, log: 1, u: 'Ω' });
    const vt = () => V() * b() / (a() + b()), rt = () => a() * b() / (a() + b()), pl = r => (vt() / (rt() + r)) ** 2 * r;
    const s = ui.circuit({ src: `V 0 6 0 0 12 id=Supply ls=-1
      W 0 0 5 0
      R 5 0 5 3 2k id=R1 ls=-1
      R 5 3 5 6 1k id=R2 ls=-1
      W 5 3 10 3
      R 10 3 10 6 10k id=Load
      P 7 3 id=Vout
      W 0 6 10 6`, h: 1e-4, speed: 0.01, isc: 0.006, pad: [3.4, 0.9, 3.4, 0.9], manual: 1, max: 300, apply: s => { s.set('Supply', 'v', V()); s.set('R1', 'v', a()); s.set('R2', 'v', b()); s.set('Load', 'v', c()); } });
    const ch = ui.chart({ title: 'Power delivered to the load', x: [50, 1e6], logx: 1, ux: 'Ω', uy: 'W' });
    ui.animate(dt => { s.frame(dt); const m = pl(rt()); ch.draw({ y: [0, m * 1.15], series: [{ c: 'P', f: pl }], vl: [{ x: rt(), n: 'load = Rth' }], pts: [{ x: c(), y: pl(c()), c: 'P', n: eng(pl(c()), 'W') }] }); });
    ui.read('Vout with load', () => eng(vt() * c() / (c() + rt()), 'V'), 'V'); ui.read('Vout with nothing connected', () => eng(vt(), 'V')); ui.read('Thévenin resistance', () => eng(rt(), 'Ω')); ui.read('Error caused by the load', () => EE.fix(-100 * rt() / (rt() + c()), 2) + '%');
  },
  tr: ['Lower the load until it equals the Thévenin resistance. Output halves, and load power peaks.', 'Scale R1 and R2 down by ten, keeping their ratio. The output barely notices the load now, but the supply works ten times harder.', 'Find the load that keeps the error under 1%. It is about 100 times the Thévenin resistance.'],
  b: T`Two resistors in series split a voltage in proportion to their values. This **voltage divider** is the most used circuit in electronics:

$$V_{out}=V\,\frac{R_2}{R_1+R_2}$$

It is only true when nothing draws current from the output. Connect a load and the output sags.

## Thévenin's theorem

Seen from any two terminals, a network of sources and resistors behaves exactly like one voltage source $V_{th}$ in series with one resistor $R_{th}$.

- $V_{th}$ is the open-circuit voltage at the terminals.
- $R_{th}$ is the resistance looking in, with voltage sources replaced by wires and current sources by gaps.

For a divider, $R_{th}=R_1\parallel R_2$. Once you know these two numbers you can forget the network and predict any load with one line of arithmetic.

## Matching or bridging

The load gets the most **power** when $R_L=R_{th}$, but half the energy is then lost in the source. Radio links match for power. Nearly everything else wants the load at least ten times $R_{th}$, so the voltage arrives intact.`,
  f: [[T`V_{out}=V\dfrac{R_2}{R_1+R_2}`, 'Unloaded divider'], [T`V_{th}=V_{open},\quad R_{th}=\dfrac{V_{open}}{I_{short}}`, 'Thévenin equivalent'], [T`I_N=\dfrac{V_{th}}{R_{th}}`, 'Norton equivalent'], [T`P_{max}=\dfrac{V_{th}^2}{4R_{th}}`, 'Maximum power transfer']],
  x: ['A sensor gives 2.5 V open-circuit. With a 10 kΩ load it reads 2.0 V. What is its internal resistance?', T`The load current is $2.0/10\text{k}=0.2$ mA, and 0.5 V is lost inside. So $R_{th}=0.5/0.0002=2.5$ kΩ.`],
  m: 'Powering things from a divider. A divider is for signals and references. Supply current changes constantly, so the output would wander. Use a regulator.',
  deep: T`Practical dividers balance three errors: loading ($R_{th}$ against the input it drives), noise ($v_n=\sqrt{4kTRB}$, which grows with resistance), and wasted supply current. An ADC input also takes gulps of charge, so check $R_{th}$ against the sampling time. If 10 kΩ feeds a 10 pF sampling capacitor, one time constant is 100 ns, and settling to 12 bits takes about nine of them.`,
  d: [
    () => { const V = pick([5, 9, 12]), a = pick([1, 2.2, 4.7, 10]), b = pick([1, 2.2, 3.3, 10]); return { q: `A divider has ${V} V across ${a} kΩ (top) and ${b} kΩ (bottom). What is the unloaded output?`, a: V * b / (a + b), u: 'V', s: T`$${V}\times\dfrac{${b}}{${a}+${b}}=${EE.fix(V * b / (a + b))}$ V` }; },
    () => { const a = pick([2, 3, 6]), b = pick([2, 3, 6]), V = pick([6, 12]), L = pick([1, 2, 4]), vt = V * b / (a + b), rt = a * b / (a + b), v = vt * L / (L + rt); return { q: `The same kind of divider, ${V} V with ${a} kΩ over ${b} kΩ, drives a ${L} kΩ load. What is the output now?`, a: v, u: 'V', s: T`$V_{th}=${EE.fix(vt)}$ V, $R_{th}=${EE.fix(rt)}$ kΩ, so $V=${EE.fix(vt)}\times\dfrac{${L}}{${L}+${EE.fix(rt)}}=${EE.fix(v)}$ V` }; },
    () => { const v = pick([2, 4, 6, 10]), r = pick([50, 75, 100, 200]); return { q: `A source has Vth = ${v} V and Rth = ${r} Ω. What is the most power any load can draw?`, a: v * v / 4 / r * 1000, u: 'mW', s: T`$\dfrac{V_{th}^2}{4R_{th}}=\dfrac{${v * v}}{${4 * r}}=${EE.fix(v * v / 4 / r * 1000)}$ mW` }; }]
});

part('Circuits with memory', 'Capacitors and inductors store energy, so circuits gain a past: they charge, decay and ring.');

lesson({
  id: 'capacitors', t: 'Capacitors and RC timing', g: 'A capacitor stores charge, so its voltage cannot jump. It creeps, at a pace set by RC.',
  sim(ui) {
    const R = ui.slider('R', 'Resistor', { min: 1000, max: 100000, v: 10000, log: 1, u: 'Ω' }), K = ui.slider('C', 'Capacitor', { min: 1e-7, max: 1e-5, v: 1e-6, log: 1, u: 'F' }), P = ui.slider('P', 'Time high, then low', { min: 0.005, max: 0.2, v: 0.05, log: 1, u: 's' });
    const s = ui.circuit({ src: `V 0 5 0 0 5 w=pul f=10 id=Vin ls=-1
      R 0 0 6 0 10k id=R
      C 6 0 6 5 1u id=C
      W 6 5 0 5`, h: () => P() / 400, speed: () => P() / 1.5, win: () => 2 * P(), wipe: 1, isc: 4e-4, pad: [3.6, 1.5, 3, 0.9], max: 260,
      apply: s => { s.set('R', 'v', R()); s.set('C', 'v', K()); s.set('Vin', 'f', 0.5 / P()); },
      charts: [{ title: 'Voltage', y: [-0.5, 5.8], tr: [{ n: 'Input', c: 'T', dash: 1, f: s => -s.el('Vin').vd }, { n: 'Capacitor', c: 'V', f: s => s.el('C').vd }] }, { title: 'Capacitor current', u: 'A', tr: [{ c: 'I', f: s => s.el('C').i }] }] });
    ui.read('Time constant RC', () => eng(R() * K(), 's')); ui.read('Capacitor voltage', () => eng(s.el('C').vd, 'V'), 'V'); ui.read('Energy stored', () => eng(0.5 * K() * s.el('C').vd ** 2, 'J'), 'P'); ui.read('High time in time constants', () => EE.fix(P() / (R() * K()), 2));
  },
  tr: ['Read the voltage one time constant after a rising edge. It is 63% of the way: 3.16 V of 5 V.', 'Raise RC until the capacitor never fills. The wave shrinks to a gentle triangle around the average, which is how a filter smooths.', 'Watch the current. It is largest at the instant the capacitor looks empty, and it points the other way on discharge.'],
  b: T`Two plates with an insulator between them hold charge in proportion to voltage: $Q=CV$. To change the voltage you must move charge, which means current, which takes time:

$$i=C\,\frac{dv}{dt}$$

Two rules come straight out of that equation. The voltage on a capacitor cannot jump, because that would need infinite current. And once the voltage is steady no current flows, so a charged capacitor is an open circuit to DC.

## The exponential

Charge through a resistor and the current is set by the voltage still to go. As the gap closes the current falls, so the gap closes ever more slowly. That is an exponential with time constant $\tau=RC$.

After 1, 2, 3, 4 and 5 time constants the capacitor is 63%, 86%, 95%, 98% and 99.3% charged. Five is "finished" for most purposes.

## The shortcut for any one-capacitor circuit

Find the starting value, the final value and the resistance the capacitor sees ($R_{th}$). Then write the answer directly:

$$v(t)=v_\infty+(v_0-v_\infty)\,e^{-t/\tau}$$`,
  f: [[T`i=C\dfrac{dv}{dt}`, 'Capacitor law'], [T`\tau=RC`, 'Time constant'], [T`v(t)=v_\infty+(v_0-v_\infty)e^{-t/\tau}`, 'Any first-order step'], [T`W=\tfrac12CV^2`, 'Stored energy'], [T`C=\dfrac{\varepsilon A}{d}`, 'Parallel plates']],
  x: ['A microcontroller reset pin must stay below 2 V for at least 10 ms after a 3.3 V supply appears. With R = 10 kΩ, choose C.', T`Time to reach 2 V: $t=-RC\ln(1-2/3.3)=0.932\,RC$. For 10 ms, $C=0.01/(0.932\times10^4)=1.07\ \mu$F. Pick 2.2 µF for margin, since capacitors are often 20% low.`],
  m: 'Treating capacitors like resistors in combinations. Capacitors in parallel add, and capacitors in series combine with the reciprocal formula: the opposite of resistors.',
  deep: T`A real capacitor has series resistance (ESR) and series inductance (ESL), so above its self-resonant frequency it behaves as an inductor. That is why chips carry a small 100 nF ceramic right at the pin as well as a large bulk capacitor further away. Class 2 ceramics such as X7R also lose capacitance with applied DC voltage. A "10 µF, 10 V" part can measure 4 µF at 8 V, so read the bias curve in the datasheet.`,
  d: [
    () => { const R = pick([1, 2.2, 4.7, 10, 22, 47]), c = pick([0.1, 0.47, 1, 4.7, 10]); return { q: `What is the time constant of ${R} kΩ with ${c} µF?`, a: R * c, u: 'ms', s: T`$\tau=RC=${R}\times10^3\times${c}\times10^{-6}=${EE.fix(R * c)}$ ms` }; },
    () => { const V = pick([5, 9, 12]), k = pick([0.5, 1, 1.5, 2]), v = V * (1 - Math.exp(-k)); return { q: `An empty capacitor charges towards ${V} V. What is its voltage after ${k} time constants?`, a: v, u: 'V', s: T`$${V}(1-e^{-${k}})=${EE.fix(v)}$ V` }; },
    () => { const c = pick([100, 470, 1000, 4700]), V = pick([12, 25, 50]), w = 0.5 * c * 1e-6 * V * V; return { q: `How much energy is in a ${c} µF capacitor charged to ${V} V?`, a: w * 1000, u: 'mJ', s: T`$\tfrac12CV^2=\tfrac12\times${c}\times10^{-6}\times${V}^2=${EE.fix(w * 1000)}$ mJ` }; }]
});

lesson({
  id: 'inductors', t: 'Inductors and flyback', g: 'An inductor stores energy in current, and will make whatever voltage it takes to keep that current going.',
  sim(ui) {
    const L = ui.slider('L', 'Coil inductance', { min: 0.01, max: 0.5, v: 0.1, log: 1, u: 'H' }), R = ui.slider('R', 'Coil resistance', { min: 20, max: 200, v: 50, log: 1, u: 'Ω' }), D = ui.toggle('D', 'Fit the flyback diode', true);
    const mk = () => `V 0 6 0 0 12 id=Supply ls=-1
      W 0 0 7 0
      R 7 0 7 3 50 id=R_coil
      L 7 3 7 6 0.1 id=L_coil
      SW 7 6 3 6 on=1 id=S1 roff=8000
      W 3 6 0 6${D() ? `
      W 7 0 11 0
      D 11 6 11 0 id=D1
      W 11 6 7 6` : ''}`;
    let pk = 0;
    const s = ui.circuit({ src: mk, h: 5e-6, speed: 0.004, win: 0.012, isc: 0.1, pad: [3.4, 0.9, 3.2, 1.8], max: 290, apply: s => { s.set('L_coil', 'v', L()); s.set('R_coil', 'v', R()); }, onflip: k => { if (!k.on) pk = 0; }, each: s => { const v = Math.abs(s.el('S1').vd); if (v > pk) pk = v; },
      charts: [{ title: 'Coil current', u: 'A', tr: [{ c: 'I', f: s => s.el('L_coil').i }] }, { title: 'Voltage across the switch', span: 15, tr: [{ c: 'V', f: s => s.el('S1').vd }] }] });
    ui.button('Flip the switch', () => s.flip('S1'), 'main');
    ui.read('Time constant L/R', () => eng(L() / R(), 's')); ui.read('Energy in the coil', () => eng(0.5 * L() * s.el('L_coil').i ** 2, 'J'), 'P'); ui.read('Highest voltage on the switch', () => eng(pk, 'V'), 'V');
  },
  tr: ['Let the current settle, then open the switch with the diode fitted. The switch sees about 12.7 V and the current fades gently.', 'Remove the diode, close the switch, wait, and open it again. The spike is over a thousand volts from a 12 V supply.', 'Double the inductance. The current takes twice as long to build, and twice the energy is waiting when you open the switch.'],
  b: T`Current in a coil makes a magnetic field, and changing that field induces a voltage that opposes the change:

$$v=L\,\frac{di}{dt}$$

It mirrors the capacitor exactly, with voltage and current swapped. Current through an inductor cannot jump. Once the current is steady, $di/dt=0$ and the inductor is just a piece of wire.

With a series resistor the current rises towards $V/R$ with time constant $\tau=L/R$.

## Flyback

Open a switch on a running coil and you are asking its current to stop instantly. The coil responds with whatever voltage is needed to keep current flowing, often hundreds or thousands of volts. That arcs across relay contacts and destroys transistors.

A diode across the coil, pointing against the supply, gives the current somewhere to go. It circulates and dies away in the coil's own resistance. Every relay, solenoid and motor driver needs one.

The same kick is useful when controlled. Ignition coils, boost converters and electric fences are all built on it.`,
  f: [[T`v=L\dfrac{di}{dt}`, 'Inductor law'], [T`\tau=\dfrac LR`, 'Time constant'], [T`i(t)=\dfrac VR\left(1-e^{-tR/L}\right)`, 'Current build-up'], [T`W=\tfrac12LI^2`, 'Stored energy'], [T`L=\dfrac{\mu N^2A}{\ell}`, 'Long coil']],
  x: ['A 12 V relay has a 400 Ω coil of 0.8 H and drops out below 8 mA. How long after switch-off does it release, with a flyback diode?', T`The current starts at $12/400=30$ mA with $\tau=0.8/400=2$ ms. Ignoring the diode drop, $t=\tau\ln(30/8)=2.6$ ms.`],
  m: 'Fitting the diode the wrong way round. Its band (cathode) goes to the positive supply. Reversed, it is a short circuit the moment you switch on.',
  deep: T`A plain diode makes the current decay slowly, which can let relay contacts weld. Adding a Zener in series lets the coil voltage reach $V_z$, so the current falls faster: $di/dt=-V_{clamp}/L$. Real cores also **saturate**. Past a certain current the inductance collapses and the current shoots up, so switching converters are designed around the saturation current, not only the inductance.`,
  d: [
    () => { const L = pick([1, 2, 4.7, 10]), di = pick([1, 2, 3]), dt = pick([2, 5, 10]); return { q: `Current in a ${L} mH inductor rises by ${di} A in ${dt} µs. What voltage is across it?`, a: L * di / dt * 1000, u: 'V', s: T`$v=L\,\Delta i/\Delta t=${L}\times10^{-3}\times${di}/(${dt}\times10^{-6})=${EE.fix(L * di / dt * 1000)}$ V` }; },
    () => { const L = pick([10, 50, 100, 220]), R = pick([5, 10, 20, 50]); return { q: `A ${L} mH coil has ${R} Ω of resistance. What is its time constant?`, a: L / R, u: 'ms', s: T`$L/R=${L}/${R}=${EE.fix(L / R)}$ ms` }; },
    () => choose('A relay coil is switched off by a transistor with no diode fitted. What destroys the transistor?', ['A high voltage made by the coil to keep its current flowing', 'A high current from the supply', 'Heat stored in the coil', 'The capacitance of the contacts'], T`$v=L\,di/dt$. Forcing $di/dt$ towards infinity makes $v$ huge.`)]
});

lesson({
  id: 'rlc', t: 'RLC and damping', g: 'An inductor and a capacitor trade energy back and forth. Resistance decides whether that rings or dies.',
  sim(ui) {
    const R = ui.slider('R', 'Resistor', { min: 2, max: 1000, v: 30, log: 1, u: 'Ω' }), L = ui.slider('L', 'Inductor', { min: 1e-3, max: 0.1, v: 0.01, log: 1, u: 'H' }), K = ui.slider('C', 'Capacitor', { min: 1e-7, max: 1e-5, v: 1e-6, log: 1, u: 'F' });
    const w0 = () => 1 / Math.sqrt(L() * K()), z = () => R() / 2 * Math.sqrt(K() / L()), T0 = () => 2 * Math.PI / w0();
    const s = ui.circuit({ src: `V 0 5 0 0 5 w=pul f=100 id=Vin ls=-1
      R 0 0 5 0 30 id=R
      L 5 0 10 0 10m id=L
      C 10 0 10 5 1u id=C
      W 10 5 0 5`, h: () => T0() / 250, speed: () => T0() / 0.7, win: () => 12 * T0(), wipe: 1, isc: 0.03, pad: [3.4, 1.5, 3, 0.9], max: 250,
      apply: s => { s.set('R', 'v', R()); s.set('L', 'v', L()); s.set('C', 'v', K()); s.set('Vin', 'f', 1 / (12 * T0())); },
      charts: [{ title: 'Voltage', zero: true, tr: [{ n: 'Input', c: 'T', dash: 1, f: s => -s.el('Vin').vd }, { n: 'Capacitor', c: 'V', f: s => s.el('C').vd }] }, { title: 'Current', u: 'A', tr: [{ c: 'I', f: s => s.el('L').i }] }] });
    ui.button('Critical damping', () => R.set(+(2 * Math.sqrt(L() / K())).toPrecision(3)));
    ui.read('Damping ratio ζ', () => EE.fix(z())); ui.read('Behaviour', () => z() < 0.995 ? 'Underdamped: rings' : z() > 1.005 ? 'Overdamped: sluggish' : 'Critically damped'); ui.read('Natural frequency', () => eng(w0() / 2 / Math.PI, 'Hz')); ui.read('Predicted overshoot', () => z() < 1 ? EE.fix(100 * Math.exp(-Math.PI * z() / Math.sqrt(1 - z() ** 2)), 2) + '%' : 'none'); ui.read('Quality factor Q', () => EE.fix(1 / 2 / z()));
  },
  tr: ['Lower R to 5 Ω. The capacitor overshoots to nearly twice the input and rings for many cycles.', 'Press Critical damping. This is the fastest response with no overshoot at all.', 'Multiply L by 10 and divide C by 10. The frequency stays put but the damping changes, because only their ratio sets it.'],
  b: T`In a loop with L and C, energy sloshes between the magnetic field of the inductor and the electric field of the capacitor, like a weight on a spring. The natural frequency depends only on their product:

$$\omega_0=\frac{1}{\sqrt{LC}}$$

Resistance is the friction. Applying KVL gives a second-order differential equation whose character is set by one number, the **damping ratio** $\zeta$.

- $\zeta<1$, underdamped: rings at $\omega_d=\omega_0\sqrt{1-\zeta^2}$ inside a decaying envelope.
- $\zeta=1$, critically damped: the fastest approach without overshoot.
- $\zeta>1$, overdamped: two slow exponentials.

Exactly the same equation describes car suspension, loudspeaker cones, buildings in earthquakes and control loops. Learn it once and you have all of them.

## Where you meet it by accident

Any wire has inductance and any input has capacitance, so a fast logic edge rings. The cure is often a small resistor at the driver, which raises $\zeta$.`,
  f: [[T`\omega_0=\dfrac1{\sqrt{LC}}`, 'Natural frequency'], [T`\zeta=\dfrac R2\sqrt{\dfrac CL}`, 'Damping, series RLC'], [T`Q=\dfrac1{2\zeta}=\dfrac{\omega_0L}{R}`, 'Quality factor'], [T`M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}}`, 'Overshoot fraction']],
  x: ['A MOSFET gate has 2 nF of capacitance and the trace to it 20 nH. What gate resistor gives critical damping?', T`$R=2\sqrt{L/C}=2\sqrt{20\times10^{-9}/2\times10^{-9}}=6.3\ \Omega$. Gate resistors of 5 to 10 Ω are common for this reason.`],
  m: T`Using the series formula on a parallel circuit. For parallel RLC, $\zeta=\dfrac1{2R}\sqrt{\dfrac LC}$, so there a *larger* R means less damping.`,
  deep: T`The characteristic equation $s^2+2\zeta\omega_0s+\omega_0^2=0$ has roots $s=-\zeta\omega_0\pm\omega_0\sqrt{\zeta^2-1}$. When $\zeta<1$ they are a complex pair: the real part sets the decay and the imaginary part the ringing. Part 6 plots these roots as poles and reads the behaviour straight off the map.`,
  d: [
    () => { const L = pick([1, 2.2, 4.7, 10]), c = pick([10, 47, 100, 220]), f = 1 / (2 * Math.PI * Math.sqrt(L * 1e-3 * c * 1e-9)); return { q: `At what frequency does ${L} mH resonate with ${c} nF?`, a: f / 1000, u: 'kHz', s: T`$f_0=\dfrac1{2\pi\sqrt{LC}}=${EE.fix(f / 1000)}$ kHz` }; },
    () => { const L = pick([1, 4, 9, 16]), c = pick([1, 4]), R = 2 * Math.sqrt(L * 1e-3 / (c * 1e-6)); return { q: `What series resistance critically damps ${L} mH with ${c} µF?`, a: R, u: 'Ω', s: T`$R=2\sqrt{L/C}=2\sqrt{${L}\times10^{-3}/${c}\times10^{-6}}=${EE.fix(R)}\ \Omega$` }; },
    () => { const z = pick([0.2, 0.3, 0.4, 0.5, 0.6]), m = 100 * Math.exp(-Math.PI * z / Math.sqrt(1 - z * z)); return { q: `A second-order step response has ζ = ${z}. What is the overshoot?`, a: m, u: '%', s: T`$100\,e^{-\pi\zeta/\sqrt{1-\zeta^2}}=${EE.fix(m)}\%$` }; }]
});

part('Alternating current', 'Sine waves, phasors and filters: the language of mains power and of every signal.');

lesson({
  id: 'phasors', t: 'Sine waves and phasors', g: 'A sine wave is a rotating arrow seen from the side. Freeze the arrow and calculus becomes geometry.',
  sim(ui) {
    const K = ui.choice('K', 'Load', [['R', 'Resistor'], ['L', 'Inductor'], ['C', 'Capacitor'], ['X', 'Any angle']]), V = ui.slider('V', 'Peak voltage', { min: 10, max: 340, v: 325, step: 1, u: 'V' }), I = ui.slider('I', 'Peak current', { min: 1, max: 20, v: 10, step: 0.5, u: 'A' }), P = ui.slider('P', 'Current angle (for "Any angle")', { min: -90, max: 90, v: -35, step: 1, u: '°' });
    const ph = () => ({ R: 0, L: -90, C: 90, X: P() })[K()] * Math.PI / 180; let th = 0.9;
    const cv = ui.canvas({ ratio: 0.5, max: 360, aria: 'Rotating phasors and the sine waves they trace' });
    ui.read('RMS voltage', () => eng(V() / Math.SQRT2, 'V'), 'V'); ui.read('RMS current', () => eng(I() / Math.SQRT2, 'A'), 'I'); ui.read('Current', () => { const d = Math.round(ph() * 180 / Math.PI); return d ? (d < 0 ? 'lags by ' : 'leads by ') + Math.abs(d) + '°' : 'in phase'; }); ui.read('Average power', () => eng(V() * I() / 2 * Math.cos(ph()), 'W'), 'P');
    ui.animate(dt => {
      th += dt * 1.6; const q = cv.clear(), { w, h } = cv, r = Math.min(h * 0.4, w * 0.17), cx = r + 14, cy = h / 2, x0 = cx + r + 34, W = w - x0 - 12, rv = r * (0.35 + 0.65 * V() / 340), ri = r * (0.2 + 0.6 * I() / 20);
      q.strokeStyle = C.line; q.lineWidth = 1; for (const k of [rv, ri]) { q.beginPath(); q.arc(cx, cy, k, 0, 7); q.stroke(); } q.beginPath(); q.moveTo(cx - r, cy); q.lineTo(w - 12, cy); q.moveTo(cx, cy - r); q.lineTo(cx, cy + r); q.stroke();
      for (const [k, c, o, n] of [[rv, 'V', 0, 'V'], [ri, 'I', ph(), 'I']]) {
        const a = th + o, x = cx + k * Math.cos(a), y = cy - k * Math.sin(a); q.strokeStyle = C[c]; q.lineWidth = 2.5; q.beginPath(); for (let i = 0; i <= W; i += 2) { const yy = cy - k * Math.sin(a - i / W * 4 * Math.PI); i ? q.lineTo(x0 + i, yy) : q.moveTo(x0, yy); } q.stroke();
        q.setLineDash([3, 5]); q.lineWidth = 1.2; q.beginPath(); q.moveTo(x, y); q.lineTo(x0, y); q.stroke(); q.setLineDash([]); cv.arrow(cx, cy, x, y, C[c], 3); cv.dot(x0, y, 5, C[c]); const sd = n === 'I' ? 15 : 0, kk = k + (sd ? 0 : 13); cv.text(n, cx + kk * Math.cos(a) + sd * Math.sin(a), cy - kk * Math.sin(a) + sd * Math.cos(a), { a: 'center', z: 15, w: 700, halo: 1 });
      }
      cv.text('now', x0, h - 10, { a: 'center', z: 13, c: C.muted }); cv.text('two cycles back', w - 14, h - 10, { a: 'right', z: 13, c: C.muted });
    });
  },
  tr: ['Choose Inductor. The current arrow sits a quarter turn behind the voltage, and average power is zero.', 'Choose Capacitor. Now current leads. Remember "CIVIL": in C, I leads V; V leads I in L.', 'Set the voltage to 325 V peak. The RMS value is 230 V, the figure printed on European mains equipment.'],
  b: T`Mains voltage and radio signals are sine waves: $v(t)=V_p\sin(\omega t+\phi)$. Three numbers describe one completely: peak, frequency ($\omega=2\pi f$) and phase.

## RMS

The average of a sine is zero, but it still heats a resistor. The **RMS** value is the DC voltage that would give the same heating. For a sine it is the peak divided by $\sqrt2$. Every mains rating and multimeter AC reading is RMS, so a 230 V socket swings to ±325 V.

## Phasors

When everything in a circuit runs at one frequency, every sine is a rotating arrow and all the arrows turn together. Only lengths and relative angles matter, so stop the rotation and work with the fixed arrows. These are **phasors**, written as complex numbers $\mathbf V=V\angle\phi=V\cos\phi+jV\sin\phi$.

The gain is large. Differentiating a sine scales it by $\omega$ and turns it 90°, which for a phasor is multiplication by $j\omega$. Differential equations become algebra:

$$\mathbf V_L=j\omega L\,\mathbf I,\qquad \mathbf I_C=j\omega C\,\mathbf V$$`,
  f: [[T`v(t)=V_p\sin(2\pi ft+\phi)`, 'Sine wave'], [T`V_{rms}=\dfrac{V_p}{\sqrt2}`, 'RMS of a sine'], [T`\dfrac{d}{dt}\to j\omega`, 'Phasor rule'], [T`P=V_{rms}I_{rms}\cos\phi`, 'Average power']],
  x: ['Add 3 V at 0° to 4 V at 90°, both at 50 Hz.', T`As phasors: $3+j4=5\angle53.1°$. The sum is a 5 V sine, 53.1° ahead of the first. Adding peaks (7 V) would be wrong.`],
  m: 'Adding AC voltages as plain numbers. In a series RL circuit the meter can read 3 V on the resistor and 4 V on the inductor while the supply reads 5 V, not 7 V.',
  deep: T`RMS is $\sqrt{\frac1T\int v^2dt}$, so $1/\sqrt2$ applies only to sines. A square wave has RMS equal to its peak, and a triangle $V_p/\sqrt3$. Cheap meters measure the average and multiply by 1.11, which is right for sines only. Use a "true RMS" meter for anything fed by a switching supply or a dimmer.`,
  d: [
    () => { const v = pick([110, 120, 230, 400]); return { q: `What is the peak of a ${v} V RMS sine?`, a: v * Math.SQRT2, u: 'V', s: T`$${v}\sqrt2=${EE.fix(v * Math.SQRT2, 4)}$ V` }; },
    () => { const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]]); return { q: `A series RL circuit shows ${a} V RMS on the resistor and ${b} V RMS on the inductor. What is the supply voltage?`, a: c, u: 'V', s: T`They are 90° apart: $\sqrt{${a}^2+${b}^2}=${c}$ V` }; },
    () => { const f = pick([50, 60, 400, 1000]); return { q: `What is the period of a ${f} Hz wave?`, a: 1000 / f, u: 'ms', s: T`$T=1/f=${EE.fix(1000 / f)}$ ms` }; }]
});

lesson({
  id: 'ac-power', t: 'Impedance and AC power', g: 'Impedance is resistance with a phase angle. The angle decides how much of the current does useful work.',
  sim(ui) {
    const P = ui.slider('P', 'Motor real power', { min: 1, max: 20, v: 8, step: 0.5, u: 'kW', fmt: v => v + ' kW' }), F = ui.slider('F', 'Motor power factor', { min: 0.4, max: 1, v: 0.7, step: 0.01, fmt: v => v.toFixed(2) + (v < 1 ? ' lagging' : '') }), Q = ui.slider('Q', 'Capacitor bank', { min: 0, max: 20, v: 0, step: 0.1, fmt: v => EE.fix(v) + ' kvar' });
    const V = 230, q0 = () => P() * Math.tan(Math.acos(F())), q = () => q0() - Q(), S = () => Math.hypot(P(), q()), pf = () => P() / S(), I = () => S() * 1000 / V;
    const cv = ui.canvas({ ratio: 0.4, max: 290, aria: 'Power triangle' }), ch = ui.chart({ title: 'Power at each instant over one 50 Hz cycle', x: [0, 0.02], ux: 's', uy: 'W' });
    ui.button('Correct to 0.95', () => Q.set(Math.max(0, +(q0() - P() * Math.tan(Math.acos(0.95))).toFixed(1))), 'main');
    ui.read('Supply current', () => eng(I(), 'A'), 'I'); ui.read('Power factor', () => pf().toFixed(3) + (Math.abs(q()) < 0.05 ? '' : q() > 0 ? ' lagging' : ' leading')); ui.read('Apparent power', () => EE.fix(S()) + ' kVA'); ui.read('Cable loss against pf = 1', () => '×' + EE.fix((1 / pf()) ** 2));
    ui.draw(() => {
      const c = cv.clear(), { w, h } = cv, m = Math.max(P(), 1), k = Math.min((w - 210) / m, (h - 66) / Math.max(q0() + Math.max(0, -q()), 0.5)), x0 = 24, y0 = h - 34 - Math.max(0, -q()) * k, x1 = x0 + P() * k;
      c.fillStyle = alpha(C.P, 0.14); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(x1, y0 - q() * k); c.fill();
      if (Q() > 0) { c.setLineDash([4, 5]); c.strokeStyle = C.muted; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0 - q0() * k); c.stroke(); c.setLineDash([]); }
      cv.arrow(x0, y0, x1, y0, C.P, 4); cv.arrow(x0, y0, x1, y0 - q() * k, C.ink, 4); cv.arrow(x1, y0, x1, y0 - q0() * k, C.T, 4); if (Q() > 0) cv.arrow(x1 + 16, y0 - q0() * k, x1 + 16, y0 - q() * k, C.I, 4);
      cv.text(`P = ${EE.fix(P())} kW, does the work`, x0 + 4, y0 + (q() < 0 ? -14 : 20), {}); cv.text(`Motor Q ${EE.fix(q0())} kvar`, x1 + 30, y0 - q0() * k * 0.5 + 10, {}); if (Q() > 0) cv.text(`Capacitors −${EE.fix(Q())} kvar`, x1 + 30, y0 - q0() * k * 0.5 - 12, {});
      cv.text(`S = ${EE.fix(S())} kVA`, Math.max(98, x0 + (x1 - x0) * 0.42), y0 - q() * k * 0.42 - 20, { a: 'right', w: 600, halo: 1 });
      const a = Math.atan2(q(), P()), s2 = S() * 1000, p = t => s2 * (Math.cos(a) - Math.cos(4 * Math.PI * 50 * t - a)), mx = s2 * (Math.cos(a) + 1), mn = s2 * (Math.cos(a) - 1);
      ch.draw({ y: [Math.min(mn * 1.15, -mx * 0.08), mx * 1.08], series: [{ c: 'P', f: p }], hl: [{ y: P() * 1000, n: 'average', c: 'ink' }] });
    });
  },
  tr: ['Look below zero on the power curve. In those moments the motor is handing energy back to the supply.', 'Press Correct to 0.95. The supply current drops while the motor does exactly the same work.', 'Add too many capacitors. The power factor goes leading and the current climbs again.'],
  b: T`**Impedance** extends Ohm's law to AC: $\mathbf V=\mathbf I\,\mathbf Z$. It is a complex number whose real part is resistance and whose imaginary part is **reactance**.

- Resistor: $Z=R$.
- Inductor: $Z=j\omega L$. It blocks high frequencies.
- Capacitor: $Z=1/(j\omega C)$. It blocks low frequencies.

Impedances combine in series and parallel just as resistors do, with complex arithmetic. Everything from part 1, including Thévenin and nodal analysis, still works.

## Three kinds of power

With voltage and current out of step, some energy flows in and straight back out every half cycle.

- **Real power** $P$ (watts) does work.
- **Reactive power** $Q$ (var) sloshes to and fro and does none.
- **Apparent power** $S$ (volt-amperes) is $V_{rms}I_{rms}$, what the cables and transformer must carry.

They form a right triangle, and **power factor** is $P/S=\cos\phi$.

## Why factories fit capacitors

A lagging motor draws extra current that heats cables and does nothing else. A capacitor beside the motor supplies the reactive part locally, so it no longer travels through the network. Large users are billed for poor power factor for this reason.`,
  f: [[T`Z_L=j\omega L,\quad Z_C=\dfrac1{j\omega C}`, 'Reactances'], [T`|Z|=\sqrt{R^2+X^2},\ \phi=\tan^{-1}\tfrac XR`, 'Size and angle'], [T`S^2=P^2+Q^2`, 'Power triangle'], [T`Q_C=P(\tan\phi_1-\tan\phi_2)`, 'Correction needed'], [T`C=\dfrac{Q_C}{\omega V^2}`, 'Capacitor for that Q']],
  x: ['A 230 V, 50 Hz motor takes 8 kW at 0.7 lagging. What capacitor brings it to 0.95?', T`$Q_C=8(\tan45.6°-\tan18.2°)=8(1.020-0.329)=5.53$ kvar. $C=5530/(2\pi50\times230^2)=333\ \mu$F. Current drops from 49.7 A to 36.6 A.`],
  m: 'Adding impedance sizes. 30 Ω of resistance and 40 Ω of reactance in series make 50 Ω, not 70 Ω.',
  deep: T`Complex power ties it together: $\mathbf S=\mathbf V\mathbf I^*=P+jQ$. The conjugate makes lagging current give positive $Q$. Power factor also drops when current is not sinusoidal. A rectifier can be perfectly in phase and still have a power factor of 0.6, because its harmonics carry no real power. Capacitors cannot fix that, and may resonate with the harmonics, so supplies above about 75 W use active correction.`,
  d: [
    () => { const L = pick([10, 20, 50, 100]), f = pick([50, 60, 1000]), x = 2 * Math.PI * f * L / 1000; return { q: `What is the reactance of ${L} mH at ${f} Hz?`, a: x, u: 'Ω', s: T`$2\pi fL=${EE.fix(x)}\ \Omega$` }; },
    () => { const c = pick([1, 2.2, 10, 47]), f = pick([50, 60, 1000]), x = 1 / (2 * Math.PI * f * c * 1e-6); return { q: `What is the size of the reactance of ${c} µF at ${f} Hz?`, a: x, u: 'Ω', s: T`$\dfrac1{2\pi fC}=${EE.fix(x)}\ \Omega$` }; },
    () => { const P = pick([2, 3, 5, 10]), pf = pick([0.6, 0.7, 0.8, 0.9]), I = P * 1000 / 230 / pf; return { q: `A ${P} kW single-phase load on 230 V has power factor ${pf}. What current does it draw?`, a: I, u: 'A', s: T`$I=\dfrac{P}{V\cos\phi}=\dfrac{${P * 1000}}{230\times${pf}}=${EE.fix(I)}$ A` }; }]
});

lesson({
  id: 'filters', t: 'Filters, Bode plots and resonance', g: 'Impedance changes with frequency, so a few parts can keep one band of frequencies and reject the rest.',
  sim(ui) {
    const K = ui.choice('K', 'Filter', [['lp', 'Low-pass'], ['hp', 'High-pass'], ['bp', 'Band-pass'], ['bs', 'Notch']]), R = ui.slider('R', 'R', { min: 10, max: 10000, v: 1000, log: 1, u: 'Ω' }), c = ui.slider('C', 'C', { min: 1e-9, max: 1e-6, v: 1e-7, log: 1, u: 'F' }), L = ui.slider('L', 'L (band-pass and notch)', { min: 1e-3, max: 1, v: 0.1, log: 1, u: 'H' }), F = ui.slider('F', 'Test frequency', { min: 10, max: 1e6, v: 3000, log: 1, u: 'Hz' });
    const rlc = () => K() === 'bp' || K() === 'bs', f0 = () => rlc() ? 1 / (2 * Math.PI * Math.sqrt(L() * c())) : 1 / (2 * Math.PI * R() * c());
    const H = f => { const w = 2 * Math.PI * f; if (!rlc()) { const x = w * R() * c(), d = 1 + x * x; return K() === 'lp' ? [1 / d, -x / d] : [x * x / d, x / d]; } const X = w * L() - 1 / (w * c()), d = R() ** 2 + X * X; return K() === 'bp' ? [R() ** 2 / d, -R() * X / d] : [X * X / d, R() * X / d]; };
    const db = f => 20 * Math.log10(Math.max(1e-9, Math.hypot(...H(f)))), ph = f => Math.atan2(H(f)[1], H(f)[0]) * 180 / Math.PI;
    const m = ui.chart({ title: 'Gain', x: [10, 1e6], logx: 1, ux: 'Hz', uy: 'dB', y: [-60, 6], min: 170 }), p = ui.chart({ title: 'Phase shift', x: [10, 1e6], logx: 1, ux: 'Hz', uy: '°', y: [-100, 100], min: 130, ratio: 0.22 }), t = ui.chart({ title: 'The test sine, before and after', x: [0, 1], y: [-1.15, 1.15], ux: 's', uy: 'V', min: 130, ratio: 0.22 });
    ui.read('Cut-off or centre', () => eng(f0(), 'Hz')); ui.read('Gain at the test frequency', () => EE.fix(db(F())) + ' dB'); ui.read('Output for 1 V in', () => eng(Math.hypot(...H(F())), 'V'), 'V'); ui.read('Quality factor Q', () => rlc() ? EE.fix(Math.sqrt(L() / c()) / R()) : 'n/a'); ui.read('Bandwidth', () => rlc() ? eng(R() / L() / 2 / Math.PI, 'Hz') : 'n/a');
    ui.draw(() => { const g = F(), a = Math.hypot(...H(g)), b = ph(g) * Math.PI / 180; m.draw({ series: [{ c: 'V', f: db }], vl: [{ x: f0(), n: eng(f0(), 'Hz') }], pts: [{ x: g, y: Math.max(-60, db(g)), c: 'I' }] }); p.draw({ series: [{ c: 'P', f: ph }], pts: [{ x: g, y: ph(g), c: 'I' }] }); t.draw({ x: [0, 3 / g], series: [{ n: 'In', c: 'T', dash: 1, f: x => Math.sin(2 * Math.PI * g * x) }, { n: 'Out', c: 'V', f: x => a * Math.sin(2 * Math.PI * g * x + b) }] }); });
  },
  tr: ['Put the test frequency on the low-pass cut-off. Gain is −3 dB, output is 0.707 V, and phase is −45°.', 'Move ten times above the cut-off. Gain falls to −20 dB, one tenth of the voltage.', 'Choose Band-pass and lower R. The peak narrows as Q climbs. That is how a radio picks one station.'],
  b: T`An RC circuit is a voltage divider whose bottom half depends on frequency. At low frequencies the capacitor is an open circuit and the signal passes. At high frequencies it is a short and the signal is lost. That is a **low-pass filter**. Swap the parts and it becomes a high-pass.

The crossover, where resistance equals reactance, is the **cut-off frequency** $f_c=\dfrac1{2\pi RC}$.

## Decibels and Bode plots

Gain is plotted in decibels, $20\log_{10}(V_{out}/V_{in})$, against frequency on a log scale. Worth memorising: −3 dB is 0.707 (half the power), −6 dB is a half, −20 dB is a tenth.

On these axes a first-order filter is two straight lines: flat up to $f_c$, then falling 20 dB for every tenfold rise in frequency. Cascaded stages simply add, so you can sketch a complicated response by hand.

## Resonance

With L and C together, their reactances cancel at $f_0=\dfrac1{2\pi\sqrt{LC}}$ and the circuit looks purely resistive. **Q** measures how sharp the peak is: bandwidth equals $f_0/Q$.

At resonance the voltage across the inductor or capacitor is $Q$ times the input. With Q = 50, a 10 V source puts 500 V on the capacitor.`,
  f: [[T`f_c=\dfrac1{2\pi RC}`, 'RC cut-off'], [T`H_{LP}=\dfrac1{1+jf/f_c}`, 'First-order low-pass'], [T`\text{dB}=20\log_{10}\dfrac{V_{out}}{V_{in}}`, 'Voltage gain'], [T`f_0=\dfrac1{2\pi\sqrt{LC}},\ \ BW=\dfrac{f_0}Q`, 'Resonance']],
  x: ['A 20 kHz PWM output must become a smooth 0 to 5 V level that settles in under 10 ms. Choose an RC filter.', T`Settling to 1% takes $5RC$, so $RC<2$ ms. With $RC=1$ ms, $f_c=159$ Hz and the 20 kHz ripple is cut by about $20000/159=126$ times, leaving roughly 25 mV.`],
  m: 'Thinking the cut-off is a wall. At the cut-off frequency 71% of the voltage still gets through, and a first-order filter needs ten times the frequency just to reach 10%.',
  deep: T`Sharper filters use more poles. **Butterworth** is the flattest in the pass band, **Chebyshev** trades ripple for a steeper edge, and **Bessel** keeps the delay constant so pulses keep their shape. Each order adds 20 dB per decade. Phase matters as much as gain when a filter sits inside a feedback loop: each pole contributes up to 90° of lag, which is how stable amplifiers turn into oscillators.`,
  d: [
    () => { const R = pick([1, 2.2, 4.7, 10]), k = pick([1, 10, 47, 100]), f = 1 / (2 * Math.PI * R * 1e3 * k * 1e-9); return { q: `What is the cut-off frequency of ${R} kΩ with ${k} nF?`, a: f / 1000, u: 'kHz', s: T`$\dfrac1{2\pi RC}=${EE.fix(f / 1000)}$ kHz` }; },
    () => { const g = pick([2, 5, 10, 20, 100, 0.1, 0.5]); return { q: `Express a voltage gain of ${g} in decibels.`, a: 20 * Math.log10(g), u: 'dB', s: T`$20\log_{10}(${g})=${EE.fix(20 * Math.log10(g))}$ dB` }; },
    () => { const f = pick([100, 455, 1000]), Q = pick([10, 20, 50, 100]); return { q: `A resonant circuit is centred on ${f} kHz with Q = ${Q}. What is its bandwidth?`, a: f / Q, u: 'kHz', s: T`$f_0/Q=${f}/${Q}=${EE.fix(f / Q)}$ kHz` }; },
    () => { const r = pick([2, 3, 5, 10]), g = 1 / Math.sqrt(1 + r * r); return { q: `A 1 V sine at ${r} times the cut-off enters a first-order low-pass. What comes out?`, a: g, u: 'V', s: T`$\dfrac1{\sqrt{1+${r}^2}}=${EE.fix(g)}$ V` }; }]
});
})();
