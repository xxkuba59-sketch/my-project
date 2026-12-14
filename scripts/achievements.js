/* ============================================================
   scripts/achievements.js — badges for rejonowy_otoczak's Snake arcade
   Score & games-played achievements. Persists unlock times via
   window.Store (memory fallback). Notifies listeners + dispatches
   a window 'achievement' CustomEvent so the game can show toasts.
   ============================================================ */
(function (global) {
  'use strict';

  var KEY = 'achievements';
  var memory = {};
  var listeners = [];

  var ACHIEVEMENTS = [
    { id: 'first-bite',   icon: '🍎', name: 'First Bite',     desc: 'Score 10 points in a single run.',    test: function (s) { return s.score >= 10; } },
    { id: 'snack-run',    icon: '🐍', name: 'Snack Run',      desc: 'Score 100 points in a single run.',   test: function (s) { return s.score >= 100; } },
    { id: 'quarter-k',    icon: '⚡', name: 'Quarter K',      desc: 'Score 250 points in a single run.',   test: function (s) { return s.score >= 250; } },
    { id: 'high-roller',  icon: '💎', name: 'High Roller',    desc: 'Score 500 points in a single run.',   test: function (s) { return s.score >= 500; } },
    { id: 'arcade-legend',icon: '👑', name: 'Arcade Legend',  desc: 'Score 1000 points in a single run.',  test: function (s) { return s.score >= 1000; } },
    { id: 'new-record',   icon: '🏆', name: 'Record Breaker', desc: 'Beat your own best score.',           test: function (s) { return !!s.isRecord && s.score > 0; } },
    { id: 'insert-coin',  icon: '🪙', name: 'Insert Coin',    desc: 'Finish your first game.',             test: function (s) { return s.games >= 1; } },
    { id: 'regular',      icon: '🕹', name: 'Regular',        desc: 'Finish 10 games.',                    test: function (s) { return s.games >= 10; } },
    { id: 'marathoner',   icon: '🔥', name: 'Marathoner',     desc: 'Finish 50 games.',                    test: function (s) { return s.games >= 50; } },
    { id: 'century-club', icon: '💯', name: 'Century Club',   desc: 'Finish 100 games.',                   test: function (s) { return s.games >= 100; } }
  ];

  function read() {
    var S = global.Store;
    var data = S ? S.get(KEY, memory) : memory;
    return data && typeof data === 'object' ? data : {};
  }

  function write(data) {
    memory = data;
    var S = global.Store;
    if (S) S.set(KEY, data);
  }

  /* Merge caller input with lifetime stats from Store. */
  function stats(input) {
    var S = global.Store;
    input = input || {};
    return {
      score: Math.max(0, Math.floor(Number(input.score) || 0)),
      best: S ? S.getBest() : Math.max(0, Number(input.best) || 0),
      games: S ? S.getGamesPlayed() : Math.max(0, Number(input.games) || 0),
      isRecord: !!input.isRecord
    };
  }

  function describe(a) {
    return { id: a.id, icon: a.icon, name: a.name, desc: a.desc };
  }

  var Achievements = {
    total: ACHIEVEMENTS.length,

    /* Every achievement with its unlocked state and unlock time. */
    list: function () {
      var saved = read();
      return ACHIEVEMENTS.map(function (a) {
        var out = describe(a);
        out.unlocked = !!saved[a.id];
        out.unlockedAt = saved[a.id] || null;
        return out;
      });
    },

    /* Evaluate stats; persists and returns NEWLY unlocked badges. */
    check: function (input) {
      var s = stats(input), saved = read(), fresh = [];
      ACHIEVEMENTS.forEach(function (a) {
        if (!saved[a.id] && a.test(s)) {
          saved[a.id] = Date.now();
          fresh.push(describe(a));
        }
      });
      if (fresh.length) {
        write(saved);
        fresh.forEach(function (a) {
          listeners.forEach(function (fn) { try { fn(a); } catch (e) {} });
          try { global.dispatchEvent(new CustomEvent('achievement', { detail: a })); } catch (e) {}
        });
      }
      return fresh;
    },

    /* Convenience for game over: best/games come from Store. */
    reportGameOver: function (score, isRecord) {
      return Achievements.check({ score: score, isRecord: !!isRecord });
    },

    /* Subscribe to unlocks (e.g. toast + Sound.achievement()). */
    onUnlock: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
      return fn;
    },

    progress: function () {
      var saved = read(), n = 0;
      ACHIEVEMENTS.forEach(function (a) { if (saved[a.id]) n++; });
      return { unlocked: n, total: ACHIEVEMENTS.length, pct: Math.round(n / ACHIEVEMENTS.length * 100) };
    },

    isUnlocked: function (id) { return !!read()[id]; },

    reset: function () { write({}); }
  };

  global.Achievements = Achievements;
})(window);