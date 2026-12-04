/*
 * Advent Challenge 2026 — analytics module (isolated, optional).
 *
 * The rest of the app only ever calls:
 *     AdventAnalytics.track('event_name', { day: 8 })
 *
 * track() is a safe no-op unless ALL of these are true:
 *   1. a provider is configured below (or via window.ADVENT_ANALYTICS_CONFIG),
 *   2. the visitor has not opted out (Privacy dialog → stored locally),
 *   3. the browser does not send Do Not Track or Global Privacy Control.
 *
 * Every call is wrapped in try/catch. If the provider script fails to load,
 * is blocked, or throws, the app keeps working exactly the same.
 *
 * Default provider: GoatCounter (cookieless, no personal data; reports
 * visitors, referrers, countries, screen sizes and custom events).
 * Plausible and Umami are supported too — see README → Analytics.
 */
(function (global) {
  'use strict';

  /* ---------- Configuration ------------------------------------------- */

  var ANALYTICS_CONFIG = {
    // 'goatcounter' | 'plausible' | 'umami'
    provider: 'goatcounter',

    // GoatCounter: your site code, e.g. 'myadvent' for https://myadvent.goatcounter.com
    goatcounterCode: 'advent26',

    // Plausible: the domain registered in Plausible, e.g. 'example.github.io'
    plausibleDomain: '',
    plausibleSrc: 'https://plausible.io/js/script.manual.js',

    // Umami: website id + script URL of your Umami instance
    umamiWebsiteId: '',
    umamiSrc: 'https://cloud.umami.is/script.js'
  };

  // Optional override without editing this file:
  //   <script>window.ADVENT_ANALYTICS_CONFIG = { goatcounterCode: 'myadvent' };</script>
  // placed before analytics.js in index.html.
  try {
    var override = global.ADVENT_ANALYTICS_CONFIG;
    if (override && typeof override === 'object') {
      for (var k in override) {
        if (Object.prototype.hasOwnProperty.call(override, k)) ANALYTICS_CONFIG[k] = override[k];
      }
    }
  } catch (e) { /* ignore */ }

  var OPT_OUT_KEY = 'advent2026.analyticsOptOut';
  var memoryOptOut = null; // used when localStorage is unavailable
  var loaded = false;
  var loading = false;
  var queue = [];
  var MAX_QUEUE = 30;

  /* ---------- Helpers -------------------------------------------------- */

  function privacySignal() {
    try {
      var n = global.navigator || {};
      if (n.globalPrivacyControl === true) return true;
      var dnt = n.doNotTrack || global.doNotTrack || n.msDoNotTrack;
      return dnt === '1' || dnt === 'yes';
    } catch (e) {
      return false;
    }
  }

  function isConfigured() {
    var c = ANALYTICS_CONFIG;
    if (c.provider === 'goatcounter') return !!c.goatcounterCode;
    if (c.provider === 'plausible') return !!c.plausibleDomain;
    if (c.provider === 'umami') return !!(c.umamiWebsiteId && c.umamiSrc);
    return false;
  }

  function isOptedOut() {
    try {
      return global.localStorage.getItem(OPT_OUT_KEY) === '1';
    } catch (e) {
      return memoryOptOut === true;
    }
  }

  function setOptOut(value) {
    memoryOptOut = !!value;
    try {
      if (value) global.localStorage.setItem(OPT_OUT_KEY, '1');
      else global.localStorage.removeItem(OPT_OUT_KEY);
    } catch (e) { /* memory fallback already set */ }
    if (!value) init();
  }

  function isEnabled() {
    return isConfigured() && !isOptedOut() && !privacySignal();
  }

  function loadScript(src, attrs, onload) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    for (var a in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, a)) s.setAttribute(a, attrs[a]);
    }
    s.onload = function () {
      try { onload(); } catch (e) { /* ignore */ }
    };
    s.onerror = function () { queue = []; }; // blocked or offline: drop silently
    document.head.appendChild(s);
  }

  /* ---------- Provider adapters --------------------------------------- */

  function eventPath(name, props) {
    var path = name;
    if (props && props.day) path += '/day-' + props.day;
    if (props && props.category) path += '/' + String(props.category).toLowerCase();
    if (props && props.method) path += '/' + props.method;
    return path;
  }

  var providers = {
    goatcounter: {
      load: function (done) {
        // Page view is counted automatically by count.js on load.
        loadScript('https://gc.zgo.at/count.js', {
          'data-goatcounter': 'https://' + ANALYTICS_CONFIG.goatcounterCode + '.goatcounter.com/count'
        }, done);
      },
      send: function (name, props) {
        if (global.goatcounter && typeof global.goatcounter.count === 'function') {
          global.goatcounter.count({ path: eventPath(name, props), title: name, event: true });
        }
      }
    },
    plausible: {
      load: function (done) {
        loadScript(ANALYTICS_CONFIG.plausibleSrc, { 'data-domain': ANALYTICS_CONFIG.plausibleDomain }, function () {
          if (typeof global.plausible === 'function') global.plausible('pageview');
          done();
        });
      },
      send: function (name, props) {
        if (typeof global.plausible === 'function') global.plausible(name, { props: props || {} });
      }
    },
    umami: {
      load: function (done) {
        loadScript(ANALYTICS_CONFIG.umamiSrc, { 'data-website-id': ANALYTICS_CONFIG.umamiWebsiteId }, done);
      },
      send: function (name, props) {
        if (global.umami && typeof global.umami.track === 'function') global.umami.track(name, props || {});
      }
    }
  };

  function provider() {
    return providers[ANALYTICS_CONFIG.provider] || null;
  }

  function flush() {
    var p = provider();
    var items = queue;
    queue = [];
    for (var i = 0; i < items.length; i++) {
      try { p.send(items[i][0], items[i][1]); } catch (e) { /* never break the app */ }
    }
  }

  /* ---------- Public API ---------------------------------------------- */

  function init() {
    try {
      if (loaded || loading || !isEnabled()) return;
      var p = provider();
      if (!p) return;
      loading = true;
      p.load(function () {
        loaded = true;
        loading = false;
        flush();
      });
    } catch (e) {
      loading = false;
    }
  }

  function track(eventName, props) {
    try {
      if (!isEnabled()) return;
      var p = provider();
      if (!p) return;
      if (!loaded) {
        if (queue.length < MAX_QUEUE) queue.push([eventName, props || {}]);
        init();
        return;
      }
      p.send(eventName, props || {});
    } catch (e) { /* analytics must never break the app */ }
  }

  global.AdventAnalytics = {
    init: init,
    track: track,
    isConfigured: isConfigured,
    isEnabled: isEnabled,
    isOptedOut: isOptedOut,
    setOptOut: setOptOut,
    privacySignal: privacySignal,
    providerName: function () { return ANALYTICS_CONFIG.provider; }
  };
})(window);
