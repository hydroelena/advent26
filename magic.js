/* ==========================================================================
   Advent Challenge 2026 — magic.js
   Decorative animation layer: the snow rabbit (with the garden clock),
   Baba Yaga, Santa's sleigh, the Nutcracker and shooting stars, plus
   sparkles when a door is completed.

   - Fully independent of app.js: it only reads the DOM and never touches
     app state, storage, dialogs or door handlers. If it fails, the
     calendar keeps working.
   - Transforms and opacity only, driven by the Web Animations API.
   - One visitor at a time, every ~20–60 s. Everything pauses while the
     tab is hidden and the scene is off-screen.
   - prefers-reduced-motion: no characters move; the rabbit sits still
     by the clock.
   - Debug (invisible in normal use):  ?magic=baba | santa | nutcracker |
     march | peek | star | clock | burst | off
   ES2017-safe (no optional chaining / nullish coalescing / modules).
   ========================================================================== */
(function () {
  'use strict';

  var d = document;
  var w = window;
  if (!w.Element || !Element.prototype.animate || !w.requestAnimationFrame || !w.Promise) return;

  var DEBUG = '';
  try { DEBUG = (new URLSearchParams(w.location.search).get('magic') || '').toLowerCase(); } catch (e) { DEBUG = ''; }

  var rmq = w.matchMedia ? w.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(rmq && rmq.matches); }
  function $(id) { return d.getElementById(id); }

  /* ------------------------------------------------------------------ *
   * Small engine: tracked animations, pausable sleep, visibility
   * ------------------------------------------------------------------ */

  var gen = 0;                 // bumps on stop(); loops from an old generation exit
  var live = new Set();        // running Animation objects
  var pageHidden = !!d.hidden;
  var sceneVisible = true;

  var EASE_OUT_QUAD = 'cubic-bezier(0.333, 0.667, 0.667, 1)';   // exact parabola halves
  var EASE_IN_QUAD = 'cubic-bezier(0.333, 0, 0.667, 0.333)';
  var EASE_SOFT = 'cubic-bezier(0.4, 0, 0.2, 1)';

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function px(n) { return n.toFixed(1) + 'px'; }

  function play(el, frames, opts) {
    var a = el.animate(frames, opts);
    live.add(a);
    if (pageHidden) { try { a.pause(); } catch (e) { /* ignore */ } }
    var done = function () { live.delete(a); };
    a.finished.then(done, done);
    return a;
  }
  function settled(a) { return a.finished.then(function () {}, function () {}); }

  // requestAnimationFrame-based sleep: it stops counting while the tab is
  // hidden (rAF does not run), and resolves early when the generation ends.
  function sleep(ms, g) {
    return new Promise(function (resolve) {
      var left = ms;
      var last = 0;
      function tick(now) {
        if (g !== undefined && g !== gen) { resolve(); return; }
        if (last) {
          var dt = now - last;
          if (dt < 250) left -= dt;        // a long gap means we were hidden
        }
        last = now;
        if (left <= 0) resolve(); else w.requestAnimationFrame(tick);
      }
      w.requestAnimationFrame(tick);
    });
  }

  function whenActive(g, needScene) {
    return new Promise(function (resolve) {
      (function check() {
        if (g !== gen) { resolve(); return; }
        if (!pageHidden && (!needScene || sceneVisible)) { resolve(); return; }
        sleep(400).then(check);
      })();
    });
  }

  d.addEventListener('visibilitychange', function () {
    pageHidden = !!d.hidden;
    live.forEach(function (a) {
      try {
        if (pageHidden) { if (a.playState === 'running') a.pause(); }
        else if (a.playState === 'paused') a.play();
      } catch (e) { /* ignore */ }
    });
  });

  /* ------------------------------------------------------------------ *
   * Particles: snow puffs, paw prints, sparkles
   * ------------------------------------------------------------------ */

  var MAX_SPARKS = 60;
  var sparkCount = 0;

  function spark(layer, x, y, opts) {
    if (!layer || sparkCount > MAX_SPARKS) return;
    opts = opts || {};
    var s = d.createElement('i');
    s.className = 'spark' + (opts.star ? ' spark--star' : '') + (opts.gold ? ' spark--gold' : '');
    layer.appendChild(s);
    sparkCount++;
    var dx = opts.dx || 0;
    var dy = opts.dy || 0;
    var sc = opts.scale || 1;
    var rot = opts.star ? rand(-40, 40) : 0;
    var a = play(s, [
      { transform: 'translate3d(' + px(x) + ',' + px(y) + ',0) scale(' + (0.4 * sc) + ') rotate(0deg)', opacity: 0, easing: 'ease-out' },
      { transform: 'translate3d(' + px(x + dx * 0.2) + ',' + px(y + dy * 0.12) + ',0) scale(' + sc + ') rotate(' + rot * 0.3 + 'deg)', opacity: 1, offset: 0.12, easing: 'linear' },
      { transform: 'translate3d(' + px(x + dx * 0.6) + ',' + px(y + dy * 0.5) + ',0) scale(' + (0.75 * sc) + ') rotate(' + rot * 0.7 + 'deg)', opacity: 0.85, offset: 0.55, easing: 'ease-in' },
      { transform: 'translate3d(' + px(x + dx) + ',' + px(y + dy) + ',0) scale(' + (0.2 * sc) + ') rotate(' + rot + 'deg)', opacity: 0 }
    ], { duration: opts.duration || rand(1300, 2000) });
    settled(a).then(function () { sparkCount--; if (s.parentNode) s.parentNode.removeChild(s); });
  }

  /* ------------------------------------------------------------------ *
   * The rabbit
   * ------------------------------------------------------------------ */

  var R = null;
  var C = null;   // garden clock

  function setupRabbit() {
    var lane = $('rabbitLane');
    var mover = $('rabbit');
    if (!lane || !mover) return null;
    function q(s) { return mover.querySelector(s); }
    return {
      lane: lane, mover: mover,
      facing: q('.rabbit-facing'), hop: q('.rabbit-hop'), pitch: q('.rabbit-pitch'),
      svg: q('svg.rabbit'), shadow: q('.rabbit-shadow'),
      head: q('.r-head'), earF: q('.r-ear--front'), earB: q('.r-ear--back'),
      nose: q('.r-nose'), whisk: q('.r-whiskers'), eye: q('.r-eye'),
      front: q('.r-front'), hind: q('.r-hind'), tail: q('.r-tail'),
      x: 0, dir: -1, sitting: false, attention: null, prints: []
    };
  }

  function setupClock() {
    var el = $('gardenClock');
    if (!el) return null;
    return {
      el: el,
      hatch: el.querySelector('.clock-hatch'),
      star: el.querySelector('.clock-star'),
      hour: el.querySelector('.clock-hand--hour'),
      minute: el.querySelector('.clock-hand--minute'),
      x: 0, w: 36
    };
  }

  function geom() {
    var lr = R.lane.getBoundingClientRect();
    var house = $('house');
    var hr = house ? house.getBoundingClientRect() : null;
    var rw = R.mover.offsetWidth || 62;
    var W = lr.width;
    var cs = w.getComputedStyle(R.mover);
    var feet = parseFloat(cs.bottom) || 12;
    var hl = hr ? hr.left - lr.left : W * 0.05;
    var hrr = hr ? hr.right - lr.left : W * 0.95;
    var minX = 4;
    var maxX = W - rw - 4;
    if (W > 900 && hr) {                       // stay near the house on wide screens
      minX = Math.max(minX, hl - 300);
      maxX = Math.min(maxX, hrr + 240);
    }
    // door boxes in lane coordinates: how far each door reaches into the lane
    var doors = [];
    var list = d.querySelectorAll('.door');
    for (var i = 0; i < list.length; i++) {
      var dr = list[i].getBoundingClientRect();
      if (dr.bottom > lr.top - 40) doors.push({ l: dr.left - lr.left, r: dr.right - lr.left, b: dr.bottom - lr.top });
    }
    return { W: W, rw: rw, rh: rw * 176 / 224, laneH: lr.height, feet: feet, hl: hl, hr: hrr, minX: minX, maxX: maxX, u: rw / 64, doors: doors };
  }

  // Under the house, the apex (including stretch and ears) must stay below
  // the lowest door it passes under, with a small safety margin.
  function maxHop(G, x0, x1) {
    var a = Math.min(x0, x1);
    var b = Math.max(x0, x1) + G.rw;
    var reach = 0;
    for (var i = 0; i < G.doors.length; i++) {
      var dd = G.doors[i];
      if (dd.r > a - 4 && dd.l < b + 4) reach = Math.max(reach, dd.b);
    }
    var lowestTop = G.laneH - Math.max(0, reach) - 4;          // free space above the snow
    var room = lowestTop - G.feet - G.rh * 1.15;
    if (reach < -G.laneH) return 40 * G.u;
    return Math.max(2, Math.min(40 * G.u, room));
  }

  function tx(x) { return 'translate3d(' + px(x) + ',0,0)'; }
  function ty(y) { return 'translate3d(0,' + px(y) + ',0)'; }
  function rot(r) { return 'rotate(' + r.toFixed(2) + 'deg)'; }
  function sc(x, y) { return 'scale(' + x.toFixed(3) + ',' + y.toFixed(3) + ')'; }

  function setX(x) { R.x = x; R.mover.style.transform = tx(x); }
  function setFacing(dir) { R.dir = dir; R.facing.style.transform = dir < 0 ? 'scaleX(1)' : 'scaleX(-1)'; }

  // builds rotate keyframes from [offset, deg] pairs
  function rotFrames(pairs, easing) {
    return pairs.map(function (p) { return { transform: rot(p[1]), offset: p[0], easing: easing || EASE_SOFT }; });
  }

  function puff(x, G) {
    var n = 6;
    for (var i = 0; i < n; i++) {
      var p = d.createElement('i');
      p.className = 'puff';
      p.style.bottom = px(G.feet - 3);
      R.lane.appendChild(p);
      var side = i < n / 2 ? -1 : 1;
      var dx = side * rand(5, 16) * G.u - R.dir * rand(2, 7) * G.u;
      var dy = -rand(3, 11) * G.u;
      var a = play(p, [
        { transform: 'translate3d(' + px(x + side * rand(2, 9) * G.u) + ',0,0) scale(0.4)', opacity: 0.95 },
        { transform: 'translate3d(' + px(x + dx) + ',' + px(dy) + ',0) scale(' + rand(1, 1.5).toFixed(2) + ')', opacity: 0 }
      ], { duration: rand(560, 820), easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)' });
      (function (node, anim) { settled(anim).then(function () { if (node.parentNode) node.parentNode.removeChild(node); }); })(p, a);
    }
    // two soft paw prints that melt away
    for (var k = 0; k < 2; k++) {
      var pr = d.createElement('i');
      pr.className = 'paw-print';
      pr.style.bottom = px(G.feet - 4 - k * 1.5);
      pr.style.transform = 'translate3d(' + px(x + (k ? 4 : -5) * G.u) + ',0,0)';
      R.lane.appendChild(pr);
      R.prints.push(pr);
      var fade = play(pr, [{ opacity: 0.9 }, { opacity: 0.9, offset: 0.4 }, { opacity: 0 }], { duration: 7000, easing: 'ease-in' });
      (function (node, anim) {
        settled(anim).then(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
          var idx = R.prints.indexOf(node);
          if (idx > -1) R.prints.splice(idx, 1);
        });
      })(pr, fade);
    }
  }

  function turn(dir, g) {
    if (dir === R.dir) return Promise.resolve();
    var G = geom();
    var s0 = R.dir < 0 ? 1 : -1;
    var s1 = -s0;
    setFacing(dir);
    var D = 260;
    var a = play(R.facing, [
      { transform: 'scaleX(' + s0 + ')', easing: 'ease-in' },
      { transform: 'scaleX(' + (s0 * 0.12) + ')', offset: 0.5, easing: 'ease-out' },
      { transform: 'scaleX(' + s1 + ')' }
    ], { duration: D });
    play(R.hop, [
      { transform: ty(0), easing: EASE_OUT_QUAD },
      { transform: ty(-5 * G.u), offset: 0.5, easing: EASE_IN_QUAD },
      { transform: ty(0) }
    ], { duration: D });
    play(R.svg, [
      { transform: sc(1, 1) }, { transform: sc(0.96, 1.05), offset: 0.3 },
      { transform: sc(1, 1), offset: 0.75 }, { transform: sc(1.07, 0.93), offset: 0.88 }, { transform: sc(1, 1) }
    ], { duration: D + 80 });
    play(R.earF, rotFrames([[0, 0], [0.4, 14], [0.85, -10], [1, 0]]), { duration: D + 160 });
    play(R.earB, rotFrames([[0, 0], [0.45, 12], [0.9, -8], [1, 0]]), { duration: D + 200 });
    return settled(a).then(function () { return sleep(90, g); });
  }

  // One hop: anticipation squash → stretch take-off → parabolic arc →
  // stretch fall → squash landing with snow puff → settle. Ears lag behind.
  function hopTo(x1, g, opt) {
    opt = opt || {};
    var G = geom();
    var x0 = R.x;
    var dist = Math.abs(x1 - x0);
    var h = opt.h || clamp(dist * 0.42 + 4 * G.u, 6 * G.u, 20 * G.u);
    h = Math.min(h, maxHop(G, x0, x1));
    var air = opt.air || clamp(250 + dist * 2.6 / G.u, 270, 430);
    var antic = opt.antic || rand(95, 130);
    var settle = 250;
    var T = antic + air + settle;
    var a = antic / T;
    var b = (antic + air) / T;
    var apex = (a + b) / 2;
    var AIR = b - a;

    setX(x1);
    var mv = play(R.mover, [
      { transform: tx(x0), offset: 0 },
      { transform: tx(x0), offset: a, easing: 'cubic-bezier(0.32, 0.12, 0.62, 0.98)' },
      { transform: tx(x1), offset: b },
      { transform: tx(x1), offset: 1 }
    ], { duration: T });

    play(R.hop, [
      { transform: ty(0), offset: 0 },
      { transform: ty(1 * G.u), offset: a * 0.9 },
      { transform: ty(0), offset: a, easing: EASE_OUT_QUAD },
      { transform: ty(-h), offset: apex, easing: EASE_IN_QUAD },
      { transform: ty(0), offset: b },
      { transform: ty(0.8 * G.u), offset: b + (1 - b) * 0.25 },
      { transform: ty(0), offset: 1 }
    ], { duration: T });

    play(R.pitch, rotFrames([
      [0, 0], [a * 0.9, -4], [a + AIR * 0.2, 9], [apex, 2], [b - AIR * 0.06, -7], [b + (1 - b) * 0.3, -2], [1, 0]
    ]), { duration: T });

    play(R.svg, [
      { transform: sc(1, 1), offset: 0 },
      { transform: sc(1.12, 0.86), offset: a * 0.92, easing: 'ease-out' },
      { transform: sc(0.9, 1.13), offset: a + AIR * 0.14 },
      { transform: sc(1, 1), offset: apex },
      { transform: sc(0.95, 1.07), offset: b - AIR * 0.07 },
      { transform: sc(1.16, 0.84), offset: b + (1 - b) * 0.22, easing: 'ease-out' },
      { transform: sc(0.97, 1.04), offset: b + (1 - b) * 0.58 },
      { transform: sc(1, 1), offset: 1 }
    ], { duration: T, easing: EASE_SOFT });

    var shadowFrames = [
      { transform: sc(1, 1), opacity: 1, offset: 0 },
      { transform: sc(1.06, 1), opacity: 1, offset: a },
      { transform: sc(0.62, 0.8), opacity: 0.45, offset: apex },
      { transform: sc(1, 1), opacity: 1, offset: b },
      { transform: sc(1.1, 1), opacity: 1, offset: b + (1 - b) * 0.3 },
      { transform: sc(1, 1), opacity: 1, offset: 1 }
    ];
    play(R.shadow, shadowFrames, { duration: T });

    // ears: dragged back on take-off, float at the top, flop forward on landing
    var ear = [[0, 0], [a * 0.9, 5], [a + AIR * 0.25, 24], [apex, 10], [b - AIR * 0.1, -6], [b + (1 - b) * 0.25, -18], [b + (1 - b) * 0.6, 7], [1, 0]];
    play(R.earF, rotFrames(ear), { duration: T });
    play(R.earB, rotFrames(ear.map(function (p, i) {
      var off = (i === 0 || i === ear.length - 1) ? p[0] : Math.min(0.995, p[0] + 0.035);
      return [off, p[1] * 0.85];
    })), { duration: T });
    play(R.front, rotFrames([[0, 0], [a * 0.9, 2], [a + AIR * 0.2, -22], [apex + AIR * 0.15, 20], [b, 6], [1, 0]]), { duration: T });
    play(R.hind, rotFrames([[0, 0], [a * 0.9, -3], [a + AIR * 0.18, 24], [apex + AIR * 0.1, -12], [b, -3], [1, 0]]), { duration: T });
    play(R.tail, rotFrames([[0, 0], [a + AIR * 0.2, -10], [b + (1 - b) * 0.3, 12], [1, 0]]), { duration: T });

    var land = sleep(antic + air - 15, g).then(function () {
      if (g === gen) puff(x1 + G.rw * 0.5, G);
    });
    return Promise.all([settled(mv), land]);
  }

  function sniff(g) {
    var D = 1500;
    play(R.head, rotFrames([[0, 0], [0.18, -6], [0.8, -5], [1, 0]]), { duration: D });
    play(R.nose, [{ transform: sc(1, 1) }, { transform: sc(1.28, 1.16), offset: 0.5 }, { transform: sc(1, 1) }], { duration: 210, iterations: 5, delay: 220 });
    play(R.whisk, rotFrames([[0, 0], [0.5, -6], [1, 0]]), { duration: 210, iterations: 5, delay: 220 });
    return sleep(D, g);
  }

  function blink() {
    play(R.eye, [{ transform: sc(1, 1) }, { transform: sc(1, 0.12), offset: 0.45 }, { transform: sc(1, 1) }], { duration: 170 });
  }

  function earTwitch() {
    var e = Math.random() < 0.5 ? R.earF : R.earB;
    play(e, rotFrames([[0, 0], [0.3, -15], [0.6, 6], [1, 0]]), { duration: 380 });
  }

  function lookAround(g) {
    play(R.head, rotFrames([[0, 0], [0.2, 8], [0.8, 8], [1, 0]]), { duration: 1500 });
    play(R.earF, rotFrames([[0, 0], [0.25, -7], [0.8, -5], [1, 0]]), { duration: 1500 });
    play(R.earB, rotFrames([[0, 0], [0.3, -6], [0.8, -4], [1, 0]]), { duration: 1500 });
    var back = R.dir;
    return sleep(900, g)
      .then(function () { blink(); return sleep(350, g); })
      .then(function () { return turn(-back, g); })
      .then(function () { return sleep(rand(700, 1300), g); })
      .then(function () { earTwitch(); return sleep(300, g); })
      .then(function () { return turn(back, g); });
  }

  function sitUp(g) {
    if (R.sitting) return Promise.resolve();
    R.sitting = true;
    R.pitch.style.transformOrigin = '70% 92%';
    R.pitch.style.transform = rot(24);
    R.front.style.transform = rot(18);
    var a = play(R.pitch, [{ transform: rot(0), easing: 'cubic-bezier(0.3, 0.7, 0.3, 1.15)' }, { transform: rot(24) }], { duration: 420 });
    play(R.front, [{ transform: rot(0) }, { transform: rot(18) }], { duration: 420, easing: EASE_SOFT });
    play(R.earF, rotFrames([[0, 0], [0.5, -9], [1, 0]]), { duration: 600 });
    return settled(a).then(function () { return sleep(60, g); });
  }

  function sitDown(g) {
    if (!R.sitting) return Promise.resolve();
    R.sitting = false;
    R.pitch.style.transform = '';
    R.front.style.transform = '';
    var a = play(R.pitch, [{ transform: rot(24) }, { transform: rot(-3), offset: 0.75 }, { transform: rot(0) }], { duration: 380, easing: EASE_SOFT });
    play(R.front, [{ transform: rot(18) }, { transform: rot(0) }], { duration: 360, easing: EASE_SOFT });
    play(R.svg, [{ transform: sc(1, 1) }, { transform: sc(1.08, 0.92), offset: 0.78 }, { transform: sc(1, 1) }], { duration: 460 });
    return settled(a).then(function () { R.pitch.style.transformOrigin = ''; return sleep(80, g); });
  }

  function binky(g) {
    var G = geom();
    var h = Math.min(17 * G.u, maxHop(G, R.x, R.x));
    var D = 560;
    play(R.hop, [
      { transform: ty(0), easing: 'ease-out' }, { transform: ty(1.5 * G.u), offset: 0.14, easing: EASE_OUT_QUAD },
      { transform: ty(-h), offset: 0.5, easing: EASE_IN_QUAD }, { transform: ty(0), offset: 0.84 }, { transform: ty(0) }
    ], { duration: D });
    play(R.pitch, rotFrames([[0, 0], [0.3, 12], [0.55, -9], [0.75, 6], [1, 0]]), { duration: D });
    play(R.svg, [
      { transform: sc(1, 1) }, { transform: sc(1.12, 0.86), offset: 0.13 }, { transform: sc(0.92, 1.1), offset: 0.26 },
      { transform: sc(1, 1), offset: 0.5 }, { transform: sc(1.14, 0.86), offset: 0.88 }, { transform: sc(1, 1) }
    ], { duration: D });
    play(R.earF, rotFrames([[0, 0], [0.3, 26], [0.55, -14], [0.8, 10], [1, 0]]), { duration: D + 120 });
    play(R.earB, rotFrames([[0, 0], [0.33, 22], [0.6, -16], [0.85, 8], [1, 0]]), { duration: D + 160 });
    play(R.hind, rotFrames([[0, 0], [0.3, 28], [0.6, -14], [1, 0]]), { duration: D });
    play(R.shadow, [{ transform: sc(1, 1) }, { transform: sc(0.62, 0.8), opacity: 0.45, offset: 0.5 }, { transform: sc(1, 1) }], { duration: D });
    return sleep(D * 0.84, g).then(function () { puff(R.x + G.rw * 0.5, G); return sleep(D * 0.3, g); });
  }

  /* garden clock -------------------------------------------------------- */

  function setHands() {
    if (!C) return;
    var now = new Date();
    var m = now.getMinutes() + now.getSeconds() / 60;
    var hr = (now.getHours() % 12) + m / 60;
    if (C.hour) C.hour.style.transform = rot(hr * 30);
    if (C.minute) C.minute.style.transform = rot(m * 6);
  }

  function placeClock() {
    if (!C || !R) return;
    var G = geom();
    C.w = C.el.offsetWidth || 36;
    var x;
    if (G.W >= 600 && G.hl > C.w + 40) x = G.hl - C.w - Math.min(70, G.hl * 0.25);   // beside the house
    else x = Math.max(8, G.W * 0.06);                                               // under it, on mobile
    C.x = x;
    C.el.style.transform = tx(x);
  }

  // where the rabbit sits to tap the clock (to its right, facing left)
  function clockSpot() {
    var G = geom();
    return clamp(C.x + C.w * 0.62, G.minX, G.maxX);
  }

  function clockMagic(g) {
    if (!C) return Promise.resolve();
    var u = C.w / 36;
    var lane = R.lane;
    // hands spin once, hatch opens, a little star pops out and sparkles
    if (C.minute) play(C.minute, [{ transform: C.minute.style.transform }, { transform: C.minute.style.transform.replace(/rotate\(([-\d.]+)deg\)/, function (_, v) { return 'rotate(' + (parseFloat(v) + 360) + 'deg)'; }) }], { duration: 900, easing: EASE_SOFT });
    if (C.hour) play(C.hour, [{ transform: C.hour.style.transform }, { transform: C.hour.style.transform.replace(/rotate\(([-\d.]+)deg\)/, function (_, v) { return 'rotate(' + (parseFloat(v) + 30) + 'deg)'; }) }, { transform: C.hour.style.transform }], { duration: 1200, easing: EASE_SOFT });
    if (C.hatch) play(C.hatch, [
      { transform: sc(1, 1) }, { transform: sc(0.12, 1), offset: 0.12 }, { transform: sc(0.12, 1), offset: 0.85 }, { transform: sc(1, 1) }
    ], { duration: 2600, easing: EASE_SOFT });
    if (C.star) play(C.star, [
      { transform: 'translate3d(0,6px,0) scale(0.2) rotate(0deg)', opacity: 0 },
      { transform: 'translate3d(0,' + px(-16 * u) + ',0) scale(1.15) rotate(90deg)', opacity: 1, offset: 0.25 },
      { transform: 'translate3d(0,' + px(-19 * u) + ',0) scale(1) rotate(180deg)', opacity: 1, offset: 0.7 },
      { transform: 'translate3d(0,' + px(-30 * u) + ',0) scale(0.3) rotate(260deg)', opacity: 0 }
    ], { duration: 2300, delay: 160, easing: EASE_SOFT });
    return sleep(520, g).then(function () {
      var lr = lane.getBoundingClientRect();
      var cr = C.el.getBoundingClientRect();
      var cx = cr.left - lr.left + cr.width / 2;
      var cy = cr.top - lr.top - 6 * u;
      for (var i = 0; i < 7; i++) {
        var ang = (i / 7) * Math.PI * 2 + rand(-0.3, 0.3);
        var dist = rand(14, 26) * u;
        spark(lane, cx, cy, { dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist - 6, star: i % 3 === 0, gold: true, duration: rand(900, 1300), scale: 0.9 });
      }
    });
  }

  function clockVisit(g) {
    if (!C) return Promise.resolve();
    var spot = clockSpot();
    return hopSeries(spot, g)
      .then(function () { return turn(-1, g); })
      .then(function () { return sniff(g); })
      .then(function () { return sitUp(g); })
      .then(function () {
        // paw taps: two little reaches towards the clock face
        var a = play(R.front, rotFrames([[0, 18], [0.2, 46], [0.35, 26], [0.55, 50], [0.75, 30], [1, 18]]), { duration: 1000 });
        play(R.head, rotFrames([[0, 0], [0.3, 5], [0.8, 5], [1, 0]]), { duration: 1000 });
        return sleep(520, g).then(function () { return Promise.all([clockMagic(g), settled(a)]); });
      })
      .then(function () {
        play(R.earF, rotFrames([[0, 0], [0.3, -12], [0.7, -10], [1, 0]]), { duration: 1100 });
        play(R.earB, rotFrames([[0, 0], [0.35, -10], [0.7, -8], [1, 0]]), { duration: 1100 });
        play(R.head, rotFrames([[0, 0], [0.25, 10], [0.8, 10], [1, 0]]), { duration: 1600 });   // looks up at the star
        return sleep(1500, g);
      })
      .then(function () { blink(); return sitDown(g); })
      .then(function () { return binky(g); });
  }

  /* behaviour ----------------------------------------------------------- */

  function hopSeries(target, g) {
    var G = geom();
    target = clamp(target, G.minX, G.maxX);
    function step() {
      if (g !== gen) return Promise.resolve();
      var rem = target - R.x;
      if (Math.abs(rem) < 2) return Promise.resolve();
      var dir = rem > 0 ? 1 : -1;
      var p = (R.sitting ? sitDown(g) : Promise.resolve());
      return p.then(function () { return turn(dir, g); }).then(function () {
        var len = rand(24, 40) * G.u;
        if (Math.abs(rem) - len < 12 * G.u) len = Math.abs(rem);
        return hopTo(R.x + dir * len, g);
      }).then(function () {
        if (Math.random() < 0.1) return sniff(g);
        if (Math.random() < 0.08) { earTwitch(); return sleep(rand(300, 600), g); }
        return sleep(rand(30, 150), g);
      }).then(step);
    }
    return step();
  }

  function watchVisitor(g) {
    // the Nutcracker is marching by: sit up, look at him, wait
    var targetDir = R.attention < R.x + geom().rw / 2 ? -1 : 1;
    return turn(targetDir, g).then(function () { return sitUp(g); }).then(function wait() {
      if (g !== gen || R.attention === null) return sitDown(g);
      if (Math.random() < 0.04) earTwitch();
      if (Math.random() < 0.03) blink();
      return sleep(200, g).then(function () {
        var nd = R.attention !== null && (R.attention < R.x + geom().rw / 2 ? -1 : 1);
        if (nd && nd !== R.dir) return sitDown(g).then(function () { return turn(nd, g); }).then(function () { return sitUp(g); }).then(wait);
        return wait();
      });
    });
  }

  function idle(g) {
    var r = Math.random();
    var p;
    if (r < 0.28) p = sniff(g);
    else if (r < 0.48) p = lookAround(g);
    else if (r < 0.62) p = sitUp(g).then(function () { return sleep(rand(1200, 2600), g); }).then(function () { earTwitch(); return sleep(400, g); }).then(function () { return sitDown(g); });
    else if (r < 0.74) { earTwitch(); p = sleep(500, g); }
    else if (r < 0.8) p = binky(g);
    else p = Promise.resolve();
    return p.then(function () {
      if (Math.random() < 0.5) blink();
      return sleep(rand(700, 2600), g);
    });
  }

  function rabbitLoop(g) {
    var G = geom();
    var lastClock = DEBUG === 'clock' ? -1e9 : performance.now();
    setFacing(-1);
    setX(clamp(G.W * rand(0.35, 0.7), G.minX, G.maxX));
    function next() {
      if (g !== gen) return Promise.resolve();
      return whenActive(g, true).then(function () {
        if (g !== gen) return null;
        if (R.attention !== null) return watchVisitor(g);
        var now = performance.now();
        if (DEBUG === 'clock' || (now - lastClock > 32000 && Math.random() < 0.35)) {
          return clockVisit(g).then(function () { lastClock = performance.now(); return sleep(rand(1500, 2800), g); });
        }
        var GG = geom();
        var dist = rand(45, 210) * GG.u;
        var dir = Math.random() < 0.5 ? -1 : 1;
        if (R.x + dir * dist > GG.maxX || R.x + dir * dist < GG.minX) dir = -dir;
        return hopSeries(R.x + dir * dist, g).then(function () { return idle(g); });
      }).then(next, function () { return sleep(1000, g).then(next); });
    }
    return sleep(700, g).then(next);
  }

  /* ------------------------------------------------------------------ *
   * Path helper for flights (Catmull-Rom through waypoints, resampled
   * by arc length so the speed stays even)
   * ------------------------------------------------------------------ */

  function flightPath(pts, n) {
    var dense = [];
    var segs = pts.length - 1;
    for (var s = 0; s < segs; s++) {
      var p0 = pts[Math.max(0, s - 1)], p1 = pts[s], p2 = pts[s + 1], p3 = pts[Math.min(pts.length - 1, s + 2)];
      for (var k = 0; k < 40; k++) {
        var t = k / 40, t2 = t * t, t3 = t2 * t;
        dense.push([
          0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
        ]);
      }
    }
    dense.push(pts[pts.length - 1]);
    var acc = [0];
    for (var i = 1; i < dense.length; i++) acc.push(acc[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    var total = acc[acc.length - 1];
    var out = [];
    var j = 0;
    for (var m = 0; m <= n; m++) {
      var target = (m / n) * total;
      while (j < acc.length - 2 && acc[j + 1] < target) j++;
      var f = (target - acc[j]) / Math.max(0.0001, acc[j + 1] - acc[j]);
      out.push([dense[j][0] + (dense[j + 1][0] - dense[j][0]) * f, dense[j][1] + (dense[j + 1][1] - dense[j][1]) * f]);
    }
    return out;
  }

  function sampleAt(samples, f) {
    var n = samples.length - 1;
    var x = clamp(f, 0, 1) * n;
    var i = Math.min(n - 1, Math.floor(x));
    var t = x - i;
    var a = samples[i], b = samples[i + 1];
    var sa = a.s || 1, sb = b.s || 1;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, r: a.r + (b.r - a.r) * t, s: sa + (sb - sa) * t };
  }

  // Flies `el` along waypoints; returns { anim, samples, D }.
  function fly(el, pts, dir, D, opts) {
    opts = opts || {};
    var N = 96;
    var path = flightPath(pts, N);
    var bob = opts.bob || 5;
    var bobPeriod = opts.bobPeriod || 1700;
    var maxTilt = opts.maxTilt || 14;
    var bw = el.offsetWidth;
    var bh = el.offsetHeight;
    var samples = [];
    for (var i = 0; i <= N; i++) {
      var tms = (i / N) * D;
      var ph = (tms / bobPeriod) * Math.PI * 2;
      var p = path[i];
      var q = path[Math.min(N, i + 1)], o = path[Math.max(0, i - 1)];
      var dx = q[0] - o[0], dy = q[1] - o[1];
      var ang = dir > 0 ? Math.atan2(dy, dx) : -Math.atan2(dy, -dx);
      var r = clamp(ang * 180 / Math.PI * 0.75, -maxTilt, maxTilt) + Math.cos(ph) * (opts.bobTilt || 2.2) * dir;
      samples.push({ x: p[0], y: p[1] + Math.sin(ph) * bob, r: r });
    }
    var frames = samples.map(function (s, k) {
      var f = k / N;
      var scl = opts.scale ? opts.scale(f) : 1;
      s.s = scl;
      return {
        offset: f,
        transform: 'translate3d(' + px(s.x - bw / 2) + ',' + px(s.y - bh / 2) + ',0) rotate(' + s.r.toFixed(2) + 'deg) scale(' + scl.toFixed(3) + ')',
        opacity: opts.opacity ? opts.opacity(f) : (f < 0.03 ? f / 0.03 : (f > 0.97 ? (1 - f) / 0.03 : 1))
      };
    });
    frames[0].opacity = 0; frames[N].opacity = 0;
    var anim = play(el, frames, { duration: D, easing: 'linear' });
    return { anim: anim, samples: samples, D: D };
  }

  function trail(layer, flight, tailFn, g, every) {
    function tick() {
      if (g !== gen) return Promise.resolve();
      var st = flight.anim.playState;
      if (st === 'finished' || st === 'idle') return Promise.resolve();
      var ct = flight.anim.currentTime;
      if (ct !== null && ct > 0) {
        var f = ct / flight.D;
        var s = sampleAt(flight.samples, f);
        var t = tailFn(s);
        if (f > 0.02 && f < 0.98) spark(layer, t.x + rand(-3, 3), t.y + rand(-3, 3), t.opts);
      }
      return sleep(rand(every * 0.7, every * 1.3), g).then(tick);
    }
    return tick();
  }

  /* ------------------------------------------------------------------ *
   * Baba Yaga
   * ------------------------------------------------------------------ */

  function babaFly(g) {
    var scene = $('village');
    var el = $('babaYaga');
    var moonEl = scene ? scene.querySelector('.moon') : null;
    if (!scene || !el || !moonEl) return Promise.resolve();
    var flip = el.querySelector('.baba-flip');
    var glow = el.querySelector('.baba-backlight');
    var layer = $('babaTrail');
    var sr = scene.getBoundingClientRect();
    var mr = moonEl.getBoundingClientRect();
    var W = sr.width;
    var H = sr.height;
    el.classList.add('is-flying');
    var bw = el.offsetWidth || 120;
    var bh = el.offsetHeight || bw * 0.68;
    var mx = mr.left - sr.left + mr.width / 2;
    var my = mr.top - sr.top + mr.height / 2;
    var house = $('house');
    var hw = house ? house.getBoundingClientRect().width : 0;
    var narrow = hw / W > 0.8;          // phone: the house fills the width
    var dir = DEBUG === 'baba-left' ? -1 : (DEBUG === 'baba-right' ? 1 : (Math.random() < 0.5 ? 1 : -1));
    var flight;
    var minY = bh * 0.55 + 4;
    var maxY = Math.max(minY + 40, Math.min(H * 0.42, my + 150));
    function Y(v) { return clamp(v, minY, maxY); }
    if (narrow) {
      // Phone: she rises out of the dark, sweeps across the moon and flies
      // away into the stars (shrinking and fading) instead of hiding
      // behind the house for most of the trip.
      dir = mx < W / 2 ? 1 : -1;
      if (flip) flip.classList.toggle('is-left', dir < 0);
      var pts0 = [
        [dir > 0 ? -bw * 0.7 : W + bw * 0.7, my + bh * 1.7],
        [mx - dir * bw * 0.45, my + bh * 0.55],
        [mx + dir * bw * 0.15, my + bh * 0.02],
        [mx + dir * bw * 0.75, my - bh * 0.3],
        [mx + dir * bw * 1.3, my - bh * 0.48]
      ];
      flight = fly(el, pts0, dir, 9000, {
        bob: 4, bobPeriod: 1800, maxTilt: 16,
        scale: function (f) { return 1 - 0.5 * Math.pow(f, 1.6); },
        opacity: function (f) { return f < 0.06 ? f / 0.06 : (f > 0.72 ? Math.max(0, (1 - f) / 0.28) : 1); }
      });
    } else {
      if (flip) flip.classList.toggle('is-left', dir < 0);
      var pts = [
        [dir > 0 ? -bw : W + bw, Y(my + rand(70, 120))],
        [mx - dir * Math.max(90, W * 0.2), Y(my + rand(18, 44))],
        [mx, Y(my + rand(-4, 6))],                                   // across the moon
        [mx + dir * Math.max(110, W * 0.24), Y(my - rand(8, 36))],
        [dir > 0 ? W + bw : -bw, Y(my + rand(-20, 50))]
      ];
      flight = fly(el, pts, dir, clamp(8500 + W * 6.2, 11000, 18000), { bob: 5, bobPeriod: 1800, maxTilt: 13 });
    }
    var D = flight.D;

    // moon backlight: brightest while she crosses the moon
    var reach = Math.max(mr.width * 2.4, 110);
    var gf = flight.samples.map(function (s, k) {
      var dist = Math.hypot(s.x - mx, s.y - my);
      var o = Math.pow(clamp(1 - dist / reach, 0, 1), 1.4) * 0.95 + 0.06;
      return { offset: k / (flight.samples.length - 1), opacity: o };
    });
    if (glow) play(glow, gf, { duration: D, easing: 'linear' });

    // star dust from the broom bristles
    var u0 = bw / 220;
    trail(layer, flight, function (s) {
      var u = u0 * (s.s || 1);
      var ox = -100 * u * dir, oy = 34 * u;
      var rr = s.r * Math.PI / 180;
      return {
        x: s.x + ox * Math.cos(rr) - oy * Math.sin(rr),
        y: s.y + ox * Math.sin(rr) + oy * Math.cos(rr),
        opts: { dx: -dir * rand(4, 16), dy: rand(8, 24), star: Math.random() < 0.3, scale: rand(0.7, 1.1) * (0.5 + 0.5 * (s.s || 1)) }
      };
    }, g, 85);

    return settled(flight.anim).then(function () { el.classList.remove('is-flying'); });
  }

  /* ------------------------------------------------------------------ *
   * Santa's sleigh (far away, fixed sky layer)
   * ------------------------------------------------------------------ */

  function santaFly(g) {
    var el = $('magicSanta');
    var layer = $('magicSkyTrail');
    if (!el) return Promise.resolve();
    var W = w.innerWidth;
    var H = w.innerHeight;
    el.classList.add('is-flying');
    var dir = DEBUG === 'santa-left' ? -1 : (Math.random() < 0.5 ? 1 : -1);
    el.classList.toggle('is-left', dir < 0);
    var sw = el.offsetWidth || 128;
    var top = W < 600 ? 14 : H * 0.05;
    var k = W < 600 ? 0.55 : 1;
    var pts = [
      [dir > 0 ? -sw : W + sw, top + H * 0.15 * k],
      [W * (dir > 0 ? 0.3 : 0.7), top + H * 0.05 * k],
      [W * (dir > 0 ? 0.62 : 0.38), top + H * 0.015 * k],
      [dir > 0 ? W + sw : -sw, top + H * 0.06 * k]
    ];
    var D = clamp(8000 + W * 3.6, 9500, 14000);
    var flight = fly(el, pts, dir, D, { bob: 3, bobPeriod: 1300, maxTilt: 9, bobTilt: 1.2 });
    var u = sw / 260;
    trail(layer, flight, function (s) {
      var ox = -118 * u * dir, oy = 22 * u;
      var rr = s.r * Math.PI / 180;
      return {
        x: s.x + ox * Math.cos(rr) - oy * Math.sin(rr),
        y: s.y + ox * Math.sin(rr) + oy * Math.cos(rr),
        opts: { dx: -dir * rand(6, 18), dy: rand(6, 18), star: Math.random() < 0.35, gold: true, scale: rand(0.6, 1) }
      };
    }, g, 75);
    return settled(flight.anim).then(function () { el.classList.remove('is-flying'); });
  }

  /* ------------------------------------------------------------------ *
   * Shooting star
   * ------------------------------------------------------------------ */

  function shootingStar(g) {
    var el = $('magicStar');
    if (!el) return Promise.resolve();
    var W = w.innerWidth;
    var H = w.innerHeight;
    var dir = Math.random() < 0.5 ? 1 : -1;
    var x0 = dir > 0 ? rand(0.08, 0.45) * W : rand(0.55, 0.92) * W;
    var y0 = rand(0.05, 0.22) * H;
    var ang = rand(18, 32) * Math.PI / 180;
    var L = clamp(W * 0.35, 180, 420);
    var dx = Math.cos(ang) * L * dir;
    var dy = Math.sin(ang) * L;
    var deg = Math.atan2(dy, dx) * 180 / Math.PI;
    var len = el.offsetWidth || 170;
    // the element's head is its right end; place the head on the path
    function at(x, y, s) {
      return 'translate3d(' + px(x - len) + ',' + px(y) + ',0) rotate(' + deg.toFixed(1) + 'deg) scaleX(' + s + ')';
    }
    el.style.transformOrigin = '100% 50%';
    el.classList.add('is-flying');
    var a = play(el, [
      { transform: at(x0, y0, 0.2), opacity: 0 },
      { transform: at(x0 + dx * 0.15, y0 + dy * 0.15, 1), opacity: 1, offset: 0.18 },
      { transform: at(x0 + dx * 0.7, y0 + dy * 0.7, 0.9), opacity: 0.9, offset: 0.7 },
      { transform: at(x0 + dx, y0 + dy, 0.3), opacity: 0 }
    ], { duration: 1350, easing: 'cubic-bezier(0.3, 0.2, 0.4, 1)' });
    return settled(a).then(function () { el.classList.remove('is-flying'); return sleep(400, g); });
  }

  /* ------------------------------------------------------------------ *
   * Nutcracker: march across the snow, or peek from behind the house
   * ------------------------------------------------------------------ */

  function nutMarch(g) {
    var el = $('nutcracker');
    var lane = $('rabbitLane');
    if (!el || !lane) return Promise.resolve();
    var W = lane.getBoundingClientRect().width;
    el.classList.add('is-on', 'is-marching');
    var nw = el.offsetWidth || 32;
    var u = nw / 32;
    var dir = Math.random() < 0.5 ? 1 : -1;
    el.querySelector('.nutcracker-svg').style.transform = dir < 0 ? 'scaleX(-1)' : '';
    var x0 = dir > 0 ? -nw - 8 : W + 8;
    var x1 = dir > 0 ? W + 8 : -nw - 8;
    var xm = W * (dir > 0 ? rand(0.3, 0.42) : rand(0.58, 0.7)) - nw / 2;
    if (R) {                                    // stop a polite distance from the rabbit
      var rw = R.mover.offsetWidth || 62;
      var rc = R.x + rw / 2;
      if (Math.abs(xm + nw / 2 - rc) < rw * 1.4) xm = rc + (xm + nw / 2 < rc ? -1 : 1) * rw * 1.4 - nw / 2;
      xm = clamp(xm, 8, W - nw - 8);
    }
    var speed = 34 * u;    // px per second, a stately toy-soldier pace
    var d1 = Math.abs(xm - x0) / speed * 1000;
    var d2 = Math.abs(x1 - xm) / speed * 1000;
    if (R) R.attention = xm + nw / 2;
    var a1 = play(el, [{ transform: tx(x0) }, { transform: tx(xm) }], { duration: d1, easing: 'linear', fill: 'forwards' });
    return settled(a1).then(function () {
      if (g !== gen) return null;
      el.classList.remove('is-marching');
      el.classList.add('is-saluting');
      return sleep(1900, g);
    }).then(function () {
      if (g !== gen) return null;
      el.classList.remove('is-saluting');
      el.classList.add('is-marching');
      try { a1.cancel(); } catch (e) { /* ignore */ }
      if (R) R.attention = x1 > xm ? W + 200 : -200;
      var a2 = play(el, [{ transform: tx(xm) }, { transform: tx(x1) }], { duration: d2, easing: 'linear' });
      return settled(a2);
    }).then(function () {
      el.classList.remove('is-on', 'is-marching', 'is-saluting');
      if (R) R.attention = null;
    });
  }

  function canPeek() {
    var scene = $('village');
    var house = $('house');
    if (!scene || !house) return false;
    var sr = scene.getBoundingClientRect();
    var hr = house.getBoundingClientRect();
    return (hr.left - sr.left) > 70 && (sr.right - hr.right) > 70;
  }

  function nutPeek(g) {
    var scene = $('village');
    var house = $('house');
    var peek = $('nutcrackerPeek');
    var src = $('nutcracker');
    if (!scene || !house || !peek || !src) return Promise.resolve();
    if (!peek.firstChild) {
      var svg = src.querySelector('.nutcracker-svg').cloneNode(true);
      peek.appendChild(svg);
    }
    var sr = scene.getBoundingClientRect();
    var hr = house.getBoundingClientRect();
    var lane = $('rabbitLane');
    var laneH = lane ? lane.getBoundingClientRect().height : 84;
    var pw = clamp(hr.width * 0.12, 34, 46);
    peek.style.width = px(pw);
    peek.style.bottom = px(laneH - pw * 0.85);   // boots tucked into the snow
    var side = Math.random() < 0.5 ? -1 : 1;           // left or right corner of the house
    var svgEl = peek.querySelector('.nutcracker-svg');
    svgEl.style.transform = side > 0 ? 'scaleX(-1)' : '';
    var hiddenX = side < 0 ? hr.left - sr.left + 4 : hr.right - sr.left - pw - 4;
    var outX = side < 0 ? hr.left - sr.left - pw * 0.62 : hr.right - sr.left - pw * 0.38;
    peek.style.transformOrigin = side < 0 ? '100% 100%' : '0 100%';
    peek.classList.add('is-on');
    var lean = side < 0 ? -7 : 7;
    function T(x, r) { return 'translate3d(' + px(x) + ',0,0) rotate(' + r + 'deg)'; }
    var D = 5200;
    var a = play(peek, [
      { transform: T(hiddenX, 0), offset: 0 },
      { transform: T(outX, lean), offset: 0.16, easing: 'cubic-bezier(0.3, 0.6, 0.3, 1)' },
      { transform: T(outX - side * 3, lean * 0.6), offset: 0.3 },
      { transform: T(outX, lean * 1.1), offset: 0.55 },
      { transform: T(outX, lean), offset: 0.78, easing: 'cubic-bezier(0.5, 0, 0.7, 0.4)' },
      { transform: T(hiddenX, 0), offset: 1 }
    ], { duration: D, easing: EASE_SOFT });
    sleep(D * 0.3, g).then(function () { peek.classList.add('is-peeking'); });
    return settled(a).then(function () { peek.classList.remove('is-on', 'is-peeking'); });
  }

  /* ------------------------------------------------------------------ *
   * Door-completion sparkles
   * ------------------------------------------------------------------ */

  function burst(btn) {
    var fx = $('magicFx');
    if (!fx || !btn || reduced()) return;
    var r = btn.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    var ring = d.createElement('i');
    ring.className = 'fx-ring';
    fx.appendChild(ring);
    var ra = play(ring, [
      { transform: 'translate3d(' + px(cx) + ',' + px(cy) + ',0) scale(0.3)', opacity: 0.9 },
      { transform: 'translate3d(' + px(cx) + ',' + px(cy) + ',0) scale(' + (Math.max(r.width, r.height) / 50).toFixed(2) + ')', opacity: 0 }
    ], { duration: 800, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
    settled(ra).then(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); });
    var n = 20;
    for (var i = 0; i < n; i++) {
      var ang = (i / n) * Math.PI * 2 + rand(-0.2, 0.2);
      var dist = rand(0.6, 1.25) * Math.max(r.width, 50);
      spark(fx, cx, cy, {
        dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist + 16,
        star: i % 3 === 0, gold: i % 2 === 0, scale: rand(1.1, 1.7), duration: rand(1000, 1500)
      });
    }
  }

  function watchDoors() {
    var doors = $('doors');
    if (!doors || !w.MutationObserver) return;
    var mo = new MutationObserver(function (list) {
      list.forEach(function (m) {
        var t = m.target;
        if (!t.classList || !t.classList.contains('door')) return;
        if (t.classList.contains('just-completed')) {
          if (!t.__magicBurst) { t.__magicBurst = true; try { burst(t); } catch (e) { /* ignore */ } }
        } else {
          t.__magicBurst = false;
        }
      });
    });
    mo.observe(doors, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  /* ------------------------------------------------------------------ *
   * Visitor scheduler — one at a time, every ~20–60 s
   * ------------------------------------------------------------------ */

  var VISITORS = {
    baba: { run: babaFly, weight: 4, scene: true },
    santa: { run: santaFly, weight: 3, scene: false },
    nutcracker: { run: function (g) { return (canPeek() && Math.random() < 0.5) ? nutPeek(g) : nutMarch(g); }, weight: 3, scene: true },
    star: { run: shootingStar, weight: 2, scene: false }
  };

  function pickVisitor(last) {
    var names = Object.keys(VISITORS).filter(function (n) {
      return n !== last && (sceneVisible || !VISITORS[n].scene);
    });
    var total = names.reduce(function (s, n) { return s + VISITORS[n].weight; }, 0);
    var r = Math.random() * total;
    for (var i = 0; i < names.length; i++) {
      r -= VISITORS[names[i]].weight;
      if (r <= 0) return names[i];
    }
    return names[names.length - 1];
  }

  function visitorsLoop(g) {
    if (DEBUG === 'off') return Promise.resolve();
    var forced = {
      baba: babaFly, 'baba-left': babaFly, 'baba-right': babaFly,
      santa: santaFly, 'santa-left': santaFly,
      nutcracker: VISITORS.nutcracker.run, march: nutMarch, peek: nutPeek, star: shootingStar
    }[DEBUG];
    if (forced) {
      var loopForced = function () {
        if (g !== gen) return Promise.resolve();
        return whenActive(g, false).then(function () { return forced(g); }).then(function () { return sleep(1500, g); }).then(loopForced);
      };
      return sleep(400, g).then(loopForced);
    }
    if (DEBUG === 'burst') {
      var loopBurst = function () {
        if (g !== gen) return Promise.resolve();
        burst(d.querySelector('.door.is-today') || d.querySelector('.door'));
        return sleep(2600, g).then(loopBurst);
      };
      return sleep(600, g).then(loopBurst);
    }
    var last = null;
    var first = true;
    function next() {
      if (g !== gen) return Promise.resolve();
      return whenActive(g, false).then(function () {
        if (g !== gen) return null;
        var name = (first && sceneVisible) ? 'baba' : pickVisitor(last);
        first = false;
        last = name;
        return VISITORS[name].run(g);
      }).then(function () {
        return sleep(rand(20000, 60000), g);
      }).then(next, function () { return sleep(5000, g).then(next); });
    }
    return sleep(rand(4500, 8000), g).then(next);
  }

  /* ------------------------------------------------------------------ *
   * Start / stop
   * ------------------------------------------------------------------ */

  function hideAll() {
    ['babaYaga', 'magicSanta', 'magicStar'].forEach(function (id) {
      var el = $(id);
      if (el) el.classList.remove('is-flying');
    });
    var nc = $('nutcracker');
    if (nc) nc.classList.remove('is-on', 'is-marching', 'is-saluting');
    var pk = $('nutcrackerPeek');
    if (pk) pk.classList.remove('is-on', 'is-peeking');
    ['babaTrail', 'magicSkyTrail', 'magicFx'].forEach(function (id) {
      var el = $(id);
      if (el) el.innerHTML = '';
    });
    if (R) {
      R.lane.querySelectorAll('.puff, .paw-print, .spark').forEach(function (n) { n.parentNode.removeChild(n); });
      R.prints = [];
      R.attention = null;
      R.sitting = false;
      R.pitch.style.transform = '';
      R.pitch.style.transformOrigin = '';
      R.front.style.transform = '';
    }
    sparkCount = 0;
  }

  function stop() {
    gen++;
    live.forEach(function (a) { try { a.cancel(); } catch (e) { /* ignore */ } });
    live.clear();
    hideAll();
  }

  function placeStatic() {
    // reduced motion: the rabbit sits quietly beside the clock
    if (!R) return;
    placeClock();
    setHands();
    setFacing(-1);
    setX(clockSpot() + 4);
  }

  function start() {
    stop();
    if (!R) R = setupRabbit();
    if (!C) C = setupClock();
    if (!R) return;
    placeClock();
    setHands();
    if (reduced()) { placeStatic(); return; }
    var g = gen;
    rabbitLoop(g).catch(function () { /* decorative only */ });
    visitorsLoop(g).catch(function () { /* decorative only */ });
  }

  function init() {
    try {
      var scene = $('village');
      if (scene && w.IntersectionObserver) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { sceneVisible = e.isIntersecting; });
        }, { threshold: 0.05 }).observe(scene);
      }
      watchDoors();
      start();
      w.setInterval(function () { if (!pageHidden) setHands(); }, 30000);

      var resizeTimer = 0;
      w.addEventListener('resize', function () {
        w.clearTimeout(resizeTimer);
        resizeTimer = w.setTimeout(function () {
          if (!R) return;
          placeClock();
          var G = geom();
          if (R.x > G.maxX || R.x < G.minX) setX(clamp(R.x, G.minX, G.maxX));
        }, 200);
      });

      if (rmq) {
        var onChange = function () { start(); };
        if (rmq.addEventListener) rmq.addEventListener('change', onChange);
        else if (rmq.addListener) rmq.addListener(onChange);
      }
    } catch (e) { /* decorative only: never break the page */ }
  }

  w.AdventMagic = { version: '1.0.0' };
  if (DEBUG) {
    w.AdventMagic.debug = {
      baba: function () { return babaFly(gen); },
      santa: function () { return santaFly(gen); },
      march: function () { return nutMarch(gen); },
      peek: function () { return nutPeek(gen); },
      star: function () { return shootingStar(gen); },
      clock: function () { return clockVisit(gen); },
      burst: function () { burst(d.querySelector('.door.is-today') || d.querySelector('.door')); }
    };
  }

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();
})();
