'use strict';
/* App state: saved in localStorage first, then synced to Supabase when signed in. */

const STORE_KEY = 'hn.state.v1';
const LINK_KEY = 'hn.syncUser';

function defaultState() {
  return {
    version: 1,
    updatedAt: 0,
    settings: { heightCm: 0, restSec: 90, waterGoal: 2500, stepGoal: 8000, bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25] },
    plan: TEMPLATES.ppl.build(), // 7 days, Monday first: { title, exercises: [{ id, name, rest, note, sets: [{ kg, reps }] }] }
    log: {},                     // 'YYYY-MM-DD': { title, ex: [... sets with done], rpe, note, water, hot, steps, food, swapped, prev }
    body: {},                    // 'YYYY-MM-DD': { weight, sleep, mood, energy }
    prs: {},                     // lower-case exercise name: { name, kg, reps, e1rm, date }
    achievements: {},            // id: 'YYYY-MM-DD'
    stats: { prCount: 0 },
  };
}

function migrate(s) {
  const d = defaultState();
  if (!s || typeof s !== 'object') return d;
  s.settings = { ...d.settings, ...(s.settings || {}) };
  for (const k of ['log', 'body', 'prs', 'achievements']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  s.stats = { ...d.stats, ...(s.stats || {}) };
  if (!Array.isArray(s.plan) || s.plan.length !== 7) s.plan = d.plan;
  s.updatedAt = +s.updatedAt || 0;
  s.version = 1;
  return s;
}

function loadState() {
  try { const raw = localStorage.getItem(STORE_KEY); if (raw) return migrate(JSON.parse(raw)); } catch (e) { console.error(e); }
  return defaultState();
}

let S = loadState();

function saveLocal() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch (e) { console.error(e); toast(t('err.storage')); }
}
function commit() { S.updatedAt = Date.now(); saveLocal(); Sync.schedulePush(); }
function replaceState(next) { S = migrate(clone(next)); saveLocal(); }
const hasData = s => Object.keys(s.log).length > 0 || Object.keys(s.body).length > 0;

/* ----- Day helpers ----- */

const freshSets = ex => ex.map(x => ({ ...clone(x), sets: x.sets.map(s => ({ kg: s.kg, reps: s.reps, done: false })) }));

/* What a day shows: its own logged copy if one exists, otherwise the weekly plan for that weekday. */
function dayView(k) {
  const e = S.log[k];
  if (e && e.ex) return { title: e.title || '', ex: e.ex, own: true };
  const p = S.plan[dowIdx(parseKey(k))];
  return { title: p.title || '', ex: freshSets(p.exercises), own: false };
}

/* Make the day its own copy of the plan before changing it, so editing one date never changes another. */
function ensureDay(k) {
  const e = S.log[k] || (S.log[k] = {});
  if (!e.ex) { const p = S.plan[dowIdx(parseKey(k))]; e.title = p.title || ''; e.ex = freshSets(p.exercises); }
  return e;
}
const dayMeta = k => S.log[k] || (S.log[k] = {});

function dayProgress(k) {
  const v = dayView(k);
  let total = 0, done = 0;
  v.ex.forEach(x => x.sets.forEach(s => { total++; if (s.done) done++; }));
  return { total, done, pct: total ? done / total : 0, rest: total === 0 };
}
const isComplete = k => { const p = dayProgress(k); return p.total > 0 && p.done === p.total; };

function dayVolume(k) {
  const e = S.log[k];
  if (!e || !e.ex) return 0;
  let v = 0;
  e.ex.forEach(x => x.sets.forEach(s => { if (s.done) v += (+s.kg || 0) * (+s.reps || 0); }));
  return v;
}
function weekVolume(ws) { let v = 0; for (let i = 0; i < 7; i++) v += dayVolume(dkey(addDays(ws, i))); return v; }
const waterGoal = k => S.settings.waterGoal + ((S.log[k] || {}).hot ? 500 : 0);
const firstLogKey = () => Object.keys(S.log).filter(k => S.log[k].ex).sort()[0] || null;

/* Streak = workout days finished in a row. Rest days are skipped; a holiday or today (still in progress) never breaks it. */
function streaks() {
  const first = firstLogKey();
  const tk = todayKey();
  let best = 0, run = 0;
  if (!first) return { cur: 0, best: 0 };
  for (let d = parseKey(first); dkey(d) <= tk; d = addDays(d, 1)) {
    const k = dkey(d), p = dayProgress(k);
    if (p.total === 0) continue;
    if (p.done === p.total) run++;
    else if (!HOLIDAYS[k] && k !== tk) run = 0;
    best = Math.max(best, run);
  }
  return { cur: run, best };
}

function metrics() {
  let completed = 0, volume = 0, hydrated = false, rainy = false, tet = false;
  const weeks = {};
  for (const k in S.log) {
    const e = S.log[k];
    volume += dayVolume(k);
    if (e.water && e.water >= waterGoal(k)) hydrated = true;
    if (isComplete(k)) {
      completed++;
      if (e.swapped) rainy = true;
      if (isTet(k)) tet = true;
      weeks[dkey(weekStart(parseKey(k)))] = 1;
    }
  }
  let fullWeek = false;
  for (const w in weeks) {
    const ws = parseKey(w);
    let ok = true;
    for (let i = 0; i < 7 && ok; i++) { const p = dayProgress(dkey(addDays(ws, i))); if (p.total && p.done !== p.total) ok = false; }
    if (ok) { fullWeek = true; break; }
  }
  const st = streaks();
  return { completed, volume, hydrated, rainy, tet, fullWeek, best: st.best, cur: st.cur, prCount: S.stats.prCount || 0, bodyDays: Object.keys(S.body).length };
}

const ACHIEVEMENTS = [
  { id: 'first', test: m => m.completed >= 1 },
  { id: 'ten', test: m => m.completed >= 10 },
  { id: 'fifty', test: m => m.completed >= 50 },
  { id: 'streak7', test: m => m.best >= 7 },
  { id: 'fullweek', test: m => m.fullWeek },
  { id: 'tonnes10', test: m => m.volume >= 10000 },
  { id: 'tonnes100', test: m => m.volume >= 100000 },
  { id: 'pr10', test: m => m.prCount >= 10 },
  { id: 'body7', test: m => m.bodyDays >= 7 },
  { id: 'hydrated', test: m => m.hydrated },
  { id: 'rainy', test: m => m.rainy },
  { id: 'tet', test: m => m.tet },
];
