'use strict';
/* Built-in data: plan templates, the rainy-day home workout, local food presets, Vietnamese holidays. */

function mkEx(name, sets, reps, kg = 0, rest = 90) {
  return { id: uid(), name, rest, note: '', sets: Array.from({ length: sets }, () => ({ kg, reps })) };
}
const D = (title, ...exercises) => ({ title, exercises });
const REST = () => D('');

const push = () => D('Push',
  mkEx('Bench press', 4, 8, 40, 120), mkEx('Overhead press', 3, 10, 25, 90),
  mkEx('Incline dumbbell press', 3, 10, 14, 90), mkEx('Lateral raise', 3, 15, 6, 60),
  mkEx('Triceps pushdown', 3, 12, 20, 60));
const pull = () => D('Pull',
  mkEx('Deadlift', 3, 5, 60, 150), mkEx('Lat pulldown', 3, 10, 40, 90),
  mkEx('Seated cable row', 3, 10, 35, 90), mkEx('Face pull', 3, 15, 15, 60),
  mkEx('Dumbbell curl', 3, 12, 8, 60));
const legs = () => D('Legs',
  mkEx('Back squat', 4, 6, 50, 150), mkEx('Romanian deadlift', 3, 10, 40, 120),
  mkEx('Leg press', 3, 12, 80, 90), mkEx('Leg curl', 3, 12, 25, 60), mkEx('Calf raise', 4, 15, 40, 60));
const upper = () => D('Upper',
  mkEx('Bench press', 4, 6, 45, 120), mkEx('Barbell row', 4, 8, 40, 120),
  mkEx('Overhead press', 3, 8, 25, 90), mkEx('Pull-up', 3, 8, 0, 90), mkEx('Dumbbell curl', 2, 12, 8, 60));
const lower = () => D('Lower',
  mkEx('Back squat', 4, 6, 50, 150), mkEx('Romanian deadlift', 3, 8, 45, 120),
  mkEx('Bulgarian split squat', 3, 10, 10, 90), mkEx('Leg curl', 3, 12, 25, 60), mkEx('Plank (seconds)', 3, 45, 0, 45));
const fbA = () => D('Full body A',
  mkEx('Back squat', 3, 8, 40, 120), mkEx('Bench press', 3, 8, 35, 120),
  mkEx('Barbell row', 3, 10, 30, 90), mkEx('Plank (seconds)', 3, 40, 0, 45));
const fbB = () => D('Full body B',
  mkEx('Deadlift', 3, 5, 50, 150), mkEx('Overhead press', 3, 8, 20, 90),
  mkEx('Lat pulldown', 3, 10, 35, 90), mkEx('Walking lunge', 3, 12, 0, 60));
const starter = () => D('Starter',
  mkEx('Goblet squat', 3, 10, 8, 75), mkEx('Push-up', 3, 8, 0, 60),
  mkEx('Dumbbell row', 3, 10, 8, 60), mkEx('Glute bridge', 3, 12, 0, 45), mkEx('Plank (seconds)', 3, 30, 0, 45));

const TEMPLATES = {
  ppl: { name: 'Push / Pull / Legs', desc: '6 days a week. Classic muscle-building split.', build: () => [push(), pull(), legs(), push(), pull(), legs(), REST()] },
  ul: { name: 'Upper / Lower', desc: '4 days a week. Strength and size, with rest between.', build: () => [upper(), lower(), REST(), upper(), lower(), REST(), REST()] },
  fb: { name: 'Full body', desc: '3 days a week. The best use of limited time.', build: () => [fbA(), REST(), fbB(), REST(), fbA(), REST(), REST()] },
  starter: { name: 'Beginner', desc: '3 light days with dumbbells and bodyweight.', build: () => [starter(), REST(), starter(), REST(), starter(), REST(), REST()] },
};

/* Rainy-day swap: no equipment, fits in a small room. */
const HOME_WORKOUT = () => [
  mkEx('Push-up', 4, 12, 0, 60), mkEx('Bodyweight squat', 4, 20, 0, 60), mkEx('Reverse lunge', 3, 12, 0, 60),
  mkEx('Pike push-up', 3, 8, 0, 60), mkEx('Glute bridge', 3, 15, 0, 45), mkEx('Plank (seconds)', 3, 40, 0, 45),
  mkEx('Burpee', 3, 10, 0, 60),
];

const KNOWN_EXERCISES = (() => {
  const s = new Set();
  Object.values(TEMPLATES).forEach(tp => tp.build().forEach(d => d.exercises.forEach(x => s.add(x.name))));
  HOME_WORKOUT().forEach(x => s.add(x.name));
  ['Hip thrust', 'Chest dip', 'Hammer curl', 'Skull crusher', 'Cable fly', 'Hanging leg raise', 'Front squat', 'Incline bench press', 'Jump rope (minutes)'].forEach(n => s.add(n));
  return [...s].sort();
})();

/* Rough per-serving estimates for common Vietnamese dishes. kcal / protein (g). */
const FOODS = [
  { name: 'Phở bò', kcal: 450, p: 25 },
  { name: 'Bún bò Huế', kcal: 500, p: 25 },
  { name: 'Cơm tấm sườn', kcal: 650, p: 30 },
  { name: 'Bánh mì thịt', kcal: 450, p: 18 },
  { name: 'Cơm gà', kcal: 600, p: 35 },
  { name: 'Bún chả', kcal: 550, p: 25 },
  { name: 'Hủ tiếu', kcal: 420, p: 20 },
  { name: 'Xôi gà', kcal: 500, p: 20 },
  { name: 'Bánh cuốn', kcal: 350, p: 12 },
  { name: 'Gỏi cuốn (2)', kcal: 180, p: 10 },
  { name: 'Cơm trắng (1 bowl)', kcal: 200, p: 4 },
  { name: 'Ức gà (100 g)', kcal: 165, p: 31 },
  { name: 'Trứng luộc', kcal: 70, p: 6 },
  { name: 'Đậu hũ (100 g)', kcal: 80, p: 8 },
  { name: 'Sữa chua', kcal: 100, p: 4 },
  { name: 'Sữa đậu nành', kcal: 120, p: 7 },
  { name: 'Cà phê sữa đá', kcal: 150, p: 3 },
  { name: 'Chuối', kcal: 105, p: 1 },
];

/* Vietnamese public holidays. Lunar dates are hard-coded per year; check them each year. */
const HOLIDAYS = (() => {
  const m = {};
  const add = (k, name) => { m[k] = name; };
  for (const y of [2025, 2026, 2027, 2028]) {
    add(`${y}-01-01`, 'New Year');
    add(`${y}-04-30`, 'Reunification Day');
    add(`${y}-05-01`, 'Labour Day');
    add(`${y}-09-02`, 'National Day');
  }
  const tet = { 2025: '2025-01-29', 2026: '2026-02-17', 2027: '2027-02-06', 2028: '2028-01-26' };
  Object.values(tet).forEach(k => {
    for (let i = -1; i <= 3; i++) add(dkey(addDays(parseKey(k), i)), i === 0 ? 'Tết (Lunar New Year)' : 'Tết holiday');
  });
  ['2025-04-07', '2026-04-26', '2027-04-16'].forEach(k => add(k, 'Hùng Kings Festival'));
  return m;
})();
const isTet = k => (HOLIDAYS[k] || '').startsWith('Tết');
