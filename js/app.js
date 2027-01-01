/* Pages, navigation, progress and practice questions. */
(function () {
'use strict';
const EE = window.EE, { $, UI, course, fix } = EE, { lessons, parts } = course, main = document.getElementById('main'), nav = document.getElementById('nav');
const KEY = 'ee-course-v1', NEED = 3; let prog = { done: {}, run: {}, last: '' };
try { const p = JSON.parse(localStorage.getItem(KEY)); if (p && p.done) prog = { done: p.done, run: p.run || {}, last: p.last || '' }; } catch { /* first visit */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch { /* private mode */ } };
const count = () => lessons.filter(l => prog.done[l.id]).length;

/* ---- small text format: $math$, **bold**, *italic*, ## heading, - and 1. lists ---- */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const tex = (s, d) => window.katex ? window.katex.renderToString(s, { displayMode: d, throwOnError: false }) : `<code>${esc(s)}</code>`;
function md(s, inline) {
  const M = [], put = (t, d) => { M.push(d ? `<span class="eq">${tex(t, true)}</span>` : tex(t, false)); return `\u0001${M.length - 1}\u0002`; };
  s = s.trim().replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => put(t, true)).replace(/\$([^$\n]+?)\$/g, (_, t) => put(t, false));
  s = esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(\S[^*]*?)\*/g, '<em>$1</em>');
  const h = inline ? s : s.split(/\n\s*\n/).map(b => { const L = b.trim().split('\n'); if (/^## /.test(b.trim())) return `<h3>${b.trim().slice(3)}</h3>`; if (L.every(x => /^- /.test(x))) return `<ul>${L.map(x => `<li>${x.slice(2)}</li>`).join('')}</ul>`; if (L.every(x => /^\d+\. /.test(x))) return `<ol>${L.map(x => `<li>${x.replace(/^\d+\. /, '')}</li>`).join('')}</ol>`; return `<p>${L.join(' ')}</p>`; }).join('');
  return h.replace(/\u0001(\d+)\u0002/g, (_, i) => M[i]);
}
EE.md = md;

/* ---- navigation ---- */
const mark = id => prog.done[id] ? 'done' : prog.run[id] ? 'begun' : '';
const item = l => `<li><a href="#${l.id}" class="${mark(l.id)}"><i aria-hidden="true"></i>${l.t}${prog.done[l.id] ? '<span class="vh">, mastered</span>' : ''}</a></li>`;
function drawNav(id) {
  nav.innerHTML = `<ul class="top3"><li><a href="#home">Course map</a></li><li><a href="#lab">Circuit lab</a></li><li><a href="#formulas">Formula sheet</a></li></ul><p class="pct"><b>${count()}</b> of ${lessons.length} lessons mastered</p>` + parts.map(p => `<h2>${p.t}</h2><ul>${p.ls.map(item).join('')}</ul>`).join('');
  for (const a of nav.querySelectorAll('a')) if (a.hash === '#' + id) { a.setAttribute('aria-current', 'page'); if (nav.scrollHeight > nav.clientHeight) { const d = a.offsetTop - nav.clientHeight / 2; if (Math.abs(nav.scrollTop - d) > nav.clientHeight / 2 - 60) nav.scrollTop = d; } }
}

/* ---- practice: endless questions, three right in a row to master ---- */
function practice(l, host) {
  let q, tries = 0, over = false, lastK = -1; const box = $('div', { class: 'drill' }), dots = $('p', { class: 'dots' }); host.append(dots, box);
  const tally = () => { const n = Math.min(NEED, prog.run[l.id] || 0); dots.innerHTML = `<span aria-hidden="true">${Array.from({ length: NEED }, (_, i) => `<i class="${i < n || prog.done[l.id] ? 'on' : ''}"></i>`).join('')}</span> ${prog.done[l.id] ? 'Mastered. Keep practising if you like.' : n ? `${n} in a row. ${NEED - n} more to master this lesson.` : 'Three right in a row masters this lesson.'}`; };
  const score = ok => { if (ok && !tries) { prog.run[l.id] = (prog.run[l.id] || 0) + 1; if (prog.run[l.id] >= NEED) prog.done[l.id] = 1; } else if (!ok) prog.run[l.id] = 0; prog.last = l.id; save(); tally(); drawNav(l.id); };
  const ask = () => {
    let k; do k = Math.floor(Math.random() * l.d.length); while (l.d.length > 1 && k === lastK); lastK = k; q = l.d[k](); tries = 0; over = false; box.replaceChildren();
    const fb = $('div', { class: 'fb', role: 'status' }), nx = $('button', { type: 'button', class: 'main', onclick: () => { ask(); const i = box.querySelector('input,button'); if (i) i.focus({ preventScroll: true }); } }, 'Next question'); nx.hidden = true;
    const finish = (ok, lead) => { over = true; fb.className = 'fb ' + (ok ? 'ok' : 'no'); fb.innerHTML = `<p><b>${lead}</b></p><p>${md(q.s, true)}</p>`; nx.hidden = false; };
    box.append($('p', { class: 'q', html: md(q.q, true) }));
    if (q.o) {
      box.append($('div', { class: 'opts' }, q.o.map(o => $('button', { type: 'button', onclick: e => { if (over) return; score(o.ok); finish(o.ok, o.ok ? 'Right.' : 'Not that one.'); for (const b of box.querySelectorAll('.opts button')) b.disabled = true; e.target.classList.add(o.ok ? 'ok' : 'no'); if (!o.ok) [...box.querySelectorAll('.opts button')][q.o.findIndex(x => x.ok)].classList.add('ok'); } }, o.t))), nx, fb);
    } else {
      const i = $('input', { type: 'text', id: 'answer', inputmode: 'text', autocomplete: 'off', 'aria-label': 'Your answer' + (q.u ? ' in ' + q.u : '') }), go = $('button', { type: 'submit', class: 'main' }, 'Check'), show = $('button', { type: 'button', onclick: () => { if (over) return; score(false); finish(false, `Answer: ${fix(q.a, 4)} ${q.u}`); go.hidden = show.hidden = true; } }, 'Show me');
      box.append($('form', { onsubmit: e => {
        e.preventDefault(); if (over) return; const v = EE.reply(i.value, q.u); if (!Number.isFinite(v)) { fb.className = 'fb'; fb.textContent = 'Type a number' + (q.u ? ' in ' + q.u : '') + '.'; return; }
        const r = v / q.a, ok = Math.abs(v - q.a) <= Math.max(Math.abs(q.a) * 0.02, 1e-9); if (ok) { score(true); finish(true, tries ? 'Right, second time. Only first tries count towards mastery.' : 'Right.'); go.hidden = show.hidden = true; return; }
        const p = Math.log10(Math.abs(r)), hint = Math.abs(r + 1) < 0.02 ? 'The size is right. Check the sign.' : Number.isFinite(p) && p !== 0 && Math.abs(p / 3 - Math.round(p / 3)) < 0.004 && Math.abs(p) > 2.9 ? `Right digits, wrong scale. The answer is wanted in ${q.u || 'plain units'}.` : Math.abs(r - 1) < 0.1 ? 'Close. Keep more digits in the working.' : 'Not yet. Check which formula fits, then the units.';
        if (!tries) { prog.run[l.id] = 0; save(); tally(); } tries++; if (tries >= 2) { finish(false, `Answer: ${fix(q.a, 4)} ${q.u}`); go.hidden = show.hidden = true; } else { fb.className = 'fb'; fb.textContent = hint + ' One more try.'; i.select(); }
      } }, i, $('span', { class: 'u' }, q.u), go, show), nx, fb);
    }
  };
  tally(); ask();
}

/* ---- pages ---- */
function lesson(l) {
  const prev = lessons[l.n - 1], next = lessons[l.n + 1], sim = $('div', { class: 'simh' }), dr = $('div', {});
  main.append(
    $('div', { class: 'band hero' }, $('p', { class: 'crumb' }, `${parts[l.part].t}, lesson ${l.n + 1} of ${lessons.length}`), $('h1', { tabindex: -1 }, l.t), $('p', { class: 'goal', html: md(l.g, true) }), sim),
    $('div', { class: 'wrap cols' }, $('section', {}, $('h2', {}, 'Try this'), $('ol', { class: 'try', html: l.tr.map(t => `<li>${md(t, true)}</li>`).join('') })), $('section', {}, $('h2', {}, 'Key formulas'), $('dl', { class: 'forms', html: l.f.map(([t, d]) => `<div><dt>${tex(t, false)}</dt><dd>${d}</dd></div>`).join('') }))),
    $('article', { class: 'wrap read', html: `<h2>How it works</h2>${md(l.b)}<section class="ex"><h2>Worked example</h2><p>${md(l.x[0], true)}</p><details><summary>Work it out first, then open the solution</summary><p>${md(l.x[1], true)}</p></details></section><section class="bad"><h2>A common mistake</h2><p>${md(l.m, true)}</p></section><section><h2>Going deeper</h2>${md(l.deep)}</section>` }),
    $('section', { class: 'prac' }, $('div', { class: 'wrap' }, $('h2', {}, 'Practice'), dr)),
    $('nav', { class: 'wrap pn', 'aria-label': 'Previous and next lesson' }, prev ? $('a', { href: '#' + prev.id }, $('span', {}, 'Previous'), prev.t) : $('span'), next ? $('a', { href: '#' + next.id, class: 'nx' }, $('span', {}, 'Next'), next.t) : $('a', { href: '#lab', class: 'nx' }, $('span', {}, 'Next'), 'Design projects in the lab')));
  const ui = new UI(sim, l.id); l.sim(ui); practice(l, dr); prog.last = l.id; save(); return () => ui.drop();
}
function home() {
  const cont = lessons.find(l => l.id === prog.last), begun = cont && cont.n + count() > 0, next = begun ? (prog.done[cont.id] ? lessons.slice(cont.n + 1).concat(lessons).find(l => !prog.done[l.id]) || cont : cont) : lessons[0], fig = $('div', { class: 'herofig' });
  main.append(
    $('div', { class: 'band home' }, $('div', { class: 'htxt' }, $('h1', { tabindex: -1 }, 'Electrical engineering, from first battery to power grid'), $('p', { class: 'goal' }, `${lessons.length} lessons, each with a live simulation, a worked example and practice questions that never run out. Then a lab where you design circuits to a specification.`), $('p', { class: 'btns' }, $('a', { class: 'btn main', href: '#' + next.id }, (begun ? 'Continue: ' : 'Start: ') + next.t), $('a', { class: 'btn', href: '#lab' }, 'Open the lab'))), fig),
    $('section', { class: 'wrap map', html: `<h2>Course map</h2><p>Work from top to bottom if you are new. Already know some of it? Jump to a lesson and try its practice questions: three right in a row and you can move on.</p>` + parts.map(p => `<section><div><h3>${p.t}</h3><p>${p.blurb}</p></div><ul>${p.ls.map(item).join('')}</ul></section>`).join('') }),
    $('section', { class: 'prac' }, $('div', { class: 'wrap', html: `<h2>Getting to mastery</h2><div class="steps"><div><h3>Play before you read</h3><p>Move every slider and guess what will happen first. A wrong guess is where the learning is.</p></div><div><h3>Prove it with numbers</h3><p>Answer until you get three in a row. Come back a week later and do it again cold.</p></div><div><h3>Design, do not just solve</h3><p>The lab has seven projects with real specifications. They are harder than any question here.</p></div><div><h3>Build it on a bench</h3><p>Simulators never smoke. Start with a breadboard, a multimeter, resistor and capacitor kits, LEDs, 1N4148 and 1N4007 diodes, 2N3904 transistors, a logic-level MOSFET, an LM358 op-amp, a 555 and a microcontroller board. Stay on batteries until you have had hands-on safety training.</p></div></div>
<h2>Books for the long road</h2><p>These lessons cover the ideas of an undergraduate degree, not all of its depth. When a topic grabs you, go further with these.</p><dl class="books"><div><dt>Circuits</dt><dd>Alexander and Sadiku, <cite>Fundamentals of Electric Circuits</cite></dd></div><div><dt>Practical electronics</dt><dd>Horowitz and Hill, <cite>The Art of Electronics</cite></dd></div><div><dt>Transistors and amplifiers</dt><dd>Sedra and Smith, <cite>Microelectronic Circuits</cite></dd></div><div><dt>Digital</dt><dd>Harris and Harris, <cite>Digital Design and Computer Architecture</cite></dd></div><div><dt>Signals</dt><dd>Oppenheim and Willsky, <cite>Signals and Systems</cite></dd></div><div><dt>Control</dt><dd>Franklin, Powell and Emami-Naeini, <cite>Feedback Control of Dynamic Systems</cite></dd></div><div><dt>Electromagnetics</dt><dd>Griffiths, <cite>Introduction to Electrodynamics</cite></dd></div><div><dt>Machines</dt><dd>Umans, <cite>Fitzgerald and Kingsley's Electric Machinery</cite></dd></div><div><dt>Power systems</dt><dd>Glover, Overbye and Sarma, <cite>Power System Analysis and Design</cite></dd></div></dl>` })));
  const ui = new UI(fig, 'home'); ui.side.remove();
  const s = ui.circuit({ src: `V 0 6 0 0 9 id=Battery ls=-1
    SW 0 0 5 0 on=1 id=S1
    W 5 0 7 0
    B 6 0 6 6 60 id=Lamp
    D 7 0 9.5 0 id=_d
    W 9.5 0 14 0
    C 9.5 0 9.5 6 1500u id=C1
    R 14 0 14 3 560 id=R1
    LED 14 3 14 6 id=LED
    W 0 6 14 6`, h: 1e-3, speed: 1, isc: 0.06, pn: 0.9, ratio: 0.52, max: 430, pad: [4.3, 1.5, 3, 0.8], aria: 'A working circuit: battery, switch, lamp, capacitor and LED', onflip: k => label(k.on),
    pal: { ink: '#161512', muted: '#756316', wire: '#6d5b10', panel: '#ffe68a', V: '#0a4bb5', I: '#c62a0c', T: '#006a5f', P: '#6a2fb0', lamp: '#ffffff' } });
  const b = $('button', { type: 'button', onclick: () => s.flip('S1') }), cap = $('p', { class: 'cap' }), label = on => { b.textContent = on ? 'Open the switch' : 'Close the switch'; cap.textContent = on ? 'Red dots are current. Open the switch and watch which light stays on.' : 'The lamp went dark at once. The LED lives on for a moment on charge stored in the capacitor.'; };
  ui.stage.append($('div', { class: 'capr' }, b, cap)); label(true); return () => ui.drop();
}
function formulas() {
  main.append($('div', { class: 'band hero' }, $('h1', { tabindex: -1 }, 'Formula sheet'), $('p', { class: 'goal' }, 'Every key formula in the course, grouped by part. Each lesson name links back to where it is explained.')),
    $('div', { class: 'wrap sheet', html: parts.map(p => `<section><h2>${p.t}</h2><div class="sg">${p.ls.map(l => `<div><h3><a href="#${l.id}">${l.t}</a></h3><dl class="forms">${l.f.map(([t, d]) => `<div><dt>${tex(t, false)}</dt><dd>${d}</dd></div>`).join('')}</dl></div>`).join('')}</div></section>`).join('') })); return () => 0;
}
let drop = () => 0, started = false;
function route() {
  const id = location.hash.slice(1), l = lessons.find(x => x.id === id); drop(); main.replaceChildren(); document.body.classList.remove('open'); btn.setAttribute('aria-expanded', 'false');
  drop = l ? lesson(l) : id === 'lab' ? EE.lab(main) : id === 'formulas' ? formulas() : home(); drawNav(l || id === 'lab' || id === 'formulas' ? id : 'home'); document.title = (l ? l.t + ' – ' : id === 'lab' ? 'Circuit lab – ' : id === 'formulas' ? 'Formula sheet – ' : '') + 'Electrical engineering course';
  window.scrollTo(0, 0); if (started) main.querySelector('h1').focus({ preventScroll: true }); started = true;
}
const btn = document.getElementById('menu'); btn.addEventListener('click', () => { const o = document.body.classList.toggle('open'); btn.setAttribute('aria-expanded', o); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('open')) { btn.click(); btn.focus(); } });
document.getElementById('shade').addEventListener('click', () => btn.click());
EE.readTheme(); addEventListener('hashchange', route); route();
if (document.fonts) document.fonts.ready.then(() => EE.themeSubs.forEach(f => f()));
})();
