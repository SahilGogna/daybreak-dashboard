(function (D) {
  'use strict';
  const { $, esc, icon, tool, label, formatDate, shortDate, duration, readDay, addDays, dates, hasLog, score } = D;
  const weekday = date => formatDate(date,{weekday:'short'});
  const monthTitle = date => formatDate(date,{month:'long'});
  function arrows(kind,isNow=false,disableNext=false,disablePrev=false) {
    const now = kind==='month'?'Today':'This week';
    return `<div class="date-arrows frosted">
      ${tool('prev-'+kind,'chevron-left','Previous '+kind,'',disablePrev?'disabled':'',18)}
      <button data-action="now-${kind}" class="jump" ${isNow?'disabled':''}>${now}</button>
      ${tool('next-'+kind,'chevron-right','Next '+kind,'',disableNext?'disabled':'',18)}
    </div>`;
  }
  function dayCell(date,s) {
    const d = readDay(s.book,date);
    const active = s.selected === date;
    const outside = !date.startsWith(s.month.slice(0,7));
    const today = s.today === date;
    const tracked = date <= s.today && hasLog(s.book,date);
    const points = tracked ? score(s.book,date) : null;
    const text = formatDate(date,{dateStyle:'full'}) + (d.tasks.length ? ', ' + d.tasks.length + (d.tasks.length===1?' priority':' priorities'):'') +
      (tracked ? ', score ' + points:'');
    return `<button class="calendar-day ${outside?'outside':''} ${today?'today':''}" data-action="select-day"
      ${date<'1900-01-01'||date>'2199-12-31'?'disabled':''} data-date="${date}" aria-pressed="${active}" aria-description="${esc(text)}">
      <span class="cell-head"><b>${Number(date.slice(-2))}</b>
        ${tracked?`<span>${points}</span>`:''}</span>
      <span class="cell-dots">${d.tasks.map(t=> `<i class="${t.done?'on':''}"></i>`).join('')}${d.note ? icon('notebook-pen',11):''}</span>
      <span class="cell-bar">${tracked ? `<i style="width:${points}%"></i>`:''}</span>
    </button>`;
  }
  function renderPlanner() {
    const s = D.state;
    const start = D.weekStart(s.month);
    const firstRow = dates(start,7);
    const leading = firstRow.indexOf(s.month);
    const count = Math.ceil((leading + D.daysInMonth(s.month))/7)*7;
    const day = readDay(s.book,s.selected);
    const future = s.selected > s.today;
    $('#main').innerHTML = `<div class="intro review-intro"><div>
      <span class="eyebrow">Monthly planner</span>
      <h1>${monthTitle(s.month)} <em>${s.month.slice(0,4)}</em></h1></div>
      ${arrows('month',s.selected===s.today,s.month==='2199-12-01',s.month==='1900-01-01')}</div>
      <div class="planner-grid">
        <section class="panel calendar-panel" aria-label="Calendar">
          <div class="calendar-weekdays">${firstRow.map(d=>`<span>${weekday(d)}</span>`).join('')}</div>
          <div class="calendar-grid" style="--weeks:${count/7}">${dates(start,count).map(date=>dayCell(date,s)).join('')}</div>
          <div class="calendar-key"><span><i></i>Priority</span><span><i class="on"></i>Done</span>
            <span><i class="key-score"></i>Day score</span></div>
        </section>
        <aside class="panel plan-side">
          <div class="spread"><div><small>${s.selected === s.today?'Today':formatDate(s.selected,{weekday:'long'})}</small>
            <h2>${formatDate(s.selected,{month:'long',day:'numeric'})}</h2></div>
            ${future?icon('calendar-days',26):`<button class="action compact" data-action="open-day">Open day ${icon('arrow-up-right',15)}</button>`}
          </div>
          <section class="plan-tasks">${D.priorityList(s.selected,!future)}</section>
          <div class="divider"></div>
          <section class="day-notes"><div class="card-heading">${label('notebook-pen','Daily note','lilac')}
            ${tool('note','pencil','Edit daily note','quiet','',16)}</div>
            <button class="note-preview ${day.note?'':'empty'}" data-action="note">${esc(day.note || 'Add a note for this day…')}</button>
          </section>
          <button data-action="capture" class="action quick-planner">${icon('inbox',17)}Quick capture
            ${s.book.inbox.length ? `<span>· ${s.book.inbox.length}</span>` : ''}</button>
        </aside>
      </div>`;
  }

  const metrics = {
    score:{name:'Day score',field:'Average score',glyph:'sun-medium',max:100,unit:'/ 100',color:'var(--accent)'},
    water:{name:'Water',field:'Daily average',glyph:'droplet',max:8,unit:'glasses',color:'#91d4ff'},
    sleep:{name:'Sleep',field:'Average sleep',glyph:'moon',max:480,unit:'',color:'#c3b4ff'},
    move:{name:'Move',field:'Total movement',glyph:'zap',max:30,unit:'min',color:'#ffbf9f'},
    focus:{name:'Focus',field:'Total focus',glyph:'timer',max:50,unit:'',color:'#95e6d3'}
  };
  let metric = 'score';
  function displayMetric(value) {
    if (metric === 'sleep' || metric === 'focus') return duration(Math.round(value));
    if (metric === 'water') return String(Math.round(value*10)/10);
    return String(Math.round(value));
  }
  function weekChart(s,week) {
    const m = metrics[metric];
    const samples = week.map(k => {
      if (k>s.today || !hasLog(s.book,k)) return null;
      return metric === 'score' ? score(s.book,k) : readDay(s.book,k)[metric];
    });
    const logged = samples.filter(n => n != null);
    const total = logged.reduce((sum,n)=>sum+n,0);
    const result = ['move','focus'].includes(metric) ? total : total/(logged.length || 1);
    const max = Math.max(m.max,...logged);
    const bars = week.map((date,i) => {
      const n = samples[i];
      const text = n == null ? '—' : displayMetric(n);
      return `<button class="plot-day ${date === s.today?'current':''}" data-action="plot-day" data-date="${date}"
          aria-description="${formatDate(date)} · ${m.name} ${text} ${m.unit}" data-tip="${shortDate(date)} · Open day" ${date>s.today?'disabled':''}>
          <span class="plot-value">${text}</span>
          <span class="bar-column"><i style="height:${n==null ? 0 : Math.max(2,n/max*100)}%"></i></span>
          <span>${weekday(date)}</span></button>`;
    }).join('');
    return `<section class="panel chart" style="--plot:${m.color}">
      <div class="chart-tabs">${Object.entries(metrics).map(([key,m]) =>
        `<button data-action="metric" data-metric="${key}" aria-pressed="${metric===key}">${icon(m.glyph,15)}${m.name}</button>`).join('')}</div>
      <div class="chart-head"><div><span>${m.field}</span>
          <h2>${logged.length ? displayMetric(result):'—'} <small>${m.unit}</small></h2></div>
        <span>${logged.length} day${logged.length === 1 ? '':'s'} logged</span></div>
      <div class="plot">${bars}</div>
    </section>`;
  }
  function radar(s) {
    const review = s.book.reviews[s.week];
    const last = s.book.reviews[addDays(s.week,-7)];
    const coords = (i, r) => D.polar(-90+i*60,r,154);
    const polygon = values => values.map((n,i)=>coords(i,n*10.5).join(',')).join(' ');
    const avg = review && Math.round(review.reduce((n,m)=>n+m,0)*10/6);
    const wheel = `<svg class="radar" viewBox="-36 0 380 308" aria-label="Six areas of your week" role="img">
      <defs><linearGradient id="radar-fill" x2="0.3" y2="1"><stop stop-color="var(--accent)" stop-opacity=".67"/>
        <stop offset="1" stop-color="var(--accent-hot)" stop-opacity=".23"/></linearGradient></defs>
      ${[2,4,6,8,10].map(n=>`<polygon fill="#edf2ff04" stroke="#f2f6ff38" points="${polygon(D.areas.map(()=>n))}"/>`).join('')}
      ${D.areas.map((a,i)=>{
        const [x,y] = coords(i,130);
        return `<path d="M154 154L${coords(i,105)}" stroke="#f2f6ff30"/>
          <text x="${x}" y="${y+4}" text-anchor="middle" fill="#edf4ff">${a}${review?' '+review[i]:''}</text>`;
      }).join('')}
      ${last ? `<polygon fill="none" stroke="#e5edff91" stroke-dasharray="4 5" stroke-width="1.5" points="${polygon(last)}"/>`:''}
      ${review?`<polygon fill="url(#radar-fill)" stroke="var(--accent)" stroke-width="2.5" points="${polygon(review)}"/>
        ${review.map((n,i)=>{const p=coords(i,n*10.5);return `<circle cx="${p[0]}" cy="${p[1]}" r="4" stroke="#fff4d7" stroke-width="1.6" fill="var(--accent)"/>`;}).join('')}`:''}
      <circle cx="154" cy="154" r="28" fill="#13213ada" stroke="#e2edff66"/>
      <text x="154" y="162" text-anchor="middle" fill="#fff" style="font-size:25px;font-weight:620">${avg ?? '—'}</text>
    </svg>`;
    return `<section class="panel balance">${D.subhead('chart-pie','Life balance',icon('sparkles',17))}
      <p class="hint">${last ? 'The dotted line shows last week.' : 'A weekly reflection across six areas.'}</p>
      ${wheel}<button class="action" data-action="balance">${icon(review?'pencil':'plus',16)}${review?'Edit weekly check-in':'Rate your week'}</button></section>`;
  }
  function consistency(s,week) {
    const all = new Map();
    week.forEach(k => {
      const d = readDay(s.book,k);
      if (k<=s.today) (d.habits || s.book.habits).forEach(h=>all.set(h.id,h));
    });
    const cells = [...all.values()].map(h => {
      const states = week.map(k => {
        const d = readDay(s.book,k);
        const exists = k<=s.today && (d.habits || s.book.habits).some(item => item.id === h.id);
        const done = d.checked.includes(h.id);
        return `<button data-action="plot-day" data-date="${k}" aria-label="${esc(h.name)}, ${shortDate(k)}, ${done?'done':'not logged'}"
          data-tip="${shortDate(k)}" class="habit-cell ${done?'yes':''}" ${!exists?'disabled':''}>${done?icon('check',14):'·'}</button>`;
      });
      return `<div class="consistency-row"><span>${icon(h.icon,16)}${esc(h.name)}</span>${states.join('')}</div>`;
    });
    return `<section class="panel consistency">${D.subhead('repeat-2','Habit history')}
      ${cells.length ? `<div class="consistency-row days"><span></span>${week.map(k => `<small>${weekday(k)}</small>`).join('')}</div>
      ${cells.join('')}`:'<p class="hint">Add a habit on Today to start tracking.</p>'}</section>`;
  }
  function weekTotals(s,week) {
    const logs = week.filter(k=>k<=s.today).map(k=>readDay(s.book,k));
    const tasks = logs.flatMap(d=>d.tasks);
    const total = key => logs.reduce((v,d)=>v+d[key],0);
    const result = [
      ['list-checks','Priorities done',tasks.filter(t=>t.done).length + ' / ' + tasks.length],
      ['timer','Focused time',duration(total('focus'))],
      ['zap','Active time',duration(total('move'))],
      ['droplet','Glasses of water',total('water')]
    ];
    return `<section class="panel totals">${D.subhead('chart-no-axes-column','Week in numbers')}
      <div class="summary-stats">${result.map(([i,name,x]) => `<div><span>${icon(i,16)}${name}</span><b>${x}</b></div>`).join('')}</div></section>`;
  }
  function renderInsights() {
    const s = D.state;
    const week = dates(s.week,7);
    const isNow = s.week === D.weekStart(s.today);
    const title = shortDate(s.week) + ' – ' + shortDate(week[6]);
    $('#main').innerHTML = `<div class="intro review-intro">
      <div><span class="eyebrow">${title}, ${week[6].slice(0,4)}</span><h1>Weekly <em>insights.</em></h1></div>
      ${arrows('week',isNow,isNow,s.week <= '1900-01-01')}</div>
      <div class="insights-grid">${weekChart(s,week)}${radar(s)}${consistency(s,week)}${weekTotals(s,week)}</div>`;
  }

  function installReview() {
    const s = D.state;
    Object.assign(D.actions,{
      'prev-month': () => D.visit('planner',D.monthStart(s.month,-1),false),
      'next-month': () => D.visit('planner',D.monthStart(s.month,1),false),
      'now-month': () => D.visit('planner',s.today,false),
      'select-day': el => {
        s.selected = el.dataset.date;
        s.month = D.monthStart(s.selected);
        renderPlanner();
        $('.calendar-day[aria-pressed="true"]').focus({preventScroll:true});
        if (matchMedia('(max-width:700px)').matches) $('.plan-side').scrollIntoView({block:'nearest',behavior:D.noMotion()?'instant':'smooth'});
      },
      'open-day': () => D.visit('today',s.selected),
      'plot-day': el => D.visit('today',el.dataset.date),
      'prev-week': () => D.visit('insights',addDays(s.week,-7),false),
      'next-week': () => D.visit('insights',addDays(s.week,7),false),
      'now-week': () => D.visit('insights',s.today,false),
      metric: el => {
        metric = el.dataset.metric;
        $('.chart').outerHTML = weekChart(s,dates(s.week,7));
        $('.chart-tabs [aria-pressed="true"]').focus({preventScroll:true});
      }
    });
  }
  Object.assign(D,{ renderPlanner,renderInsights,installReview });
})(Daybreak);
