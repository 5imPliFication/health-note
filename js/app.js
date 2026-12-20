'use strict';
/* Views, actions and the small UI pieces (toasts, modal, rest timer, confetti, workout mode). */

const UI = { route: 'week', arg: null, wm: null };
const VIEWS = {}, ACTIONS = {}, CHANGES = {}, FORMS = {};

/* ================= Rendering ================= */

let rafId = 0;
function scheduleRender() { if (!rafId) rafId = requestAnimationFrame(() => { rafId = 0; render(); }); }

function render() {
  if (Drag.s) { Drag.pending = true; return; } // never rebuild the list under a card being dragged
  // Keep focus on the same field across a re-render (e.g. tabbing from kg to reps).
  const a = document.activeElement;
  const fk = a && a.dataset ? a.dataset.fk : null;
  renderNav();
  const view = $('#view'), where = UI.route + '/' + (UI.arg || '');
  const samePage = where === UI.where;
  const before = samePage ? rectsById(view) : null;
  view.innerHTML = (VIEWS[UI.route] || VIEWS.week)(UI.arg);
  if (!samePage) { // play entrance animations only when the page changes, not on every edit
    UI.where = where;
    view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
    clearTimeout(UI.enterT); UI.enterT = setTimeout(() => view.classList.remove('enter'), 1400);
    countUp(view);
  } else {
    // Cards that moved slide from where they were; new ones grow in.
    view.querySelectorAll('[data-id]').forEach(el => {
      const top = before.get(el.dataset.id);
      if (el.dataset.id === UI.dropId) el.classList.add('dropped');
      if (top === undefined) { el.classList.add('is-new'); return; }
      const d = top - el.getBoundingClientRect().top;
      if (Math.abs(d) > 1) slideFrom(el, d);
    });
  }
  const hm = view.querySelector('.heatmap-wrap');
  if (hm) hm.scrollLeft = hm.scrollWidth; // show the latest weeks first on narrow screens
  renderWorkout();
  UI.flash = UI.newSet = UI.dropId = null;
  if (fk) {
    const el = document.querySelector(`[data-fk="${CSS.escape(fk)}"]`);
    if (el) el.focus({ preventScroll: true });
  }
}

function rectsById(root) {
  return new Map([...root.querySelectorAll('[data-id]')].map(el => [el.dataset.id, el.getBoundingClientRect().top]));
}
function slideFrom(el, dy) {
  if (reduceMotion) return;
  el.style.transition = 'none';
  el.style.transform = `translateY(${dy}px)`;
  void el.offsetHeight;
  el.style.transition = '';
  el.style.transform = '';
}
/* Run fn, animating the given elements from their old positions to their new ones (FLIP). */
function flip(els, fn) {
  const first = new Map(els.map(el => [el, el.getBoundingClientRect().top]));
  fn();
  els.forEach(el => { el.style.transition = 'none'; el.style.transform = ''; });
  els.forEach(el => { const d = first.get(el) - el.getBoundingClientRect().top; if (Math.abs(d) > 0.5) el.style.transform = `translateY(${d}px)`; });
  void document.body.offsetHeight;
  els.forEach(el => { el.style.transition = ''; el.style.transform = ''; });
}
/* Big numbers count up from zero when a page opens (plain integers and one-decimal values only). */
function countUp(root) {
  if (reduceMotion) return;
  root.querySelectorAll('.stat-v').forEach(el => {
    const node = el.firstChild;
    if (!node || node.nodeType !== 3) return;
    const m = node.textContent.trim().match(/^(\d{1,3}(?:,\d{3})*|\d+)(\.\d)?$/);
    if (!m) return;
    const end = parseFloat(node.textContent.replace(/,/g, '')), dec = m[2] ? 1 : 0, t0 = performance.now();
    if (!end) return;
    (function step(now) {
      const p = Math.min(1, (now - t0) / 900), v = end * (1 - Math.pow(1 - p, 3));
      node.textContent = dec ? v.toFixed(1) : Math.round(v).toLocaleString('en-US');
      if (p < 1 && node.isConnected) requestAnimationFrame(step);
    })(t0);
  });
}
/* Remove an element with an exit animation, then run fn. */
function leave(el, fn) {
  if (!el || reduceMotion) return fn();
  el.style.height = el.offsetHeight + 'px';
  el.classList.add('leaving');
  setTimeout(fn, 280);
}

/* Each change: run it, save, check badges, re-render. */
function update(fn) { fn(); commit(); checkAchievements(); scheduleRender(); }

function parseRoute() {
  const h = location.hash;
  if (/access_token|error_description/.test(h)) return { route: 'week', arg: null };
  const [, r, a] = h.split('/');
  return { route: VIEWS[r] ? r : 'week', arg: isKey(a) ? a : null };
}
const go = path => { location.hash = '#/' + path; };

function renderNav() {
  const tk = todayKey(), r = UI.route;
  const isToday = r === 'day' && (UI.arg || tk) === tk;
  const tabs = [
    ['week', '#/week', r === 'week' || (r === 'day' && !isToday)],
    ['today', '#/day/' + tk, isToday],
    ['progress', '#/progress', r === 'progress'],
    ['body', '#/body', r === 'body'],
    ['settings', '#/settings', r === 'settings'],
  ];
  $('#tabs').innerHTML = tabs.map(([id, href, on]) =>
    `<a href="${href}" class="tab t-${id}${on ? ' on' : ''}"${on ? ' aria-current="page"' : ''}>${icon(id)}<span>${t('nav.' + id)}</span></a>`).join('');
  Sync.renderStatus();
}

const ICONS = {
  week: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  today: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  progress: '<path d="M4 19V5M4 19h16"/><path d="M8 15l4-5 3 3 5-6"/>',
  body: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
};
const icon = id => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[id] || ''}</svg>`;
/* One hue per weekday (Mon..Sun), same lightness and chroma so they sit together. */
const HUES = [18, 52, 92, 160, 205, 262, 318];

/* ================= Small UI pieces ================= */

function toast(msg) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.textContent = msg;
  $('#toasts').appendChild(d);
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 300); }, 3500);
}

const Modal = {
  btns: [],
  open(html, buttons = []) {
    const m = $('#modal');
    this.btns = buttons;
    m.innerHTML = `<div class="modal-body">${html}
      ${buttons.length ? `<div class="modal-actions">${buttons.map((b, i) =>
        `<button type="button" class="btn ${b.cls || ''}" data-act="modal-btn" data-b="${i}">${esc(b.label)}</button>`).join('')}</div>` : ''}</div>
      <button type="button" class="icon-btn modal-x" data-act="modal-close" aria-label="${t('common.close')}">×</button>`;
    if (!m.open) m.showModal();
  },
  close() { const m = $('#modal'); if (m.open) m.close(); this.btns = []; },
};
function confirmModal(title, body, okLabel, onOk, danger) {
  Modal.open(`<h2>${title}</h2><p class="muted">${body}</p>`,
    [{ label: t('common.cancel') }, { label: okLabel, cls: danger ? 'danger' : 'primary', fn: onOk }]);
}

let actx = null;
function beep() {
  try {
    if (!actx) return;
    [0, 0.28].forEach(o => {
      const os = actx.createOscillator(), g = actx.createGain(), at = actx.currentTime + o;
      os.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
      os.connect(g).connect(actx.destination);
      os.start(at); os.stop(at + 0.22);
    });
  } catch (e) { /* sound is optional */ }
}

const Timer = {
  end: 0, total: 0, iv: 0,
  start(sec, label) {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) { /* no audio */ }
    sec = +sec || S.settings.restSec || 90;
    this.total = sec * 1000;
    this.end = Date.now() + this.total;
    const el = $('#timer');
    el.innerHTML = `<div class="timer-in">
        <div><div class="small muted">${t('timer.rest')} · ${esc(label)}</div><div class="timer-n" aria-live="off"></div></div>
        <div class="row"><button class="btn" data-act="timer-add">+15s</button><button class="btn" data-act="timer-skip">${t('timer.skip')}</button></div>
      </div><div class="bar thin"><i></i></div>`;
    el.hidden = false;
    clearInterval(this.iv);
    this.iv = setInterval(() => this.tick(), 250);
    this.tick();
  },
  add(s) { this.end += s * 1000; this.total += s * 1000; this.tick(); },
  stop() { clearInterval(this.iv); this.iv = 0; $('#timer').hidden = true; },
  tick() {
    const left = Math.max(0, this.end - Date.now());
    if (left <= 0) { this.stop(); beep(); navigator.vibrate?.([200, 100, 200]); toast(t('timer.done')); return; }
    const s = Math.ceil(left / 1000), el = $('#timer');
    el.querySelector('.timer-n').textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`;
    el.querySelector('.bar i').style.width = `${(1 - left / this.total) * 100}%`;
  },
};

function confetti() {
  if (reduceMotion) return;
  const c = $('#confetti'), g = c.getContext('2d'), r = devicePixelRatio || 1;
  const W = (c.width = innerWidth * r), H = (c.height = innerHeight * r);
  const cols = ['#ff8a5b', '#f04e86', '#7c5cff', '#2fb5ff', '#16c79a', '#ffc23d'];
  const ps = Array.from({ length: 140 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.4,
    vx: (Math.random() - 0.5) * 16 * r, vy: (-Math.random() * 16 - 4) * r,
    s: (4 + Math.random() * 5) * r, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3,
  }));
  const t0 = performance.now();
  c.classList.add('on');
  (function frame(now) {
    const el = now - t0;
    g.clearRect(0, 0, W, H);
    g.globalAlpha = Math.max(0, 1 - el / 1600);
    ps.forEach(p => {
      p.vy += 0.4 * r; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.a += p.va;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
    });
    if (el < 1600) requestAnimationFrame(frame); else { g.clearRect(0, 0, W, H); c.classList.remove('on'); }
  })(t0);
}

function checkAchievements() {
  const m = metrics();
  let changed = false;
  for (const a of ACHIEVEMENTS) {
    if (!S.achievements[a.id] && a.test(m)) {
      S.achievements[a.id] = todayKey();
      changed = true;
      toast(t('ach.unlocked', { name: t('ach.' + a.id) }));
    }
  }
  if (changed) commit();
}

/* Returns true when this set beats the stored best. The first set of an exercise just sets the baseline. */
function checkPR(name, kg, reps, k) {
  const v = e1rm(+kg, +reps);
  const key = name.trim().toLowerCase();
  if (!v || !key) return false;
  const cur = S.prs[key];
  if (cur && v <= cur.e1rm) return false;
  S.prs[key] = { name: name.trim(), kg: +kg, reps: +reps, e1rm: Math.round(v * 10) / 10, date: k };
  if (cur) {
    S.stats.prCount = (S.stats.prCount || 0) + 1;
    toast(t('toast.pr', { name: name.trim(), kg: fmtKg(kg), reps }));
    confetti();
    return true;
  }
  return false;
}

function tickSet(k, i, j, done) {
  update(() => {
    const x = ensureDay(k).ex[i], s = x.sets[j];
    s.done = done;
    if (done) UI.flash = `${k}-${i}-${j}`;
    if (done) { Timer.start(x.rest, x.name); checkPR(x.name, s.kg, s.reps, k); }
  });
}

/* If every set was finished last time, suggest a little more. */
function overloadHint(k, x) {
  const name = x.name.trim().toLowerCase();
  if (!name || !x.sets.length) return null;
  const keys = Object.keys(S.log).filter(q => q < k && S.log[q].ex).sort().reverse();
  for (const q of keys) {
    const prev = S.log[q].ex.find(y => y.name.trim().toLowerCase() === name);
    if (!prev) continue;
    if (!prev.sets.length || !prev.sets.every(s => s.done)) return null;
    const max = (arr, f) => Math.max(...arr.map(s => +s[f] || 0));
    const date = fmtShort(parseKey(q));
    const topKg = max(prev.sets, 'kg');
    if (topKg > 0) {
      if (max(x.sets, 'kg') > topKg) return null;
      return { text: t('hint.kg', { kg: fmtKg(topKg), next: fmtKg(topKg + 2.5), date }), kg: topKg + 2.5 };
    }
    const topReps = max(prev.sets, 'reps');
    if (max(x.sets, 'reps') > topReps) return null;
    return { text: t('hint.reps', { reps: topReps, next: topReps + 1, date }), reps: topReps + 1 };
  }
  return null;
}

function knownExercises() {
  const s = new Set(KNOWN_EXERCISES);
  S.plan.forEach(d => d.exercises.forEach(x => s.add(x.name)));
  Object.values(S.log).forEach(e => (e.ex || []).forEach(x => s.add(x.name)));
  return [...s].filter(Boolean).sort();
}

/* ================= Charts ================= */

function lineChart(points, { unit = '', label = '', w = 600, h = 220 } = {}) {
  if (points.length < 2) return `<p class="muted small">${t('chart.need')}</p>`;
  const px = 44, top = 14, bottom = 26;
  const vals = points.map(p => p[1]);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min = Math.max(0, min - 1); max += 1; }
  const X = i => px + (i / (points.length - 1)) * (w - px - 12);
  const Y = v => top + (1 - (v - min) / (max - min)) * (h - top - bottom);
  const pts = points.map((p, i) => `${X(i).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  const area = `${X(0).toFixed(1)},${h - bottom} ${pts} ${X(points.length - 1).toFixed(1)},${h - bottom}`;
  const lab = k => fmtShort(parseKey(k));
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
    <line x1="${px}" x2="${w - 12}" y1="${Y(max)}" y2="${Y(max)}" class="grid"/>
    <line x1="${px}" x2="${w - 12}" y1="${Y(min)}" y2="${Y(min)}" class="grid"/>
    <polygon points="${area}" class="area"/>
    <polyline points="${pts}" class="line" pathLength="1"/>
    ${points.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="3.5"><title>${lab(p[0])}: ${fmtKg(p[1])} ${unit}</title></circle>`).join('')}
    <text x="${px - 8}" y="${Y(max) + 4}" text-anchor="end">${fmtNum(max)}</text>
    <text x="${px - 8}" y="${Y(min) + 4}" text-anchor="end">${fmtNum(min)}</text>
    <text x="${X(0)}" y="${h - 6}">${lab(points[0][0])}</text>
    <text x="${X(points.length - 1)}" y="${h - 6}" text-anchor="end">${lab(points[points.length - 1][0])}</text>
  </svg>`;
}

function heatmap() {
  const tk = todayKey(), first = firstLogKey();
  const start = addDays(weekStart(new Date()), -7 * 25);
  let cells = '';
  for (let n = 0; n < 26 * 7; n++) {
    const d = addDays(start, n), k = dkey(d);
    if (k > tk) { cells += '<span class="hm fut"></span>'; continue; }
    const hol = HOLIDAYS[k], p = dayProgress(k);
    let cls;
    if (!first || k < first) cls = hol ? 'hol' : 'pre';
    else if (p.total === 0) cls = hol ? 'hol' : 'rest';
    else if (p.done === p.total) cls = 'l3';
    else if (p.pct >= 0.5) cls = 'l2';
    else if (p.done > 0) cls = 'l1';
    else cls = hol ? 'hol' : 'l0';
    const label = `${fmtDate(d)}${hol ? ' · ' + hol : ''} · ${p.total ? Math.round(p.pct * 100) + '%' : t('day.rest')}`;
    cells += `<a class="hm ${cls}" href="#/day/${k}" title="${esc(label)}" aria-label="${esc(label)}"></a>`;
  }
  return `<div class="heatmap-wrap"><div class="heatmap">${cells}</div></div>
    <div class="legend small muted"><span>${t('hm.less')}</span><i class="hm l0"></i><i class="hm l1"></i><i class="hm l2"></i><i class="hm l3"></i><span>${t('hm.more')}</span><i class="hm hol"></i><span>${t('hm.holiday')}</span></div>`;
}

const bar = (pct, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.min(100, Math.max(0, pct))}%"></i></div>`;

/* ================= Views ================= */

VIEWS.week = arg => {
  const ws = weekStart(arg ? parseKey(arg) : new Date());
  const tk = todayKey();
  const isThis = dkey(ws) === dkey(weekStart(new Date()));
  let tot = 0, dn = 0;
  const cells = [...Array(7)].map((_, i) => {
    const d = addDays(ws, i), k = dkey(d), v = dayView(k), p = dayProgress(k), hol = HOLIDAYS[k];
    tot += p.total; dn += p.done;
    const names = v.ex.slice(0, 5).map(x => `<li>${esc(x.name)}</li>`).join('')
      + (v.ex.length > 5 ? `<li class="muted">${t('week.more', { n: v.ex.length - 5 })}</li>` : '');
    const cls = [k === tk && 'is-today', p.rest && 'is-rest', p.total && p.done === p.total && 'is-done'].filter(Boolean).join(' ');
    return `<li style="--h:${HUES[i]};--i:${i}"><a class="day-cell ${cls}" href="#/day/${k}">
      <div class="dc-top"><span class="dc-dow">${t('dow')[i]}</span><span class="dc-date">${fmtShort(d)}</span></div>
      <div class="dc-title">${esc(v.title || (p.rest ? t('day.rest') : t('day.untitled')))}</div>
      ${hol ? `<span class="tag">${esc(hol)}</span>` : ''}
      ${p.rest ? `<p class="muted small">${t('week.restDay')}</p>` : `<ul class="dc-ex">${names}</ul>
      <div class="dc-foot">${bar(p.pct * 100)}<span class="small muted">${p.done}/${p.total}</span></div>`}
    </a></li>`;
  }).join('');
  const pct = tot ? Math.round((dn / tot) * 100) : 0;
  return `
  <section class="page-head">
    <div><h1>${isThis ? t('week.thisWeek') : t('week.title')}</h1><p class="muted">${fmtDate(ws)} – ${fmtDate(addDays(ws, 6))}</p></div>
    <div class="row">
      <button class="icon-btn" data-act="nav-week" data-day="${dkey(addDays(ws, -7))}" aria-label="${t('week.prev')}">‹</button>
      ${isThis ? '' : `<button class="btn" data-act="nav-week" data-day="${tk}">${t('week.today')}</button>`}
      <button class="icon-btn" data-act="nav-week" data-day="${dkey(addDays(ws, 7))}" aria-label="${t('week.next')}">›</button>
    </div>
  </section>
  <section class="stats">
    <div class="stat wide hero"><div class="label">${t('week.progress')}</div><div class="stat-v">${pct}<small>%</small></div>${bar(pct, 'lg')}<div class="small muted">${t('week.sets', { d: dn, t: tot })}</div></div>
    <div class="stat"><div class="label">${t('week.volume')}</div><div class="stat-v">${fmtNum(weekVolume(ws))}<small> kg</small></div></div>
    <div class="stat"><div class="label">${t('week.streak')}</div><div class="stat-v">${streaks().cur}<small> ${t('common.days')}</small></div></div>
  </section>
  <ol class="week-grid">${cells}</ol>
  <section class="row end mt">
    <button class="btn" data-act="share-week" data-day="${dkey(ws)}">${t('week.share')}</button>
    <a class="btn" href="#/settings">${t('week.templates')}</a>
  </section>`;
};

function exBlock(k, x, n, len, moveOpts) {
  const hint = overloadHint(k, x), pr = S.prs[x.name.trim().toLowerCase()];
  const done = x.sets.filter(s => s.done).length;
  const a = `data-day="${k}" data-i="${n}"`;
  const fl = UI.flash && UI.flash.startsWith(`${k}-${n}-`) ? UI.flash : '';
  const allDone = done === x.sets.length && done;
  return `<article class="ex${allDone ? ' is-done' : ''}${fl && allDone ? ' cheer' : ''}" style="--i:${n}" data-ex="${n}" data-day="${k}" data-id="ex-${esc(x.id || x.name + n)}">
    <header class="ex-head">
      <span class="handle" title="${t('day.drag')}" aria-hidden="true">⠿</span>
      <input class="ex-name" data-fk="exn-${k}-${n}" data-change="ex-name" ${a} value="${esc(x.name)}" aria-label="${t('day.exName')}">
      <span class="small muted nowrap">${done}/${x.sets.length}</span>
      <details class="menu"><summary class="icon-btn" aria-label="${t('day.more')}">⋯</summary>
        <div class="menu-pop">
          <button data-act="ex-move-by" data-by="-1" ${a} ${n === 0 ? 'disabled' : ''}>${t('day.up')}</button>
          <button data-act="ex-move-by" data-by="1" ${a} ${n === len - 1 ? 'disabled' : ''}>${t('day.down')}</button>
          <label>${t('day.moveTo')}<select data-change="ex-move" ${a}><option value="">—</option>${moveOpts}</select></label>
          <label>${t('day.restSec')}<input type="number" min="0" step="15" data-change="ex-rest" ${a} value="${x.rest || S.settings.restSec}"></label>
          <button class="danger-text" data-act="ex-del" ${a}>${t('day.remove')}</button>
        </div>
      </details>
    </header>
    ${hint ? `<p class="hint">${esc(hint.text)} <button class="link" data-act="hint-apply" ${a} data-kg="${hint.kg || ''}" data-reps="${hint.reps || ''}">${t('hint.apply')}</button></p>` : ''}
    ${pr ? `<p class="small muted">${t('day.pr', { kg: fmtKg(pr.kg), reps: pr.reps, date: fmtShort(parseKey(pr.date)) })}</p>` : ''}
    <div class="sets">${x.sets.map((s, j) => `
      <div class="set${s.done ? ' done' : ''}${fl === `${k}-${n}-${j}` ? ' pop' : ''}${UI.newSet === `${k}-${n}-${j}` ? ' is-new' : ''}">
        <label class="check"><input type="checkbox" data-change="set-done" ${a} data-j="${j}" ${s.done ? 'checked' : ''} aria-label="${t('day.setN', { n: j + 1 })}"><span></span></label>
        <span class="set-n">${j + 1}</span>
        <input type="number" inputmode="decimal" min="0" step="0.5" data-fk="kg-${k}-${n}-${j}" data-change="set-kg" ${a} data-j="${j}" value="${s.kg}" aria-label="kg">
        <span class="unit">kg</span><span class="x">×</span>
        <input type="number" inputmode="numeric" min="0" step="1" data-fk="reps-${k}-${n}-${j}" data-change="set-reps" ${a} data-j="${j}" value="${s.reps}" aria-label="${t('day.reps')}">
        <span class="unit">${t('day.reps')}</span>
      </div>`).join('')}
    </div>
    <div class="row ex-foot">
      <button class="link" data-act="set-add" ${a}>${t('day.addSet')}</button>
      ${x.sets.length > 1 ? `<button class="link" data-act="set-del" ${a}>${t('day.delSet')}</button>` : ''}
    </div>
  </article>`;
}

function dailyBlock(k) {
  const e = S.log[k] || {}, goal = waterGoal(k), w = e.water || 0;
  return `<section class="block">
    <h2>${t('daily.title')}</h2>
    <div class="grid2">
      <div class="tracker water">
        <div class="row between"><span class="label">${t('daily.water')}</span><span class="small muted">${fmtNum(w)} / ${fmtNum(goal)} ml</span></div>
        ${bar((w / goal) * 100)}
        <div class="row wrap">
          <button class="btn" data-act="water" data-day="${k}" data-v="250">${t('daily.glass')}</button>
          <button class="btn" data-act="water" data-day="${k}" data-v="500">${t('daily.bottle')}</button>
          <button class="icon-btn" data-act="water" data-day="${k}" data-v="-250" aria-label="${t('daily.less')}">−</button>
        </div>
        <label class="toggle"><input type="checkbox" data-change="hot" data-day="${k}" ${e.hot ? 'checked' : ''}><span></span>${t('daily.hot')}</label>
      </div>
      <div class="tracker steps">
        <label class="field"><span class="label">${t('daily.steps')}</span>
          <input type="number" min="0" step="100" inputmode="numeric" data-fk="steps-${k}" data-change="steps" data-day="${k}" value="${e.steps || ''}" placeholder="0"></label>
        ${bar(((e.steps || 0) / (S.settings.stepGoal || 8000)) * 100)}
        <p class="small muted">${t('daily.stepGoal', { n: fmtNum(S.settings.stepGoal || 8000) })}</p>
      </div>
    </div>
  </section>`;
}

VIEWS.day = arg => {
  const k = arg || todayKey(), d = parseKey(k), wd = dowIdx(d);
  const v = dayView(k), p = dayProgress(k), e = S.log[k] || {}, hol = HOLIDAYS[k];
  const pct = Math.round(p.pct * 100), ws = weekStart(d);
  const moveOpts = [...Array(7)].map((_, n) => {
    const k2 = dkey(addDays(ws, n));
    return k2 === k ? '' : `<option value="${k2}">${t('dow')[n]} ${fmtShort(parseKey(k2))}</option>`;
  }).join('');
  return `
  <section class="page-head">
    <div>
      <a class="back small" href="#/week/${dkey(ws)}">${t('day.back')}</a>
      <h1>${t('dowLong')[wd]} <span class="muted">${fmtDate(d)}</span></h1>
      ${hol ? `<span class="tag">${esc(hol)}</span>` : ''}
    </div>
    <div class="row">
      <button class="icon-btn" data-act="nav-day" data-day="${dkey(addDays(d, -1))}" aria-label="${t('day.prev')}">‹</button>
      <button class="icon-btn" data-act="nav-day" data-day="${dkey(addDays(d, 1))}" aria-label="${t('day.next')}">›</button>
    </div>
  </section>
  <div class="day-layout" style="--h:${HUES[wd]}">
  <div class="day-main">
  <section class="day-summary card">
    <input class="title-input" data-fk="title-${k}" data-change="day-title" data-day="${k}" value="${esc(v.title)}" placeholder="${p.rest ? t('day.rest') : t('day.titlePh')}" aria-label="${t('day.titleLabel')}">
    ${bar(pct, 'lg')}
    <div class="row between small muted"><span>${t('week.sets', { d: p.done, t: p.total })}</span><span>${pct}%</span></div>
    <div class="row wrap toolbar">
      ${p.total ? `<button class="btn primary" data-act="wm-start" data-day="${k}">${t('day.start')}</button>` : ''}
      ${e.swapped
        ? `<button class="btn" data-act="rain-undo" data-day="${k}">${t('day.rainUndo')}</button>`
        : `<button class="btn" data-act="rain" data-day="${k}">${t('day.rain')}</button>`}
      <button class="btn" data-act="save-plan" data-day="${k}">${t('day.savePlan', { d: t('dowLong')[wd] })}</button>
      <button class="btn" data-act="plates" data-day="${k}">${t('day.plates')}</button>
    </div>
  </section>
  <section class="ex-list">
    ${v.ex.length ? v.ex.map((x, n) => exBlock(k, x, n, v.ex.length, moveOpts)).join('') : `<p class="empty">${t('day.empty')}</p>`}
    <form class="add-ex row" data-form="add-ex" data-day="${k}">
      <input name="name" list="ex-names" required placeholder="${t('day.addPh')}" aria-label="${t('day.addPh')}" data-fk="addex">
      <button class="btn">${t('day.add')}</button>
    </form>
    <datalist id="ex-names">${knownExercises().map(n => `<option value="${esc(n)}">`).join('')}</datalist>
  </section>
  </div>
  <aside class="day-side">
  <section class="block">
    <h2>${t('day.session')}</h2>
    <div class="field"><span class="label">${t('day.rpe')}</span>
      <div class="seg">${[...Array(10)].map((_, n) => `<button class="${e.rpe === n + 1 ? 'on' : ''}" data-act="rpe" data-day="${k}" data-v="${n + 1}" aria-pressed="${e.rpe === n + 1}">${n + 1}</button>`).join('')}</div>
      <p class="small muted">${t('day.rpeHelp')}</p></div>
    <label class="field"><span class="label">${t('day.note')}</span>
      <textarea data-fk="note-${k}" data-change="note" data-day="${k}" rows="3" placeholder="${t('day.notePh')}">${esc(e.note || '')}</textarea></label>
  </section>
  ${dailyBlock(k)}
  </aside>
  </div>`;
};

VIEWS.progress = () => {
  const m = metrics();
  const ws0 = weekStart(new Date());
  const vol = [...Array(12)].map((_, i) => { const ws = addDays(ws0, -7 * (11 - i)); return [dkey(ws), weekVolume(ws)]; });
  const prs = Object.values(S.prs).sort((a, b) => b.date.localeCompare(a.date) || b.e1rm - a.e1rm);
  return `
  <section class="page-head"><div><h1>${t('prog.title')}</h1><p class="muted">${t('prog.sub')}</p></div></section>
  <section class="stats">
    <div class="stat"><div class="label">${t('prog.cur')}</div><div class="stat-v">${m.cur}<small> ${t('common.days')}</small></div></div>
    <div class="stat"><div class="label">${t('prog.best')}</div><div class="stat-v">${m.best}<small> ${t('common.days')}</small></div></div>
    <div class="stat"><div class="label">${t('prog.sessions')}</div><div class="stat-v">${m.completed}</div></div>
    <div class="stat"><div class="label">${t('prog.lifted')}</div><div class="stat-v">${(m.volume / 1000).toFixed(1)}<small> t</small></div></div>
  </section>
  <div class="bento">
  <section class="block span2"><h2>${t('prog.consistency')}</h2>${heatmap()}</section>
  <section class="block span2"><h2>${t('prog.volume')}</h2><p class="small muted">${t('prog.volumeHelp')}</p>${lineChart(vol, { unit: 'kg', label: t('prog.volume'), w: 1000, h: 240 })}</section>
  <section class="block"><h2>${t('prog.prs')}</h2>
    ${prs.length ? `<ul class="list">${prs.map(p => `<li><span>${esc(p.name)}</span><span>${fmtKg(p.kg)} kg × ${p.reps}</span><span class="muted small">${t('prog.e1rm', { n: fmtKg(p.e1rm) })}</span><span class="muted small">${fmtDate(parseKey(p.date))}</span></li>`).join('')}</ul>`
      : `<p class="muted">${t('prog.noPrs')}</p>`}
  </section>
  <section class="block"><h2>${t('prog.badges')}</h2>
    <ul class="ach">${ACHIEVEMENTS.map(a => { const at = S.achievements[a.id]; return `<li class="${at ? 'got' : ''}"><span class="dot" aria-hidden="true"></span><div><b>${t('ach.' + a.id)}</b><p class="small muted">${t('ach.' + a.id + '.d')}</p></div><span class="small muted">${at ? fmtDate(parseKey(at)) : t('prog.locked')}</span></li>`; }).join('')}</ul>
  </section>
  </div>`;
};

VIEWS.body = () => {
  const k = todayKey(), b = S.body[k] || {}, e = S.log[k] || {};
  const wkeys = Object.keys(S.body).filter(q => +S.body[q].weight > 0).sort();
  const last = wkeys.length ? +S.body[wkeys[wkeys.length - 1]].weight : 0;
  const h = +S.settings.heightCm;
  const bmi = h && last ? last / (h / 100) ** 2 : 0;
  const cat = !bmi ? '' : bmi < 18.5 ? 'under' : bmi < 23 ? 'normal' : bmi < 25 ? 'over' : 'obese';
  const food = e.food || [];
  const kcal = food.reduce((s, f) => s + (+f.kcal || 0), 0), prot = food.reduce((s, f) => s + (+f.p || 0), 0);
  const pTarget = last ? Math.round(last * 1.6) : 0;
  const numField = (f, label, unit, step) => `<label class="field"><span class="label">${label}</span><div class="inline">
      <input type="number" step="${step}" min="0" inputmode="decimal" data-fk="body-${f}" data-change="body" data-f="${f}" data-day="${k}" value="${b[f] || ''}">
      <span class="unit">${unit}</span></div></label>`;
  return `
  <section class="page-head"><div><h1>${t('body.title')}</h1><p class="muted">${t('body.today')} · ${fmtDate(new Date())}</p></div></section>
  <div class="bento">
  <section class="block">
    <h2>${t('body.checkin')}</h2>
    <div class="grid2">${numField('weight', t('body.weight'), 'kg', 0.1)}${numField('sleep', t('body.sleep'), 'h', 0.5)}</div>
    <div class="grid2">${['mood', 'energy'].map(f => `<div class="field"><span class="label">${t('body.' + f)}</span>
      <div class="seg">${[1, 2, 3, 4, 5].map(n => `<button class="${b[f] === n ? 'on' : ''}" data-act="body-seg" data-f="${f}" data-v="${n}" data-day="${k}" aria-pressed="${b[f] === n}">${n}</button>`).join('')}</div></div>`).join('')}</div>
  </section>
  <section class="block bmi">
    <h2>BMI</h2>${bmi
      ? `<div class="stat-v">${bmi.toFixed(1)}</div><p><span class="tag bmi-${cat}">${t('bmi.' + cat)}</span></p><p class="small muted">${t('bmi.note')}</p>`
      : `<p class="muted">${t('bmi.need')}</p><a class="link" href="#/settings">${t('nav.settings')}</a>`}
  </section>
  <section class="block span2"><h2>${t('body.trend')}</h2>${lineChart(wkeys.slice(-30).map(q => [q, +S.body[q].weight]), { unit: 'kg', label: t('body.trend') })}</section>
  <section class="block">
    <h2>${t('food.title')}</h2>
    <div class="row between small"><span>${t('food.kcal', { n: fmtNum(kcal) })}</span><span>${t('food.protein', { n: fmtNum(prot), t: pTarget || '—' })}</span></div>
    ${pTarget ? bar((prot / pTarget) * 100) : ''}
    <div class="chips">${FOODS.map((f, n) => `<button class="chip" data-act="food-add" data-day="${k}" data-n="${n}">${esc(f.name)} <span class="muted">${f.kcal}</span></button>`).join('')}</div>
    <form class="row wrap" data-form="food-custom" data-day="${k}">
      <input name="name" required placeholder="${t('food.name')}" aria-label="${t('food.name')}" class="grow">
      <input name="kcal" type="number" min="0" placeholder="kcal" aria-label="kcal" class="w-s">
      <input name="p" type="number" min="0" placeholder="${t('food.p')}" aria-label="${t('food.p')}" class="w-s">
      <button class="btn">${t('day.add')}</button>
    </form>
    ${food.length ? `<ul class="list">${food.map((f, n) => `<li><span>${esc(f.name)}</span><span class="muted small">${fmtNum(f.kcal)} kcal · ${fmtNum(f.p)} g</span><button class="icon-btn" data-act="food-del" data-day="${k}" data-n="${n}" aria-label="${t('day.remove')}">×</button></li>`).join('')}</ul>` : ''}
    <p class="small muted">${t('food.note')}</p>
  </section>
  ${dailyBlock(k)}
  </div>`;
};

function nextDateFor(i) { const td = new Date(); return dkey(addDays(td, (i - dowIdx(td) + 7) % 7)); }

function shortcutsHtml() {
  const rows = [['1 – 5', 'keys.tabs'], ['← →', 'keys.arrows'], ['Space', 'keys.space'], ['W', 'keys.w'], ['T', 'keys.t'], ['?', 'keys.help'], ['Esc', 'keys.esc']];
  return `<ul class="list keys">${rows.map(([k, d]) => `<li><kbd>${k}</kbd><span class="muted">${t(d)}</span></li>`).join('')}</ul>`;
}

VIEWS.settings = () => {
  const s = S.settings;
  const numField = (key, label, unit, step) => `<label class="field"><span class="label">${label}</span><div class="inline">
      <input type="number" min="0" step="${step}" data-fk="set-${key}" data-change="setting" data-key="${key}" value="${s[key] || ''}">
      <span class="unit">${unit}</span></div></label>`;
  return `
  <section class="page-head"><div><h1>${t('settings.title')}</h1></div></section>
  <div class="bento">
  <section class="block span2"><h2>${t('settings.profile')}</h2>
    <div class="grid3">${numField('heightCm', t('settings.height'), 'cm', 1)}${numField('restSec', t('settings.rest'), 's', 15)}${numField('waterGoal', t('settings.water'), 'ml', 250)}${numField('stepGoal', t('settings.steps'), t('daily.stepsUnit'), 500)}${numField('bar', t('settings.bar'), 'kg', 2.5)}</div>
  </section>
  <section class="block span2"><h2>${t('settings.plan')}</h2>
    <p class="muted small">${t('settings.planHelp')}</p>
    <ul class="list">${S.plan.map((d, i) => `<li style="--h:${HUES[i]}"><span class="w-dow">${t('dowLong')[i]}</span><span class="grow">${esc(d.title || (d.exercises.length ? t('day.untitled') : t('day.rest')))}</span><span class="muted small">${t('settings.exCount', { n: d.exercises.length })}</span>
      <span class="row"><a class="link" href="#/day/${nextDateFor(i)}">${t('settings.edit')}</a>${d.exercises.length ? `<button class="link" data-act="plan-rest" data-i="${i}">${t('settings.makeRest')}</button>` : ''}</span></li>`).join('')}</ul>
    <h3>${t('settings.templates')}</h3>
    <ul class="list">${Object.entries(TEMPLATES).map(([id, tp]) => `<li><div class="grow"><b>${esc(tp.name)}</b><p class="small muted">${esc(tp.desc)}</p></div><button class="btn" data-act="load-template" data-t="${id}">${t('settings.load')}</button></li>`).join('')}</ul>
  </section>
  <section class="block"><h2>${t('sync.title')}</h2>${Sync.settingsHtml()}</section>
  <section class="block"><h2>${t('backup.title')}</h2><p class="muted small">${t('backup.help')}</p>
    <div class="row wrap"><button class="btn" data-act="export">${t('backup.export')}</button>
    <label class="btn">${t('backup.import')}<input type="file" accept="application/json,.json" data-change="import" hidden></label></div>
  </section>
  <section class="block"><h2>${t('keys.title')}</h2>${shortcutsHtml()}</section>
  <section class="block"><h2>${t('settings.danger')}</h2><p class="muted small">${t('settings.resetHelp')}</p><button class="btn danger" data-act="reset">${t('settings.reset')}</button></section>
  </div>`;
};

/* ================= Workout mode ================= */

function renderWorkout() {
  const box = $('#wm');
  const e = UI.wm && S.log[UI.wm.k];
  if (!UI.wm || !e || !e.ex || !e.ex.length) {
    UI.wm = null; box.hidden = true; box.innerHTML = ''; document.body.classList.remove('wm-open'); return;
  }
  const k = UI.wm.k, i = (UI.wm.i = Math.min(Math.max(0, UI.wm.i), e.ex.length - 1));
  const x = e.ex[i], p = dayProgress(k), j = x.sets.findIndex(s => !s.done);
  const all = p.done === p.total;
  const anim = box.hidden ? ' wm-enter' : UI.wm.shown !== (all ? -1 : i) ? ' wm-slide' : '';
  UI.wm.shown = all ? -1 : i;
  box.hidden = false;
  document.body.classList.add('wm-open');
  box.style.setProperty('--h', HUES[dowIdx(parseKey(k))]);
  box.innerHTML = `<div class="wm-in${anim}">
    <header class="wm-top">
      <button class="icon-btn" data-act="wm-close" aria-label="${t('common.close')}">×</button>
      <div class="wm-prog">${bar(p.pct * 100)}<span class="small muted">${t('week.sets', { d: p.done, t: p.total })}</span></div>
    </header>
    ${all ? `<div class="wm-main center">
        <p class="muted">${esc(e.title || '')}</p>
        <h2 class="wm-name">${t('wm.complete')}</h2>
        <p class="muted">${t('wm.summary', { v: fmtNum(dayVolume(k)), n: p.total })}</p>
        <div class="row center wrap"><button class="btn primary" data-act="share-week" data-day="${dkey(weekStart(parseKey(k)))}">${t('week.share')}</button><button class="btn" data-act="wm-close">${t('wm.finish')}</button></div>
      </div>` : `<div class="wm-main">
        <p class="muted small">${t('wm.exOf', { n: i + 1, t: e.ex.length })}</p>
        <h2 class="wm-name">${esc(x.name)}</h2>
        <div class="wm-sets">${x.sets.map((s, n) => `<span class="pill${s.done ? ' done' : ''}${n === j ? ' cur' : ''}${UI.flash === `${k}-${i}-${n}` ? ' pop' : ''}">${fmtKg(s.kg)} × ${s.reps}</span>`).join('')}</div>
        ${j < 0 ? `<p class="muted">${t('wm.exDone')}</p>${i < e.ex.length - 1 ? `<button class="btn primary big" data-act="wm-next">${t('wm.nextEx')}</button>` : ''}` : `
        <p class="label">${t('wm.setOf', { n: j + 1, t: x.sets.length })}</p>
        <div class="steppers">
          <div class="stepper"><button data-act="wm-adj" data-f="kg" data-v="-2.5" aria-label="−2.5 kg">−</button><div><b>${fmtKg(x.sets[j].kg)}</b><span>kg</span></div><button data-act="wm-adj" data-f="kg" data-v="2.5" aria-label="+2.5 kg">+</button></div>
          <div class="stepper"><button data-act="wm-adj" data-f="reps" data-v="-1" aria-label="−1">−</button><div><b>${x.sets[j].reps}</b><span>${t('day.reps')}</span></div><button data-act="wm-adj" data-f="reps" data-v="1" aria-label="+1">+</button></div>
        </div>
        <button class="btn primary big" data-act="wm-done">${t('wm.doneSet')}</button>`}
      </div>
      <footer class="row between wm-foot">
        <button class="btn" data-act="wm-go" data-by="-1" ${i === 0 ? 'disabled' : ''}>${t('wm.prev')}</button>
        <button class="btn" data-act="wm-go" data-by="1" ${i === e.ex.length - 1 ? 'disabled' : ''}>${t('wm.next')}</button>
      </footer>`}
  </div>`;
}

function wmDone() {
  if (!UI.wm) return;
  const e = S.log[UI.wm.k], x = e.ex[UI.wm.i], j = x.sets.findIndex(s => !s.done);
  if (j < 0) return;
  tickSet(UI.wm.k, UI.wm.i, j, true);
  if (x.sets.every(s => s.done) && UI.wm.i < e.ex.length - 1) UI.wm.i++;
}

/* ================= Share card ================= */

async function shareWeek(wsKey) {
  const ws = weekStart(parseKey(wsKey));
  try { await document.fonts.ready; } catch (e) { /* fine */ }
  const W = 1080, H = 1350, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d'), F = '"Be Vietnam Pro", system-ui, sans-serif';
  g.fillStyle = '#15131f'; g.fillRect(0, 0, W, H);
  const dayCols = ['#ff7f6e', '#ffa53d', '#c9c63a', '#2fcf8f', '#2fb5ff', '#6f86ff', '#d062f0'];
  dayCols.forEach((c, i) => { g.fillStyle = c; g.fillRect((W / 7) * i, 0, W / 7 + 1, 14); });
  const text = (s, x, y, size, color, weight = 400, align = 'left') => { g.font = `${weight} ${size}px ${F}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); };
  const rr = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };

  text('health notes', 80, 110, 32, '#8f96a0', 500);
  text(t('share.week'), 80, 205, 76, '#ffffff', 500);
  text(`${fmtDate(ws)} – ${fmtDate(addDays(ws, 6))}`, 80, 262, 34, '#b3b9c1');
  let y = 360, tot = 0, dn = 0;
  for (let i = 0; i < 7; i++) {
    const k = dkey(addDays(ws, i)), v = dayView(k), p = dayProgress(k);
    tot += p.total; dn += p.done;
    const title = v.title || (p.rest ? t('day.rest') : t('day.untitled'));
    text(t('dow')[i], 80, y, 34, dayCols[i], 600);
    text(title.length > 20 ? title.slice(0, 19) + '…' : title, 200, y, 32, '#8f96a0');
    if (p.total) {
      g.fillStyle = 'rgba(255,255,255,0.1)'; rr(600, y - 16, 300, 12, 6);
      g.fillStyle = dayCols[i]; if (p.pct > 0) rr(600, y - 16, Math.max(12, 300 * p.pct), 12, 6);
      text(`${Math.round(p.pct * 100)}%`, 1000, y, 30, p.pct === 1 ? dayCols[i] : '#9a96b0', 500, 'right');
    }
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(80, y + 38, W - 160, 2);
    y += 104;
  }
  const stats = [[`${dn}/${tot}`, t('share.sets')], [`${fmtNum(weekVolume(ws))} kg`, t('share.volume')], [`${streaks().cur}`, t('share.streak')]];
  stats.forEach(([v, l], n) => { const x = 80 + n * 320; text(v, x, 1180, 56, '#ffffff', 500); text(l, x, 1228, 28, '#8f96a0'); });

  c.toBlob(blob => {
    const url = URL.createObjectURL(blob), name = `week-${wsKey}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    const buttons = [{ label: t('share.download'), fn: () => { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); } }];
    if (canShare) buttons.push({ label: t('share.share'), cls: 'primary', fn: () => navigator.share({ files: [file], title: t('share.week') }).catch(() => {}) });
    Modal.open(`<h2>${t('share.title')}</h2><p class="muted small">${t('share.help')}</p><img class="share-img" src="${url}" alt="${t('share.alt')}">`, buttons);
  }, 'image/png');
}

/* ================= Plate calculator ================= */

function plateCalc(target) {
  const barKg = +S.settings.bar || 20;
  let side = (target - barKg) / 2;
  if (side < 0) return null;
  const out = [];
  for (const p of S.settings.plates) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return { out, left: Math.round(side * 2 * 100) / 100 };
}

function openPlates(k) {
  const top = Math.max(0, ...dayView(k).ex.flatMap(x => x.sets.map(s => +s.kg || 0))) || 60;
  Modal.open(`<h2>${t('plates.title')}</h2>
    <label class="field"><span class="label">${t('plates.target')}</span><div class="inline"><input type="number" id="plate-in" step="2.5" min="0" value="${top}"><span class="unit">kg</span></div></label>
    <p class="small muted">${t('plates.bar', { n: fmtKg(S.settings.bar) })}</p><div id="plate-out" aria-live="polite"></div>`);
  const upd = () => {
    const r = plateCalc(num($('#plate-in').value)), out = $('#plate-out');
    if (!r) { out.innerHTML = `<p class="muted">${t('plates.under')}</p>`; return; }
    out.innerHTML = r.out.length
      ? `<div class="plates" aria-hidden="true"><span class="bar-end"></span>${r.out.map(p => `<span class="plate" style="--h:${36 + p * 3.2}px">${fmtKg(p)}</span>`).join('')}</div>
         <p>${t('plates.each', { list: r.out.map(fmtKg).join(' + ') })}</p>${r.left ? `<p class="small muted">${t('plates.left', { n: fmtKg(r.left) })}</p>` : ''}`
      : `<p class="muted">${t('plates.empty')}</p>`;
  };
  $('#plate-in').addEventListener('input', upd);
  upd();
}

/* ================= Actions ================= */

const dayOf = el => el.dataset.day;
const exOf = el => ensureDay(dayOf(el)).ex[+el.dataset.i];

Object.assign(ACTIONS, {
  'nav-week': el => go('week/' + dayOf(el)),
  'nav-day': el => go('day/' + dayOf(el)),
  'modal-btn': el => { const b = Modal.btns[+el.dataset.b]; Modal.close(); if (b && b.fn) b.fn(); },
  'modal-close': () => Modal.close(),
  'timer-add': () => Timer.add(15),
  'timer-skip': () => Timer.stop(),

  'wm-start': el => {
    const k = dayOf(el);
    update(() => ensureDay(k));
    const ex = S.log[k].ex;
    const i = ex.findIndex(x => x.sets.some(s => !s.done));
    UI.wm = { k, i: i < 0 ? 0 : i };
  },
  'wm-close': () => { UI.wm = null; scheduleRender(); },
  'wm-done': () => wmDone(),
  'wm-go': el => { if (UI.wm) { UI.wm.i += +el.dataset.by; scheduleRender(); } },
  'wm-next': () => { if (UI.wm) { UI.wm.i++; scheduleRender(); } },
  'wm-adj': el => {
    if (!UI.wm) return;
    const x = S.log[UI.wm.k].ex[UI.wm.i], j = x.sets.findIndex(s => !s.done), f = el.dataset.f;
    if (j < 0) return;
    update(() => {
      const val = Math.max(0, (+x.sets[j][f] || 0) + +el.dataset.v);
      for (let n = j; n < x.sets.length; n++) if (!x.sets[n].done) x.sets[n][f] = val; // carry forward to the remaining sets
    });
  },

  rain: el => update(() => {
    const e = ensureDay(dayOf(el));
    e.prev = { title: e.title, ex: e.ex };
    e.ex = HOME_WORKOUT();
    e.title = t('day.homeTitle');
    e.swapped = true;
    toast(t('toast.rain'));
  }),
  'rain-undo': el => update(() => {
    const e = ensureDay(dayOf(el));
    if (e.prev) { e.ex = e.prev.ex; e.title = e.prev.title; }
    delete e.prev;
    e.swapped = false;
  }),
  'save-plan': el => {
    const k = dayOf(el), wd = dowIdx(parseKey(k));
    confirmModal(t('day.savePlan', { d: t('dowLong')[wd] }), t('plan.confirm', { d: t('dowLong')[wd] }), t('common.save'), () => update(() => {
      const v = dayView(k);
      S.plan[wd] = { title: v.title, exercises: v.ex.map(x => ({ id: uid(), name: x.name, rest: x.rest, note: x.note || '', sets: x.sets.map(s => ({ kg: s.kg, reps: s.reps })) })) };
      toast(t('toast.planSaved'));
    }));
  },
  plates: el => openPlates(dayOf(el)),

  'ex-move-by': el => update(() => {
    const ex = ensureDay(dayOf(el)).ex, i = +el.dataset.i, to = i + +el.dataset.by;
    if (to < 0 || to >= ex.length) return;
    [ex[i], ex[to]] = [ex[to], ex[i]];
  }),
  'ex-del': el => leave(el.closest('.ex'), () => update(() => { ensureDay(dayOf(el)).ex.splice(+el.dataset.i, 1); })),
  'set-add': el => update(() => {
    const x = exOf(el), l = x.sets[x.sets.length - 1] || { kg: 0, reps: 10 };
    x.sets.push({ kg: l.kg, reps: l.reps, done: false });
    UI.newSet = `${dayOf(el)}-${el.dataset.i}-${x.sets.length - 1}`;
  }),
  'set-del': el => { const rows = el.closest('.ex').querySelectorAll('.set'); leave(rows[rows.length - 1], () => update(() => { const x = exOf(el); if (x.sets.length > 1) x.sets.pop(); })); },
  'hint-apply': el => update(() => {
    const x = exOf(el), kg = num(el.dataset.kg), reps = num(el.dataset.reps);
    x.sets.forEach(s => { if (!s.done) { if (kg) s.kg = kg; if (reps) s.reps = reps; } });
  }),

  rpe: el => update(() => { const e = dayMeta(dayOf(el)), v = +el.dataset.v; e.rpe = e.rpe === v ? 0 : v; }),
  water: el => update(() => { const e = dayMeta(dayOf(el)); e.water = Math.max(0, (e.water || 0) + +el.dataset.v); }),
  'body-seg': el => update(() => { const k = dayOf(el), b = S.body[k] || (S.body[k] = {}), f = el.dataset.f, v = +el.dataset.v; b[f] = b[f] === v ? 0 : v; }),
  'food-add': el => update(() => { const e = dayMeta(dayOf(el)), f = FOODS[+el.dataset.n]; (e.food || (e.food = [])).push({ ...f }); }),
  'food-del': el => leave(el.closest('li'), () => update(() => { const e = dayMeta(dayOf(el)); (e.food || []).splice(+el.dataset.n, 1); })),

  'share-week': el => shareWeek(dayOf(el)),
  'load-template': el => {
    const tp = TEMPLATES[el.dataset.t];
    confirmModal(t('tpl.confirmTitle', { name: esc(tp.name) }), t('tpl.confirmBody'), t('settings.load'),
      () => { update(() => { S.plan = tp.build(); }); toast(t('toast.template', { name: tp.name })); });
  },
  'plan-rest': el => update(() => { S.plan[+el.dataset.i] = { title: '', exercises: [] }; }),
  export: () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `health-notes-${todayKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  reset: () => confirmModal(t('settings.reset'), t('settings.resetConfirm'), t('settings.resetOk'), () => {
    UI.wm = null;
    S = defaultState();
    commit();
    scheduleRender();
  }, true),
  'signin-open': () => Sync.openSignIn(),
  'signin-google': el => Sync.signInGoogle(el),
  signout: () => Sync.signOut(),
  'sync-now': () => Sync.pull(),
});

Object.assign(CHANGES, {
  'day-title': el => update(() => { ensureDay(dayOf(el)).title = el.value.trim(); }),
  'ex-name': el => update(() => { const v = el.value.trim(); if (v) exOf(el).name = v; }),
  'ex-rest': el => update(() => { exOf(el).rest = num(el.value); }),
  'ex-move': el => {
    const to = el.value;
    if (!isKey(to)) return;
    update(() => {
      const [x] = ensureDay(dayOf(el)).ex.splice(+el.dataset.i, 1);
      ensureDay(to).ex.push(x);
      toast(t('toast.moved', { name: x.name, d: fmtShort(parseKey(to)) }));
    });
  },
  'set-done': el => tickSet(dayOf(el), +el.dataset.i, +el.dataset.j, el.checked),
  'set-kg': el => update(() => { exOf(el).sets[+el.dataset.j].kg = num(el.value); }),
  'set-reps': el => update(() => { exOf(el).sets[+el.dataset.j].reps = Math.round(num(el.value)); }),
  note: el => update(() => { dayMeta(dayOf(el)).note = el.value; }),
  hot: el => update(() => { dayMeta(dayOf(el)).hot = el.checked; }),
  steps: el => update(() => { dayMeta(dayOf(el)).steps = Math.round(num(el.value)); }),
  body: el => update(() => { const k = dayOf(el); (S.body[k] || (S.body[k] = {}))[el.dataset.f] = num(el.value); }),
  setting: el => update(() => { S.settings[el.dataset.key] = num(el.value); }),
  import: el => {
    const file = el.files && el.files[0];
    if (!file) return;
    file.text().then(txt => {
      const data = JSON.parse(txt);
      if (!data || !Array.isArray(data.plan) || typeof data.log !== 'object') throw new Error('bad file');
      confirmModal(t('backup.import'), t('backup.confirm'), t('backup.replace'), () => {
        replaceState(data);
        commit();
        scheduleRender();
        toast(t('backup.done'));
      }, true);
    }).catch(() => toast(t('backup.bad'))).finally(() => { el.value = ''; });
  },
});

Object.assign(FORMS, {
  'add-ex': (f, fd) => {
    const name = String(fd.get('name') || '').trim();
    if (!name) return;
    const k = f.dataset.day;
    update(() => {
      // Start from the last time this exercise was logged, if any.
      const key = name.toLowerCase();
      let sets = [{ kg: 0, reps: 10 }, { kg: 0, reps: 10 }, { kg: 0, reps: 10 }];
      const prevK = Object.keys(S.log).filter(q => q < k && (S.log[q].ex || []).some(x => x.name.toLowerCase() === key)).sort().pop();
      if (prevK) sets = S.log[prevK].ex.find(x => x.name.toLowerCase() === key).sets.map(s => ({ kg: s.kg, reps: s.reps }));
      ensureDay(k).ex.push({ id: uid(), name, rest: S.settings.restSec, note: '', sets: sets.map(s => ({ ...s, done: false })) });
    });
  },
  'food-custom': (f, fd) => {
    const name = String(fd.get('name') || '').trim();
    if (!name) return;
    update(() => { const e = dayMeta(f.dataset.day); (e.food || (e.food = [])).push({ name, kcal: num(fd.get('kcal')), p: num(fd.get('p')) }); });
  },
  signin: (f, fd) => Sync.sendLink(String(fd.get('email') || '').trim(), f),
  verify: (f, fd) => Sync.verifyCode(String(fd.get('code') || '').trim(), f),
});

/* ================= Events ================= */

document.addEventListener('click', e => {
  document.querySelectorAll('details.menu[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el && CHANGES[el.dataset.change]) CHANGES[el.dataset.change](el, e); });
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]');
  if (!f || !FORMS[f.dataset.form]) return;
  e.preventDefault();
  FORMS[f.dataset.form](f, new FormData(f));
});
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') Modal.close(); });

/* Drag to reorder exercises (mouse and touch). The handle lifts a copy of the card that follows the pointer;
   the card itself stays in the list as a dashed slot showing where it will land, and the other cards slide aside. */
const Drag = {
  s: null, pending: false,
  start(e, handle) {
    const card = handle.closest('.ex'), list = card.parentElement, r = card.getBoundingClientRect();
    document.querySelectorAll('details.menu[open]').forEach(d => { d.open = false; });
    const float = card.cloneNode(true);
    float.classList.add('drag-float');
    float.removeAttribute('data-id');
    Object.assign(float.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    document.body.appendChild(float);
    card.classList.add('drag-slot');
    document.body.classList.add('is-dragging');
    try { handle.setPointerCapture(e.pointerId); } catch (err) { /* document listeners still see the moves */ }
    this.s = { card, list, float, r, from: [...list.children].filter(c => c.classList.contains('ex')).indexOf(card),
      k: card.dataset.day, ox: e.clientX - r.left, oy: e.clientY - r.top, x: e.clientX, y: e.clientY };
    requestAnimationFrame(() => float.classList.add('lifted'));
    this.loop();
  },
  move(e) { if (!this.s) return; this.s.x = e.clientX; this.s.y = e.clientY; this.follow(); this.place(); },
  follow() {
    const { float, r, x, y, ox, oy } = this.s;
    float.style.setProperty('--tx', `${x - ox - r.left}px`);
    float.style.setProperty('--ty', `${y - oy - r.top}px`);
  },
  items() { return [...this.s.list.children].filter(c => c.classList.contains('ex')); },
  place() {
    const { card, list, float } = this.s;
    const fr = float.getBoundingClientRect(), mid = fr.top + fr.height / 2;
    const others = this.items().filter(c => c !== card);
    // Hit-test against layout positions, ignoring any slide still in progress.
    const top = c => c.getBoundingClientRect().top - (new DOMMatrixReadOnly(getComputedStyle(c).transform).m42 || 0);
    const before = others.find(c => mid < top(c) + c.offsetHeight / 2) || null;
    const anchor = before || list.querySelector('.add-ex');
    if (card.nextElementSibling === anchor) return;
    flip(this.items(), () => list.insertBefore(card, anchor));
  },
  loop() { // scroll the page when the dragged card nears the top or bottom edge
    if (!this.s) return;
    const y = this.s.y, edge = 90;
    const v = y < edge ? -(edge - y) / 4 : y > innerHeight - edge ? (y - innerHeight + edge) / 4 : 0;
    if (v) { scrollBy(0, v); this.place(); }
    requestAnimationFrame(() => this.loop());
  },
  end() {
    if (!this.s) return;
    const st = this.s, to = this.items().indexOf(st.card), cr = st.card.getBoundingClientRect();
    st.float.classList.remove('lifted');
    st.float.classList.add('dropping');
    st.float.style.setProperty('--tx', `${cr.left - st.r.left}px`);
    st.float.style.setProperty('--ty', `${cr.top - st.r.top}px`);
    setTimeout(() => {
      st.float.remove();
      st.card.classList.remove('drag-slot');
      document.body.classList.remove('is-dragging');
      this.s = null;
      if (to !== st.from) {
        UI.dropId = st.card.dataset.id;
        update(() => { const ex = ensureDay(st.k).ex; const [m] = ex.splice(st.from, 1); ex.splice(to, 0, m); });
      } else if (this.pending) scheduleRender();
      this.pending = false;
    }, reduceMotion ? 0 : 220);
  },
};
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('.handle');
  if (h && e.button === 0 && !Drag.s) { e.preventDefault(); Drag.start(e, h); }
});
document.addEventListener('pointermove', e => Drag.move(e));
document.addEventListener('pointerup', () => Drag.end());
document.addEventListener('pointercancel', () => Drag.end());

/* Ripple on press. */
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn, .icon-btn, .chip, .seg button, .stepper button, .tab');
  if (!b || b.disabled || reduceMotion) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, rip = document.createElement('span');
  rip.className = 'ripple';
  Object.assign(rip.style, { width: d + 'px', height: d + 'px', left: e.clientX - r.left - d / 2 + 'px', top: e.clientY - r.top - d / 2 + 'px' });
  b.appendChild(rip);
  rip.addEventListener('animationend', () => rip.remove());
});

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
  if ($('#modal').open) return;
  if (UI.wm) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); wmDone(); }
    else if (e.key === 'ArrowRight') { UI.wm.i++; scheduleRender(); }
    else if (e.key === 'ArrowLeft') { UI.wm.i--; scheduleRender(); }
    else if (e.key === 'Escape') { UI.wm = null; scheduleRender(); }
    return;
  }
  const tabs = { 1: 'week', 2: 'day/' + todayKey(), 3: 'progress', 4: 'body', 5: 'settings' };
  if (tabs[e.key]) return go(tabs[e.key]);
  const key = e.key.toLowerCase();
  if (key === 't') return go('day/' + todayKey());
  if (e.key === '?') return Modal.open(`<h2>${t('keys.title')}</h2>${shortcutsHtml()}`);
  if (UI.route === 'week' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    const ws = weekStart(UI.arg ? parseKey(UI.arg) : new Date());
    return go('week/' + dkey(addDays(ws, e.key === 'ArrowLeft' ? -7 : 7)));
  }
  if (UI.route === 'day') {
    const k = UI.arg || todayKey();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return go('day/' + dkey(addDays(parseKey(k), e.key === 'ArrowLeft' ? -1 : 1)));
    if (e.key === ' ') {
      e.preventDefault();
      const ex = dayView(k).ex;
      for (let i = 0; i < ex.length; i++) { const j = ex[i].sets.findIndex(s => !s.done); if (j >= 0) return tickSet(k, i, j, true); }
    }
    if (key === 'w' && dayProgress(k).total) { update(() => ensureDay(k)); const i = S.log[k].ex.findIndex(x => x.sets.some(s => !s.done)); UI.wm = { k, i: Math.max(0, i) }; }
  }
});

window.addEventListener('hashchange', () => { Object.assign(UI, parseRoute()); render(); window.scrollTo(0, 0); });

/* ================= Start ================= */

Object.assign(UI, parseRoute());
render();
Sync.init();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
