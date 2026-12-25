// Pure data model. Local dates use YYYY-MM-DD throughout, including on DST boundaries.
(function (root) {
  'use strict';

  const pad = n => String(n).padStart(2, '0');
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const ymd = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const noon = key => new Date(key + 'T12:00:00');
  function addDays(key, n) {
    const date = noon(key);
    date.setDate(date.getDate() + n);
    return ymd(date);
  }
  function monthStart(key, n = 0) {
    const date = noon(key);
    date.setDate(1);
    date.setMonth(date.getMonth() + n);
    return ymd(date);
  }
  function weekStart(key) {
    return addDays(key, -((noon(key).getDay() + 6) % 7));
  }
  const daysInMonth = key => noon(addDays(monthStart(key, 1), -1)).getDate();
  const dates = (from, count) => Array.from({ length: count }, (_, i) => addDays(from, i));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const goals = () => ({ water: 8, sleep: 480, move: 30, activity: 'Walk' });
  const habits = () => [
    { id: 'mind', name: 'Meditate', icon: 'flower-2' },
    { id: 'read', name: 'Read 10 pages', icon: 'book-open' },
    { id: 'write', name: 'Journal', icon: 'notebook-pen' },
    { id: 'stretch', name: 'Evening stretch', icon: 'person-standing' }
  ];
  const habitIcons = ['flower-2','book-open','notebook-pen','smartphone','leaf','dumbbell',
    'music','coffee','heart','sun','lamp-desk','footprints','bike','salad','code','star','person-standing','heart-pulse','mountain','sunrise'];
  const areas = ['Work', 'Health', 'Friends', 'Learning', 'Rest', 'Home'];
  const blankTimer = (minutes = 25) => ({ minutes, left: minutes * 60000, end: null });
  const challenge = (title, target, start) => ({ id: uid(), title, target, start, checks: [], end: null });
  const task = (title, done = false, time = '') => ({ id: uid(), title, done, time });

  function newBook(name = '', start = ymd()) {
    return {
      version: 1,
      settings: { name, scene: 'auto', motion: true, clock24: false, accent: 'gold' },
      goals: goals(), habits: habits(), days: {}, inbox: [], reviews: {}, timer: blankTimer(),
      climbs: [challenge('No screens before bed', 7, start)]
    };
  }

  function emptyDay() {
    return { tasks: [], checked: [], water: 0, sleep: 0, move: 0, focus: 0, note: '' };
  }
  const readDay = (book, key) => book.days[key] || emptyDay();

  // Planning ahead only creates a task list. Freeze the day's targets and habits
  // once tracking begins, so changing them later doesn't rewrite previous scores.
  function editDay(book, key, today = ymd()) {
    const day = book.days[key] ||= emptyDay();
    if (key <= today && !day.habits) {
      day.habits = book.habits.map(h => ({ ...h }));
      day.goals = { ...book.goals };
    }
    return day;
  }
  function unfinishedYesterday(book, today) {
    const scheduled = new Set(readDay(book,today).tasks.map(t => t.title.toLowerCase()));
    return readDay(book,addDays(today,-1)).tasks.filter(task => {
      const title = task.title.toLowerCase();
      if (task.done || scheduled.has(title)) return false;
      scheduled.add(title);
      return true;
    });
  }
  function syncToday(book, today = ymd()) {
    const day = editDay(book, today);
    day.habits = book.habits.map(h => ({ ...h }));
    day.goals = { ...book.goals };
    day.checked = day.checked.filter(id => day.habits.some(h => h.id === id));
  }
  function climbAt(book, key) {
    for (let i = book.climbs.length - 1; i >= 0; i--) {
      const c = book.climbs[i];
      if (c.start <= key && (!c.end || key <= c.end)) return c;
    }
    return null;
  }
  const climbCount = (c, key) => c ? c.checks.filter(date => date <= key).length : 0;
  function toggleClimb(c, key) {
    if (!c || key < c.start || (c.end && key > c.end)) return false;
    const i = c.checks.indexOf(key);
    if (i > -1) c.checks.splice(i, 1);
    else if (c.checks.length < c.target) c.checks.push(key);
    else return false;
    return true;
  }
  function scoreCard(book, key) {
    const day = readDay(book, key);
    const goal = day.goals || book.goals;
    const list = day.habits || book.habits;
    const climb = climbAt(book, key);
    const parts = [];
    function part(label, weight, done, total) {
      if (total) parts.push({ label, weight, done, total, ratio: clamp(done / total, 0, 1) });
    }
    part('Priorities', 30, day.tasks.filter(t => t.done).length, day.tasks.length);
    part('Habits', 20, list.filter(h => day.checked.includes(h.id)).length, list.length);
    part('Water', 15, day.water, goal.water);
    part('Sleep', 15, day.sleep, goal.sleep);
    part('Movement', 15, day.move, goal.move);
    if (climb && climbCount(climb, addDays(key, -1)) < climb.target) {
      part('Challenge', 5, Number(climb.checks.includes(key)), 1);
    }
    const total = parts.reduce((sum, p) => sum + p.weight, 0);
    const value = parts.reduce((sum, p) => sum + p.weight * p.ratio, 0) / total * 100;
    const complete = parts.every(p => p.ratio === 1);
    return { points: complete ? 100 : Math.min(99, Math.round(value)), parts, total };
  }
  const score = (book, key) => scoreCard(book, key).points;
  function hasLog(book, key) {
    const d = book.days[key];
    return !!(d && (d.tasks.length || d.note || d.checked.length || d.water || d.sleep ||
        d.move || d.focus) || climbAt(book, key)?.checks.includes(key));
  }
  function timerLeft(timer, now = Date.now()) {
    return timer.end == null ? timer.left : clamp(timer.end - now, 0, timer.minutes * 60000);
  }
  function finishTimer(book, now = Date.now()) {
    const timer = book.timer;
    if (timer.end == null || timer.end > now) return false;
    const key = ymd(new Date(timer.end));
    editDay(book, key, ymd(new Date(now))).focus += timer.minutes;
    book.timer = blankTimer(timer.minutes);
    return true;
  }

  // A separate, editable sample workspace. Never mix these logs with personal ones.
  function sample(today = ymd()) {
    const book = newBook('Sahil', addDays(today, -7));
    let seed = 723;
    const random = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;
    const names = ['Outline the next video', 'Review the first cut', 'Plan next week',
      'Clear the inbox', 'Write the newsletter', 'Call home', 'Prep for the shoot'];
    for (let i = 370; i > 0; --i) {
      if (i > 7 && random() < 0.08) continue;
      const day = editDay(book, addDays(today, -i), today);
      const factor = random();
      day.tasks = Array.from({ length: 3 }, (_, j) => task(names[(i + j) % names.length], random() < factor + .24));
      day.water = 2 + Math.round(factor * 6);
      day.sleep = 315 + Math.round(random() * 12) * 15;
      day.move = random() < factor + .3 ? 30 : 0;
      day.focus = Math.round(random() * 5) * 25;
      day.checked = book.habits.filter(() => random() < factor + .24).map(h => h.id);
    }
    Object.assign(book.days[addDays(today, -1)], {
      tasks: [task('Write a project outline', true), task('Review the script'), task('Call home')],
      water: 5, sleep: 420, move: 15, checked: ['mind','write','read']
    });
    book.climbs[0].checks = [-7,-6,-5,-4,-2,-1].map(n => addDays(today, n));
    Object.assign(editDay(book, today, today), {
      water: 6, sleep: 450, move: 15, focus: 50,
      tasks: [task('Plan the next video', true, '09:00'), task('Send the proposal', true, '11:00'),
        task('Finish the first edit', false, '16:00')],
      checked: ['mind', 'read', 'write']
    });
    editDay(book, addDays(today, 1), today).tasks.push(task('Review the final cut', false, '10:00'));
    book.reviews[weekStart(today)] = [8, 7, 6, 9, 6, 8];
    book.reviews[addDays(weekStart(today), -7)] = [7, 5, 7, 6, 5, 7];
    return book;
  }

  const model = { pad, clamp, ymd, noon, addDays, monthStart, weekStart, daysInMonth, dates,
    uid, goals, habits, habitIcons, areas, blankTimer, challenge, task, newBook, emptyDay, readDay,
    editDay, unfinishedYesterday, syncToday, climbAt, climbCount, toggleClimb, scoreCard, score, hasLog,
    timerLeft, finishTimer, sample };
  if (typeof module !== 'undefined' && module.exports) module.exports = model;
  else root.Daybreak = { ...model };
})(globalThis);
