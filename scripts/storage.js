/* ============================================================
   scripts/storage.js — settings & records for rejonowy_otoczak's Snake arcade
   Safe localStorage wrapper: JSON values, namespaced keys, and
   an in-memory fallback when storage is blocked (private mode).
   Exposes window.Store. No dependencies.
   ============================================================ */
(function (global) {
  'use strict';

  var PREFIX = 'kuba.snake.v1.';
  var memory = {};

  var DEFAULT_SETTINGS = {
    speed: 'classic',   // chill | classic | turbo
    muted: false,       // sound off switch
    volume: 0.5,        // 0..1 master volume
    name: ''            // last leaderboard name used
  };

  /* Detect whether localStorage actually works (it can throw). */
  var available = (function () {
    try {
      var k = PREFIX + '__test__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  })();

  /* ---------- generic JSON key/value ---------- */
  function get(key, fallback) {
    if (!available) return key in memory ? memory[key] : fallback;
    try {
      var raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }

  function set(key, value) {
    memory[key] = value;
    if (available) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* full/blocked */ }
    }
    return value;
  }

  function remove(key) {
    delete memory[key];
    if (available) { try { localStorage.removeItem(PREFIX + key); } catch (e) {} }
  }

  /* ---------- settings ---------- */
  function getSettings() {
    var stored = get('settings', {});
    var out = {};
    Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
      out[k] = (stored && stored[k] !== undefined) ? stored[k] : DEFAULT_SETTINGS[k];
    });
    return out;
  }

  function saveSettings(patch) {
    var next = getSettings();
    if (patch && typeof patch === 'object') {
      Object.keys(patch).forEach(function (k) {
        if (k in DEFAULT_SETTINGS) next[k] = patch[k];
      });
    }
    set('settings', next);
    return next;
  }

  function getSetting(key, fallback) {
    var s = getSettings();
    return s[key] !== undefined ? s[key] : fallback;
  }

  function setSetting(key, value) {
    if (!(key in DEFAULT_SETTINGS)) return value;
    var patch = {}; patch[key] = value;
    saveSettings(patch);
    return value;
  }

  /* ---------- records ---------- */
  function num(key) {
    var n = Number(get(key, 0));
    return isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }

  function getBest() { return num('best'); }
  function getGamesPlayed() { return num('games'); }
  function getTotalScore() { return num('totalScore'); }

  /* Call once at game over: updates best & counters, flags records. */
  function addGame(score) {
    score = Math.max(0, Math.floor(Number(score) || 0));
    var best = getBest();
    var isRecord = score > best && score > 0;
    if (isRecord) set('best', score);
    set('games', getGamesPlayed() + 1);
    set('totalScore', getTotalScore() + score);
    return {
      score: score,
      best: Math.max(best, score),
      isRecord: isRecord,
      games: getGamesPlayed(),
      totalScore: getTotalScore()
    };
  }

  /* Wipe everything this wrapper owns (settings, records, badges). */
  function clearAll() {
    memory = {};
    if (available) {
      try {
        var doomed = [];
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(PREFIX) === 0) doomed.push(k);
        }
        doomed.forEach(function (k) { localStorage.removeItem(k); });
      } catch (e) {}
    }
  }

  global.Store = {
    available: available,
    prefix: PREFIX,
    defaults: DEFAULT_SETTINGS,
    get: get, set: set, remove: remove,
    getSettings: getSettings, saveSettings: saveSettings,
    getSetting: getSetting, setSetting: setSetting,
    getBest: getBest, getGamesPlayed: getGamesPlayed, getTotalScore: getTotalScore,
    addGame: addGame, clearAll: clearAll
  };
})(window);