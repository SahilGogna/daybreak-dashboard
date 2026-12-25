const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../src/model.js');
const {validate} = require('../src/storage.js');

const today = '2027-01-02';
const yesterday = D.addDays(today,-1);
const ready = () => D.newBook('Alex',today);

test('date utilities respect local midnight, leap days, and year boundaries', () => {
  assert.equal(D.addDays('2024-02-28',1),'2024-02-29');
  assert.equal(D.addDays('2025-03-01',-1),'2025-02-28');
  assert.equal(D.daysInMonth('2024-02-17'),29);
  assert.equal(D.monthStart('2026-12-31',1),'2027-01-01');
  assert.equal(D.weekStart('2027-01-03'),'2026-12-28');
  assert.equal(D.weekStart('2027-01-04'),'2027-01-04');
  assert.equal(D.ymd(new Date(2026,11,31,23,59)),'2026-12-31');
  assert.deepEqual(D.dates('2027-03-13',3),['2027-03-13','2027-03-14','2027-03-15']);
  assert.deepEqual(D.dates('2027-11-06',3),['2027-11-06','2027-11-07','2027-11-08']);
});

test('sample day is reproducible and independent of the personal workspace', () => {
  const example = D.sample(today);
  assert.equal(D.score(example,today),68);
  assert.equal(D.score(example,yesterday),60);
  const personal = ready();
  assert.equal(D.score(personal,today),0);
  assert.equal(D.hasLog(personal,today),false);
  assert.equal(D.climbCount(personal.climbs[0],today),0);
  assert.equal(D.readDay(personal,today).tasks.length,0);
  assert.equal(Object.keys(personal.days).length,0);
});

test('the last point requires all active goals even if the score would round up', () => {
  const book = D.sample(today);
  const d = book.days[today];
  d.tasks.forEach(t => t.done=true);
  d.checked = book.habits.map(h => h.id);
  d.water = 11;
  d.move = 90;
  d.sleep = 479;
  D.toggleClimb(book.climbs[0],today);
  assert.equal(D.score(book,today),99);
  d.sleep = 480;
  assert.equal(D.score(book,today),100);
  d.sleep = 700;
  assert.equal(D.score(book,today),100);
  d.tasks[0].done = false;
  assert.equal(D.score(book,today),90);
});

test('empty lists do not penalize the day or grant free points', () => {
  const book = ready();
  book.habits = [];
  book.climbs = [];
  const d = D.editDay(book,today,today);
  assert.equal(D.score(book,today),0);
  assert.equal(D.scoreCard(book,today).total,45);
  Object.assign(d,{water:8,sleep:480,move:30});
  assert.equal(D.score(book,today),100);
});

test('past check-ins keep their own habits and targets when defaults change', () => {
  const book = D.sample(today);
  const old = D.score(book,yesterday);
  const tomorrow = D.addDays(today,1);
  assert.equal(book.days[tomorrow].goals,undefined);
  book.habits = book.habits.slice(1);
  book.goals.sleep = 300;
  D.syncToday(book,today);
  assert.equal(book.days[yesterday].habits.length,4);
  assert.equal(book.days[today].habits.length,3);
  assert.deepEqual(book.days[today].checked,['read','write']);
  assert.equal(D.score(book,yesterday),old);
  const next = D.editDay(book,tomorrow,tomorrow);
  assert.equal(next.goals.sleep,300);
  assert.equal(next.tasks[0].title,'Review the final cut');
});

test('missing days keeps a climb in place, one check per day, even after a break', () => {
  const book = ready();
  const c = book.climbs[0];
  c.target = 2;
  assert.equal(D.toggleClimb(c,yesterday),false);
  assert.equal(D.toggleClimb(c,today),true);
  const later = D.addDays(today,33);
  assert.equal(D.climbCount(c,later),1);
  assert.equal(D.toggleClimb(c,later),true);
  assert.equal(D.climbCount(c,today),1);
  assert.equal(D.climbCount(c,later),2);
  assert.equal(D.toggleClimb(c,D.addDays(later,1)),false);
  assert.equal(D.scoreCard(book,D.addDays(later,1)).parts.some(p=>p.label==='Challenge'),false);
  assert.equal(D.toggleClimb(c,later),true);
  assert.equal(D.climbCount(c,later),1);
  assert.equal(D.climbAt(book,yesterday),null);
});

test('the timer survives serialization and credits its local end date once', () => {
  const book = ready();
  const end = new Date(2027,0,2,23,59,58).getTime();
  book.timer.end = end;
  assert.equal(D.finishTimer(book,end-1),false);
  assert.equal(D.timerLeft(book.timer,end-1300),1300);
  const copy = validate(JSON.parse(JSON.stringify(book)));
  assert.equal(D.finishTimer(copy,end+120000),true);
  assert.equal(D.finishTimer(copy,end+180000),false);
  assert.equal(copy.days[today].focus,25);
  assert.equal(D.readDay(copy,D.addDays(today,1)).focus,0);
  assert.equal(D.timerLeft(copy.timer),1500000);
});

test('a paused timer does not accumulate minutes while the app is closed', () => {
  const book = ready();
  book.timer = {...D.blankTimer(15),left:12000};
  assert.equal(D.timerLeft(book.timer,Date.now()+900000),12000);
  assert.equal(D.finishTimer(book,Date.now()+900000),false);
});

test('backups round trip emoji, notes, future plans and all previous records', () => {
  const book = D.sample(today);
  book.inbox = ['Bring the camera 📸'];
  book.days[today].note = 'Use < and > in text.\nSecond line.';
  assert.deepEqual(validate(JSON.parse(JSON.stringify(book))),book);
});

test('invalid backups fail before replacing any state', () => {
  assert.throws(()=>validate(null));
  const corruptions = [
    b=>b.version=99, b=>b.settings.scene='unknown', b=>b.goals.water=0,
    b=>b.days['2027-02-31']=D.emptyDay(), b=>b.habits[0].icon='<img>',
    b=>b.climbs[0].checks=[today,today], b=>b.inbox=[null], b=>b.timer.end=0,
    b=>b.days[today].tasks=[D.task('x',false,'25:00')], b=>b.habits.push(b.habits[0]),
    b=>b.reviews[today]=[], b=>b.days[today].water=Infinity
  ];
  for (const corrupt of corruptions) {
    const b = ready(); D.editDay(b,today,today);
    corrupt(b); assert.throws(()=>validate(b));
  }
  const b = ready();
  b.unexpected = 'discard';
  assert.equal(validate(b).unexpected,undefined);
});

test('carry-over candidates exclude completed work and duplicates while retaining past entries',() => {
  const book = ready();
  const before = D.editDay(book,yesterday,today);
  before.tasks = [D.task('Call home',true),D.task('Read chapter 2'),D.task('Review shots',false,'16:00')];
  D.editDay(book,today,today).tasks.push(D.task('Read Chapter 2'));
  assert.deepEqual(D.unfinishedYesterday(book,today).map(t=>t.title),['Review shots']);
  assert.equal(before.tasks.length,3);
  assert.equal(before.tasks[2].time,'16:00');
});
