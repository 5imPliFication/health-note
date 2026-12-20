'use strict';
/* All interface text lives here. To add Vietnamese later: add a `vi` block with the same keys and set LANG = 'vi'. */

const STRINGS = {
  en: {
    dow: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    dowLong: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],

    'common.cancel': 'Cancel', 'common.close': 'Close', 'common.days': 'days', 'common.save': 'Save',

    'nav.week': 'Week', 'nav.today': 'Today', 'nav.progress': 'Progress', 'nav.body': 'Body', 'nav.settings': 'Settings',

    'week.title': 'Week', 'week.thisWeek': 'This week', 'week.prev': 'Previous week', 'week.next': 'Next week', 'week.today': 'This week',
    'week.progress': 'Week progress', 'week.sets': '{d} of {t} sets', 'week.volume': 'Volume', 'week.streak': 'Streak',
    'week.more': '+{n} more', 'week.restDay': 'Recover, walk, stretch.', 'week.share': 'Share week', 'week.templates': 'Change plan',

    'day.back': 'Back to week', 'day.prev': 'Previous day', 'day.next': 'Next day', 'day.rest': 'Rest', 'day.untitled': 'Workout',
    'day.titlePh': 'Name this session', 'day.titleLabel': 'Session name', 'day.start': 'Start workout',
    'day.rain': 'Rainy day: home workout', 'day.rainUndo': 'Undo home swap', 'day.homeTitle': 'Home workout',
    'day.savePlan': 'Save as {d} plan', 'day.plates': 'Plate calculator',
    'day.empty': 'Nothing planned. Enjoy the rest, or add an exercise below if you are training anyway.',
    'day.addPh': 'Add exercise, e.g. Bench press', 'day.add': 'Add',
    'day.session': 'Session', 'day.rpe': 'How hard was it? (RPE)', 'day.rpeHelp': '1 is very easy, 10 is everything you had.',
    'day.note': 'Note', 'day.notePh': 'How did it feel? Anything to change next time?',
    'day.drag': 'Drag to reorder', 'day.exName': 'Exercise name', 'day.more': 'More options', 'day.up': 'Move up', 'day.down': 'Move down',
    'day.moveTo': 'Move to', 'day.restSec': 'Rest (seconds)', 'day.remove': 'Remove', 'day.pr': 'Best: {kg} kg × {reps} ({date})',
    'day.setN': 'Set {n} done', 'day.reps': 'reps', 'day.addSet': 'Add set', 'day.delSet': 'Remove set',

    'hint.kg': 'You finished every set at {kg} kg on {date}. Try {next} kg.',
    'hint.reps': 'You finished every set at {reps} reps on {date}. Try {next}.',
    'hint.apply': 'Apply',

    'daily.title': 'Daily', 'daily.water': 'Water', 'daily.glass': '+ Glass 250 ml', 'daily.bottle': '+ Bottle 500 ml', 'daily.less': 'Remove 250 ml',
    'daily.hot': 'Hot day: +500 ml', 'daily.steps': 'Steps', 'daily.stepGoal': 'Goal {n} steps', 'daily.stepsUnit': 'steps',

    'timer.rest': 'Rest', 'timer.skip': 'Skip', 'timer.done': 'Rest is over. Next set.',

    'wm.complete': 'Session complete', 'wm.summary': '{n} sets, {v} kg lifted. Good work.', 'wm.finish': 'Finish',
    'wm.exOf': 'Exercise {n} of {t}', 'wm.setOf': 'Set {n} of {t}', 'wm.doneSet': 'Done set', 'wm.exDone': 'All sets done here.',
    'wm.nextEx': 'Next exercise', 'wm.prev': 'Previous', 'wm.next': 'Next',

    'toast.pr': 'New record: {name} {kg} kg × {reps}', 'toast.rain': 'Swapped to a home workout. Stay dry.',
    'toast.planSaved': 'Weekly plan updated.', 'toast.template': 'Loaded {name}.', 'toast.moved': 'Moved {name} to {d}.',

    'plan.confirm': 'Every {d} that you haven’t logged yet will use this session. Days you already logged stay as they are.',
    'tpl.confirmTitle': 'Load {name}?', 'tpl.confirmBody': 'This replaces your weekly plan. Days you already logged keep their own data.',

    'plates.title': 'Plate calculator', 'plates.target': 'Target weight', 'plates.bar': 'Bar: {n} kg. Change it in Settings.',
    'plates.each': 'Each side: {list}', 'plates.left': '{n} kg can’t be made with standard plates.', 'plates.under': 'That is less than the bar.',
    'plates.empty': 'Just the bar.',

    'chart.need': 'Log at least two points to see a trend.',
    'hm.less': 'Less', 'hm.more': 'More', 'hm.holiday': 'Holiday',

    'prog.title': 'Progress', 'prog.sub': 'Consistency first. Records follow.', 'prog.cur': 'Current streak', 'prog.best': 'Best streak',
    'prog.sessions': 'Sessions finished', 'prog.lifted': 'Total lifted', 'prog.consistency': 'Last 6 months',
    'prog.volume': 'Weekly volume', 'prog.volumeHelp': 'Sets × reps × kg, last 12 weeks.', 'prog.prs': 'Personal records',
    'prog.e1rm': '≈ {n} kg 1RM', 'prog.noPrs': 'Tick a set with weight to start tracking records.', 'prog.badges': 'Achievements', 'prog.locked': 'Locked',

    'ach.unlocked': 'Achievement: {name}',
    'ach.first': 'First session', 'ach.first.d': 'Finish every set of a workout.',
    'ach.ten': 'Ten sessions', 'ach.ten.d': 'Finish 10 workouts.',
    'ach.fifty': 'Fifty sessions', 'ach.fifty.d': 'Finish 50 workouts.',
    'ach.streak7': 'Seven in a row', 'ach.streak7.d': 'Finish 7 workout days back to back.',
    'ach.fullweek': 'Full week', 'ach.fullweek.d': 'Finish every planned day of one week.',
    'ach.tonnes10': '10 tonnes', 'ach.tonnes10.d': 'Lift 10,000 kg in total.',
    'ach.tonnes100': '100 tonnes', 'ach.tonnes100.d': 'Lift 100,000 kg in total.',
    'ach.pr10': 'Record breaker', 'ach.pr10.d': 'Beat a personal record 10 times.',
    'ach.body7': 'Checked in', 'ach.body7.d': 'Log your body 7 times.',
    'ach.hydrated': 'Hydrated', 'ach.hydrated.d': 'Hit your water goal for a day.',
    'ach.rainy': 'Rain or shine', 'ach.rainy.d': 'Finish a rainy-day home workout.',
    'ach.tet': 'Tết warrior', 'ach.tet.d': 'Finish a workout during the Tết holiday.',

    'body.title': 'Body', 'body.today': 'Today', 'body.checkin': 'Check-in', 'body.weight': 'Weight', 'body.sleep': 'Sleep',
    'body.mood': 'Mood (1–5)', 'body.energy': 'Energy (1–5)', 'body.trend': 'Weight trend',
    'bmi.under': 'Underweight', 'bmi.normal': 'Healthy range', 'bmi.over': 'Overweight (Asian cut-off)', 'bmi.obese': 'Obese (Asian cut-off)',
    'bmi.note': 'Uses the WHO cut-offs for Asian adults: healthy is 18.5–22.9, overweight from 23. BMI ignores muscle, so read it with care.',
    'bmi.need': 'Add your height in Settings and log a weight to see BMI.',
    'food.title': 'Food', 'food.kcal': '{n} kcal today', 'food.protein': 'Protein {n} / {t} g', 'food.name': 'Food name', 'food.p': 'Protein g',
    'food.note': 'Dish values are rough per-serving estimates. Protein target is 1.6 g per kg of body weight.',

    'settings.title': 'Settings', 'settings.profile': 'Profile and goals', 'settings.height': 'Height', 'settings.rest': 'Default rest',
    'settings.water': 'Water goal', 'settings.steps': 'Step goal', 'settings.bar': 'Barbell',
    'settings.plan': 'Weekly plan', 'settings.planHelp': 'To change a day, open it, edit it, then press “Save as … plan”.',
    'settings.exCount': '{n} exercises', 'settings.edit': 'Edit', 'settings.makeRest': 'Make rest day', 'settings.templates': 'Templates',
    'settings.load': 'Load', 'settings.danger': 'Reset', 'settings.resetHelp': 'Deletes everything on this device. Export a backup first.',
    'settings.reset': 'Delete all data', 'settings.resetConfirm': 'This deletes your plan, logs and records on this device. If you are signed in, the cloud copy is replaced too.',
    'settings.resetOk': 'Delete everything',

    'backup.title': 'Backup', 'backup.help': 'Download everything as a file, or restore from one.', 'backup.export': 'Export file',
    'backup.import': 'Import file', 'backup.confirm': 'This replaces all data on this device with the file.', 'backup.replace': 'Replace',
    'backup.done': 'Backup restored.', 'backup.bad': 'That file isn’t a health notes backup.',

    'keys.title': 'Keyboard shortcuts', 'keys.tabs': 'Switch tabs', 'keys.arrows': 'Previous or next day / week',
    'keys.space': 'Tick the next set (day view, workout mode)', 'keys.w': 'Start workout mode', 'keys.t': 'Go to today',
    'keys.help': 'Show shortcuts', 'keys.esc': 'Close workout mode or dialog',

    'share.title': 'Your week', 'share.help': 'Post it on Zalo or Facebook, or keep it.', 'share.alt': 'Summary card of this week',
    'share.week': 'My training week', 'share.sets': 'sets', 'share.volume': 'volume', 'share.streak': 'day streak',
    'share.download': 'Download', 'share.share': 'Share',

    'sync.title': 'Sync', 'sync.offHelp': 'Sync is off. Your data is saved in this browser only. To sync between devices, add your Supabase details to config.js (see README.md).',
    'sync.pitch': 'Sign in to keep your phone and laptop in sync. Your data is still saved on this device first, so it works offline.',
    'sync.signin': 'Sign in to sync', 'sync.signinTitle': 'Sign in', 'sync.signinBody': 'We’ll email you a sign-in link and a code. No password needed.',
    'sync.signinBodyGoogle': 'Use your Google account, or get a sign-in link by email. No password needed.',
    'sync.google': 'Continue with Google', 'sync.orEmail': 'or use email',
    'sync.email': 'Email', 'sync.send': 'Send link', 'sync.sending': 'Sending…', 'sync.sent': 'Check {email}. Open the link, or type the code here.',
    'sync.code': 'Code from the email', 'sync.verify': 'Sign in', 'sync.captcha': 'Please finish the check above first.',
    'sync.notReady': 'Sync is still connecting. Try again in a moment.',
    'sync.as': 'Signed in as {email}.', 'sync.status': '{s}. Last synced {at}.', 'sync.now': 'Sync now', 'sync.signout': 'Sign out',
    'sync.pulled': 'Updated from your other device.', 'sync.failed': 'Sync failed. Your data is safe on this device.',
    'sync.tooBig': 'Your data is over the 200 KB sync limit. Export a backup and clear old logs.',
    'sync.choose': 'Which data should we keep?', 'sync.chooseBody': 'This account already has data in the cloud (last change {c}), and so does this device (last change {d}). The one you don’t pick is replaced.',
    'sync.useCloud': 'Use cloud data', 'sync.useDevice': 'Keep this device’s data',
    'sync.s.off': 'Sync off', 'sync.s.connecting': 'Connecting', 'sync.s.signedOut': 'Not signed in', 'sync.s.syncing': 'Syncing',
    'sync.s.pending': 'Changes waiting', 'sync.s.synced': 'Synced', 'sync.s.offline': 'Offline', 'sync.s.error': 'Sync error',

    'err.storage': 'Couldn’t save on this device. Storage may be full.',
  },
};

let LANG = 'en';
function t(key, vars) {
  let s = (STRINGS[LANG] && STRINGS[LANG][key]) ?? STRINGS.en[key];
  if (s === undefined) { console.warn('missing string', key); return key; }
  if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (_, v) => (vars[v] ?? ''));
  return s;
}
