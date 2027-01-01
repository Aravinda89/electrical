// Checks the circuit solver against textbook closed-form answers.  Run: npm test
const test = require('node:test'), assert = require('node:assert');
const { Circuit, parse, serialise, num } = require('../js/circuit.js');
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(b)), `got ${a}, want ${b}`);

test('Ohm and divider', () => {
  const c = new Circuit(`V 0 4 0 0 10 id=V
    R 0 0 4 0 1k id=R1
    R 4 0 4 4 3k id=R2
    W 4 4 0 4
    G 0 4`).run(1e-3, 1e-4);
  near(c.vAt(4, 0), 7.5); near(c.el('R1').i, 2.5e-3); near(c.el('V').i, 2.5e-3);
  c.wireCurrents(); near(Math.abs(c.segs[0].i), 2.5e-3);
});
test('a part landing on the middle of a wire connects, and wire currents add up', () => {
  const c = new Circuit(`V 0 4 0 0 6
    W 0 0 8 0
    R 4 0 4 4 2k id=A
    R 8 0 8 4 3k id=B
    W 0 4 8 4`).run(1e-3, 1e-4);
  near(c.el('A').i, 3e-3); near(c.el('B').i, 2e-3); c.wireCurrents();
  near(Math.abs(c.segs.find(s => s.p[0] === 0 && s.p[1] === 0).i), 5e-3);
});
test('two-source Kirchhoff network', () => {
  const c = new Circuit(`V 0 4 0 0 12
    R 0 0 4 0 100
    R 4 0 4 4 200
    R 4 0 8 0 50
    V 8 4 8 0 6
    W 0 4 8 4`).run(1e-3, 1e-4);
  near(c.vAt(4, 0), (12 / 100 + 6 / 50) / (1 / 100 + 1 / 50 + 1 / 200));
});
test('RC charge follows 1 - exp(-t/RC)', () => {
  const c = new Circuit(`V 0 4 0 0 5
    R 0 0 4 0 10k
    C 4 0 4 4 1u
    W 0 4 4 4`);
  c.run(0.01, 1e-5); near(c.vAt(4, 0), 5 * (1 - Math.exp(-1)), 0.002);
  c.run(0.02, 1e-5); near(c.vAt(4, 0), 5 * (1 - Math.exp(-3)), 0.002);
});
test('underdamped RLC overshoot', () => {
  const R = 20, L = 1e-2, C = 1e-6, z = R / 2 * Math.sqrt(C / L);
  const c = new Circuit(`V 0 4 0 0 1
    R 0 0 2 0 ${R}
    L 2 0 6 0 ${L}
    C 6 0 6 4 ${C}
    W 0 4 6 4`);
  let m = 0; for (let i = 0; i < 4000; i++) { c.sim.step(5e-7); m = Math.max(m, c.vAt(6, 0)); }
  near(m, 1 + Math.exp(-Math.PI * z / Math.sqrt(1 - z * z)), 0.005);
});
test('LC ringing is not damped by the integrator', () => {
  const c = new Circuit(`C 0 4 0 0 1u ic=-1 id=C
    L 0 0 4 0 10m
    W 4 0 4 4
    W 4 4 0 4`);
  const T = 2 * Math.PI * Math.sqrt(1e-8); let m = 0;
  for (let i = 0; i < 6000; i++) { c.sim.step(T / 300); if (i > 5700) m = Math.max(m, Math.abs(c.el('C').vd)); }
  assert.ok(m > 0.97 && m < 1.02, 'amplitude after 20 cycles ' + m);
});
test('RC low-pass is 3 dB down at 1/(2 pi RC)', () => {
  const f = 1 / (2 * Math.PI * 1e3 * 1e-6);
  const c = new Circuit(`V 0 4 0 0 1 w=sin f=${f}
    R 0 0 4 0 1k
    C 4 0 4 4 1u
    W 0 4 4 4`); c.run(10 / f, 1 / f / 400);
  let m = 0; for (let i = 0; i < 400; i++) { c.sim.step(1 / f / 400); m = Math.max(m, c.vAt(4, 0)); } near(m, Math.SQRT1_2, 0.005);
});
test('diode drop and Zener clamp', () => {
  const d = new Circuit(`V 0 4 0 0 5
    R 0 0 4 0 430
    D 4 0 4 4 id=D
    W 0 4 4 4`).run(1e-3, 1e-4), D = d.el('D');
  assert.ok(D.vd > 0.6 && D.vd < 0.75, 'Vd ' + D.vd); near(D.i, (5 - D.vd) / 430, 0.001);
  const z = new Circuit(`V 0 4 0 0 12
    R 0 0 4 0 680
    Z 4 4 4 0 5.1
    W 0 4 4 4`).run(1e-3, 1e-4); near(z.vAt(4, 0), 5.1, 0.03);
});
test('BJT bias point and current gain', () => {
  const c = new Circuit(`V 0 10 0 0 12
    W 0 0 10 0
    R 4 0 4 5 47k
    R 4 5 4 10 10k
    NPN 6 5 id=Q
    W 4 5 6 5
    R 8 0 8 3 4.7k
    R 8 7 8 10 1k
    W 0 10 8 10`).run(1e-3, 1e-5), q = c.el('Q'), rth = 47e3 * 10e3 / 57e3, re = 101e3;
  near(c.vAt(6, 5), (12 * 10 / 57 * re + 0.66 * rth) / (re + rth), 0.02); near(q.ti[1] / q.ti[0], 100, 0.01); assert.equal(c.sim.fail, 0);
});
test('MOSFET saturates at k/2 (Vgs-Vt)^2', () => {
  const c = new Circuit(`V 0 8 0 4 4
    NMOS 0 4 v=2 k=0.01 id=M
    V 4 8 4 0 10
    W 4 0 2 0
    W 2 0 2 2
    W 2 6 2 8
    W 0 8 4 8`).run(1e-3, 1e-4); near(c.el('M').i, 0.005 * 4 * 1.1, 0.01);
});
test('op-amp: inverting gain, then clipping at the supply', () => {
  const mk = v => new Circuit(`V 0 6 0 1 ${v}
    R 0 1 4 1 1k
    OA 4 2 v=12
    W 4 3 4 6
    R 4 -1 8 -1 10k
    W 4 1 4 -1
    W 8 -1 8 2
    R 8 2 8 6 10k
    W 0 6 8 6
    G 0 6`).run(2e-3, 1e-6);
  near(mk(0.5).vAt(8, 2), -5, 0.005); near(mk(3).vAt(8, 2), -12, 0.01);
});
test('relaxation oscillator period is 2RC ln((1+b)/(1-b))', () => {
  const c = new Circuit(`OA 4 4 v=12
    C 4 3 4 0 10n ic=0.1
    W 4 0 1 0
    G 1 0
    W 4 3 4 2
    R 4 2 8 2 10k
    W 8 2 8 6
    R 4 6 8 6 10k
    W 4 5 4 6
    R 4 6 4 9 10k
    G 4 9`);
  const ups = []; let p = 0;
  for (let i = 0; i < 20000; i++) { c.sim.step(1e-7); const v = c.vAt(8, 4); if (p < 0 && v >= 0) ups.push(c.sim.t); p = v; }
  near(ups[3] - ups[2], 2 * 1e-4 * Math.log(3), 0.05);
});
test('coarse steps still converge when positive feedback snaps the output over', () => {
  for (const [C, h] of [['10n', 1e-6], ['100n', 2.2e-6], ['1u', 2e-5]]) {
    const c = new Circuit(`OA 4 4 v=12
      C 4 3 4 0 ${C} ic=0.1
      G 4 0
      W 4 3 4 2
      R 4 2 8 2 10k
      W 8 2 8 6
      R 4 6 8 6 10k
      W 4 5 4 6
      R 4 6 4 9 10k
      G 4 9`), T = 2e4 * num(C) * Math.log(3), ups = []; let p = 0, big = 0;
    while (c.sim.t < 6 * T) { c.sim.step(h); const v = c.vAt(8, 4); big = Math.max(big, Math.abs(v)); if (p < 0 && v >= 0) ups.push(c.sim.t); p = v; }
    assert.ok(big <= 12.1, 'output reached ' + big); assert.equal(c.sim.fail, 0); near(ups[3] - ups[2], T, 0.04);
  }
});
test('buck converter settles near D x Vin', () => {
  const c = new Circuit(`V 0 6 0 0 12
    PS 0 0 4 0 f=100k duty=0.4
    D 4 6 4 0
    L 4 0 8 0 47u
    C 8 0 8 6 47u
    W 8 0 10 0
    R 10 0 10 6 5
    W 0 6 10 6`); c.run(4e-3, 1e-7);
  let a = 0; for (let i = 0; i < 1000; i++) { c.sim.step(1e-7); a += c.vAt(8, 0) / 1000; }
  near(a, 0.4 * 12 - 0.6 * 0.85, 0.04); assert.equal(c.sim.fail, 0);
});
test('values and circuits survive a round trip as text', () => {
  near(num('4.7k'), 4700); near(num('10u'), 1e-5); near(num('1meg'), 1e6); near(num('2.2m'), 2.2e-3); assert.ok(Number.isNaN(num('abc')));
  const t = 'R 0 0 4 0 4.7k id=R1\nSW 4 0 8 0 on=1\nOA 2 2 v=9 fl=1'; const a = serialise(parse(t)); assert.equal(serialise(parse(a)), a);
  assert.throws(() => parse('constructor 0 0')); assert.throws(() => parse('R 0 0 x 0'));
});
