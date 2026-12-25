(function (D) {
  'use strict';
  const { $, editDay, readDay, addDays, notify, formError:error, showDialog } = D;
  const overlay = $('#overlay');
  const close = () => D.closeDialog();

  function backup(json) {
    const blob = new Blob([json],{type:'application/json'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'daybreak-backup-' + D.ymd() + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  function undoable(el, label, perform) {
    if (el.dataset.confirmed) return perform();
    el.dataset.confirmed = 'yes';
    el.classList.add('confirming');
    el.textContent = label;
    el.setAttribute('aria-label',label);
  }
  function removeTask(s, stash) {
    const { source,id } = s.edit;
    const day = editDay(s.book,source,s.today);
    const t = day.tasks.find(t => t.id === id);
    if (!t) return close();
    if (stash && s.book.inbox.length >= 500) return error('Your inbox is full. Schedule or remove an idea first.');
    if (stash) s.book.inbox.unshift(t.title);
    day.tasks = day.tasks.filter(t => t.id !== id);
    close();
    D.changed('priority');
    if (stash) notify('Moved to your inbox.','inbox');
  }
  function saveTask(s, data) {
    const {source,id,index} = s.edit;
    const title = data.title.trim();
    if (!title) return error('Enter a priority.');
    const target = data.date;
    const book = s.book;
    const old = readDay(book,source).tasks.find(t => t.id === id);
    if (readDay(book,target).tasks.length >= 3 && !(source === target && old)) {
      return error('That day already has three priorities. Choose another date or move one to your inbox.');
    }
    const item = old ? {...old, title, time:data.time} : D.task(title,false,data.time);
    if (target > s.today) item.done = false;
    const day = editDay(book,target,s.today);
    if (old && source === target) day.tasks[day.tasks.indexOf(old)] = item;
    else {
      if (old) book.days[source].tasks = book.days[source].tasks.filter(t => t.id !== id);
      day.tasks.push(item);
    }
    day.tasks.sort((a,b) => (a.time || '25').localeCompare(b.time || '25'));
    if (index >= 0) book.inbox.splice(index,1);
    close();
    D.changed('priority');
    if (index >= 0 && book.inbox.length) showDialog('capture');
    else if (source !== target || index >= 0) notify('Scheduled for ' + D.shortDate(target) + '.', 'calendar-days');
  }
  function tracker(s, type, data) {
    if (type === 'move-log' && !data.activity.trim()) return error('Enter the name of the activity.');
    const minutes = Number(data.hours)*60 + Number(data.minutes);
    if (type === 'sleep-log' && minutes > 1440) return error('Enter a duration of 24 hours or less.');
    close();
    D.log((day,key) => {
      if (type === 'water-log') {
        day.water = Number(data.water);
        day.goals.water = Number(data.goal);
      }
      if (type === 'sleep-log') {
        day.sleep = minutes;
        day.goals.sleep = Math.round(Number(data.goal)*60);
      }
      if (type === 'move-log') {
        day.move = Number(data.move);
        delete day.previousMove;
        day.goals.move = Number(data.goal);
        day.goals.activity = data.activity.trim();
      }
      if (key === s.today) s.book.goals = {...day.goals};
    });
  }
  function saveChallenge(s,data) {
    const title = data.title.trim();
    if (!title) return error('Give your challenge a name.');
    const {id,start} = s.edit;
    const book = s.book;
    const old = book.climbs.find(c => c.id === id);
    if (old) {
      old.title = title;
      old.target = Number(data.target);
    } else {
      const current = D.climbAt(book,s.today);
      if (current) current.end = addDays(start,-1);
      book.climbs.push(D.challenge(title,Number(data.target),start));
    }
    close();
    D.changed('tracker');
    if (start > s.today) notify('Your next challenge starts tomorrow.', 'flag');
  }
  function handleForm(event) {
    event.preventDefault();
    const s = D.state;
    const book = s.book;
    const form = new FormData(event.target);
    const data = Object.fromEntries(form);
    const type = s.dialog;
    switch (type) {
      case 'settings': {
        book.settings = {
          name:data.name.trim(), scene:data.scene, accent:data.accent, clock24:!!data.clock24, motion:!!data.motion
        };
        close();
        D.save();
        D.render(false);
        break;
      }
      case 'personal': {
        const title = data.challenge.trim();
        if (!title) return error('Give your first challenge a name.');
        const next = D.newBook(data.name.trim(),s.today);
        next.habits = next.habits.filter(h => form.getAll('habits').includes(h.id));
        next.climbs[0].title = title;
        next.settings = {...book.settings, name:next.settings.name};
        D.switchBook(false,next);
        notify('Your dashboard is ready.', 'sunrise');
        break;
      }
      case 'water-log': case 'sleep-log': case 'move-log': return tracker(s,type,data);
      case 'add-task': case 'edit-task': case 'schedule': return saveTask(s,data);
      case 'capture': {
        const lines = data.ideas.split(/\r?\n/).map(t => t.trim()).filter(Boolean);
        if (!lines.length) return error('Write an idea first.');
        if (lines.some(line => line.length>120)) return error('Keep each idea under 121 characters.');
        if (lines.length + book.inbox.length>500) return error('The inbox holds 500 ideas. Schedule or remove a few first.');
        book.inbox.unshift(...lines);
        D.save();
        showDialog('capture');
        break;
      }
      case 'habit-add': case 'habit-edit': {
        const name = data.name.trim();
        if (!name) return error('Choose a name for your habit.');
        if (book.habits.some(h => h.name.toLowerCase() === name.toLowerCase() && h.id !== s.edit.id)) {
          return error('You already have a habit with that name.');
        }
        const habit = book.habits.find(h => h.id === s.edit.id);
        if (habit) Object.assign(habit,{name,icon:data.icon});
        else if (book.habits.length < 24) book.habits.push({id:D.uid(),name,icon:data.icon});
        else return error('You can track up to 24 daily habits.');
        D.syncToday(book,s.today);
        D.changed('habit');
        showDialog('habits');
        break;
      }
      case 'challenge': case 'next-climb': return saveChallenge(s,data);
      case 'duration': {
        if (book.timer.minutes !== Number(data.minutes)) book.timer = D.blankTimer(Number(data.minutes));
        close();
        D.save();
        D.updateTimer();
        break;
      }
      case 'note': {
        editDay(book,s.selected,s.today).note = data.note.trim();
        close(); D.changed();
        break;
      }
      case 'balance': {
        book.reviews[s.week] = D.areas.map((_,i) => Number(data['area'+i]));
        close(); D.changed();
        break;
      }
      case 'sample-reset': {
        if (s.demo) D.switchBook(true,D.sample(s.today));
        break;
      }
      case 'restore': {
        if (!s.pendingImport) return error('Choose a backup in Settings first.');
        D.switchBook(false,s.pendingImport);
        notify('Backup restored.', 'check');
        break;
      }
    }
  }
  function installDialogs() {
    const s = D.state;
    Object.assign(D.actions,{
      sample: () => D.switchBook(true),
      'export-personal': () => backup(D.personalJSON()),
      backup: () => backup(JSON.stringify(s.book,null,2)),
      import: () => $('#restore-file').click(),
      preset: el => { $('input[name="minutes"]',overlay).value = el.dataset.value; },
      'copy-priority': el => {
        const task = D.unfinishedYesterday(s.book,s.today).find(t => t.id === el.dataset.id);
        if (!task) return;
        const field = $('input[name="title"]',overlay);
        field.value = task.title;
        field.focus();
        field.select();
      },
      'remove-task': el => undoable(el,'Remove?',() => removeTask(s,false)),
      'stash-task': () => removeTask(s,true),
      'drop-capture': el => undoable(el,'Remove?',() => {
        s.book.inbox.splice(Number(el.dataset.index),1);
        D.save();
        showDialog('capture');
      }),
      'remove-habit': el => undoable(el,'Remove habit?',() => {
        s.book.habits = s.book.habits.filter(h => h.id !== s.edit.id);
        D.syncToday(s.book,s.today);
        D.changed('habit');
        showDialog('habits');
      })
    });
    overlay.addEventListener('submit',handleForm);
    overlay.addEventListener('change',async event => {
      const input = event.target;
      if (input.id !== 'restore-file') return;
      const file = input.files[0];
      if (!file) return;
      input.value = '';
      if (file.size>8*1024*1024) return error('Select a Daybreak JSON file smaller than 8 MB.');
      try {
        const validated = D.validate(JSON.parse(await file.text()));
        if (!input.isConnected) return;
        s.pendingImport = validated;
        showDialog('restore');
      } catch {
        error('This file is not a valid Daybreak backup. No entries were changed.');
      }
    });
  }
  D.installDialogs = installDialogs;
})(Daybreak);
