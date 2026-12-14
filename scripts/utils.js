/* ============================================================
   scripts/utils.js — tiny shared helpers for rejonowy_otoczak's arcade
   No dependencies. Exposes window.Utils
   ============================================================ */
(function (global) {
  'use strict';

  /* Random integer between min and max (inclusive). random(6) => 0..6 */
  function random(min, max) {
    if (max === undefined) { max = min; min = 0; }
    min = Math.ceil(min); max = Math.floor(max);
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  /* Random float in [min, max). */
  function randomFloat(min, max) { return min + Math.random() * (max - min); }

  /* Clamp value into [min, max]; NaN falls back to min. */
  function clamp(value, min, max) {
    var n = Number(value);
    if (isNaN(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  /* Arcade-style score: formatScore(1234) => "001234". */
  function formatScore(value, width) {
    var n = Math.max(0, Math.floor(Number(value) || 0));
    return String(n).padStart(width === undefined ? 6 : width, '0');
  }

  /* Human-friendly number: formatNumber(12345) => "12,345". */
  function formatNumber(value) { return (Number(value) || 0).toLocaleString('en-US'); }

  /* Pick a random element from an array. */
  function choice(list) { return list[random(0, list.length - 1)]; }

  /* Linear interpolation, t clamped to [0, 1]. */
  function lerp(a, b, t) { return a + (b - a) * clamp(t, 0, 1); }

  /* Short unique id for DOM nodes and entries. */
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + random(1000, 9999);
  }

  global.Utils = {
    random: random,
    randomFloat: randomFloat,
    clamp: clamp,
    formatScore: formatScore,
    formatNumber: formatNumber,
    choice: choice,
    lerp: lerp,
    uid: uid
  };
})(window);