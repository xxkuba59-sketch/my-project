/* ============================================================
   scripts/sound.js — chiptune SFX for rejonowy_otoczak's Snake arcade
   Tiny WebAudio synth: no audio files, no dependencies.
   Exposes window.Sound. Soft-uses window.Store to persist prefs.
   ============================================================ */
(function (global) {
  'use strict';

  var ctx = null, master = null;
  var muted = false, volume = 0.5;

  /* Restore mute/volume if the storage helper is loaded. */
  function restore() {
    var S = global.Store;
    if (S && S.getSettings) {
      var s = S.getSettings();
      muted = !!s.muted;
      if (typeof s.volume === 'number') volume = Math.min(1, Math.max(0, s.volume));
    }
  }

  /* Create or resume the AudioContext (needs a user gesture). */
  function unlock() {
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = volume;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  /* One enveloped oscillator note with a pitch slide. */
  function note(freq, endFreq, dur, type, vol, delay) {
    if (muted || !unlock()) return;
    var t = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(Math.max(30, freq), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq || freq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  /* Decaying noise burst — crash texture for game over. */
  function noise(dur, vol, delay) {
    if (muted || !unlock()) return;
    var t = ctx.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf;
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(g); g.connect(master);
    src.start(t);
  }

  /* Every effect maps to something visible happening on screen. */
  var effects = {
    eat:         function () { note(520, 880, 0.12, 'square', 0.22); },
    gameOver:    function () { note(300, 45, 0.55, 'sawtooth', 0.28); noise(0.35, 0.18, 0.02); },
    click:       function () { note(900, 700, 0.05, 'square', 0.12); },
    bonus:       function () { note(660, 660, 0.08, 'square', 0.2); note(880, 880, 0.08, 'square', 0.2, 0.08); note(1320, 1320, 0.14, 'square', 0.2, 0.16); },
    start:       function () { note(440, 660, 0.1, 'triangle', 0.22); note(660, 990, 0.16, 'triangle', 0.22, 0.09); },
    pause:       function () { note(330, 220, 0.12, 'triangle', 0.16); },
    levelUp:     function () { note(523, 784, 0.09, 'square', 0.18); note(784, 1046, 0.12, 'square', 0.18, 0.08); },
    achievement: function () { note(523, 523, 0.09, 'triangle', 0.22); note(659, 659, 0.09, 'triangle', 0.22, 0.09); note(784, 784, 0.09, 'triangle', 0.22, 0.18); note(1046, 1046, 0.22, 'triangle', 0.24, 0.27); }
  };

  var Sound = {
    unlock: unlock,
    play: function (name) { var fx = effects[name]; if (fx) fx(); },
    eat: effects.eat,
    gameOver: effects.gameOver,
    click: effects.click,
    bonus: effects.bonus,
    start: effects.start,
    pause: effects.pause,
    levelUp: effects.levelUp,
    achievement: effects.achievement,
    isMuted: function () { return muted; },
    setMuted: function (value) {
      muted = !!value;
      var S = global.Store;
      if (S && S.setSetting) S.setSetting('muted', muted);
      return muted;
    },
    toggle: function () { return Sound.setMuted(!muted); },
    setVolume: function (v) {
      volume = Math.min(1, Math.max(0, Number(v) || 0));
      if (master) master.gain.value = volume;
      var S = global.Store;
      if (S && S.setSetting) S.setSetting('volume', volume);
      return volume;
    },
    getVolume: function () { return volume; }
  };

  /* Autoplay policies: unlock on the first pointer/key gesture. */
  function firstGesture() {
    restore();
    unlock();
    document.removeEventListener('pointerdown', firstGesture);
    document.removeEventListener('keydown', firstGesture);
  }
  document.addEventListener('pointerdown', firstGesture);
  document.addEventListener('keydown', firstGesture);

  restore();
  global.Sound = Sound;
})(window);