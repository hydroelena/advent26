/*
 * Advent Challenge 2026 — application logic.
 *
 * Plain ES2017-safe JavaScript, no dependencies, no build step.
 * Sections:
 *   1. Settings & test date      7. Doors (the village)
 *   2. Safe storage              8. Progress & status
 *   3. Dates                     9. Dialogs (focus trap, Esc, focus return)
 *   4. Deterministic selection  10. Day view & challenges
 *   5. State                    11. Share card
 *   6. Sky: stars & snow        12. Privacy, toast, init
 */
(function () {
  'use strict';

  /* ======================================================================
   * 1. Settings & test date
   * ==================================================================== */

  // For local testing you can pin "today" here, e.g. '2026-12-08'.
  // The URL parameter ?date=YYYY-MM-DD does the same and wins over this.
  var TEST_DATE = null;

  var YEAR = 2026;
  var DAYS = 24;
  var CATEGORIES = ['MIND', 'BREATH', 'PHYSICS'];
  var CATEGORY_META = {
    MIND: { emoji: '🧠', label: 'MIND', teaser: 'A question to sit with' },
    BREATH: { emoji: '🌬️', label: 'BREATH', teaser: 'A gentle breathing practice' },
    PHYSICS: { emoji: '⚡', label: 'PHYSICS', teaser: 'A little bit of movement' }
  };
  var KEYS = {
    seed: 'advent2026.seed',
    completed: 'advent2026.completedDays',
    completedAt: 'advent2026.completedAt',
    choices: 'advent2026.choices',
    levels: 'advent2026.levels',
    lastVisit: 'advent2026.lastVisit'
  };
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  var DATA = window.ADVENT_DATA;
  var analytics = window.AdventAnalytics || { track: function () {}, init: function () {} };

  function track(name, props) {
    try { analytics.track(name, props); } catch (e) { /* never break the app */ }
  }

  function $(id) { return document.getElementById(id); }

  var reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function prefersReducedMotion() {
    return !!(reducedMotionQuery && reducedMotionQuery.matches);
  }

  /* ======================================================================
   * 2. Safe storage — localStorage with an in-memory fallback
   * ==================================================================== */

  var storage = (function () {
    var memory = {};
    var persistent = false;
    try {
      var probe = '__advent_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      persistent = true;
    } catch (e) {
      persistent = false;
    }

    function get(key) {
      if (persistent) {
        try { return window.localStorage.getItem(key); } catch (e) { persistent = false; }
      }
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
    }
    function set(key, value) {
      memory[key] = String(value);
      if (persistent) {
        try { window.localStorage.setItem(key, String(value)); } catch (e) { persistent = false; showStorageNote(); }
      }
    }
    function remove(key) {
      delete memory[key];
      if (persistent) {
        try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
      }
    }
    function getJSON(key, fallback) {
      try {
        var raw = get(key);
        if (raw == null) return fallback;
        var parsed = JSON.parse(raw);
        return parsed == null ? fallback : parsed;
      } catch (e) {
        return fallback;
      }
    }
    function setJSON(key, value) {
      try { set(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    }
    return {
      get: get, set: set, remove: remove, getJSON: getJSON, setJSON: setJSON,
      isPersistent: function () { return persistent; }
    };
  })();

  function showStorageNote() {
    var note = $('storageNote');
    if (note) note.hidden = false;
  }

  /* ======================================================================
   * 3. Dates — everything in the visitor's local time
   * ==================================================================== */

  function parseDateString(str) {
    if (typeof str !== 'string') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2] - 1, d = +m[3];
    var date = new Date(y, mo, d);
    if (date.getFullYear() !== y || date.getMonth() !== mo || date.getDate() !== d) return null;
    return date;
  }

  function readTestDate() {
    var fromUrl = null;
    try {
      var match = /[?&]date=([^&#]+)/.exec(window.location.search);
      if (match) fromUrl = parseDateString(decodeURIComponent(match[1]));
    } catch (e) { /* ignore */ }
    return fromUrl || parseDateString(TEST_DATE);
  }

  // In test mode we keep the real clock ticking but shift the calendar day.
  var clockOffset = (function () {
    var test = readTestDate();
    if (!test) return 0;
    var real = new Date();
    test.setHours(real.getHours(), real.getMinutes(), real.getSeconds(), real.getMilliseconds());
    return test.getTime() - real.getTime();
  })();

  function now() { return new Date(Date.now() + clockOffset); }

  var SEASON_START = new Date(YEAR, 11, 1, 0, 0, 0, 0);
  var SEASON_END = new Date(YEAR, 11, 25, 0, 0, 0, 0); // first moment after Dec 24

  /** 'before' | 'during' | 'after', plus today's door number (0 before, 25 after). */
  function season() {
    var t = now();
    if (t < SEASON_START) return { phase: 'before', today: 0 };
    if (t >= SEASON_END) return { phase: 'after', today: DAYS + 1 };
    return { phase: 'during', today: t.getDate() };
  }

  function weekdayOf(day) {
    return WEEKDAYS[new Date(YEAR, 11, day).getDay()];
  }

  /* ======================================================================
   * 4. Deterministic selection: seed + category → seeded shuffle → [day-1]
   * ==================================================================== */

  // 32-bit string hash (FNV-1a with a final avalanche mix).
  function hashString(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  }

  // mulberry32: tiny, fast, good-enough PRNG for shuffling content.
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seededOrder(length, seedText) {
    var rand = mulberry32(hashString(seedText));
    var order = [];
    for (var i = 0; i < length; i++) order.push(i);
    for (var j = length - 1; j > 0; j--) {
      var k = Math.floor(rand() * (j + 1));
      var tmp = order[j]; order[j] = order[k]; order[k] = tmp;
    }
    return order;
  }

  var orderCache = {};
  /** The item for a given day and category. Libraries are ≥ 24 long, so no repeats. */
  function pickItem(category, day, seed) {
    var list = DATA[category];
    var cacheKey = seed + ':' + category;
    if (!orderCache[cacheKey]) orderCache[cacheKey] = seededOrder(list.length, seed + ':' + category);
    return list[orderCache[cacheKey][(day - 1) % list.length]];
  }

  function makeSeed() {
    var bytes = [];
    try {
      var cryptoObj = window.crypto || window.msCrypto;
      var arr = new Uint8Array(16);
      cryptoObj.getRandomValues(arr);
      for (var i = 0; i < arr.length; i++) bytes.push(arr[i]);
    } catch (e) {
      for (var j = 0; j < 16; j++) bytes.push(Math.floor(Math.random() * 256));
    }
    return bytes.map(function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
  }

  /* ======================================================================
   * 5. State
   * ==================================================================== */

  var state = {
    seed: '',
    completed: [],     // [3, 5, 8]
    completedAt: {},   // { "8": "2026-12-08T19:02:11.000Z" }
    choices: {},       // { "8": "BREATH" }
    levels: {}         // { "8": "medium" } — PHYSICS level picked
  };

  function loadState() {
    var seed = storage.get(KEYS.seed);
    if (!seed || !/^[0-9a-f]{8,64}$/i.test(seed)) {
      seed = makeSeed();
      storage.set(KEYS.seed, seed);
    }
    state.seed = seed;
    var completed = storage.getJSON(KEYS.completed, []);
    state.completed = Array.isArray(completed)
      ? completed.filter(function (d, i, a) { return typeof d === 'number' && d >= 1 && d <= DAYS && a.indexOf(d) === i; })
      : [];
    state.completedAt = objectOr(storage.getJSON(KEYS.completedAt, {}));
    state.choices = objectOr(storage.getJSON(KEYS.choices, {}));
    state.levels = objectOr(storage.getJSON(KEYS.levels, {}));
  }

  function objectOr(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }

  function isCompleted(day) { return state.completed.indexOf(day) !== -1; }

  function markCompleted(day, category, level) {
    if (!isCompleted(day)) state.completed.push(day);
    state.completed.sort(function (a, b) { return a - b; });
    state.completedAt[day] = new Date().toISOString();
    state.choices[day] = category;
    if (level) state.levels[day] = level;
    storage.setJSON(KEYS.completed, state.completed);
    storage.setJSON(KEYS.completedAt, state.completedAt);
    storage.setJSON(KEYS.choices, state.choices);
    storage.setJSON(KEYS.levels, state.levels);
  }

  function resetProgress() {
    state.completed = []; state.completedAt = {}; state.choices = {}; state.levels = {};
    storage.remove(KEYS.completed); storage.remove(KEYS.completedAt);
    storage.remove(KEYS.choices); storage.remove(KEYS.levels);
    renderAll();
  }

  /* ======================================================================
   * 6. Sky: twinkling stars & snowfall
   * ==================================================================== */

  function renderStars() {
    var box = $('stars');
    if (!box) return;
    var rand = mulberry32(2026); // fixed: the sky looks the same for everyone
    var html = '';
    for (var i = 0; i < 70; i++) {
      var size = rand() < 0.15 ? 3 : (rand() < 0.5 ? 2 : 1);
      html += '<i style="left:' + (rand() * 100).toFixed(2) + '%;top:' + (rand() * 62).toFixed(2) + '%;width:' + size +
        'px;height:' + size + 'px;animation-delay:' + (rand() * 6).toFixed(2) + 's;animation-duration:' + (3 + rand() * 4).toFixed(2) + 's"></i>';
    }
    box.innerHTML = html;
  }

  var snow = (function () {
    var canvas, ctx, flakes = [], raf = 0, running = false, w = 0, h = 0, dpr = 1, last = 0;

    function resize() {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var target = Math.min(90, Math.round((w * h) / 14000)); // capped for old phones
      while (flakes.length < target) flakes.push(newFlake(true));
      flakes.length = target;
    }
    function newFlake(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r: 0.8 + Math.random() * 2.2,
        vy: 12 + Math.random() * 28,
        drift: Math.random() * Math.PI * 2,
        a: 0.35 + Math.random() * 0.5
      };
    }
    function frame(t) {
      if (!running) return;
      var dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.drift += dt * 0.8;
        f.y += f.vy * dt;
        f.x += Math.sin(f.drift) * 10 * dt;
        if (f.y > h + 6) { flakes[i] = newFlake(false); continue; }
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 6.2832);
        ctx.fill();
      }
      raf = window.requestAnimationFrame(frame);
    }
    function start() {
      if (running || !canvas || !ctx || prefersReducedMotion() || document.hidden) return;
      running = true; last = 0;
      raf = window.requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }
    function init() {
      canvas = $('snow');
      if (!canvas || !canvas.getContext || !window.requestAnimationFrame) return;
      ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      resize();
      ctx.fillStyle = '#ffffff';
      window.addEventListener('resize', function () { resize(); ctx.fillStyle = '#ffffff'; });
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop(); else start();
      });
      onReducedMotionChange(function () {
        if (prefersReducedMotion()) { stop(); ctx.clearRect(0, 0, w, h); } else start();
      });
      start();
    }
    return { init: init, stop: stop, start: start };
  })();

  function onReducedMotionChange(fn) {
    if (!reducedMotionQuery) return;
    if (reducedMotionQuery.addEventListener) reducedMotionQuery.addEventListener('change', fn);
    else if (reducedMotionQuery.addListener) reducedMotionQuery.addListener(fn);
  }

  /* ======================================================================
   * 7. Doors — 24 windows and a front door set into the house facade
   * ==================================================================== */

  // Where each day sits on the house. Advent calendars traditionally scatter
  // their numbers; the DOM stays in 1→24 order so keyboard/screen reader
  // order is logical. [row, column, kind]
  var LAYOUT = (function () {
    var map = {};
    map[1] = [1, '2 / 4', 'gable'];
    var rows = [[7, 15, 3, 19], [12, 5, 21, 9], [17, 2, 14, 23], [4, 20, 8, 11], [22, 10, 16, 6]];
    for (var r = 0; r < rows.length; r++) {
      for (var c = 0; c < 4; c++) map[rows[r][c]] = [r + 2, String(c + 1), r === 0 ? 'arch' : 'pane'];
    }
    map[13] = [7, '1', 'wide'];
    map[24] = [7, '2 / 4', 'door'];
    map[18] = [7, '4', 'wide'];
    return map;
  })();

  var ICONS = {
    lock: '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="3" y="7" width="10" height="7" rx="1.6" fill="currentColor"/><path d="M5.2 7V5.3a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="currentColor"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  function doorStatus(day, s) {
    if (s.phase === 'before') return 'locked';
    if (s.phase === 'during' && day > s.today) return 'locked';
    if (s.phase === 'during' && day === s.today) return 'today';
    return 'available';
  }

  function doorLabel(day, s) {
    var status = doorStatus(day, s);
    var parts = ['December ' + day];
    if (status === 'today') parts.push('today');
    if (status === 'locked') parts.push('locked');
    else parts.push(isCompleted(day) ? 'completed' : 'available');
    return parts.join(', ');
  }

  function buildDoors() {
    var box = $('doors');
    var html = '';
    for (var day = 1; day <= DAYS; day++) {
      var pos = LAYOUT[day];
      html += '<div role="listitem" class="slot slot--' + pos[2] + '" style="grid-row:' + pos[0] + ';grid-column:' + pos[1] + '">' +
        '<button type="button" class="door door--' + pos[2] + '" data-day="' + day + '">' +
          '<span class="door-inside" aria-hidden="true"></span>' +
          '<span class="door-pane" aria-hidden="true">' +
            (pos[2] === 'door' ? '<span class="wreath"></span>' : '') +
            '<span class="door-num">' + day + '</span>' +
            '<span class="door-icon door-icon--lock">' + ICONS.lock + '</span>' +
            '<span class="door-icon door-icon--star">' + ICONS.star + '</span>' +
          '</span>' +
        '</button></div>';
    }
    box.innerHTML = html;
    box.addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('.door') : null;
      if (btn) onDoorClick(btn);
    });
  }

  function updateDoors() {
    var s = season();
    var buttons = document.querySelectorAll('.door');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var day = +btn.getAttribute('data-day');
      var status = doorStatus(day, s);
      btn.className = btn.className.replace(/\bis-[a-z-]+\b/g, '').replace(/\s+/g, ' ').trim() +
        ' is-' + status + (isCompleted(day) && status !== 'locked' ? ' is-completed' : '');
      btn.setAttribute('aria-label', doorLabel(day, s));
      if (status === 'locked') btn.setAttribute('aria-disabled', 'true');
      else btn.removeAttribute('aria-disabled');
      if (status === 'today') btn.setAttribute('aria-current', 'date');
      else btn.removeAttribute('aria-current');
    }
  }

  function doorButton(day) { return document.querySelector('.door[data-day="' + day + '"]'); }

  function onDoorClick(btn) {
    var day = +btn.getAttribute('data-day');
    var s = season();
    if (doorStatus(day, s) === 'locked') {
      btn.classList.remove('is-nudged');
      void btn.offsetWidth; // restart animation
      btn.classList.add('is-nudged');
      showToast(s.phase === 'before' ? 'The doors open on December 1.' : 'Door ' + day + ' opens on December ' + day + '.');
      return;
    }
    if (btn.classList.contains('is-opening')) return;
    track('day_opened', { day: day });
    if (prefersReducedMotion()) { openDay(day, btn); return; }
    btn.classList.add('is-opening');
    window.setTimeout(function () { openDay(day, btn); }, 600);
  }

  /* ======================================================================
   * 8. Progress & status
   * ==================================================================== */

  var countdownTimer = 0;

  function renderProgress() {
    var n = state.completed.length;
    $('progressCount').textContent = n + ' / ' + DAYS;
    $('progressFill').style.width = (n / DAYS * 100) + '%';
    var bar = $('progressBar');
    bar.setAttribute('aria-valuenow', String(n));
    bar.setAttribute('aria-valuetext', n + ' of 24 days completed');
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function renderStatus() {
    var s = season();
    var box = $('status');
    window.clearInterval(countdownTimer);
    if (s.phase === 'before') {
      box.innerHTML =
        '<div class="status-card status-card--soon">' +
          '<p class="status-eyebrow">Coming soon</p>' +
          '<h2 class="status-title">The first door opens on December 1</h2>' +
          '<div class="countdown" role="timer" aria-label="Time until December 1" id="countdown"></div>' +
        '</div>';
      var tick = function () {
        var diff = Math.max(0, SEASON_START - now());
        if (diff <= 0) { renderAll(); return; }
        var d = Math.floor(diff / 86400000);
        var h = Math.floor(diff / 3600000) % 24;
        var m = Math.floor(diff / 60000) % 60;
        var sec = Math.floor(diff / 1000) % 60;
        var el = $('countdown');
        if (!el) return;
        el.innerHTML = unit(d, d === 1 ? 'day' : 'days') + unit(pad(h), 'hours') + unit(pad(m), 'min') + unit(pad(sec), 'sec');
      };
      tick();
      countdownTimer = window.setInterval(tick, 1000);
    } else if (s.phase === 'after') {
      box.innerHTML =
        '<div class="status-card status-card--done">' +
          '<p class="status-eyebrow">December is complete</p>' +
          '<h2 class="status-title">You made it through all 24 days.</h2>' +
          '<p class="status-text">' + state.completed.length + ' of 24 doors completed. Every door is still open to explore.</p>' +
        '</div>';
    } else {
      var done = isCompleted(s.today);
      box.innerHTML =
        '<div class="today-row">' +
          '<p class="today-text">' + weekdayOf(s.today) + ', December ' + s.today + '</p>' +
          '<button type="button" class="btn ' + (done ? 'btn--ghost' : 'btn--primary') + '" id="openToday">' +
            (done ? 'Day ' + s.today + ' done ✓' : 'Open door ' + s.today) +
          '</button>' +
        '</div>';
      $('openToday').addEventListener('click', function () {
        var btn = doorButton(s.today);
        if (btn) {
          if (btn.scrollIntoView && !prefersReducedMotion()) {
            try { btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { btn.scrollIntoView(); }
          }
          onDoorClick(btn);
        }
      });
    }
  }

  function unit(value, label) {
    return '<span class="cd-unit"><span class="cd-value">' + value + '</span><span class="cd-label">' + label + '</span></span>';
  }

  var lastToday = null;
  function renderAll() {
    lastToday = season().today;
    updateDoors();
    renderProgress();
    renderStatus();
  }

  /* ======================================================================
   * 9. Dialogs — stacked, focus-trapped, Esc to close, focus returns
   * ==================================================================== */

  var dialogStack = [];
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function el(tag, className, html) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var dialogCounter = 0;
  /**
   * openDialog({ className, title, render(body, api), onClose })
   * Returns an api: { body, panel, close(), setTitle() }
   */
  function openDialog(opts) {
    var id = 'dlg' + (++dialogCounter);
    var overlay = el('div', 'dialog-overlay');
    var panel = el('div', 'dialog ' + (opts.className || ''));
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', id + '-title');
    panel.setAttribute('tabindex', '-1');
    var closeBtn = el('button', 'icon-btn dialog-close', ICONS.close);
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close');
    var body = el('div', 'dialog-body');
    panel.appendChild(closeBtn);
    panel.appendChild(body);
    overlay.appendChild(panel);

    var api = {
      id: id,
      body: body,
      panel: panel,
      opener: document.activeElement,
      onClose: opts.onClose,
      returnFocus: null,
      close: function (silentFocus) { closeDialog(api, silentFocus); }
    };

    closeBtn.addEventListener('click', function () { api.close(); });
    overlay.addEventListener('mousedown', function (ev) {
      if (ev.target === overlay) api.close();
    });

    // attach first so render() can look up its elements by id
    $('dialogLayer').appendChild(overlay);
    // hide what is underneath from assistive tech
    $('app').setAttribute('aria-hidden', 'true');
    if (dialogStack.length) dialogStack[dialogStack.length - 1].panel.parentNode.setAttribute('aria-hidden', 'true');
    dialogStack.push(api);
    opts.render(body, api);
    document.body.classList.add('has-dialog');
    // force reflow so the entrance transition runs
    void overlay.offsetWidth;
    overlay.classList.add('is-open');

    var first = body.querySelector('[data-autofocus]') || panel;
    try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
    return api;
  }

  function closeDialog(api, silentFocus) {
    var idx = dialogStack.indexOf(api);
    if (idx === -1) return;
    dialogStack.splice(idx, 1);
    try { if (api.onClose) api.onClose(); } catch (e) { /* ignore */ }
    var overlay = api.panel.parentNode;
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    if (dialogStack.length) {
      dialogStack[dialogStack.length - 1].panel.parentNode.removeAttribute('aria-hidden');
    } else {
      $('app').removeAttribute('aria-hidden');
      document.body.classList.remove('has-dialog');
    }
    if (!silentFocus) {
      var target = api.returnFocus || api.opener;
      if (target && document.body.contains(target) && target.focus) {
        try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
      }
    }
  }

  function closeAllDialogs(focusTarget) {
    while (dialogStack.length) closeDialog(dialogStack[dialogStack.length - 1], true);
    if (focusTarget && focusTarget.focus) {
      try { focusTarget.focus({ preventScroll: true }); } catch (e) { focusTarget.focus(); }
    }
  }

  document.addEventListener('keydown', function (ev) {
    if (!dialogStack.length) return;
    var top = dialogStack[dialogStack.length - 1];
    if (ev.key === 'Escape' || ev.key === 'Esc') {
      ev.preventDefault();
      top.close();
      return;
    }
    if (ev.key === 'Tab') {
      var items = Array.prototype.filter.call(top.panel.querySelectorAll(FOCUSABLE), function (n) {
        return n.offsetParent !== null || n === document.activeElement;
      });
      if (!items.length) { ev.preventDefault(); top.panel.focus(); return; }
      var firstEl = items[0], lastEl = items[items.length - 1];
      if (ev.shiftKey && (document.activeElement === firstEl || document.activeElement === top.panel)) {
        ev.preventDefault(); lastEl.focus();
      } else if (!ev.shiftKey && document.activeElement === lastEl) {
        ev.preventDefault(); firstEl.focus();
      } else if (!top.panel.contains(document.activeElement)) {
        ev.preventDefault(); firstEl.focus();
      }
    }
  });

  /* ======================================================================
   * 10. Day view & challenges
   * ==================================================================== */

  function formatDuration(sec) {
    if (sec < 60) return sec + ' s';
    var m = Math.round(sec / 60);
    return (sec % 60 ? 'about ' : '') + m + ' min';
  }

  function breathPlan(practice) {
    var cycle = 0;
    for (var i = 0; i < practice.steps.length; i++) cycle += practice.steps[i][1];
    var cycles = Math.max(1, Math.round(practice.duration / cycle));
    return { cycle: cycle, cycles: cycles, total: cycle * cycles };
  }

  function openDay(day, doorBtn) {
    var chosen = state.choices[day];
    var done = isCompleted(day);
    var breath = pickItem('BREATH', day, state.seed);
    var physics = pickItem('PHYSICS', day, state.seed);
    var teasers = {
      MIND: CATEGORY_META.MIND.teaser,
      BREATH: breath.name + ' · ' + formatDuration(breathPlan(breath).total),
      PHYSICS: physics.name
    };

    openDialog({
      className: 'dialog--day',
      onClose: function () {
        if (doorBtn) doorBtn.classList.remove('is-opening');
      },
      render: function (body, api) {
        var html =
          '<p class="dlg-eyebrow">' + weekdayOf(day) + ', December ' + day + '</p>' +
          '<h2 class="dlg-title" id="' + api.id + '-title"><span class="dlg-day">Day ' + day + '</span>' +
          '<span class="dlg-sub">Choose your challenge</span></h2>';
        if (done) {
          html += '<p class="done-note">' + ICONS.star + '<span>Completed' +
            (chosen ? ' with ' + CATEGORY_META[chosen].label : '') + '. You can always revisit it.</span></p>';
        }
        html += '<div class="cards">';
        CATEGORIES.forEach(function (cat, i) {
          var meta = CATEGORY_META[cat];
          html += '<button type="button" class="card card--' + cat.toLowerCase() + (chosen === cat ? ' is-chosen' : '') +
            '" data-cat="' + cat + '"' + (i === 0 ? ' data-autofocus' : '') + '>' +
            '<span class="card-emoji" aria-hidden="true">' + meta.emoji + '</span>' +
            '<span class="card-text"><span class="card-label">' + meta.label + '</span>' +
            '<span class="card-teaser">' + escapeHtml(teasers[cat]) + '</span></span>' +
            (chosen === cat ? '<span class="card-check" aria-label="completed">✓</span>' : '<span class="card-arrow" aria-hidden="true">›</span>') +
            '</button>';
        });
        html += '</div><p class="dlg-foot">One challenge is all it takes today.</p>';
        body.innerHTML = html;
        Array.prototype.forEach.call(body.querySelectorAll('.card'), function (card) {
          card.addEventListener('click', function () {
            var cat = card.getAttribute('data-cat');
            track('category_selected', { day: day, category: cat });
            openChallenge(day, cat, doorBtn);
          });
        });
      }
    });
  }

  function openChallenge(day, cat, doorBtn) {
    var meta = CATEGORY_META[cat];
    var cleanup = null;
    var level = 'easy';

    openDialog({
      className: 'dialog--challenge dialog--' + cat.toLowerCase(),
      onClose: function () { if (cleanup) cleanup(); },
      render: function (body, api) {
        var head = '<p class="dlg-eyebrow"><span aria-hidden="true">' + meta.emoji + '</span> ' + meta.label + ' · Day ' + day + '</p>';
        var content = '';
        if (cat === 'MIND') {
          var q = pickItem('MIND', day, state.seed);
          content =
            '<h2 class="dlg-question" id="' + api.id + '-title">' + escapeHtml(q) + '</h2>' +
            '<p class="dlg-hint">Take a moment. There is no right answer.</p>';
        } else if (cat === 'BREATH') {
          var p = pickItem('BREATH', day, state.seed);
          var plan = breathPlan(p);
          var stepsText = p.steps.map(function (st) {
            return (st[0] === 'PAUSE' ? 'soft pause ' : st[0].toLowerCase() + ' ') + st[1] + ' s';
          }).join(' · ');
          content =
            '<h2 class="dlg-name" id="' + api.id + '-title">' + escapeHtml(p.name) + '</h2>' +
            '<p class="dlg-desc">' + escapeHtml(p.description) + '</p>' +
            '<p class="dlg-meta">' + stepsText.charAt(0).toUpperCase() + stepsText.slice(1) + ' · ' + formatDuration(plan.total) + '</p>' +
            '<div class="breath" aria-hidden="false">' +
              '<div class="breath-circle" id="' + api.id + '-circle"><span class="breath-ring"></span></div>' +
              '<div class="breath-readout" aria-live="polite" aria-atomic="true">' +
                '<span class="breath-label" id="' + api.id + '-label">Ready when you are</span>' +
                '<span class="breath-count" id="' + api.id + '-count">' + formatClock(plan.total) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="breath-controls"><button type="button" class="btn btn--ghost" id="' + api.id + '-start">Start</button></div>' +
            '<p class="safety">' + escapeHtml(DATA.SAFETY.BREATH) + '</p>';
        } else {
          var ex = pickItem('PHYSICS', day, state.seed);
          var saved = state.levels[day];
          if (saved && ex[saved]) level = saved;
          content =
            '<h2 class="dlg-name" id="' + api.id + '-title">' + escapeHtml(ex.name) + '</h2>' +
            '<p class="dlg-desc">' + escapeHtml(ex.description) + '</p>' +
            '<div class="segmented" role="radiogroup" aria-label="Level">' +
              ['easy', 'medium', 'hard'].map(function (lv) {
                var on = lv === level;
                return '<button type="button" class="seg" role="radio" data-level="' + lv + '" aria-checked="' + on + '" tabindex="' + (on ? '0' : '-1') + '">' +
                  '<span class="seg-label">' + lv.toUpperCase() + '</span><span class="seg-amount">' + escapeHtml(ex[lv]) + '</span></button>';
              }).join('') +
            '</div>' +
            '<p class="dlg-hint">' + escapeHtml(DATA.SAFETY.PHYSICS_LEVEL) + '</p>' +
            '<p class="safety">' + escapeHtml(DATA.SAFETY.PHYSICS) + '</p>';
        }
        body.innerHTML = head + content +
          '<div class="dlg-actions"><button type="button" class="btn btn--primary btn--wide" data-autofocus id="' + api.id + '-done">Done</button></div>';

        if (cat === 'BREATH') cleanup = setupBreath(api, pickItem('BREATH', day, state.seed));
        if (cat === 'PHYSICS') setupSegmented(body, function (lv) { level = lv; });

        $(api.id + '-done').addEventListener('click', function () {
          if (cleanup) { cleanup(); cleanup = null; }
          markCompleted(day, cat, cat === 'PHYSICS' ? level : null);
          track('challenge_completed', { day: day, category: cat });
          renderAll();
          showCompletion(api, day, doorBtn);
        });
      }
    });
  }

  function formatClock(sec) {
    sec = Math.max(0, Math.ceil(sec));
    return Math.floor(sec / 60) + ':' + pad(sec % 60);
  }

  function setupSegmented(body, onChange) {
    var segs = Array.prototype.slice.call(body.querySelectorAll('.seg'));
    function select(i, focus) {
      segs.forEach(function (s, j) {
        s.setAttribute('aria-checked', String(i === j));
        s.setAttribute('tabindex', i === j ? '0' : '-1');
      });
      if (focus) segs[i].focus();
      onChange(segs[i].getAttribute('data-level'));
    }
    segs.forEach(function (seg, i) {
      seg.addEventListener('click', function () { select(i, false); });
      seg.addEventListener('keydown', function (ev) {
        var k = ev.key;
        if (k === 'ArrowRight' || k === 'ArrowDown') { ev.preventDefault(); select((i + 1) % segs.length, true); }
        if (k === 'ArrowLeft' || k === 'ArrowUp') { ev.preventDefault(); select((i + segs.length - 1) % segs.length, true); }
      });
    });
  }

  /** Gentle visual breathing timer. Returns a cleanup function. */
  function setupBreath(api, practice) {
    var plan = breathPlan(practice);
    var circle = $(api.id + '-circle');
    var label = $(api.id + '-label');
    var count = $(api.id + '-count');
    var startBtn = $(api.id + '-start');
    var timer = 0, startedAt = 0, lastStepKey = '';

    function setCircle(scale, seconds) {
      if (prefersReducedMotion()) {
        circle.style.transition = 'none';
        circle.style.transform = 'scale(0.8)';
        return;
      }
      circle.style.transition = 'transform ' + seconds + 's ease-in-out';
      circle.style.transform = 'scale(' + scale + ')';
    }

    function stop(reset) {
      window.clearInterval(timer);
      timer = 0;
      circle.classList.remove('is-running');
      startBtn.textContent = 'Start';
      if (reset) {
        label.textContent = 'Ready when you are';
        count.textContent = formatClock(plan.total);
        setCircle(0.6, 0.6);
      }
    }

    function tick() {
      var elapsed = (Date.now() - startedAt) / 1000;
      if (elapsed >= plan.total) {
        stop(false);
        label.textContent = 'Well breathed';
        count.textContent = 'Breathe normally';
        setCircle(0.6, 1.2);
        return;
      }
      var inCycle = elapsed % plan.cycle;
      var cycleIndex = Math.floor(elapsed / plan.cycle);
      var acc = 0;
      for (var i = 0; i < practice.steps.length; i++) {
        var step = practice.steps[i];
        if (inCycle < acc + step[1]) {
          var remaining = acc + step[1] - inCycle;
          var key = cycleIndex + ':' + i;
          if (key !== lastStepKey) {
            lastStepKey = key;
            label.textContent = step[0] === 'PAUSE' ? 'PAUSE' : step[0];
            if (step[0] === 'INHALE') setCircle(1, step[1]);
            else if (step[0] === 'EXHALE') setCircle(0.6, step[1]);
          }
          count.textContent = String(Math.ceil(remaining));
          return;
        }
        acc += step[1];
      }
    }

    startBtn.addEventListener('click', function () {
      if (timer) { stop(true); return; }
      startedAt = Date.now();
      lastStepKey = '';
      circle.classList.add('is-running');
      startBtn.textContent = 'Stop';
      tick();
      timer = window.setInterval(tick, 200);
    });

    setCircle(0.6, 0);
    return function () { stop(false); };
  }

  function showCompletion(api, day, doorBtn) {
    var body = api.body;
    api.panel.className = 'dialog dialog--complete';
    body.innerHTML =
      '<div class="complete">' +
        '<div class="complete-star" aria-hidden="true">' + ICONS.star + '</div>' +
        '<h2 class="complete-title" id="' + api.id + '-title" tabindex="-1">Done ✓</h2>' +
        '<p class="complete-text">You showed up today.</p>' +
        '<p class="complete-progress">' + state.completed.length + ' / 24 days</p>' +
        '<div class="dlg-actions dlg-actions--stack">' +
          '<button type="button" class="btn btn--primary btn--wide" id="' + api.id + '-back">Back to calendar</button>' +
          '<button type="button" class="btn btn--ghost btn--wide" id="' + api.id + '-share">Create share card</button>' +
        '</div>' +
      '</div>';
    var title = $(api.id + '-title');
    try { title.focus({ preventScroll: true }); } catch (e) { title.focus(); }
    $(api.id + '-back').addEventListener('click', function () {
      returnToCalendar(day, doorBtn);
    });
    $(api.id + '-share').addEventListener('click', function () {
      openShare({ day: day, justCompleted: true }, function () { returnToCalendar(day, doorBtn); });
    });
  }

  function returnToCalendar(day, doorBtn) {
    var btn = doorBtn || doorButton(day);
    closeAllDialogs(btn);
    if (btn) {
      btn.classList.remove('is-opening');
      btn.classList.add('just-completed');
      window.setTimeout(function () { btn.classList.remove('just-completed'); }, 1600);
    }
  }

  /* ======================================================================
   * 11. Share card — 1080×1350 canvas in the same winter style
   * ==================================================================== */

  var SERIF = "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif";
  var SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

  function siteUrl() {
    try {
      if (!/^https?:$/.test(window.location.protocol)) return '';
      var path = window.location.pathname.replace(/index\.html?$/, '');
      return window.location.origin + path;
    } catch (e) {
      return '';
    }
  }

  function shareInfo(opts) {
    var s = season();
    var n = state.completed.length;
    if (opts && opts.justCompleted) return { big: 'DAY ' + opts.day, count: n, line: 'I showed up today.', day: opts.day };
    if (s.phase === 'before') return { big: 'DEC 1', count: n, line: 'Join me this December.', day: 0 };
    if (s.phase === 'after') {
      return { big: '24 DAYS', count: n, line: n ? 'I showed up this December.' : '24 little moments. One day at a time.', day: 24 };
    }
    var line = isCompleted(s.today) ? 'I showed up today.' : (n ? 'One little moment at a time.' : '24 little moments. One day at a time.');
    return { big: 'DAY ' + s.today, count: n, line: line, day: s.today };
  }

  function drawSpaced(ctx, text, x, y, spacing) {
    // Manual letter-spacing (canvas letterSpacing is not available everywhere).
    var chars = text.split('');
    var total = 0, i;
    for (i = 0; i < chars.length; i++) total += ctx.measureText(chars[i]).width + (i < chars.length - 1 ? spacing : 0);
    var cx = x - total / 2;
    var prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    for (i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cx, y);
      cx += ctx.measureText(chars[i]).width + spacing;
    }
    ctx.textAlign = prevAlign;
  }

  function renderShareCard(canvas, info) {
    var W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var i;

    // sky
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#070f27');
    sky.addColorStop(0.45, '#14275a');
    sky.addColorStop(0.8, '#2b4386');
    sky.addColorStop(1, '#34508f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // stars
    var rand = mulberry32(1224);
    ctx.fillStyle = '#ffffff';
    for (i = 0; i < 140; i++) {
      ctx.globalAlpha = 0.25 + rand() * 0.7;
      ctx.beginPath();
      ctx.arc(rand() * W, rand() * 820, 0.8 + rand() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // moon
    var glow = ctx.createRadialGradient(950, 250, 30, 950, 250, 190);
    glow.addColorStop(0, 'rgba(255,240,205,0.35)');
    glow.addColorStop(1, 'rgba(255,240,205,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(700, 40, 380, 420);
    ctx.fillStyle = '#fbf1d8';
    ctx.beginPath(); ctx.arc(950, 250, 50, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(214,196,160,0.45)';
    ctx.beginPath(); ctx.arc(934, 238, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(966, 266, 6, 0, Math.PI * 2); ctx.fill();

    // text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f5dfae';
    ctx.font = '600 44px ' + SERIF;
    drawSpaced(ctx, 'ADVENT CHALLENGE', W / 2, 150, 10);

    ctx.fillStyle = 'rgba(245,223,174,0.55)';
    ctx.fillRect(W / 2 - 40, 182, 80, 2);

    ctx.fillStyle = '#fff6e3';
    ctx.shadowColor = 'rgba(255,196,110,0.55)';
    ctx.shadowBlur = 40;
    ctx.font = '700 ' + (info.big.length > 6 ? 150 : 190) + 'px ' + SERIF;
    ctx.fillText(info.big, W / 2, 375);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#f5dfae';
    ctx.font = '600 62px ' + SERIF;
    ctx.fillText(info.count + ' / 24', W / 2, 465);

    // progress bar
    var bx = W / 2 - 220, by = 494, bw = 440, bh = 8;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, bx, by, bw, bh, 4); ctx.fill();
    if (info.count > 0) {
      var fill = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      fill.addColorStop(0, '#f7d58b'); fill.addColorStop(1, '#ffb65c');
      ctx.fillStyle = fill;
      ctx.shadowColor = 'rgba(255,190,100,0.8)'; ctx.shadowBlur = 16;
      roundRect(ctx, bx, by, Math.max(bh, bw * info.count / 24), bh, 4); ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 400 54px ' + SERIF;
    ctx.fillText(info.line, W / 2, 585);

    // hills
    ctx.fillStyle = '#1d3066';
    ctx.beginPath();
    ctx.moveTo(0, 1010);
    ctx.bezierCurveTo(240, 930, 420, 990, 600, 960);
    ctx.bezierCurveTo(780, 930, 940, 950, W, 980);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    // trees
    function tree(x, base, hgt, color) {
      ctx.fillStyle = color;
      for (var t = 0; t < 3; t++) {
        var tw = hgt * (0.55 - t * 0.12), ty = base - t * hgt * 0.28;
        ctx.beginPath();
        ctx.moveTo(x - tw / 2, ty);
        ctx.lineTo(x, ty - hgt * 0.5);
        ctx.lineTo(x + tw / 2, ty);
        ctx.closePath(); ctx.fill();
      }
    }
    tree(110, 1200, 280, '#0e1a40'); tree(205, 1215, 200, '#0e1a40'); tree(60, 1230, 160, '#0b1636');
    tree(960, 1195, 300, '#0e1a40'); tree(870, 1220, 190, '#0e1a40'); tree(1030, 1235, 170, '#0b1636');

    // house
    drawHouse(ctx, 540, 1215, 320, info);

    // snow ground
    var ground = ctx.createLinearGradient(0, 1190, 0, H);
    ground.addColorStop(0, '#e6eefa'); ground.addColorStop(1, '#bccbe8');
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.moveTo(0, 1225);
    ctx.bezierCurveTo(300, 1195, 700, 1215, W, 1200);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    // footer
    ctx.fillStyle = '#1a2a57';
    ctx.font = '600 26px ' + SANS;
    drawSpaced(ctx, 'ADVENT CHALLENGE 2026', W / 2, 1282, 6);
    var url = siteUrl().replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (url) {
      ctx.fillStyle = '#3a4c7d';
      ctx.font = '400 26px ' + SANS;
      ctx.fillText(url.length > 52 ? url.slice(0, 51) + '…' : url, W / 2, 1320);
    }
    return canvas;
  }

  function archRect(ctx, x, y, w, h) {
    var r = w / 2;
    ctx.beginPath();
    ctx.moveTo(x, y + h - 4);
    ctx.lineTo(x, y + r);
    ctx.arc(x + r, y + r, r, Math.PI, 0);
    ctx.lineTo(x + w, y + h - 4);
    ctx.quadraticCurveTo(x + w, y + h, x + w - 4, y + h);
    ctx.lineTo(x + 4, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - 4);
    ctx.closePath();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawHouse(ctx, cx, base, width, info) {
    var x0 = cx - width / 2;
    var pad = 22, gap = 12;
    var cell = (width - pad * 2 - gap * 3) / 4;
    var winH = cell * 0.95;
    var groundH = cell * 1.25;
    var wallH = pad + 5 * winH + 4 * gap + gap * 1.6 + groundH + 10;
    var top = base - wallH;
    var roofH = width * 0.38;

    // chimney
    ctx.fillStyle = '#3a2a3e';
    ctx.fillRect(cx + width * 0.24, top - roofH * 0.82, width * 0.09, roofH * 0.6);
    ctx.fillStyle = '#e9eef8';
    roundRect(ctx, cx + width * 0.225, top - roofH * 0.86, width * 0.12, 12, 4); ctx.fill();

    // wall
    var wall = ctx.createLinearGradient(0, top, 0, base);
    wall.addColorStop(0, '#6a2a3a'); wall.addColorStop(1, '#4a1b29');
    ctx.fillStyle = wall;
    ctx.fillRect(x0, top, width, wallH);

    // roof
    ctx.fillStyle = '#2f1a2d';
    ctx.beginPath(); ctx.moveTo(cx, top - roofH); ctx.lineTo(x0 + width + 22, top + 4); ctx.lineTo(x0 - 22, top + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5b2433';
    ctx.beginPath(); ctx.moveTo(cx, top - roofH + 26); ctx.lineTo(x0 + width - 14, top + 2); ctx.lineTo(x0 + 14, top + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#eef3fb'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0 - 18, top + 2); ctx.lineTo(cx, top - roofH - 2); ctx.lineTo(x0 + width + 18, top + 2); ctx.stroke();

    var completed = state.completed;
    function windowColor(day) {
      if (completed.indexOf(day) !== -1) return '#ffc861';
      if (info.day === day) return '#ffdf9a';
      return '#2c3d6b';
    }
    function lit(day) { return completed.indexOf(day) !== -1 || info.day === day; }
    function drawWin(day, x, y, w, h, radius) {
      if (lit(day)) { ctx.shadowColor = 'rgba(255,190,90,0.9)'; ctx.shadowBlur = 22; }
      ctx.fillStyle = windowColor(day);
      if (radius === 'arch') archRect(ctx, x, y, w, h); else roundRect(ctx, x, y, w, h, radius);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(40,20,20,0.25)';
      ctx.fillRect(x + w / 2 - 1.5, y + 4, 3, h - 8);
      ctx.fillRect(x + 4, y + h * 0.48, w - 8, 3);
      ctx.fillStyle = '#eef3fb';
      roundRect(ctx, x - 4, y + h - 2, w + 8, 7, 3); ctx.fill();
    }

    // gable window (day 1)
    var gr = cell * 0.42;
    if (lit(1)) { ctx.shadowColor = 'rgba(255,190,90,0.9)'; ctx.shadowBlur = 22; }
    ctx.fillStyle = windowColor(1);
    ctx.beginPath(); ctx.arc(cx, top - roofH * 0.38, gr, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    for (var day = 2; day <= 24; day++) {
      var pos = LAYOUT[day];
      var row = pos[0] - 2;
      var col = parseInt(pos[1], 10) - 1;
      if (pos[2] === 'door') {
        var dw = cell * 1.5, dh = groundH + 10;
        var dx = cx - dw / 2, dy = base - dh;
        if (lit(24)) { ctx.shadowColor = 'rgba(255,190,90,0.9)'; ctx.shadowBlur = 24; }
        ctx.fillStyle = lit(24) ? windowColor(24) : '#2a1a2a';
        roundRect(ctx, dx, dy, dw, dh + 4, dw / 2.4); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#2f6b45'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(cx, dy + dh * 0.32, dw * 0.18, 0, Math.PI * 2); ctx.stroke();
        continue;
      }
      var wx = x0 + pad + col * (cell + gap);
      var wy;
      if (pos[0] === 7) {
        wy = base - groundH * 0.9;
        drawWin(day, wx, wy, cell, groundH * 0.62, 6);
      } else {
        wy = top + pad + row * (winH + gap);
        drawWin(day, wx, wy, cell, winH, row === 0 ? 'arch' : 6);
      }
    }
  }

  function canvasToBlob(canvas, cb) {
    try {
      if (canvas.toBlob) { canvas.toBlob(function (b) { cb(b); }, 'image/png'); return; }
    } catch (e) { /* fall through */ }
    try {
      var data = canvas.toDataURL('image/png');
      var bin = atob(data.split(',')[1]);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      cb(new Blob([arr], { type: 'image/png' }));
    } catch (e2) { cb(null); }
  }

  function copyText(text, done) {
    function legacy() {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { ta.setSelectionRange(0, text.length); } catch (e) { /* iOS */ }
        ok = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      done(!!ok);
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext !== false) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, legacy);
        return;
      }
    } catch (e) { /* fall through */ }
    legacy();
  }

  function openShare(opts, afterClose) {
    var info = shareInfo(opts);
    var url = siteUrl();
    var shareText = 'Advent Challenge 2026 — 24 little moments. One day at a time.';
    var fileName = 'advent-challenge-' + (info.day ? 'day-' + info.day : '2026') + '.png';

    openDialog({
      className: 'dialog--share',
      onClose: afterClose ? function () { window.setTimeout(afterClose, 0); } : null,
      render: function (body, api) {
        body.innerHTML =
          '<p class="dlg-eyebrow">Share card</p>' +
          '<h2 class="dlg-name" id="' + api.id + '-title">Share your progress</h2>' +
          '<div class="share-preview"><canvas id="' + api.id + '-canvas" role="img" aria-label="Share card: ' +
            escapeHtml(info.big + ', ' + info.count + ' of 24 days. ' + info.line) + '"></canvas></div>' +
          '<div class="share-actions">' +
            '<button type="button" class="btn btn--primary" id="' + api.id + '-share" data-autofocus>Share</button>' +
            '<button type="button" class="btn btn--ghost" id="' + api.id + '-download">Download PNG</button>' +
            '<button type="button" class="btn btn--ghost" id="' + api.id + '-copy">Copy link</button>' +
          '</div>' +
          '<p class="share-status" id="' + api.id + '-status" role="status" aria-live="polite"></p>' +
          '<p class="dlg-foot">The card shows only your day and progress. No answers, no personal data.</p>';

        var canvas = $(api.id + '-canvas');
        var status = $(api.id + '-status');
        var ok = true;
        try { renderShareCard(canvas, info); } catch (e) { ok = false; }
        if (!ok || !canvas.getContext) {
          status.textContent = 'This browser can’t draw the card, but you can still copy the link.';
          $(api.id + '-download').hidden = true;
        }
        function say(msg) { status.textContent = msg; }

        $(api.id + '-share').addEventListener('click', function () {
          track('share_clicked', { day: info.day || undefined, method: 'share' });
          canvasToBlob(canvas, function (blob) {
            try {
              var file = null;
              if (blob && typeof File === 'function') {
                try { file = new File([blob], fileName, { type: 'image/png' }); } catch (e) { file = null; }
              }
              if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
                navigator.share({ files: [file], title: 'Advent Challenge 2026', text: shareText + (url ? ' ' + url : '') })
                  .catch(function (err) { if (!err || err.name !== 'AbortError') say('Sharing didn’t work here. Try Download PNG instead.'); });
              } else if (navigator.share) {
                var data = { title: 'Advent Challenge 2026', text: shareText };
                if (url) data.url = url;
                navigator.share(data).catch(function (err) {
                  if (!err || err.name !== 'AbortError') say('Sharing didn’t work here. Try Copy link instead.');
                });
              } else {
                copyText(url || shareText, function (copied) {
                  say(copied ? 'Sharing isn’t available in this browser, so the link was copied instead.' : 'Sharing isn’t available here. Download the card instead.');
                });
              }
            } catch (e) {
              say('Sharing isn’t available here. Download the card instead.');
            }
          });
        });

        $(api.id + '-download').addEventListener('click', function () {
          track('share_downloaded', { day: info.day || undefined });
          canvasToBlob(canvas, function (blob) {
            try {
              var a = document.createElement('a');
              if (blob && window.URL && URL.createObjectURL && 'download' in a) {
                var href = URL.createObjectURL(blob);
                a.href = href; a.download = fileName; a.rel = 'noopener';
                document.body.appendChild(a); a.click(); document.body.removeChild(a);
                window.setTimeout(function () { URL.revokeObjectURL(href); }, 4000);
                say('Card downloaded.');
              } else {
                var w = window.open();
                if (w) { w.document.write('<title>Advent Challenge card</title><img src="' + canvas.toDataURL('image/png') + '" style="max-width:100%">'); say('Card opened in a new tab. Press and hold to save it.'); }
                else say('Downloading isn’t available in this browser.');
              }
            } catch (e) {
              say('Downloading isn’t available in this browser.');
            }
          });
        });

        $(api.id + '-copy').addEventListener('click', function () {
          track('share_clicked', { day: info.day || undefined, method: 'copy' });
          if (!url) { say('There’s no public link yet. Publish the site first.'); return; }
          copyText(url, function (copied) {
            say(copied ? 'Link copied.' : 'Copy this link: ' + url);
          });
        });
      }
    });
  }

  /* ======================================================================
   * 12. Privacy dialog, toast, init
   * ==================================================================== */

  function openPrivacy() {
    openDialog({
      className: 'dialog--privacy',
      render: function (body, api) {
        var configured = analytics.isConfigured && analytics.isConfigured();
        var signal = analytics.privacySignal && analytics.privacySignal();
        var optedOut = analytics.isOptedOut && analytics.isOptedOut();
        var statusLine = !configured
          ? 'Analytics is currently switched off on this site. Nothing is sent anywhere.'
          : signal
            ? 'Your browser sends a Do Not Track or Global Privacy Control signal, so nothing is sent.'
            : 'This site counts visits with a privacy-friendly, cookieless tool. You can switch it off below.';
        body.innerHTML =
          '<p class="dlg-eyebrow">Privacy</p>' +
          '<h2 class="dlg-name" id="' + api.id + '-title">Your data stays yours</h2>' +
          '<ul class="privacy-list">' +
            '<li>No accounts, no cookies, no ads.</li>' +
            '<li>Your progress, your random seed and your choices live only in this browser’s local storage.</li>' +
            '<li>Your answers are never written down or sent anywhere.</li>' +
            '<li>If analytics is enabled, it counts anonymous events (like “day opened” or “share clicked”), the referring site and the country. No personal data, no fingerprinting.</li>' +
          '</ul>' +
          '<p class="privacy-status">' + statusLine + '</p>' +
          '<label class="switch"><input type="checkbox" id="' + api.id + '-opt" ' + (configured && !signal && !optedOut ? 'checked' : '') +
            (!configured || signal ? ' disabled' : '') + '><span class="switch-track" aria-hidden="true"></span>' +
            '<span>Share anonymous usage statistics</span></label>' +
          '<div class="privacy-reset"><button type="button" class="btn btn--ghost btn--small" id="' + api.id + '-reset">Reset my progress</button></div>' +
          '<div class="dlg-actions"><button type="button" class="btn btn--primary btn--wide" data-autofocus id="' + api.id + '-ok">Close</button></div>';
        $(api.id + '-opt').addEventListener('change', function (ev) {
          try { analytics.setOptOut(!ev.target.checked); } catch (e) { /* ignore */ }
          showToast(ev.target.checked ? 'Thanks. Anonymous statistics are on.' : 'Anonymous statistics are off on this device.');
        });
        var resetBtn = $(api.id + '-reset');
        var armed = false;
        resetBtn.addEventListener('click', function () {
          if (!armed) { armed = true; resetBtn.textContent = 'Tap again to reset all progress'; return; }
          resetProgress();
          resetBtn.textContent = 'Progress reset';
          resetBtn.disabled = true;
        });
        $(api.id + '-ok').addEventListener('click', function () { api.close(); });
      }
    });
  }

  var toastTimer = 0;
  function showToast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { t.classList.remove('is-visible'); }, 2800);
  }

  function trackReturnVisit() {
    try {
      var today = new Date();
      var stamp = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
      var last = storage.get(KEYS.lastVisit);
      if (last && last !== stamp) track('return_visit', {});
      storage.set(KEYS.lastVisit, stamp);
    } catch (e) { /* ignore */ }
  }

  function init() {
    try { document.querySelector(':focus-visible'); } catch (e) {
      document.documentElement.className += ' no-focus-visible';
    }
    loadState();
    if (!storage.isPersistent()) showStorageNote();
    renderStars();
    buildDoors();
    renderAll();
    snow.init();

    $('headerShare').addEventListener('click', function () {
      track('share_clicked', { method: 'header' });
      openShare(null);
    });
    $('privacyBtn').addEventListener('click', openPrivacy);

    // Roll over to the next day if the page stays open past midnight.
    window.setInterval(function () {
      if (season().today !== lastToday) renderAll();
    }, 30000);

    try { analytics.init(); } catch (e) { /* ignore */ }
    trackReturnVisit();
    document.documentElement.classList.add('is-ready');
  }

  // Small, read-only hook for tests and the curious. No personal data.
  window.AdventApp = {
    version: '1.0.0',
    pickItem: function (category, day, seed) { return pickItem(category, day, seed || state.seed); },
    season: season,
    renderShareCard: function (canvas, opts) { return renderShareCard(canvas, shareInfo(opts)); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
