'use strict';
/* Small shared helpers. Loaded first. */

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = n => String(n).padStart(2, '0');
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };

/* Dates: keys are local "YYYY-MM-DD"; weeks start on Monday; display is dd/mm/yyyy. */
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const dowIdx = d => (d.getDay() + 6) % 7; // 0 = Monday
const weekStart = d => addDays(d, -dowIdx(d));
const todayKey = () => dkey(new Date());
const fmtDate = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const fmtShort = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
const fmtDateTime = ms => { if (!ms) return '—'; const d = new Date(ms); return `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const isKey = k => /^\d{4}-\d{2}-\d{2}$/.test(k || '');

const fmtNum = n => Math.round(n).toLocaleString('en-US');
const fmtKg = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US');
/* Epley estimate of a one-rep max, used to compare sets for personal records. */
const e1rm = (kg, reps) => (kg > 0 && reps > 0 ? kg * (1 + reps / 30) : 0);

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
