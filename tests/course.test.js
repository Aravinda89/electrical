// Checks the lesson content: every practice question, every project solution, every model.  Run: npm test
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..'), { Circuit, parse } = require('../js/circuit.js'), { projects, examples, measure } = require('../js/projects.js');

// Load the browser files with just enough of a page for them to register.
const any = () => ({ matches: false, addEventListener() {} });
const box = { console, Math, Number, Object, Array, String, Float32Array, Float64Array, Int32Array, Map, Set, Error, performance, MutationObserver: class { observe() {} }, matchMedia: any, document: { documentElement: {}, createElement: () => ({ getContext: any }) }, sessionStorage: { getItem: () => null } };
box.window = box.self = box; vm.createContext(box);
for (const f of ['solver', 'circuit', 'ui', 'course', 'lessons/1-foundations', 'lessons/2-electronics', 'lessons/3-signals', 'lessons/4-power']) vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), box, { filename: f });
const EE = box.EE, { lessons, parts } = EE.course, near = (a, b, t = 0.01) => assert.ok(Math.abs(a - b) <= t * Math.abs(b), `got ${a}, want ${b}`);

test('every lesson is complete and ids are unique', () => {
  assert.equal(new Set(lessons.map(l => l.id)).size, lessons.length);
  for (const l of lessons) { for (const k of ['id', 't', 'g', 'b', 'm', 'deep']) assert.ok(l[k], `${l.id} lacks ${k}`); assert.ok(/^[a-z0-9-]+$/.test(l.id)); assert.ok(l.tr.length === 3 && l.f.length >= 3 && l.x.length === 2 && l.d.length >= 3, l.id); }
  assert.equal(parts.reduce((n, p) => n + p.ls.length, 0), lessons.length);
});
test('practice questions always have a usable answer and no broken text', () => {
  for (const l of lessons) l.d.forEach((d, j) => { for (let i = 0; i < 300; i++) {
    const q = d(), at = `${l.id} #${j}: ${q.q}`; assert.ok(!/undefined|NaN|\[object|Infinity/.test(q.q + q.s), at);
    assert.equal((q.q + q.s).split('$').length % 2, 1, 'unbalanced $ in ' + at);
    if (q.o) { assert.equal(q.o.filter(o => o.ok).length, 1, at); assert.equal(new Set(q.o.map(o => o.t)).size, q.o.length, 'duplicate option ' + at); } else assert.ok(Number.isFinite(q.a) && typeof q.u === 'string', at);
  } });
});
test('the number in each worked solution agrees with the answer that is marked', () => {
  let n = 0; for (const l of lessons) l.d.forEach((d, j) => { for (let i = 0; i < 60; i++) {
    const q = d(); if (q.o) continue; const nums = (q.s.replace(/(\d),(?=\d{3})/g, '$1').replace(/−/g, '-').match(/-?\d+(\.\d+)?(e-?\d+)?/g) || []).map(Number);
    assert.ok(nums.some(v => Math.abs(v - q.a) <= Math.max(0.011 * Math.abs(q.a), 1e-9) || Math.abs(Math.abs(v) - Math.abs(q.a)) <= 0.011 * Math.abs(q.a)), `${l.id} #${j}: ${q.q} -> ${q.a} not in "${q.s}"`); n++;
  } }); assert.ok(n > 3000);
});
test('maths markup has balanced braces', () => {
  for (const l of lessons) for (const s of [l.g, l.b, l.m, l.deep, ...l.tr, ...l.x, ...l.f.map(f => '$' + f[0] + '$')]) { assert.equal(s.split('$').length % 2, 1, l.id + ': ' + s.slice(0, 60)); assert.equal((s.match(/\{/g) || []).length, (s.match(/\}/g) || []).length, l.id + ': ' + s.slice(0, 60)); }
});
test('each project fails as given and passes with its sample solution', () => {
  for (const p of projects) {
    const a = measure(p.src, p.run); assert.ok(a.err || !p.test(a).every(r => r.ok), p.id + ' already passes');
    const m = measure(p.src + '\n' + p.add, p.run), rows = p.test(m); assert.equal(m.err, '', p.id); assert.ok(rows.every(r => r.ok), p.id + ' ' + JSON.stringify(rows)); assert.ok(m.fail < 5, p.id + ' solver failures ' + m.fail);
  }
});
test('lab examples run and do what their names say', () => {
  const run = (n, T, h) => { const c = new Circuit(examples.find(e => e[0].startsWith(n))[1]); c.run(T, h); assert.ok(c.sim.fail < 5, n); return c; };
  const b = run('Boost', 8e-3, 1e-7); assert.ok(b.probe('Vout') > 10.5 && b.probe('Vout') < 13.5, 'boost ' + b.probe('Vout'));
  const p = run('Peak', 0.05, 2e-6); near(p.probe('Peak'), 4, 0.05);
  const i = run('CMOS', 0.25e-3, 1e-7); assert.ok(i.probe('IN') > 4.9 && i.probe('OUT') < 0.1, 'low ' + i.probe('OUT')); i.run(0.5e-3, 1e-7); assert.ok(i.probe('IN') < 0.1 && i.probe('OUT') > 4.9, 'high ' + i.probe('OUT'));
  run('RC', 0.01, 1e-5); run('Common', 0.01, 1e-5);
});
test('every part draws, either way round, without bad coordinates', () => {
  vm.runInContext(fs.readFileSync(path.join(root, 'js', 'view.js'), 'utf8'), box); for (const k of ['ink', 'muted', 'line', 'panel', 'V', 'I', 'T', 'P', 'band', 'lamp']) EE.C[k] = k === 'ink' ? '#161512' : 'rgb(20, 90, 200)';
  const texts = [], check = (n, a) => { for (const v of a.flat()) if (typeof v === 'number') assert.ok(Number.isFinite(v), n); };
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : (...a) => { check(String(k), a); return { addColorStop() {}, width: 40 }; }, set: (o, k, v) => { assert.ok(typeof v !== 'string' || !/NaN|undefined/.test(v), k + ' ' + v); o[k] = v; return true; } });
  const cv = { w: 600, h: 400, ctx, clear: () => ctx, dot: (...a) => check('dot', a), text: (s, x, y) => { check('text', [x, y]); assert.ok(!/undefined|NaN/.test(s), s); texts.push(s); } };
  const draw = src => { const c = new Circuit(src), v = new EE.View(cv, { pn: 1 }); for (let i = 0; i < 3; i++) { c.run(1e-3, 1e-5); c.wireCurrents(); v.draw(c, 0.016); } for (const e of c.els) { v.hover = e; v.at = [50, 50]; v.draw(c, 0.016); } };
  for (const t of Object.keys(EE.TYPES).filter(t => !['W', 'G', 'P', 'NPN', 'PNP', 'NMOS', 'PMOS', 'OA'].includes(t))) for (const [x, y] of [[4, 0], [0, 4], [-4, 0]]) draw(`V 0 8 0 0 5 w=sin f=50 id=Vin\nR 0 0 6 0 1k id=Rx\n${t} 6 0 ${6 + x} ${y} id=X\nR ${6 + x} ${y} 0 8 1k\nG 0 8`);
  for (const p of projects) draw(p.src + '\n' + p.add); for (const e of examples) draw(e[1]);
  assert.ok(texts.includes('Vin') && texts.includes('50\u202fHz'));
});
test('typed answers are read the way engineers write values', () => {
  for (const [t, u, want] of [['510', 'Ω', 510], ['0.51k', 'Ω', 510], ['4k7', 'Ω', 4700], ['4R7', 'Ω', 4.7], ['4.7', 'kΩ', 4.7], ['4.7k', 'kΩ', 4.7], ['4700 Ω', 'kΩ', 4.7], ['4700 ohms', 'kΩ', 4.7], ['120', 'mA', 120], ['120 mA', 'mA', 120], ['120m', 'mA', 120], ['0.12 A', 'mA', 120], ['120mA', 'A', 0.12],
    ['1.2×10^-3', 'A', 0.0012], ['1.2e-3', 'A', 0.0012], ['1.2 x 10^3', 'Hz', 1200], ['2.5 kHz', 'MHz', 0.0025], ['1,200', 'Hz', 1200], ['0,375', 'W', 0.375], ['12,5', 'V', 12.5], ['1,234,567', '', 1234567], ['−3.2 V', 'V', -3.2], ['.5', 'V', 0.5], ['5 m', 'm', 5], ['0.5 m', 'cm', 50], ['12 %', '%', 12], ['80%', '%', 80], ['7 bits', 'bits', 7], ['3 ms', 's', 0.003], ['20 kV/m', 'kV/m', 20], ['3 M', 'Mbit/s', 3]])
    assert.ok(Math.abs(EE.reply(t, u) - want) <= 1e-9 * Math.max(1, Math.abs(want)), `"${t}" in ${u} gave ${EE.reply(t, u)}, want ${want}`);
  for (const t of ['', 'k', 'abc', '-']) assert.ok(Number.isNaN(EE.reply(t, 'V')), t);
});
test('number formatting', () => {
  for (const [v, u, w] of [[4700, 'Ω', '4.7 kΩ'], [0.00015, 'A', '150 µA'], [999.9, 'Hz', '1 kHz'], [0, 'V', '0 V'], [-0.0123, 'V', '−12.3 mV'], [1500, 'rpm', '1,500 rpm'], [45, '°', '45°']]) assert.equal(EE.eng(v, u).replace(/\u202f/g, ' '), w);
});
test('QPSK error rate matches the standard table', () => { near(EE.ber(4, 9.6), 1e-5, 0.1); near(EE.ber(4, 4), 0.0125, 0.03); });
test('induction motor behaves like one', () => {
  const m = EE.motor(50, 0.4); near(m.ws * 60 / 2 / Math.PI, 1500); assert.ok(m.tq(m.sm) >= m.tq(m.sm * 1.05) && m.tq(m.sm) >= m.tq(m.sm * 0.95)); assert.ok(m.amps(1) > 4 * m.amps(0.03)); near(EE.motor(50, 0.8).tq(EE.motor(50, 0.8).sm), m.tq(m.sm), 0.001);
});
test('equal-area critical time agrees with simulating the swing', () => {
  for (const [P, H] of [[0.9, 4], [0.7, 6], [1, 3]]) { const t = EE.swing(P, H, 0.1).tcr; assert.ok(!EE.swing(P, H, t * 0.97).out, 'should hold'); assert.ok(EE.swing(P, H, t * 1.12).out, 'should slip'); }
});
test('the tuned PID preset settles, and proportional-only leaves the error the theory predicts', () => {
  const a = EE.pid(25, 40, 2.5, 3).y; assert.ok(Math.max(...a.slice(0, 2400)) < 1.2, 'overshoot ' + Math.max(...a.slice(0, 2400))); assert.ok(Math.abs(a[2450] - 1) < 0.02, 'before push ' + a[2450]); assert.ok(Math.abs(a[5000] - 1) < 0.02, 'after push ' + a[5000]);
  const b = EE.pid(12, 0, 0, 3).y, e = 1 - (b.slice(4000).reduce((s, v) => s + v, 0) / b.slice(4000).length); near(e, 3 / 12, 0.1); assert.ok(Math.max(...b) > 1.2, 'P only should ring');
  const c = EE.pid(20, 0, 2, 3).y; assert.ok(Math.max(...c.slice(0, 2400)) < 1.06, 'PD overshoot ' + Math.max(...c.slice(0, 2400)));
});
