(function (D) {
  'use strict';
  const { $, $$, esc, icon, tool, label, duration, readDay, editDay, shortDate, addDays, notify } = D;
  const overlay = $('#overlay');
  const heading = (name, glyph) => `<div class="dialog-top">
    <h2 id="dialog-title">${icon(glyph,22)}${esc(name)}</h2>${tool('close','x','Close','circle-btn')}</div>`;
  const field = (name,title,value,props = '') =>
    `<label class="field"><span>${esc(title)}</span><input name="${name}" value="${esc(value)}" ${props}></label>`;
  const action = (act, text, glyph='', cls='',attrs='') => `<button class="action ${cls}" type="button"
    data-action="${act}" ${attrs}>${glyph ? icon(glyph,16):''}${esc(text)}</button>`;
  const submit = (text='Save',left='') => `<div class="dialog-actions">${left}<button class="action primary" type="submit">${esc(text)}</button></div>`;
  const hint = text => `<p class="hint">${esc(text)}</p>`;
  const toggler = (name,title,on) => `<label class="toggle">${esc(title)}
    <input type="checkbox" name="${name}" ${on?'checked':''}><i></i></label>`;
  const limits = (min,max,step=1) => `type="number" min="${min}" max="${max}" step="${step}" required`;
  function error(message) {
    const el = $('#form-error');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    el.scrollIntoView({block:'nearest'});
  }
  function show(name,glyph,content,mode='') {
    overlay.className = mode;
    overlay.innerHTML = `<form id="panel-form" autocomplete="off">${heading(name,glyph)}
      <div class="dialog-content">${content}</div><div id="form-error" role="alert" hidden></div></form>`;
    if (!overlay.open) overlay.showModal();
    document.body.classList.add('modal-open');
    overlay.scrollTop = 0;
    $('#tip').hidden = true;
    const input = $('[data-focus]',overlay);
    (input && !matchMedia('(pointer: coarse)').matches ? input : $('[data-action="close"]',overlay)).focus({preventScroll:true});
    if (input && input === document.activeElement && input.type !== 'date') input.select();
  }
  function settings(s) {
    const p = s.book.settings;
    const choices = [
      ['auto','Automatic'],['twilight','Twilight'],['sunrise','Sunrise']
    ].map(([name,desc]) => `<label class="scene-choice"><input type="radio" name="scene" value="${name}" ${p.scene===name?'checked':''}>
      <span class="scene-${name}">${esc(desc)}</span></label>`).join('');
    const colors = [['gold','Amber'],['mint','Mint'],['sky','Sky'],['rose','Rose']].map(([name,desc]) =>
      `<label class="swatch ${name}" title="${desc}"><input type="radio" name="accent" value="${name}" aria-label="${desc}" ${p.accent===name?'checked':''}>
        <span>${icon('check',15)}</span></label>`).join('');
    show('Settings','settings',`
      ${field('name','Display name',p.name,'maxlength="32" placeholder="Your first name"')}
      <fieldset><legend>Wallpaper</legend><div class="scene-options">${choices}</div>
        ${hint('Automatic brings up the sun when your day score reaches 100.')}</fieldset>
      <div class="settings-row"><span>Accent color</span><div class="swatches">${colors}</div></div>
      ${toggler('motion','Animations',p.motion)}
      ${toggler('clock24','24-hour clock',p.clock24)}
      ${submit('Save settings')}
      <div class="divider"></div>
      <div class="storage-head">${label('hard-drive',s.demo?'Sample workspace':'Your workspace')}
        ${s.demo?action('personal',D.hasPersonal()?'My dashboard':'Make it mine','arrow-up-right','compact'):action('sample','Try demo','eye','compact')}</div>
      ${hint(s.demo ? 'These entries are examples. Your own history is kept separately.' :
        'Entries stay in this browser. Download a backup before moving files, clearing data or switching devices.')}
      <div class="data-tools">${s.demo?action('sample-reset','Reset sample','rotate-ccw','compact'):action('backup','Export backup','download','compact')}
        ${action('import','Import backup','upload','compact')}</div>
      <input type="file" hidden id="restore-file" accept=".json,application/json">
    `,'settings-panel');
  }
  function setup(s) {
    show('Make it yours','sunrise',`
      ${hint('Start with a clean day. Your plan and check-ins stay on this browser. You can revisit the sample anytime.')}
      ${field('name','First name','','data-focus maxlength="32" placeholder="Optional"')}
      <fieldset><legend>Choose your daily habits</legend><div class="starter-habits">
        ${D.habits().map(h=>`<label><input type="checkbox" name="habits" value="${h.id}" checked>
          <span>${icon(h.icon,17)}${esc(h.name)}${icon('check',14)}</span></label>`).join('')}
      </div></fieldset>
      ${field('challenge','Your first 7-day challenge','No screens before bed','required maxlength="65"')}
      ${hint('Edit the goal on any tracker using its three-dot menu.')}
      ${submit('Start my day')}`);
  }
  function trackerDialog(type,s) {
    const day = readDay(s.book,s.date);
    const g = day.goals || s.book.goals;
    const past = s.date < s.today;
    let content, name, glyph;
    if (type === 'water-log') {
      name = 'Water'; glyph = 'droplet';
      content = field('water','Glasses logged',day.water,limits(0,99)+' data-focus') +
        field('goal','Daily goal in glasses',g.water,limits(1,24));
    } else if (type === 'sleep-log') {
      name = 'Sleep'; glyph = 'moon';
      content = `<div class="two-fields">${field('hours','Hours slept',Math.floor(day.sleep/60), limits(0,24)+' data-focus')}
        ${field('minutes','Minutes',day.sleep%60,limits(0,59))}</div>
        ${field('goal','Sleep goal in hours',g.sleep/60,limits(1,16,.25))}`;
    } else {
      name = 'Movement'; glyph = 'zap';
      content = field('activity','Activity',g.activity,'required maxlength="30"') +
        `<div class="two-fields">${field('move','Minutes logged',day.move,limits(0,1440)+' data-focus')}
          ${field('goal','Daily goal in minutes',g.move,limits(1,720))}</div>`;
    }
    show(name,glyph,content + hint(past ? 'Changes apply to ' + D.formatDate(s.date) + ' only.' :
      'Changing your goal updates today and future days. Past entries stay the same.') + submit());
  }
  function scoreDialog(s) {
    const {points,parts,total} = D.scoreCard(s.book,s.date);
    show('Day score','sun-medium',`<div class="big-total">${points}<span> / 100</span></div>
      <div class="scores">${parts.map(p => `<div>
        <div class="spread"><span>${p.label}</span><span>${Math.round(p.ratio*p.weight*100/total*10)/10} / ${Math.round(p.weight*100/total*10)/10}</span></div>
        <div class="bar"><i style="width:${100*p.ratio}%"></i></div></div>`).join('')}</div>
      ${hint('Each bar shows points earned toward your own targets. Empty lists are left out and the remaining weights are scaled to 100. The last point unlocks when all active goals are met.')}
      ${hint('This is a planning tool. It does not measure your health.') }`);
  }
  function taskDialog(type,el,s) {
    const source = D.activeDay();
    const task = readDay(s.book,source).tasks.find(t => t.id === el?.dataset.id);
    const index = type === 'schedule' ? Number(el.dataset.index) : -1;
    const available = readDay(s.book,source).tasks.length < 3;
    let when = source;
    if (index >= 0 && !available) {
      when = s.today;
      while (readDay(s.book,when).tasks.length === 3) when = addDays(when,1);
    }
    const pending = type === 'add-task' && source === s.today ? D.unfinishedYesterday(s.book,s.today) : [];
    s.edit = { id:task?.id,source,index };
    show(task ? 'Edit priority':'New priority','list-checks',`
      ${field('title','What needs doing?',task?.title || s.book.inbox[index] || '',
        'required data-focus maxlength="120" placeholder="Write a first draft"')}
      ${pending.length ? `<div class="carry-list">
        <p class="hint">Pick up an unfinished priority from yesterday</p>
        ${pending.map(t => `<button class="manage-row" type="button" data-action="copy-priority" data-id="${t.id}">
          ${icon('copy',16)}<span class="row-text">${esc(t.title)}</span></button>`).join('')}
        </div>` : ''}
      <div class="two-fields">
        ${field('date','Date',when,'required type="date" min="1900-01-01" max="2199-12-31"')}
        ${field('time','Time (optional)',task?.time || '','type="time"')}
      </div>
      ${hint('Pick up to three priorities per day. Keep everything else in Quick capture.')}
      ${submit(task ? 'Save changes':'Add priority', task ? action('stash-task','To inbox','inbox','compact') +
        tool('remove-task','trash-2','Remove priority','danger') : '')}`);
  }
  function captureDialog(s) {
    const rows = s.book.inbox.map((name,i)=>`<div class="manage-row">
      <span class="row-text">${esc(name)}</span>
      ${tool('schedule','calendar-plus','Schedule '+name,'circle-btn','data-index="'+i+'"',17)}
      ${tool('drop-capture','x','Remove '+name,'quiet','data-index="'+i+'"',17)}</div>`).join('');
    show('Quick capture','inbox',`
      <label class="field"><span>One idea or task per line</span>
        <textarea rows="4" name="ideas" data-focus required maxlength="4000" placeholder="Call the studio&#10;Send notes to the team"></textarea></label>
      ${submit('Save to inbox')}
      <div class="divider"></div>
      ${label('list-todo','Inbox · '+s.book.inbox.length)}
      ${rows ? `<div class="manage-list">${rows}</div>` : hint('Saved ideas stay here until you give them a date. They don’t affect your score.')}`);
  }
  function habitDialog(type,el,s) {
    if (type === 'habits') {
      show('Daily habits','repeat-2',`${hint('Your list repeats each day. Edits leave previous check-ins intact.')}
        <div class="manage-list">${s.book.habits.map(h => `<button class="manage-row" type="button" data-action="habit-edit" data-id="${h.id}">
          ${icon(h.icon,17)}<span class="row-text">${esc(h.name)}</span>${icon('pencil',16)}</button>`).join('')}</div>
        <div class="dialog-actions">${action('habit-add','New habit','plus','',''+(s.book.habits.length>=24?'disabled':''))}${action('close','Done','','primary')}</div>`);
      return;
    }
    const h = s.book.habits.find(h => h.id === el?.dataset.id);
    s.edit = { id:h?.id };
    show(h?'Edit habit':'New habit','repeat-2',`
      ${field('name','Habit',h?.name || '','data-focus required maxlength="60" placeholder="Go outside for a walk"')}
      <fieldset><legend>Choose an icon</legend>
        <div class="icon-picker">${D.habitIcons.map(k => `<label><input type="radio" name="icon" value="${k}" aria-label="${k}"
          ${k===(h?.icon || 'leaf')?'checked':''}><span>${icon(k,18)}</span></label>`).join('')}</div></fieldset>
      ${submit(h?'Save habit':'Add habit',h?action('remove-habit','Remove','trash-2','danger compact'):action('habits','Back','arrow-left','compact'))}`);
  }
  function challengeDialog(type,s) {
    const book = s.book;
    const current = D.climbAt(book,s.today);
    const queued = book.climbs.find(c => c.start > s.today);
    const next = type === 'next-climb' || !current;
    const climb = next ? queued : current;
    const start = next && current?.checks.includes(s.today) ? addDays(s.today,1) : s.today;
    s.edit = { id:climb?.id, start };
    show(next ? (queued?'Tomorrow’s challenge':'New challenge') : 'Your challenge','mountain',`
      ${field('title','What will you practice?',climb?.title || '','data-focus required maxlength="65" placeholder="Walk after lunch"')}
      ${field('target','Number of check-ins',climb?.target || 7,limits(Math.max(1,climb?.checks.length || 1),100))}
      ${hint(next && start > s.today ? 'Starts tomorrow. Today’s summit stays on your record.' :
        'Every check-in moves you one step up the ridge. Skipping a day leaves your progress in place.')}
      ${submit(next && !queued?'Start challenge':'Save changes')}`);
  }
  function focusDialog(type,s) {
    const t = s.book.timer;
    if (type === 'duration') {
      show('Focus time','timer',`${field('minutes','Session length in minutes',t.minutes,limits(1,180)+' data-focus')}
        <div class="presets">${[15,25,45,50].map(n => action('preset',n+' min','','compact','data-value="'+n+'"')).join('')}</div>
        ${t.end || t.left !== t.minutes*60000 ? hint('Changing the duration will restart this session.') : ''}
        ${submit('Set duration')}`);
    } else if (type === 'zen') {
      const pending = readDay(s.book,s.today).tasks.find(t=>!t.done);
      show('Focus','timer',`<div class="zen-clock">
        <svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="143" stroke="#fff3" fill="none" stroke-width="2"/>
          <circle class="zen-ring" cx="150" cy="150" r="143" transform="rotate(-90 150 150)" pathLength="100" fill="none"
            stroke="var(--accent)" stroke-linecap="round" stroke-width="4"/></svg>
        <button class="timer-num" type="button" data-action="duration" aria-description="Set focus duration"></button>
        <span class="focused-time"></span></div>
        ${pending ? `<h3>${esc(pending.title)}</h3>`:''}
        <div class="controls"><button class="toggle-timer soft-btn" data-action="timer" type="button"></button>
        ${tool('reset','rotate-ccw','Reset timer','round')}</div>`, 'zen');
      D.updateTimer();
    } else {
      show('Session complete','circle-check',`<h3>${t.minutes} minutes of focus</h3>
        ${hint('This session is saved in Insights. Take a breather or start another round.')}
        <div class="dialog-actions">${action('close','Done')}${action('zen','Another session','timer','primary')}</div>`);
    }
  }
  function balanceDialog(s) {
    const r = s.book.reviews[s.week] || D.areas.map(()=>5);
    show('Weekly check-in','chart-pie',`${hint('For the week of ' + shortDate(s.week) + ', how satisfied are you with each area? Rate it from 1 to 10.')}
      <div class="review-sliders">${D.areas.map((name,i) => `<label>${name}
        <input type="range" name="area${i}" min="1" max="10" value="${r[i]}"><output>${r[i]}</output></label>`).join('')}</div>
      ${hint('This reflection is separate from your daily score.')}
      ${submit('Save check-in')}`);
    $$('.review-sliders input').forEach(input => input.addEventListener('input', () => {
      input.nextElementSibling.textContent = input.value;
    }));
  }
  function noteDialog(s) {
    show('Daily note','notebook-pen',`<label class="field"><span>${D.formatDate(s.selected)}</span>
      <textarea name="note" data-focus rows="7" maxlength="4000" placeholder="What’s on your mind?">${esc(readDay(s.book,s.selected).note)}</textarea>
      </label>${submit('Save note')}`);
  }
  function showDialog(type,el) {
    const s = D.state;
    s.dialog = type;
    switch (type) {
      case 'settings': return settings(s);
      case 'personal': return D.hasPersonal() ? D.switchBook(false) : setup(s);
      case 'score': return scoreDialog(s);
      case 'water-log': case 'sleep-log': case 'move-log': return trackerDialog(type,s);
      case 'add-task': case 'edit-task': case 'schedule': return taskDialog(type,el,s);
      case 'capture': return captureDialog(s);
      case 'habits': case 'habit-add': case 'habit-edit': return habitDialog(type,el,s);
      case 'challenge': case 'next-climb': return challengeDialog(type,s);
      case 'zen': case 'duration': case 'focus-done': return focusDialog(type,s);
      case 'note': return noteDialog(s);
      case 'balance': return balanceDialog(s);
      case 'sample-reset':
        return show('Reset sample?','rotate-ccw',hint('Restore the example day and its history. Only changes made in the sample workspace will be replaced.') + submit('Reset sample'));
      case 'restore':
        return show('Restore personal backup?','upload',hint('This replaces your personal workspace with ' +
          Object.keys(s.pendingImport.days).length + ' days from the selected file. Back up your current entries first.') +
          submit('Restore backup',D.hasPersonal()?action('export-personal','Export current','download','compact'):''));
    }
  }
  Object.assign(D,{showDialog,formError:error});
})(Daybreak);
