// Only trusted fields from a backup can enter the dashboard.
(function (root) {
  'use strict';
  const D = typeof module !== 'undefined' ? require('./model.js') : root.Daybreak;
  function validate(raw) {
    function need(ok) {
      if (!ok) throw Error('Choose an unmodified version 1 Daybreak backup.');
    }
    const record = o => !!o && typeof o === 'object' && !Array.isArray(o);
    const str = (s, max, empty = false) => typeof s === 'string' && (empty || s.trim()) && s.length <= max;
    const int = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
    const list = (a, max) => Array.isArray(a) && a.length <= max;
    const key = s => typeof s === 'string' && /^[1-9]\d{3}-\d\d-\d\d$/.test(s) && D.ymd(D.noon(s)) === s;
    const id = s => typeof s === 'string' && /^[a-z0-9-]{1,40}$/.test(s);
    const distinct = a => new Set(a).size === a.length;
    function readGoals(g) {
      need(record(g) && int(g.water,1,24) && int(g.sleep,60,960) && int(g.move,1,720) && str(g.activity,30));
      return { water: g.water, sleep: g.sleep, move: g.move, activity: g.activity };
    }
    function readHabits(listing) {
      need(list(listing,24) && distinct(listing.map(h => h?.id)));
      return listing.map(h => {
        need(record(h) && id(h.id) && str(h.name,60) && D.habitIcons.includes(h.icon));
        return { id:h.id, name:h.name, icon:h.icon };
      });
    }
    need(record(raw) && raw.version === 1 && record(raw.settings));
    const book = D.newBook();
    const p = raw.settings;
    need(str(p.name,32,true) && ['auto','twilight','sunrise'].includes(p.scene) &&
      ['gold','rose','mint','sky'].includes(p.accent) && typeof p.motion === 'boolean' && typeof p.clock24 === 'boolean');
    book.settings = { name:p.name, scene:p.scene, motion:p.motion, clock24:p.clock24, accent:p.accent };
    book.habits = readHabits(raw.habits);
    book.goals = readGoals(raw.goals);
    need(list(raw.inbox,500) && raw.inbox.every(s => str(s,120)));
    book.inbox = raw.inbox.slice();
    need(record(raw.days) && record(raw.reviews) && list(raw.climbs,5000));
    for (const [date,d] of Object.entries(raw.days)) {
      need(key(date) && record(d) && list(d.tasks,3) && distinct(d.tasks.map(t => t?.id)) &&
        list(d.checked,24) && distinct(d.checked) && d.checked.every(id) && str(d.note,4000,true) &&
        int(d.water,0,99) && int(d.sleep,0,1440) && int(d.move,0,1440) && int(d.focus,0,100000));
      const tasks = d.tasks.map(t => {
        need(record(t) && id(t.id) && str(t.title,120) && typeof t.done === 'boolean' &&
          typeof t.time === 'string' && /^(?:([01]\d|2[0-3]):[0-5]\d)?$/.test(t.time));
        return { id:t.id, title:t.title, done:t.done, time:t.time };
      });
      const day = { tasks, checked:d.checked.slice(), water:d.water, sleep:d.sleep, move:d.move, focus:d.focus, note:d.note };
      if (d.previousMove != null && int(d.previousMove,0,1440)) day.previousMove = d.previousMove;
      if (d.habits || d.goals) {
        day.habits = readHabits(d.habits);
        day.goals = readGoals(d.goals);
      }
      book.days[date] = day;
    }
    for (const [date,r] of Object.entries(raw.reviews)) {
      need(key(date) && date === D.weekStart(date) && list(r,6) && r.length === 6 && r.every(n => int(n,1,10)));
      book.reviews[date] = r.slice();
    }
    book.climbs = raw.climbs.map(c => {
      need(record(c) && id(c.id) && str(c.title,65) && key(c.start) && (c.end === null || key(c.end)) &&
        int(c.target,1,100) && list(c.checks,c.target) && distinct(c.checks) && c.checks.every(k => key(k) && k >= c.start));
      return { id:c.id, title:c.title, start:c.start, target:c.target, end:c.end, checks:c.checks.slice() };
    });
    const t = raw.timer;
    need(record(t) && int(t.minutes,1,180) && int(t.left,0,t.minutes * 60000) &&
      (t.end === null || int(t.end,946684800000,253402300799999)));
    book.timer = { minutes:t.minutes, left:t.left, end:t.end };
    return book;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { validate };
  else D.validate = validate;
})(globalThis);
