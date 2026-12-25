(function (D) {
  'use strict';
  const $ = (selector, node = document) => node.querySelector(selector);
  const $$ = (selector, node = document) => [...node.querySelectorAll(selector)];
  const entities = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => entities[c]);

  function icon(name, size = 18, fill = false) {
    if (!Object.hasOwn(D.icons, name)) return '';
    return `<svg class="ico i-${name}" aria-hidden="true" width="${size}" height="${size}"
        viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor"
        stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${D.icons[name]}</svg>`;
  }
  function tool(action, glyph, title, cls = '', attrs = '', size = 18) {
    return `<button type="button" data-action="${action}" class="tool ${cls}" data-tip="${esc(title)}"
       aria-label="${esc(title)}" ${attrs}>${icon(glyph,size)}</button>`;
  }
  function label(glyph, name, color='') {
    return `<h2 class="widget-label ${color}">${icon(glyph,19)}${esc(name)}</h2>`;
  }
  const formats = new Map();
  function formatDate(key, options) {
    const name = options ? JSON.stringify(options) : 'long';
    if (!formats.has(name)) formats.set(name,new Intl.DateTimeFormat('en-US',
      options || {weekday:'long',month:'long',day:'numeric'}));
    return formats.get(name).format(D.noon(key));
  }
  const shortDate = k => formatDate(k, { month:'short', day:'numeric' });
  function timeText(time, clock24 = false) {
    if (!time) return '';
    const [hour, minutes] = time.split(':');
    return clock24 ? time : `${Number(hour) % 12 || 12}:${minutes} ${hour >= 12 ? 'PM' : 'AM'}`;
  }
  function duration(n, zero = '0m') {
    return [n >= 60 && Math.floor(n/60) + 'h', n%60 && n%60 + 'm'].filter(Boolean).join(' ') || zero;
  }
  const timerText = left => {
    const seconds = Math.ceil(left/1000);
    return D.pad(Math.floor(seconds/60)) + ':' + D.pad(seconds%60);
  };
  function hourGreeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }
  function clockText(clock24) {
    const now = new Date();
    return timeText(D.pad(now.getHours()) + ':' + D.pad(now.getMinutes()), clock24);
  }
  function pop(el, name='pulse') {
    if (!el || !D.state.book.settings.motion) return;
    el.classList.remove(name);
    void el.getBoundingClientRect();
    el.classList.add(name);
  }
  let noticeTimeout;
  function notify(message, glyph='check') {
    const notice = $('#notice');
    notice.innerHTML = icon(glyph,18) + '<span>' + esc(message) + '</span>';
    notice.classList.add('visible');
    clearTimeout(noticeTimeout);
    noticeTimeout = setTimeout(() => notice.classList.remove('visible'), 3100);
  }
  function subhead(glyph, text, detail='') {
    return `<div class="card-heading">${label(glyph,text)}${detail}</div>`;
  }
  function noMotion() {
    return !D.state.book.settings.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  Object.assign(D, { $, $$, esc, icon, tool, label, formatDate, shortDate, timeText,
    duration, timerText, hourGreeting, clockText, pop, notify, subhead, noMotion });
})(Daybreak);
