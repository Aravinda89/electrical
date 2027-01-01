/* Lesson registry and the helpers the practice questions use.
   A lesson: id, t(itle), g(oal), sim(ui), tr(y this), b(ody), f(ormulas), x [question, answer], m(istake), deep, d(rills). */
(function () {
'use strict';
const EE = window.EE, parts = [], lessons = [];
const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b, s = 1) => +(a + Math.floor(Math.random() * (Math.round((b - a) / s) + 1)) * s).toFixed(9);
// multiple choice: the right answer first, shuffled here
const choose = (q, opts, s) => { const o = opts.map((t, i) => ({ t, ok: i === 0 })); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return { q, o, s }; };
/* Reads a typed answer as a number in the unit asked for, the way engineers write values:
   "510", "0.51k", "4k7", "120 mA", "0.12 A", "1.2×10^-3", "1,200" and "0,5" all work. NaN if there is no number. */
const PRE = { G: 1e9, M: 1e6, k: 1e3, K: 1e3, m: 1e-3, 'µ': 1e-6, u: 1e-6, n: 1e-9, p: 1e-12 }, BASE = 'A|V|W|Hz|J|C|Ω|F|H|s|N|V/m|bit/s'.split('|');
const reply = (text, u = '') => {
  let t = String(text).trim().replace(/[−–]/g, '-').replace(/μ/g, 'µ').replace(/\u2126|ohms?$/i, 'Ω').replace(/\s*[×x*]\s*10\s*\^?\s*(?=[-+]?\d)/, 'e');
  t = /^[-+]?0,\d/.test(t) || /,(?!\d{3}(?!\d))/.test(t) ? t.replace(',', '.') : t.replace(/,/g, '');
  t = t.replace(/^([-+]?\d+)([GMkKRmuµnp])(\d+)$/, (_, a, p, b) => a + '.' + b + (p === 'R' ? '' : p));
  const m = /^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)\s*(.*)$/i.exec(t); if (!m) return NaN;
  const v = parseFloat(m[1]), r = m[2], b = BASE.includes(u) || !u ? u : BASE.includes(u.slice(1)) && PRE[u[0]] ? u.slice(1) : null;
  if (!r || r === u || b === null) return u === 'cm' && r === 'm' ? v * 100 : v;
  const k = r === b ? 1 : PRE[r[0]] && (r.length === 1 || r.slice(1) === b) ? PRE[r[0]] : 0; return k ? v * k / (u === b ? 1 : PRE[u[0]]) : v;
};
Object.assign(EE, {
  course: { parts, lessons }, pick, rnd, choose, reply,
  part: (t, blurb) => parts.push({ t, blurb, ls: [] }),
  lesson: l => { l.part = parts.length - 1; l.n = lessons.length; parts[l.part].ls.push(l); lessons.push(l); }
});
})();
