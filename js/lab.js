/* The circuit lab: draw any circuit, run it, probe it, and check it against a design brief. */
(function () {
'use strict';
const EE = window.EE, { $, eng, C, TYPES, Circuit, parse, serialise, num, themeSubs } = EE;
const KEY = 'ee-lab-v1', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, store = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };
const TOOLS = [['sel', 'Select'], ['W'], ['R'], ['C'], ['L'], ['V'], ['I'], ['SW'], ['PS'], ['D'], ['LED'], ['Z'], ['B'], ['NPN'], ['PNP'], ['NMOS'], ['PMOS'], ['OA'], ['G'], ['P'], ['AM'], ['VM']];
const COL = ['V', 'I', 'T', 'P'];

EE.lab = host => {
  const mem = load(), done = mem.done || {}; let els, c, tool = 'sel', sel = null, run = !EE.still, dead = false, undo = [], redo = [], proj = mem.proj || '', win = mem.win || 0.03, isc = mem.isc || 0.01, scope = null, owe = 0;
  const tools = $('div', { class: 'tools', role: 'toolbar', 'aria-label': 'Parts' }), stage = $('div', { class: 'panel labc' }), insp = $('div', { class: 'insp' }), scopes = $('div', { class: 'scopes' }), msg = $('p', { class: 'note', role: 'status' });
  const cv = new EE.Canvas(stage, { ratio: 0.62, min: 360, max: 560, aria: 'Circuit drawing area' }); cv.el.tabIndex = 0; cv.el.style.touchAction = 'none';
  const view = new EE.View(cv, { fixed: true, isc }); view.s = 22; view.ox = 90; view.oy = 70;
  const ghost = { a: null, b: null }; let drag = null;

  /* ---- drawing and history ---- */
  const text = () => serialise(els), save = () => store({ src: text(), proj, win, isc, done });
  const build = () => { c = new Circuit(els); view.reset(); owe = 0; scopeUp(); panel(); save(); };
  const snap = () => { undo.push(text()); if (undo.length > 100) undo.shift(); redo = []; };
  const open = (src, keepHistory) => { if (!keepHistory) { if (els) snap(); } els = parse(src); sel = null; build(); center(); };
  const center = () => { if (!els.length || !cv.w) return; let a = 1e9, b = 1e9, x = -1e9, y = -1e9; for (const [p, q] of c.pts) { a = Math.min(a, p); b = Math.min(b, q); x = Math.max(x, p); y = Math.max(y, q); } view.s = Math.max(13, Math.min(30, cv.w / (x - a + 8), cv.h / (y - b + 4))); view.ox = cv.w / 2 - ((a + x) / 2 - 0.7) * view.s; view.oy = cv.h / 2 - (b + y) / 2 * view.s; };
  const back = (from, to) => { if (!from.length) return; to.push(text()); els = parse(from.pop()); sel = null; build(); };
  const grid = (px, py) => [Math.round((px - view.ox) / view.s), Math.round((py - view.oy) / view.s)];
  const shift = (e, x, y) => { e.x1 += x; e.y1 += y; if (e.x2 !== undefined) { e.x2 += x; e.y2 += y; } };
  const remove = () => { if (!sel) return; snap(); els = els.filter(e => e !== sel); sel = null; build(); };
  const rotate = () => { if (!sel) return; snap(); const k = TYPES[sel.t].k; if (k === 2) { const dx = sel.x2 - sel.x1, dy = sel.y2 - sel.y1; sel.x2 = sel.x1 - dy; sel.y2 = sel.y1 + dx; } else if (k === 3) { const s = (sel.mi ? 1 : 0) + (sel.fl ? 2 : 0), n = (s + 1) % 4; sel.mi = n & 1; sel.fl = n >> 1; } build(); };
  const PRE = { AM: 'A', VM: 'V', NPN: 'Q', PNP: 'Q', NMOS: 'M', PMOS: 'M', OA: 'U', LED: 'D', SW: 'S', PS: 'S', B: 'X' };
  const fresh = t => { if (t === 'W' || t === 'G') return undefined; if (t === 'P') { for (const n of ['OUT', 'A', 'B', 'C', 'D', 'E', 'F']) if (!els.some(e => e.id === n)) return n; return 'P' + els.length; } const p = PRE[t] || t; let i = 1; while (els.some(e => e.id === p + i)) i++; return p + i; };
  const add = (t, a, b) => { const T = TYPES[t], e = { t, ...T.d, x1: a[0], y1: a[1] }; if (T.k === 2) { if (a[0] === b[0] && a[1] === b[1]) b = [a[0] + (t === 'W' ? 2 : 4), a[1]]; e.x2 = b[0]; e.y2 = b[1]; } const id = fresh(t); if (id) e.id = id; snap(); els.push(e); sel = t === 'W' ? null : e; build(); };
  const pick = t => { tool = t; for (const b of tools.children) b.setAttribute('aria-pressed', b.dataset.t === t); cv.el.style.cursor = t === 'sel' ? 'default' : 'crosshair'; };

  /* ---- pointer ---- */
  cv.el.addEventListener('pointerdown', e => {
    cv.el.focus({ preventScroll: true }); const p = cv.pos(e), g = grid(...p); cv.el.setPointerCapture(e.pointerId); view.hover = null;
    if (tool !== 'sel') { if (TYPES[tool].k === 2) { ghost.a = ghost.b = g; } else add(tool, g); return; }
    if (sel && TYPES[sel.t].k === 2) for (const k of [1, 2]) if (Math.hypot(p[0] - view.X(sel['x' + k]), p[1] - view.Y(sel['y' + k])) < 13) { drag = { k, at: g, was: text(), moved: false }; return; }
    const h = view.hit(c, ...p); if (h !== sel) { sel = h; panel(); scopeUp(); } drag = h ? { k: 0, at: g, was: text(), moved: false } : { pan: p, o: [view.ox, view.oy] };
  });
  cv.el.addEventListener('pointermove', e => {
    const p = cv.pos(e), g = grid(...p); if (ghost.a) { const d = [g[0] - ghost.a[0], g[1] - ghost.a[1]]; ghost.b = Math.abs(d[0]) > Math.abs(d[1]) ? [g[0], ghost.a[1]] : [ghost.a[0], g[1]]; return; }
    if (!drag) { view.hover = tool === 'sel' ? view.hit(c, ...p) : null; view.at = p; ghost.h = g; return; }
    if (drag.pan) { view.ox = drag.o[0] + p[0] - drag.pan[0]; view.oy = drag.o[1] + p[1] - drag.pan[1]; return; }
    const dx = g[0] - drag.at[0], dy = g[1] - drag.at[1]; if (!dx && !dy) return; drag.at = g;
    if (drag.k) { const o = 3 - drag.k; if (g[0] === sel['x' + o] && g[1] === sel['y' + o]) return; sel['x' + drag.k] = g[0]; sel['y' + drag.k] = g[1]; } else shift(sel, dx, dy); drag.moved = true; c = new Circuit(els); view.reset();
  });
  const up = () => { if (ghost.a) { const { a, b } = ghost; ghost.a = null; add(tool, a, b); } else if (drag && !drag.pan) { if (drag.moved) { undo.push(drag.was); redo = []; build(); } else if (sel && sel.t === 'SW' && !drag.k) { sel.on = !sel.on; c.sim.switched(); save(); panel(); } } drag = null; };
  cv.el.addEventListener('pointerup', up); cv.el.addEventListener('pointercancel', () => { ghost.a = null; drag = null; }); cv.el.addEventListener('pointerleave', () => { view.hover = null; ghost.h = null; });
  const key = e => {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; const z = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (z && k === 'z') { e.preventDefault(); e.shiftKey ? back(redo, undo) : back(undo, redo); } else if (z && k === 'y') { e.preventDefault(); back(redo, undo); }
    else if (z) return; else if (e.key === 'Delete' || e.key === 'Backspace') { if (sel) { e.preventDefault(); remove(); } } else if (k === 'r' && sel) rotate(); else if (e.key === 'Escape') { ghost.a = null; pick('sel'); }
    else if (sel && document.activeElement === cv.el && /^Arrow/.test(e.key)) { e.preventDefault(); snap(); shift(sel, { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0, { ArrowUp: -1, ArrowDown: 1 }[e.key] || 0); build(); }
  };
  document.addEventListener('keydown', key);

  /* ---- part buttons, drawn with the same symbols ---- */
  for (const [t, n] of TOOLS) {
    const b = $('button', { type: 'button', 'data-t': t, 'aria-pressed': t === tool, title: n || TYPES[t].n, onclick: () => pick(t) }), k = $('canvas', { width: 96, height: 60, 'aria-hidden': 'true' }); b.append(k, $('span', {}, n || { SW: 'Switch', PS: 'PWM switch', V: 'Voltage', I: 'Current', NMOS: 'N-MOSFET', PMOS: 'P-MOSFET', NPN: 'NPN', PNP: 'PNP', Z: 'Zener', D: 'Diode' }[t] || TYPES[t].n)); tools.append(b); b.k = k;
  }
  const icons = () => { for (const b of tools.children) {
    const t = b.dataset.t, q = b.k.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, 96, 60);
    if (t === 'sel') { q.fillStyle = C.ink; q.beginPath(); q.moveTo(38, 10); q.lineTo(38, 48); q.lineTo(47, 39); q.lineTo(54, 53); q.lineTo(60, 50); q.lineTo(53, 36); q.lineTo(65, 35); q.fill(); continue; }
    const k = TYPES[t].k, e = { t, ...TYPES[t].d, x1: 0, y1: 0, id: t === 'P' ? 'V' : '', x2: 4, y2: 0, n: [0, 0, 0], i: 0, vd: 0 }, z = k === 2 ? 20 : k === 1 ? 26 : t === 'OA' ? 14 : 13.5;
    const fake = { ctx: q, w: 96, h: 60, text: () => 0, dot: EE.Canvas.prototype.dot }; const v = new EE.View(fake, { fixed: true, bare: true }); v.s = z; v.ox = k === 2 ? 8 : k === 1 ? 48 : 48 - (t === 'OA' ? 2 : 1.3) * z; v.oy = k === 1 ? (t === 'P' ? 44 : 14) : 31; q.lineJoin = q.lineCap = 'round';
    if (t === 'W') { q.strokeStyle = C.ink; q.lineWidth = 4; q.beginPath(); q.moveTo(14, 42); q.lineTo(48, 42); q.lineTo(48, 18); q.lineTo(82, 18); q.stroke(); } else v.part(e, { v: () => 0 }, 3.4, false, 0);
    if (t === 'AM' || t === 'VM') { q.fillStyle = C.ink; q.font = `700 15px ${EE.FONT}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t[0], 48, 32); }
  } }; icons(); themeSubs.add(icons);

  /* ---- inspector ---- */
  let live = null;
  const panel = () => {
    live = null; insp.replaceChildren(); if (!sel) { insp.append($('h3', {}, 'Nothing selected'), $('p', { class: 'note' }, 'Pick a part, then drag on the grid to place it. Click a part to change its value. Drag empty space to move around. Drop a Probe on any wire to see its voltage on the scope.')); return; }
    const T = TYPES[sel.t], me = sel; insp.append($('h3', {}, T.n + (me.id && me.t !== 'P' ? ' ' + me.id.replace(/_/g, ' ') : ''))); const f = $('div', { class: 'flds' });
    for (const [k, label, u] of T.f || []) {
      if (k === 'w') { const s = $('select', { id: 'lab-w', onchange: () => { snap(); me.w = s.value; build(); } }, [['dc', 'DC'], ['sin', 'Sine'], ['sqr', 'Square, ± amplitude'], ['pul', 'Pulse, 0 to amplitude'], ['tri', 'Triangle']].map(([v, t]) => $('option', { value: v }, t))); s.value = me.w; f.append($('label', { for: 'lab-w' }, label), s); continue; }
      if ((me.t === 'V' || me.t === 'I') && me.w === 'dc' && k !== 'v') continue; if (k === 'duty' && me.t === 'V' && me.w !== 'pul' && me.w !== 'sqr') continue;
      const i = $('input', { id: 'lab-' + k, type: 'text', autocomplete: 'off', spellcheck: 'false' }); i.value = k === 'id' ? (me.id || '').replace(/_/g, ' ') : eng(me[k], '', 4).replace(/[\s\u202f]/g, '').replace('−', '-');
      i.addEventListener('change', () => { if (k === 'id') { snap(); me.id = i.value.trim().slice(0, 14) || me.id; build(); return; } const v = num(i.value), bad = !Number.isFinite(v) || (['R', 'B', 'C', 'L', 'Z'].includes(me.t) && v <= 0) || (k === 'duty' && (v < 0 || v > 1)); i.setAttribute('aria-invalid', bad); if (bad) { msg.textContent = `${label} needs a number${k === 'duty' ? ' from 0 to 1' : ', such as 4.7k or 10u'}.`; return; } msg.textContent = ''; snap(); me[k] = v; c.sim.switched(); save(); i.value = eng(v, '', 4).replace(/[\s\u202f]/g, '').replace('−', '-'); });
      f.append($('label', { for: 'lab-' + k }, label + (u ? ` (${u})` : '')), i);
    }
    insp.append(f); if (me.t !== 'W' && me.t !== 'G') { live = $('p', { class: 'live' }); insp.append(live); }
    const bs = $('div', { class: 'btns' }); if (me.t === 'SW') bs.append($('button', { type: 'button', class: 'main', onclick: () => { me.on = !me.on; c.sim.switched(); save(); } }, 'Open / close')); if (me.t !== 'G' && me.t !== 'P') bs.append($('button', { type: 'button', onclick: rotate }, T.k === 3 ? 'Flip' : 'Rotate')); bs.append($('button', { type: 'button', onclick: remove }, 'Delete')); insp.append(bs);
  };

  /* ---- scope: every probe, plus the current in the selected part ---- */
  let charts = [], sig = '';
  const scopeUp = () => {
    const pr = els.filter(e => e.t === 'P').slice(0, 4), cur = sel && !['W', 'G', 'P'].includes(sel.t) ? sel : null, k = pr.map(p => p.id).join() + '|' + (cur ? cur.id + cur.t : ''); if (scope && k === sig) { scope.clear(); return; } sig = k; for (const x of charts) x.drop(); charts = []; scopes.replaceChildren();
    const ui = { chart: o => { const x = new EE.Chart(scopes.appendChild($('div', { class: 'panel' })), o); charts.push(x); return x; } }, list = []; if (pr.length) list.push({ title: 'Probe voltages', tr: pr.map((p, i) => ({ n: (p.id || '').replace(/_/g, ' '), c: COL[i], f: () => { const e = els.filter(q => q.t === 'P')[i]; return e && e.n ? c.sim.v(e.n[0]) : 0; } })) }); if (cur) list.push({ title: 'Current in ' + (cur.id || TYPES[cur.t].n).replace(/_/g, ' '), u: 'A', tr: [{ c: 'I', f: () => cur.i || 0 }] });
    if (!list.length) scopes.append($('p', { class: 'note' }, 'The scope is empty. Add a probe or select a part.')); scope = new EE.Scope(ui, { win: () => win, charts: list });
  };

  /* ---- running ---- */
  const under = q => { const s = view.s, o = (view.ox % s + s) % s, p = (view.oy % s + s) % s; q.fillStyle = C.line; for (let x = o; x < cv.w; x += s) for (let y = p; y < cv.h; y += s) q.fillRect(x - 1, y - 1, 2, 2); };
  let prev = performance.now(), raf, rt = 0;
  const frame = now => {
    if (dead) return; raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - prev) / 1000); prev = now; if (!cv.w && !cv.fit()) return; const h = win / 6000;
    if (run && c.live.length && !drag) { owe = Math.min(owe + dt * win / 3, h * 400); const t0 = performance.now(); while (owe >= h) { c.sim.step(h); owe -= h; scope.push(c.sim.t); if (performance.now() - t0 > 14) { owe = 0; break; } } }
    c.wireCurrents(); view.isc = isc; view.draw(c, run ? dt : 0, { under, sel, ends: true }); const q = cv.ctx;
    if (sel && TYPES[sel.t].k === 2) for (const k of [1, 2]) { q.strokeStyle = C.I; q.fillStyle = C.panel; q.lineWidth = 2; q.beginPath(); q.arc(view.X(sel['x' + k]), view.Y(sel['y' + k]), 6, 0, 7); q.fill(); q.stroke(); }
    if (ghost.a) { q.strokeStyle = C.I; q.lineWidth = 3; q.setLineDash([6, 5]); q.beginPath(); q.moveTo(view.X(ghost.a[0]), view.Y(ghost.a[1])); q.lineTo(view.X(ghost.b[0]), view.Y(ghost.b[1])); q.stroke(); q.setLineDash([]); } else if (tool !== 'sel' && ghost.h) cv.dot(view.X(ghost.h[0]), view.Y(ghost.h[1]), 5, C.I);
    if (!els.length) cv.text('Pick a part above and drag here', cv.w / 2, cv.h / 2, { a: 'center', z: 17, w: 600 });
    scope.draw(); if (now - rt > 150) { rt = now; if (live && sel) live.textContent = sel.t === 'P' ? eng(c.sim.v(sel.n[0]), 'V') : `${eng(sel.t === 'V' ? -sel.vd : sel.vd, 'V')},  ${eng(sel.i, 'A')},  ${eng(Math.abs(sel.vd * sel.i), 'W')}`; if (c.sim.fail > 20) { msg.textContent = 'The solver is struggling. Look for a short circuit, or use a shorter time window.'; c.sim.fail = 0; } }
  };

  /* ---- projects ---- */
  const list = $('div', { class: 'plist' }), brief = $('div', { class: 'brief' });
  const showP = () => {
    list.replaceChildren(...EE.projects.map(p => $('button', { type: 'button', 'aria-pressed': p.id === proj, onclick: () => { proj = p.id; open(p.src); win = p.run[1] > 0.005 ? p.run[1] * 2 : p.run[1] * 1.5; if (p.id === 'buck') win = 5e-5; setW(); showP(); brief.scrollIntoView({ block: 'nearest' }); } }, $('b', {}, p.t), $('span', {}, done[p.id] ? 'Done' : p.after))));
    const p = EE.projects.find(q => q.id === proj); brief.replaceChildren(); if (!p) { brief.append($('p', {}, 'Choose a project. It loads the fixed parts of the circuit, and you design the rest in the drawing area above.')); return; }
    const res = $('div', { role: 'status' }); brief.append($('h3', {}, p.t), $('p', {}, p.brief), $('div', { class: 'btns' }, $('button', { type: 'button', class: 'main', onclick: () => check(p, res) }, 'Check my design'), $('button', { type: 'button', onclick: () => open(p.src) }, 'Start again'), $('button', { type: 'button', onclick: () => open(p.src + '\n' + p.add) }, 'Show one solution')), res);
  };
  const check = (p, res) => {
    res.textContent = 'Measuring…'; setTimeout(() => {
      let m, rows; try { m = EE.measure(text(), p.run); rows = m.err ? [] : p.test(m); } catch (e) { m = { err: 'The circuit could not be simulated: ' + e.message }; rows = []; } if (m.err) { res.textContent = m.err; return; } const ok = rows.every(r => r.ok);
      res.replaceChildren($('table', { class: 'truth res' }, $('thead', {}, $('tr', {}, ['Measured', 'Target', 'Yours', ''].map(h => $('th', { scope: 'col' }, h)))), $('tbody', {}, rows.map(r => $('tr', {}, $('td', {}, r.n), $('td', {}, r.want), $('td', {}, r.got), $('td', { class: r.ok ? 'ok' : 'no' }, r.ok ? '✓ met' : '✗ not met'))))), $('p', {}, ok ? 'Design accepted. Now try to meet it with fewer or cheaper parts.' : 'Not there yet. Work out which part sets the failing figure, and change only that.'));
      if (ok) { done[p.id] = 1; save(); for (const b of list.children) if (b.firstChild.textContent === p.t) b.lastChild.textContent = 'Done'; }
    }, 30);
  };

  /* ---- page ---- */
  const W = $('input', { type: 'range', id: 'lab-win', min: -6, max: 1, step: 0.05, oninput: () => { win = +(10 ** W.value).toPrecision(2); wo.textContent = eng(win, 's'); scope.clear(); save(); } }), wo = $('output', { for: 'lab-win' }), setW = () => { W.value = Math.log10(win); wo.textContent = eng(win, 's'); scope.clear(); save(); };
  const I = $('input', { type: 'range', id: 'lab-isc', min: -5, max: 1, step: 0.1, oninput: () => { isc = 10 ** -I.value * 1e-4; save(); } }); I.value = -Math.log10(isc / 1e-4);
  const ex = $('select', { id: 'lab-ex', onchange: () => { const k = EE.examples[ex.value]; if (k) { proj = ''; showP(); open(k[1]); win = k[2]; setW(); } ex.value = ''; } }, $('option', { value: '' }, 'Load an example…'), EE.examples.map((e, i) => $('option', { value: i }, e[0])));
  const rb = $('button', { type: 'button', class: 'main', onclick: () => { run = !run; rb.textContent = run ? 'Pause' : 'Run'; } }, run ? 'Pause' : 'Run');
  const io = $('textarea', { id: 'lab-io', rows: 6, spellcheck: 'false' }), iob = $('details', { class: 'iob' }, $('summary', {}, 'Save or share this circuit as text'), $('label', { for: 'lab-io' }, 'Copy this text to keep the circuit, or paste one here and press Load.'), io, $('div', { class: 'btns' }, $('button', { type: 'button', onclick: async e => { try { await navigator.clipboard.writeText(io.value); e.target.textContent = 'Copied'; } catch { io.select(); } } }, 'Copy'), $('button', { type: 'button', onclick: () => { try { parse(io.value); open(io.value); msg.textContent = 'Circuit loaded.'; } catch (e) { msg.textContent = e.message; } } }, 'Load'))); iob.addEventListener('toggle', () => { if (iob.open) io.value = text(); });
  const bt = (t, f) => $('button', { type: 'button', onclick: f }, t);
  host.append($('div', { class: 'band hero' }, $('h1', { tabindex: -1 }, 'Circuit lab'), $('p', { class: 'goal' }, 'Draw a circuit and it runs. Then design one that meets a specification.'), tools, $('div', { class: 'labg' }, $('div', {}, stage, $('div', { class: 'bar' }, rb, bt('Restart', () => { c = new Circuit(els); scope.clear(); }), bt('Undo', () => back(undo, redo)), bt('Redo', () => back(redo, undo)), bt('Zoom in', () => zoom(1.2)), bt('Zoom out', () => zoom(1 / 1.2)), bt('Fit', center), bt('Clear', () => { proj = ''; showP(); open(' '); }), ex)), $('div', { class: 'side' }, insp, $('div', { class: 'ctl' }, $('div', { class: 'c' }, $('label', { for: 'lab-win' }, 'Scope window'), wo, W), $('div', { class: 'c' }, $('label', { for: 'lab-isc' }, 'Speed of the current dots'), $('span', {}), I)), msg)), scopes),
    $('section', { class: 'wrap' }, $('h2', {}, 'Design projects'), $('p', {}, 'Real design runs backwards: you are given the result and must find the circuit. Each project measures what you built and tells you which figures pass.'), $('div', { class: 'pg' }, list, brief), iob));
  const zoom = k => { const s = Math.max(9, Math.min(50, view.s * k)), r = s / view.s; view.ox = cv.w / 2 - (cv.w / 2 - view.ox) * r; view.oy = cv.h / 2 - (cv.h / 2 - view.oy) * r; view.s = s; };
  let first = mem.src; try { if (first) parse(first); } catch { first = null; } cv.fit(); open(first || EE.examples[0][1], true); setW(); showP(); center(); raf = requestAnimationFrame(frame);
  return () => { dead = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', key); themeSubs.delete(icons); for (const x of charts) x.drop(); cv.ro.disconnect(); };
};
})();
