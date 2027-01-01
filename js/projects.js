/* Design projects for the circuit lab. Each is checked by running the learner's circuit and
   measuring it. No DOM: also runs in Node, where the tests prove every sample solution passes. */
(function (root) {
'use strict';
const { Circuit, parse } = typeof module !== 'undefined' ? require('./circuit.js') : root.EE;
const r = (v, d = 3) => String(+v.toPrecision(d));

// Runs the circuit, then reports what the OUT probe, the sources and the LOAD did.
function measure(src, [settle, span, h]) {
  const c = new Circuit(typeof src === 'string' ? parse(src) : src), m = { c, err: '' };
  if (!c.live.length) { m.err = 'The circuit is empty.'; return m; }
  for (let i = Math.round(settle / h); i > 0; i--) c.sim.step(h);
  const n = Math.round(span / h), out = c.el('OUT'), V = c.live.filter(e => e.t === 'V'), L = c.el('LOAD'), v = new Float64Array(n); let pin = 0, pl = 0;
  const is = [Infinity, -Infinity], vs = [Infinity, -Infinity], led = c.live.find(e => e.t === 'LED'); let il = 0;
  for (let i = 0; i < n; i++) {
    c.sim.step(h); v[i] = out ? c.sim.v(out.n[0]) : NaN; for (const e of V) pin -= e.vd * e.i / n; if (L) pl += L.vd * L.i / n; if (led) il += led.i / n;
    if (V[0]) { is[0] = Math.min(is[0], V[0].i); is[1] = Math.max(is[1], V[0].i); vs[0] = Math.min(vs[0], V[0].vd); vs[1] = Math.max(vs[1], V[0].vd); }
  }
  let s = 0, a = Infinity, b = -Infinity; for (const x of v) { s += x; if (x < a) a = x; if (x > b) b = x; }
  Object.assign(m, { mean: s / n, min: a, max: b, pp: b - a, pin, pl, load: L, out, led, il, rin: (vs[1] - vs[0]) / Math.max(1e-15, is[1] - is[0]), fail: c.sim.fail });
  const mid = (a + b) / 2, gap = (b - a) * 0.1, ups = []; let low = false; // rising crossings with hysteresis
  for (let i = 1; i < n; i++) { if (v[i] < mid - gap) low = true; if (low && v[i] > mid + gap) { ups.push(i); low = false; } }
  m.freq = ups.length > 2 && b - a > 0.05 ? (ups.length - 1) / ((ups[ups.length - 1] - ups[0]) * h) : 0;
  if (!out && !led) m.err = 'Keep the probe named OUT on your output.';
  return m;
}
const row = (n, want, got, ok) => ({ n, want, got, ok: !!ok });
const loaded = (m, ohm) => row('Load still connected', `LOAD = ${ohm} Ω`, m.load ? r(m.load.v, 4) + ' Ω' : 'missing', m.load && Math.abs(m.load.v - ohm) < 1e-6 * ohm);

const projects = [
  { id: 'led', t: 'Light an LED safely', after: 'After part 1', brief: 'Run the LED from a 9 V battery at 10 to 15 mA. Too little is dim, too much shortens its life.', run: [1e-3, 1e-3, 1e-5],
    src: `V 0 6 0 0 9 id=Battery ls=-1
LED 8 2 8 6 id=D1
W 0 6 8 6`, add: `W 0 0 2 0
R 2 0 8 0 560 id=R1
W 8 0 8 2`,
    test: m => [row('LED current', '10 to 15 mA', m.led ? r(m.il * 1000) + ' mA' : 'no LED', m.led && m.il >= 0.01 && m.il <= 0.015)] },
  { id: 'reference', t: 'A 3.3 V reference that holds under load', after: 'After part 1', brief: 'From 12 V, make 3.3 V within 2% at OUT while a 10 kΩ load is connected. Draw less than 5 mA from the supply.', run: [1e-3, 1e-3, 1e-5],
    src: `V 0 8 0 0 12 id=Supply ls=-1
R 12 4 12 8 10k id=LOAD
P 12 4 id=OUT
W 0 8 12 8
G 0 8`, add: `W 0 0 6 0
R 6 0 6 4 2.4k id=R1
R 6 4 6 8 1k id=R2
W 6 4 12 4`,
    test: m => [loaded(m, 10000), row('Output', '3.23 to 3.37 V', r(m.mean, 4) + ' V', Math.abs(m.mean - 3.3) <= 0.066), row('Supply current', 'under 5 mA', r(m.pin / 12 * 1000) + ' mA', m.pin / 12 < 0.005)] },
  { id: 'pwm', t: 'Turn PWM into a steady voltage', after: 'After part 2', brief: 'A 10 kHz, 0 to 5 V square wave must become 2.5 V within 2%, with ripple under 50 mV, settled 20 ms after power-up. Smoother means slower, so find the balance.', run: [0.02, 0.002, 5e-7],
    src: `V 0 6 0 0 5 w=pul f=10k duty=0.5 id=PWM ls=-1
P 10 0 id=OUT
W 0 6 10 6
G 0 6`, add: `R 0 0 6 0 1k id=R1
W 6 0 10 0
C 8 0 8 6 3.3u id=C1`,
    test: m => [row('Average', '2.45 to 2.55 V', r(m.mean, 4) + ' V', Math.abs(m.mean - 2.5) <= 0.05), row('Ripple', 'under 50 mV', r(m.pp * 1000) + ' mV', m.pp < 0.05)] },
  { id: 'preamp', t: 'A sensor amplifier', after: 'After part 4', brief: 'The sensor gives a 1 kHz sine of 50 mV peak. Amplify it 20 times, within 5%, into a 10 kΩ load. The sensor must see at least 10 kΩ.', run: [0.01, 0.005, 1e-6],
    src: `V 0 10 0 3 0.05 w=sin f=1k id=Sensor ls=-1
R 15 4 15 10 10k id=LOAD
P 15 4 id=OUT
W 0 10 15 10
G 0 10`, add: `W 0 3 5 3
OA 5 4 v=12 fl=1 id=U1
W 5 5 5 7
R 5 7 9 7 19k id=Rf ls=-1
W 9 7 9 4
W 9 4 15 4
R 5 7 5 10 1k id=Rg`,
    test: m => [loaded(m, 10000), row('Output swing', '1.90 to 2.10 V p-p', r(m.pp) + ' V p-p', m.pp >= 1.9 && m.pp <= 2.1), row('Seen by the sensor', '10 kΩ or more', m.rin > 1e7 ? 'over 10 MΩ' : r(m.rin / 1000) + ' kΩ', m.rin >= 9990)] },
  { id: 'oscillator', t: 'A 1 kHz clock', after: 'After part 4', brief: 'Make OUT swing at least 10 V peak to peak at 1 kHz, within 5%, with no signal source at all.', run: [0.01, 0.01, 1e-6],
    src: `P 14 4 id=OUT
R 14 4 14 12 10k id=LOAD
G 14 12`, add: `OA 5 4 v=12 id=U1
W 5 3 5 0
W 5 0 2 0
C 2 0 2 5 10n ic=0.1 id=C1
G 2 5
R 5 0 9 0 45.5k id=R1
W 9 0 9 8
W 9 4 14 4
W 5 5 5 8
R 5 8 9 8 10k id=R2 ls=-1
R 5 8 5 12 10k id=R3
G 5 12`,
    test: m => [loaded(m, 10000), row('Frequency', '950 to 1050 Hz', m.freq ? r(m.freq, 4) + ' Hz' : 'not oscillating', Math.abs(m.freq - 1000) <= 50), row('Swing', '10 V p-p or more', r(m.pp) + ' V p-p', m.pp >= 10), row('No signal source', 'none', m.c.live.some(e => (e.t === 'V' || e.t === 'I') && e.w !== 'dc') ? 'found one' : 'none', !m.c.live.some(e => (e.t === 'V' || e.t === 'I') && e.w !== 'dc'))] },
  { id: 'supply', t: 'A 5 V supply from the mains transformer', after: 'After part 4', brief: 'The transformer gives 17 V peak at 50 Hz. Deliver 4.8 to 5.3 V to a 100 Ω load with ripple under 150 mV. Rectify, smooth, then regulate.', run: [0.2, 0.04, 2e-5],
    src: `V 9 4 3 4 17 w=sin f=50 id=Transformer
R 24 0 24 8 100 id=LOAD
P 24 0 id=OUT
G 24 8`, add: `D 3 8 3 4
D 3 4 3 0
D 9 8 9 4
D 9 4 9 0
W 3 0 13 0
W 3 8 24 8
C 13 0 13 8 2200u id=C1
R 13 0 18 0 120 id=R1
Z 18 8 18 0 5.1 id=Z1
W 18 0 24 0`,
    test: m => [loaded(m, 100), row('Output', '4.8 to 5.3 V', r(m.mean) + ' V', m.mean >= 4.8 && m.mean <= 5.3), row('Ripple', 'under 150 mV', r(m.pp * 1000) + ' mV', m.pp < 0.15)] },
  { id: 'buck', t: 'An efficient 12 V to 5 V converter', after: 'After part 8', brief: 'Deliver 5 V within 3% at 1 A with ripple under 50 mV, and waste less than 15% of the energy. A resistor or Zener will not do it.', run: [0.008, 0.0005, 1e-7],
    src: `V 0 6 0 0 12 id=Supply ls=-1
R 18 0 18 6 5 id=LOAD
P 18 0 id=OUT
W 0 6 18 6
G 0 6`, add: `PS 0 0 5 0 f=100k duty=0.45 id=Q1
D 5 6 5 0 id=D1
L 5 0 11 0 47u id=L1
W 11 0 18 0
C 13 0 13 6 100u id=C1`,
    test: m => [loaded(m, 5), row('Output', '4.85 to 5.15 V', r(m.mean) + ' V', Math.abs(m.mean - 5) <= 0.15), row('Ripple', 'under 50 mV', r(m.pp * 1000) + ' mV', m.pp < 0.05), row('Efficiency', '85% or more', r(100 * m.pl / m.pin) + '%', m.pl / m.pin >= 0.85)] }
];
const examples = [
  ['RC low-pass', `V 0 6 0 0 5 w=sqr f=100 id=Vin ls=-1
R 0 0 6 0 10k id=R1
C 6 0 6 6 100n id=C1
W 6 0 9 0
P 9 0 id=Vout
P 0 0 id=Vin
W 0 6 6 6
G 0 6`, 0.03],
  ['CMOS inverter', `V 0 10 0 0 5 id=Vdd ls=-1
W 0 0 10 0
PMOS 8 3 v=1 k=0.01 id=M1
NMOS 8 7 v=1 k=0.01 id=M2
W 10 0 10 1
W 8 3 8 7
W 10 9 10 10
W 4 5 8 5
V 4 10 4 5 5 w=pul f=1k id=In
P 6 5 id=IN
W 10 5 15 5
P 13 5 id=OUT
C 15 5 15 10 1n id=CL
W 0 10 15 10
G 0 10`, 0.003],
  ['Common-emitter amplifier', `V 0 12 0 0 12 id=Vcc ls=-1
W 0 0 12 0
V 3 12 3 5 8m w=sin f=1000 id=Vin
C 3 5 7 5 1u id=Cin
R 7 0 7 5 47k id=R1
R 7 5 7 12 10k id=R2
W 7 5 10 5
NPN 10 5 id=Q1
R 12 0 12 3 4.7k id=Rc
R 12 7 12 12 1k id=Re
C 16 7 16 12 47u id=Ce
W 12 7 16 7
W 12 3 17 3
P 17 3 id=Collector
W 0 12 16 12
G 0 12`, 0.005],
  ['Boost converter, 5 V to 12 V', `V 0 6 0 0 5 id=Vin ls=-1
L 0 0 6 0 47u id=L1
PS 6 0 6 6 f=100k duty=0.6 id=Q1
D 6 0 11 0 id=D1
C 11 0 11 6 47u id=C1
W 11 0 15 0
R 15 0 15 6 100 id=Load
P 13 0 id=Vout
W 0 6 15 6
G 0 6`, 0.00005],
  ['Peak detector', `V 0 6 0 1 4 w=sin f=100 id=Vin ls=-1
OA 5 2 v=12 fl=1 id=U1
W 0 1 5 1
D 9 2 13 2 id=D1
C 13 2 13 6 1u id=C1
W 5 3 5 5
W 5 5 11 5
W 11 5 11 4
W 11 4 13 4
W 13 4 13 2
R 17 2 17 6 1meg id=R1
W 13 2 17 2
P 15 2 id=Peak
P 0 1 id=Vin
W 0 6 17 6
G 0 6`, 0.03]
];
const api = { projects, examples, measure };
if (typeof module !== 'undefined') module.exports = api; else root.EE = Object.assign(root.EE || {}, api);
})(typeof self !== 'undefined' ? self : this);
