/* ============================================================
   scripts/leaderboard.js — rejonowy_otoczak's arcade leaderboard
   A tiny localStorage top-10 helper with an in-memory fallback
   for private browsing / blocked storage. Exposes window.Leaderboard
   ============================================================ */
(function (global) {
  'use strict';

  var KEY = 'kuba.arcade.leaderboard.v1';
  var MAX = 10;
  var memory = [];

  /* Detect whether localStorage actually works (it can throw). */
  var available = (function () {
    try {
      var k = '__kd_test__';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      return true;
    } catch (e) { return false; }
  })();

  /* Coerce any stored entry into a safe, consistent shape. */
  function normalize(e) {
    return {
      name: String((e && e.name) || 'ANON').slice(0, 12),
      score: Math.max(0, Math.floor(Number(e && e.score) || 0)),
      date: Number(e && e.date) || Date.now()
    };
  }

  function read() {
    if (!available) return memory.slice();
    try {
      var raw = localStorage.getItem(KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list)
        ? list.filter(function (e) { return e && isFinite(Number(e.score)); }).map(normalize)
        : [];
    } catch (e) { return memory.slice(); }
  }

  function write(list) {
    memory = list.slice();
    if (available) {
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* full or blocked */ }
    }
  }

  var Leaderboard = {
    MAX: MAX,
    available: available,

    /* Add a run; returns its 1-based rank, or null if it missed the top 10. */
    add: function (name, score) {
      var entry = normalize({ name: name, score: score, date: Date.now() });
      var list = read();
      list.push(entry);
      list.sort(function (a, b) { return b.score - a.score || a.date - b.date; });
      var trimmed = list.slice(0, MAX);
      write(trimmed);
      var i = trimmed.indexOf(entry);
      return i < 0 ? null : i + 1;
    },

    /* Best entries, highest first. */
    top: function (limit) { return read().slice(0, Math.max(1, limit || MAX)); },

    /* The score to beat (0 when the board is empty). */
    best: function () { var t = read()[0]; return t ? t.score : 0; },

    /* Wipe the board. */
    clear: function () { write([]); return true; }
  };

  global.Leaderboard = Leaderboard;
})(window);