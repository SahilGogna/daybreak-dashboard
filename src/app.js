(function (D) {
  'use strict';
  const { $, $$, icon, tool, clamp, readDay, editDay, score, ymd, addDays, pop, notify } = D;
  const key = kind => 'daybreak.v1.' + kind;
  const storageKey = () => key(s.demo ? 'sample' : 'personal');
  const today = ymd();
  const s = D.state = {
    view:'today', date:today, today, selected:today, month:D.monthStart(today),
    week:D.weekStart(today), book:null, demo:true, version:0, dialog:'', pendingImport:null
  };
  const actions = D.actions = {};
  const overlay = $('#overlay');
  let memoryOnly = false;
  const cache = {};
  function warning(message) {
    const bar = $('#storage-warning');
    bar.textContent = message;
    bar.hidden = false;
  }
  function read(key) {
    if (memoryOnly && Object.hasOwn(cache,key)) return cache[key];
    try { return localStorage.getItem(key) || cache[key]; }
    catch { return cache[key]; }
  }
  function write(k, value) {
    cache[k] = value;
    try { localStorage.setItem(k,value); }
    catch {
      memoryOnly = true;
      warning('Storage unavailable. Your changes are in this tab only. Export a backup from Settings before closing.');
    }
  }
  function save() {
    s.version++;
    write(storageKey(),JSON.stringify(s.book));
  }
  function loadBook(demo, replacement) {
    const k = key(demo ? 'sample' : 'personal');
    const saved = read(k);
    let next = replacement;
    if (!next && saved) {
      try { next = D.validate(JSON.parse(saved)); }
      catch {
        if (!demo) {
          warning('Could not load personal data. A copy was kept. Use Settings to restore a backup.');
          write(key('unreadable-' + Date.now()),saved);
        }
      }
    }
    s.demo = demo;
    s.book = next || (demo ? D.sample(s.today) : D.newBook('',s.today));
    s.date = s.selected = s.today;
    s.month = D.monthStart(s.today);
    s.week = D.weekStart(s.today);
    D.finishTimer(s.book);
    editDay(s.book,s.today,s.today);
    write(key('mode'),demo ? 'sample':'personal');
    save();
  }
  function switchBook(demo,book) {
    closeDialog();
    loadBook(demo,book);
    s.view = 'today';
    render();
    window.scrollTo({ top:0 });
  }
  function applySettings() {
    const {settings} = s.book;
    document.body.dataset.accent = settings.accent;
    document.body.dataset.motion = settings.motion ? 'on' : 'off';
    const sceneDate = s.view === 'today' ? s.date : s.today;
    document.body.dataset.scene = settings.scene === 'auto' ?
      (score(s.book,sceneDate) === 100 ? 'sunrise':'twilight') : settings.scene;
  }
  function header() {
    const tabs = [['today','sun','Today'],['planner','calendar-days','Planner'],['insights','chart-no-axes-column','Insights']];
    $('#header').innerHTML = `<button data-action="return" class="brand" aria-label="Daybreak home">
        <img alt="" src="assets/sun.svg">Daybreak</button>
      <nav class="frosted" aria-label="Main">${tabs.map(([view, glyph, title]) =>
        `<button class="tab" data-action="tab" data-view="${view}" ${s.view === view ? 'aria-current="page"':''}>
         ${icon(glyph,17)}${title}</button>`).join('')}</nav>
      <div class="header-actions"><time id="clock">${D.clockText(s.book.settings.clock24)}</time>
        ${document.fullscreenEnabled ? tool('fullscreen',document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'Exit full screen':'Full screen','frosted fullscreen') : ''}
        ${tool('settings','settings','Settings','frosted','',19)}
      </div>`;
  }
  function footer() {
    $('#footer').innerHTML = s.demo ?
      `Sample data <span class="sep"></span><button data-action="personal">${read(key('personal'))?'My dashboard':'Make it mine'}${icon('arrow-up-right',13)}</button>` :
      `${icon('lock-keyhole',13)}${memoryOnly ? 'In this tab only' : 'Saved in this browser'}<span class="sep"></span>
        <button data-action="backup">Export backup ${icon('download',13)}</button>`;
  }
  let entrance;
  function render(animate=true) {
    applySettings();
    header();
    const main = $('#main');
    clearTimeout(entrance);
    main.classList.toggle('appear',animate && !D.noMotion());
    if (s.view === 'today') D.renderToday();
    if (s.view === 'planner') D.renderPlanner();
    if (s.view === 'insights') D.renderInsights();
    entrance = setTimeout(() => main.classList.remove('appear'),800);
    D.updateTimer();
    footer();
  }
  function visit(view, date = s.today, animate = true) {
    s.view = view;
    if (view === 'today') s.date = date > s.today ? s.today : date;
    if (view === 'planner') { s.selected = date; s.month = D.monthStart(date); }
    if (view === 'insights') s.week = D.weekStart(date);
    render(animate);
    window.scrollTo({top:0,behavior:'instant'});
  }
  const activeDay = () => s.view === 'planner' ? s.selected : s.date;
  function changed(section = '', oldPoints = null) {
    const focus = document.activeElement;
    const action = focus?.dataset?.action;
    const id = focus?.dataset?.id;
    save();
    applySettings();
    if (s.view === 'today') D.updateToday(false,section);
    if (s.view === 'planner') D.renderPlanner();
    if (s.view === 'insights') D.renderInsights();
    if (action && !focus.isConnected) {
      const newFocus = $$('[data-action]').find(el => el.dataset.action === action && el.dataset.id === id);
      newFocus?.focus({preventScroll:true});
    }
    if (oldPoints != null && oldPoints < 100 && score(s.book,activeDay()) === 100) {
      if (s.book.settings.scene === 'auto') pop(document.body,'celebrate');
      notify('100 out of 100. Day complete!', 'sunrise');
    }
  }
  function log(change,section='tracker') {
    const date = activeDay();
    const before = score(s.book,date);
    change(editDay(s.book,date,s.today),date);
    changed(section,before);
  }
  function closeDialog() {
    if (overlay.open) overlay.close();
    document.body.classList.remove('modal-open');
    s.dialog = '';
    s.pendingImport = null;
    overlay.innerHTML = '';
    $('#tip').hidden = true;
  }
  Object.assign(D,{ changed, save, loadBook, switchBook, applySettings, render, visit, activeDay,
    log, closeDialog, hasPersonal:() => !!read(key('personal')), personalJSON:() => read(key('personal')), memoryOnly:()=>memoryOnly });

  const setSleep = n => log(day => { day.sleep = clamp(n,0,1440); });
  function toggleMove() {
    log(day => {
      const target = day.goals.move;
      if (day.move >= target) {
        day.move = Math.min(target-1,day.previousMove || 0);
        delete day.previousMove;
      } else {
        day.previousMove = day.move;
        day.move = target;
      }
    });
    pop($('.training'),'bounce');
  }
  function settleTimer() {
    if (!D.finishTimer(s.book)) return false;
    save();
    D.updateTimer();
    if (s.view !== 'today') render(false);
    if (s.dialog === 'zen') D.showDialog('focus-done');
    else notify('Focus session saved.', 'timer');
    return true;
  }
  Object.assign(actions,{
    tab: el => visit(el.dataset.view),
    return: () => visit('today'),
    'pick-date': () => visit('planner',s.date),
    'open-month': el => visit('planner',el.dataset.date),
    'open-mark': el => visit('planner',el.dataset.date),
    close: closeDialog,
    fullscreen: async () => {
      try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
      catch { notify('Full screen is unavailable in this browser.','info'); }
    },
    drink: () => { log(day => day.water = Math.min(99,day.water+1)); pop($('.glass-art'),'pouring'); },
    'drink-less': () => log(day => day.water = Math.max(0,day.water-1)),
    'sleep-more': () => setSleep(readDay(s.book,s.date).sleep+15),
    'sleep-less': () => setSleep(readDay(s.book,s.date).sleep-15),
    finish: toggleMove,
    'check-in': () => {
      log((day,date) => D.toggleClimb(D.climbAt(s.book,date),date));
      pop($('.check-in'));
    },
    'toggle-task': el => {
      if (activeDay()>s.today) return;
      log(day => { const item = day.tasks.find(t => t.id === el.dataset.id); if (item) item.done = !item.done; }, 'priority');
      pop($('[data-id="' + el.dataset.id + '"] .ico'));
    },
    'toggle-habit': el => {
      const id = el.dataset.id;
      log(day => {
        if (day.checked.includes(id)) day.checked = day.checked.filter(x => x !== id);
        else day.checked.push(id);
      },'habit');
      pop($('[data-id="' + id + '"] .tick>span'));
    },
    timer: () => {
      if (settleTimer()) return;
      const t = s.book.timer;
      if (t.end) { t.left = D.timerLeft(t); t.end = null; }
      else { t.end = Date.now()+t.left; }
      save();
      D.updateTimer();
    },
    reset: () => {
      if (settleTimer()) return;
      s.book.timer = D.blankTimer(s.book.timer.minutes);
      save();
      D.updateTimer();
    }
  });

  // Pointer capture keeps both gestures usable if the pointer leaves the card.
  let gesture;
  let suppressClickUntil = 0;
  function previewGesture(event) {
    const g = gesture;
    if (!g || g.id !== event.pointerId) return;
    const dx = event.clientX-g.x;
    if (Math.hypot(dx,event.clientY-g.y)>4) g.moved = true;
    if (g.kind === 'edit-sleep') return;
    if (g.kind === 'slide') {
      g.p = clamp(dx/g.travel,0,1);
      g.el.style.setProperty('--p',g.p*g.travel+'px');
    } else {
      const angle = Math.atan2(event.clientY-g.cy,event.clientX-g.cx)*180/Math.PI;
      let arc = (angle-145+360)%360;
      if (arc > 305) arc=0;
      g.value = Math.round(clamp(arc/250,0,1)*g.goal.sleep/15)*15;
      D.updateSleep(g.value,g.goal);
    }
  }
  function endGesture(event, cancel=false) {
    const g = gesture;
    if (!g || g.id !== event.pointerId) return;
    gesture = null;
    g.el.classList.remove('drag','dragging');
    g.el.style.removeProperty('--p');
    if (g.kind === 'edit-sleep') {
      if (!g.moved && !cancel) D.showDialog('sleep-log');
      return;
    }
    if (g.kind === 'slide') {
      if (g.moved && !cancel) {
        suppressClickUntil = performance.now()+480;
        if (g.p >= .76) toggleMove();
      }
    } else if (cancel) D.updateSleep(readDay(s.book,s.date).sleep,g.goal);
    else setSleep(g.value);
  }
  document.addEventListener('pointerdown', event => {
    if (gesture || event.button !== 0 || !event.isPrimary) return;
    const el = event.target.closest('#finish, #sleep-dial');
    if (!el || el.classList.contains('done')) return;
    const bounds = el.getBoundingClientRect();
    const g = { el, id:event.pointerId, x:event.clientX, y:event.clientY };
    if (el.id === 'finish') {
      if (!event.target.closest('.thumb')) return;
      g.kind = 'slide';
      g.travel = bounds.width - $('.thumb',el).offsetWidth - 8;
      el.classList.add('drag');
    } else {
      g.kind = 'sleep';
      g.goal = readDay(s.book,s.date).goals || s.book.goals;
      const size = Math.min(bounds.width,bounds.height*200/177);
      g.cx = bounds.x + bounds.width/2;
      g.cy = bounds.y + bounds.height/2 + .0575*size;
      if (Math.hypot(g.x-g.cx,g.y-g.cy)<.29*size) {
        g.kind = 'edit-sleep';
      } else el.classList.add('dragging');
    }
    gesture = g;
    el.setPointerCapture(event.pointerId);
    previewGesture(event);
  });
  document.addEventListener('pointermove', event => {
    if (gesture) return previewGesture(event);
    if (event.pointerType !== 'mouse' || D.noMotion()) return;
    const card = event.target.closest('.panel');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--sx',Math.round(event.clientX-rect.left)+'px');
    card.style.setProperty('--sy',Math.round(event.clientY-rect.top)+'px');
  },{passive:true});
  document.addEventListener('pointerup',event => endGesture(event));
  document.addEventListener('pointercancel',event => endGesture(event,true));
  document.addEventListener('lostpointercapture',event => endGesture(event,true));
  document.addEventListener('keydown',event => {
    if (event.target.id === 'sleep-dial') {
      const delta = { ArrowUp:15,ArrowRight:15,ArrowDown:-15,ArrowLeft:-15 };
      if (Object.hasOwn(delta,event.key)) {
        event.preventDefault();
        setSleep(readDay(s.book,s.date).sleep+delta[event.key]);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        D.showDialog('sleep-log');
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        setSleep(event.key === 'Home' ? 0:1440);
      }
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !overlay.open) {
      event.preventDefault();
      D.showDialog('capture');
    }
  });
  let tipTimer;
  function hideTip() { clearTimeout(tipTimer); $('#tip').hidden = true; }
  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;
    const el = event.target.closest('[data-tip]');
    if (!el || !el.dataset.tip || overlay.open) return;
    hideTip();
    tipTimer = setTimeout(() => {
      if (!el.isConnected || !el.matches(':hover')) return;
      const tip = $('#tip');
      tip.textContent = el.dataset.tip;
      tip.hidden = false;
      const b = el.getBoundingClientRect();
      tip.style.left = clamp(b.left+b.width/2-tip.offsetWidth/2,5,innerWidth-tip.offsetWidth-5) + 'px';
      tip.style.top = (b.top > tip.offsetHeight+12 ? b.top-tip.offsetHeight-8 : b.bottom+8) + 'px';
    },el.classList.contains('mark') ? 30:450);
  });
  document.addEventListener('pointerout',hideTip);
  document.addEventListener('scroll',hideTip,true);
  document.addEventListener('click',event => {
    hideTip();
    const el = event.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const action = el.dataset.action;
    if (action === 'finish' && performance.now() < suppressClickUntil && event.detail) {
      suppressClickUntil = 0;
      return;
    }
    if (Object.hasOwn(actions,action)) actions[action](el,event);
    else D.showDialog(action,el);
  });
  overlay.addEventListener('cancel',event => { event.preventDefault(); closeDialog(); });
  let backdropDown;
  overlay.addEventListener('pointerdown',event => { backdropDown = event.target === overlay; });
  overlay.addEventListener('click',event => {
    if (event.target === overlay && backdropDown) closeDialog();
  });
  document.addEventListener('fullscreenchange', header);

  function tick() {
    const now = ymd();
    // Leave an in-progress form attached to its original day until the user is done.
    if (s.today !== now && !overlay.open) {
      const wasToday = s.date === s.today;
      if (s.selected === s.today) {
        s.selected = now;
        s.month = D.monthStart(now);
      }
      if (s.week === D.weekStart(s.today)) s.week = D.weekStart(now);
      s.today = now;
      if (wasToday) s.date = now;
      editDay(s.book,s.today,s.today);
      save();
      closeDialog();
      render(false);
    }
    settleTimer();
    const clock = $('#clock');
    const text = D.clockText(s.book.settings.clock24);
    if (clock && clock.textContent !== text) {
      clock.textContent = text;
      if (s.view === 'today' && s.date === s.today) {
        const h1 = $('#greeting');
        if (h1 && !h1.textContent.startsWith(D.hourGreeting())) $('.intro').outerHTML = D.greeting();
      }
    }
    if (s.book.timer.end) D.updateTimer();
  }
  window.addEventListener('storage',event => {
    if (!event.newValue || event.key !== storageKey() || event.newValue === JSON.stringify(s.book)) return;
    try {
      s.book = D.validate(JSON.parse(event.newValue));
      s.version++;
      closeDialog();
      render(false);
    } catch { warning('A change from another tab could not be read. Reload after exporting a backup.'); }
  });
  document.addEventListener('visibilitychange',() => { if (!document.hidden) tick(); });
  $('.stars').innerHTML = Array.from({length:38},(_,i) =>
    `<i style="top:${(i*43+11)%87}%;left:${(i*17+3)%98}%;animation-delay:-${i*.77}s"></i>`).join('');
  loadBook(read(key('mode')) !== 'personal');
  D.installDialogs?.();
  D.installReview?.();
  render();
  setInterval(tick,1000);
})(Daybreak);
