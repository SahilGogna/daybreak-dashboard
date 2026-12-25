(function (D) {
  'use strict';
  const { $, $$, icon, tool, esc, label, pad, clamp, score, readDay, hasLog, duration, shortDate, addDays } = D;

  function greeting() {
    const { date, today, book } = D.state;
    const name = book.settings.name;
    const present = date === today;
    const welcome = present ? D.hourGreeting() : D.formatDate(date,{ weekday:'long' });
    const title = present && name ? `${welcome}, <em>${esc(name)}.</em>` :
      present ? welcome + '.' : welcome + ' <em>in review.</em>';
    return `<div class="intro">
      <div><button class="eyebrow date" data-action="pick-date" aria-description="Choose a date in the planner">
        ${D.formatDate(date, present ? undefined : { month:'long', day:'numeric', year:'numeric' })} ${icon('chevron-down',15)}
      </button>
      <h1 id="greeting">${title}</h1></div>
      ${present ? `<button class="quick-btn frosted" data-action="capture" aria-keyshortcuts="Control+k Meta+k">
        ${icon('plus',18)}<span>Quick capture</span></button>` :
        `<button class="quick-btn frosted" data-action="return">${icon('arrow-left',17)} Back to today</button>`}
    </div>`;
  }

  function renderToday() {
    $('#main').innerHTML = greeting() + `<div class="board">
      <section class="panel widget score">
        <div class="card-heading">${label('sun-medium','Day score','gold')}${tool('score','info','How scoring works','quiet','',16)}</div>
        <button class="score-center" data-action="score" aria-description="View score breakdown">
          ${D.scoreRing()}
          <span class="score-reading"><b id="points">0</b> <small>out of 100</small></span>
        </button>
        <div class="comparison" id="comparison"></div>
      </section>
      <section class="panel widget water">
        <div class="card-heading">${label('droplet','Water','blue')}${tool('water-log','ellipsis','Edit water and goal','quiet')}</div>
        <button class="illustration cup" data-action="water-log" aria-label="Edit water intake">${D.glass()}</button>
        <div id="water-value" class="measure"></div>
        <div class="controls">
          ${tool('drink-less','minus','Remove a glass','round')}
          <button class="soft-btn" data-action="drink">${icon('plus',16)}1 glass</button>
        </div>
      </section>
      <section class="panel widget sleep">
        <div class="card-heading">${label('moon','Sleep','lilac')}${tool('sleep-log','ellipsis','Edit sleep and goal','quiet')}</div>
        <div id="sleep-dial" class="illustration dial" tabindex="0" role="slider" aria-label="Hours slept"
             aria-valuemin="0" aria-valuemax="24">${D.moonDial()}</div>
        <button class="measure" id="sleep-value" data-action="sleep-log" aria-description="Enter sleep time"></button>
        <div class="controls sleep-controls">
          ${tool('sleep-less','minus','Subtract 15 minutes','round')}
          <button class="sleep-goal" data-action="sleep-log"></button>
          ${tool('sleep-more','plus','Add 15 minutes','round')}
        </div>
      </section>
      <section class="panel widget move">
        <div class="card-heading">${label('zap','Move','peach')}${tool('move-log','ellipsis','Edit activity and goal','quiet')}</div>
        <button class="illustration training" data-action="move-log" aria-label="Log movement">
          <img src="assets/trainer.webp" draggable="false" alt="">
        </button>
        <button id="move-value" class="measure" data-action="move-log" aria-description="Change movement minutes"></button>
        <div class="controls">
          <button class="slide" id="finish" data-action="finish" aria-pressed="false">
            <span class="slide-fill"></span><span class="slide-text">Slide to finish</span>
            <span class="thumb">${icon('chevrons-right',19)}${icon('check',18)}</span>
          </button>
        </div>
      </section>
      <section class="panel focus-box">
        <div class="card-heading">${label('timer','Focus','gold')}${tool('zen','maximize-2','Expand focus timer','quiet','',16)}</div>
        <div class="focus-info">
          <button class="timer-num" data-action="duration" data-tip="Change duration" aria-description="Set focus duration">25:00</button>
          <span class="focused-time"></span>
        </div>
        <div class="controls">
          <button class="soft-btn toggle-timer" data-action="timer"></button>
          ${tool('reset','rotate-ccw','Reset timer','round','',16)}
        </div>
      </section>
      <section class="panel summit">
        <div class="mountain" aria-hidden="true">${D.summitTrail()}</div>
        <div class="card-heading">${label('flag','Challenge','gold')}
          ${tool('challenge','pencil','Edit challenge','quiet','',16)}</div>
        <div class="challenge-info"></div>
        <div class="check-area"></div>
      </section>
      <aside class="panel lists">
        <section id="priorities"></section>
        <section id="habits"></section>
      </aside>
    </div>
    <section class="panel timeline" aria-label="Year at a glance"></section>`;
    updateToday(true);
  }

  let counting;
  function displayScore(points, initial) {
    const element = $('#points');
    const last = Number(element.textContent);
    if (!initial && Number(element.dataset.target) === points) return;
    element.dataset.target = points;
    const start = performance.now();
    const ms = D.noMotion() ? 0 : (initial ? 910 : 560);
    cancelAnimationFrame(counting);
    const run = now => {
      if (!element.isConnected) return;
      const t = ms ? clamp((now - start) / ms,0,1) : 1;
      element.textContent = Math.round(last + (points-last) * (1 - Math.pow(1-t,3)));
      if (t < 1) counting = requestAnimationFrame(run);
    };
    run(start);
    const ring = $('.score-ring');
    if (initial) void ring.getBoundingClientRect();
    ring.style.setProperty('--progress', points);
    ring.classList.toggle('blank',points === 0);
    $('.score').classList.toggle('complete',points === 100);
    const { book, date } = D.state;
    const yesterday = addDays(date,-1);
    const diff = points - score(book,yesterday);
    $('#comparison').innerHTML = points === 100 ? icon('sunrise',17)+' Day complete' :
      !hasLog(book, yesterday) ? (points ? 'First day logged' : 'Ready when you are') :
      `<span class="delta ${diff < 0 ? 'down' : ''}">${diff ? icon(diff > 0 ? 'trending-up':'trending-down',16) : ''}
        ${diff > 0 ? '+' : ''}${diff}</span> vs yesterday`;
  }

  function updateWater(day,goal) {
    const fraction = clamp(day.water / goal.water,0,1);
    const y = 143 - 114 * fraction;
    // The clip and surface share the same starting point and travel together.
    $('.glass-art').style.setProperty('--level',y+'px');
    $('#meniscus').style.opacity = day.water ? 1 : 0;
    $('#liquid-bound').style.visibility = day.water ? 'visible':'hidden';
    $('.pour').style.clipPath = `inset(0 0 ${Math.max(0,150-y-10)}px)`;
    $('#water-value').innerHTML = `<strong>${day.water}</strong> <span>/ ${goal.water} glasses</span>`;
    $('[data-action="drink-less"]').disabled = !day.water;
    $('[data-action="drink"]').disabled = day.water >= 99;
  }
  function updateSleep(n,goal) {
    const fraction = clamp(n/goal.sleep,0,1);
    const dial = $('#sleep-dial');
    dial.style.setProperty('--sleep',fraction);
    dial.setAttribute('aria-valuenow',(n/60).toFixed(2));
    dial.setAttribute('aria-valuetext',duration(n,'0 hours'));
    $('#sleep-value').innerHTML = `<strong>${Math.floor(n/60)}<small>h</small> ${pad(n%60)}<small>m</small></strong>`;
    $('.sleep-goal').textContent = duration(goal.sleep) + ' goal';
    $('[data-action="sleep-less"]').disabled = !n;
    $('[data-action="sleep-more"]').disabled = n >= 1440;
  }
  function updateMove(day,goal) {
    const finished = day.move >= goal.move;
    $('#move-value').innerHTML = `<strong>${day.move}</strong><span>/ ${goal.move} min</span>`;
    $('.training').setAttribute('data-tip',goal.activity + ' · Log minutes');
    $('.move .widget-label').innerHTML = icon('zap',19) + '<span>' + esc(goal.activity === 'Walk' ? 'Move' : goal.activity) + '</span>';
    const button = $('#finish');
    button.classList.toggle('done',finished);
    button.setAttribute('aria-pressed',String(finished));
    button.setAttribute('aria-description',finished ? 'Undo movement goal' : 'Drag or tap to complete your movement goal');
    button.querySelector('.slide-text').textContent = finished ? 'Completed' : 'Slide to finish';
  }

  function priorityList(key, allowCheck = true) {
    const {book} = D.state;
    const day = readDay(book,key);
    const count = day.tasks.filter(t => t.done).length;
    const full = day.tasks.length >= 3;
    return `<div class="card-heading">${label('list-checks','Top 3','gold')}
      <div class="right-side"><span class="small-count">${count} / ${day.tasks.length || 3}</span>
      ${full ? '' : tool('add-task','plus','Add a priority','small-add')}</div></div>
      <div class="task-rows">${!day.tasks.length && key === D.state.today && D.state.view === 'today' ?
        '<p class="first-priority">What would you like to finish today?</p>' : ''}${day.tasks.map(t => `<div class="task-row ${t.done?'done':''}">
        ${allowCheck ?
          `<button class="tick" data-action="toggle-task" role="checkbox" aria-checked="${t.done}"
            aria-label="${esc(t.title)}" data-id="${t.id}"><span>${icon('check',14)}</span></button>` : icon('circle-dot',16)}
        <button class="task-text" data-action="edit-task" data-id="${t.id}" aria-description="Edit priority">
          <span>${esc(t.title)}</span> ${t.time ? `<time>${D.timeText(t.time,book.settings.clock24)}</time>`:''}
        </button></div>`).join('')}
      ${full ? '' : `<button class="add-row" data-action="add-task">${icon('plus',16)} Add priority</button>`}
      </div>`;
  }
  function habitList() {
    const { book, date, today } = D.state;
    const day = readDay(book,date);
    const habits = day.habits || book.habits;
    const week = D.dates(addDays(date,-6),7);
    return `<div class="card-heading">${label('repeat-2','Habits','lilac')}
      <div class="right-side"><span class="small-count">${day.checked.length} / ${habits.length}</span>
        ${date === today ? tool('habits','plus','Manage habits','small-add'):''}</div>
      </div>
      <div class="habit-rows">${habits.map(h => {
        const done = day.checked.includes(h.id);
        const history = week.map(k => readDay(book,k).checked.includes(h.id));
        return `<button class="habit-row ${done?'done':''}" data-id="${h.id}" data-action="toggle-habit"
          role="checkbox" aria-label="${esc(h.name)}" aria-checked="${done}">
            <span class="habit-symbol">${icon(h.icon,17)}</span><span class="habit-title">${esc(h.name)}</span>
            <span class="week-dots" data-tip="${history.filter(Boolean).length} of the last 7 days" aria-hidden="true">
              ${history.map(on => `<i class="${on?'on':''}"></i>`).join('')}</span>
            <span class="tick"><span>${icon('check',14)}</span></span></button>`;
      }).join('') || (date === today ? '<button class="add-row" data-action="habits">+ Add a habit</button>' :
        '<p class="empty">No habits on this day.</p>')}</div>`;
  }
  function updateChallenge() {
    const { date, today, book } = D.state;
    const c = D.climbAt(book,date);
    const count = D.climbCount(c,date);
    const target = c?.target || 7;
    const checked = c?.checks.includes(date);
    const completed = count >= target;
    const active = c && (!c.end || c.end === date) && (checked || c.checks.length < target);
    const info = $('.challenge-info');
    info.innerHTML = c ? `<h3>${esc(c.title)}</h3>
        <p>${completed ? 'Summit reached' : `<b>${count}</b> of ${target} days`}</p>` :
        '<h3>Choose a challenge</h3><p>One check-in at a time</p>';
    $('[data-action="challenge"]').hidden = date !== today;
    $('.check-area').innerHTML = active ?
       `<button class="check-in ${checked?'checked':''}" data-action="check-in" aria-pressed="${!!checked}">
        ${icon(checked ? 'check-check' : 'check',16)}${checked ? (date === today ? 'Done today' : 'Checked in') : 'Check in'}</button>` : '';
    if ((!c || completed) && date === today) {
      $('.check-area').innerHTML += '<button class="next-climb" data-action="next-climb">New challenge ' + icon('arrow-right',15) + '</button>';
    }
    const path = $('.route');
    const lit = $('.trail-lit');
    lit.style.strokeDashoffset = 100 - 100 * count / target;
    const length = path.getTotalLength();
    const dots = Math.min(target,14);
    $('.steps').innerHTML = Array.from({length:dots},(_,index) => {
      const n = (index+1) / dots;
      const pt = path.getPointAtLength(length*n);
      const filled = n <= count / target + .00001;
      return `<g transform="translate(${pt.x},${pt.y})">${filled ?
        '<circle r="16" fill="#ffab3d" filter="url(#spark)"/>' : ''}
        <circle r="7" stroke="white" stroke-width="2" fill="${filled ? '#ffba4e':'#4c5065'}"/></g>`;
    }).join('');
  }

  function timeline() {
    const {book, date, today} = D.state;
    const year = date.slice(0,4);
    const jan = year + '-01-01';
    const left = Math.max(0, Math.round((Date.parse(year+'-12-31') - Date.parse(date))/86400000));
    const el = $('.timeline');
    if (el.dataset.key === date) {
      // A check-in changes one bar. Avoid rebuilding the other 364–365 nodes.
      const mark = $('.mark.selected',el);
      const logged = hasLog(book,date);
      const n = logged ? score(book,date) : 0;
      mark.classList.toggle('logged',logged);
      mark.style.setProperty('--bar',(logged ? 18+n*.82 : 32)+'%');
      mark.style.setProperty('--brightness',.37+n*.0063);
      mark.dataset.tip = shortDate(date) + (logged ? ' · '+n+'/100':'');
    } else {
      const months = Array.from({length:12},(_,i) => {
        const key = D.monthStart(jan,i);
        const days = D.dates(key,D.daysInMonth(key));
        return `<div class="month" style="flex:${days.length}">
          <button class="month-name" data-action="open-month" data-date="${key}" aria-description="Open ${D.formatDate(key,{month:'long',year:'numeric'})}">
            ${D.formatDate(key,{month:'short'})}</button>
          <div class="marks">${days.map(k => {
            const logged = k <= today && hasLog(book,k);
            const n = logged ? score(book,k) : 0;
            return `<span data-action="open-mark" data-date="${k}" data-tip="${shortDate(k)}${logged?' · '+n+'/100':''}"
              class="mark ${k === date ? 'selected':''} ${logged ? 'logged':''}"
              style="--bar:${logged ? 18+n*.82 : 32}%;--brightness:${.37 + n*.0063}"></span>`;
          }).join('')}</div></div>`;
      }).join('');
      el.innerHTML = `<div class="year-title"><b>${year}</b><span>${left} day${left===1?'':'s'} left</span></div>
         <div class="year-body">${months}</div>`;
      el.dataset.key = date;
    }
  }
  function updateToday(initial=false, section='') {
    const { book,date } = D.state;
    const day = readDay(book,date);
    const goal = day.goals || book.goals;
    displayScore(score(book,date),initial);
    updateWater(day,goal);
    updateSleep(day.sleep,goal);
    updateMove(day,goal);
    updateChallenge();
    if (!section || section === 'priority') $('#priorities').innerHTML = priorityList(date);
    if (!section || section === 'habit') {
      const scroll = $('.habit-rows')?.scrollTop || 0;
      $('#habits').innerHTML = habitList();
      $('.habit-rows').scrollTop = scroll;
    }
    updateTimer();
    if (section === 'priority') delete $('.timeline').dataset.key;
    timeline();
  }
  function updateTimer() {
    const { book,today } = D.state;
    const t = book.timer;
    const left = D.timerLeft(t);
    const running = !!t.end;
    const paused = !running && t.left < t.minutes * 60000;
    const value = D.timerText(left);
    $$('.timer-num').forEach(el => { if(el.textContent !== value) el.textContent = value; });
    $$('.toggle-timer').forEach(el => {
      const mode = running ? 'Pause' : paused ? 'Resume' : 'Start focus';
      if (el.dataset.mode === mode) return;
      el.dataset.mode = mode;
      el.innerHTML = icon(running?'pause':'play',14,true) + mode;
    });
    $$('.focused-time').forEach(el => {
      const focus = readDay(book,today).focus;
      el.textContent = focus ? duration(focus) + ' focused today' : 'Focus session';
    });
    const zen = $('.zen-ring');
    if (zen) zen.style.setProperty('--elapsed', 1 - left / (t.minutes*60000));
    const page = D.state.view;
    document.title = (running ? value + ' · Focus' : 'Daybreak') + ' · ' + page[0].toUpperCase() + page.slice(1);
  }

  Object.assign(D,{ renderToday, priorityList, updateToday, updateTimer, updateSleep, greeting });
})(Daybreak);
