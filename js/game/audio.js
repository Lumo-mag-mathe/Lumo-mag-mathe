/* MatheQuest – optionale, selbst erzeugte Klänge (Web Audio, keine Dateien) */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};
  var ac = null, enabled = false;

  function ctx() {
    if (!enabled) return null;
    if (!ac) { try { var A = root.AudioContext || root.webkitAudioContext; ac = A ? new A() : null; } catch (e) { ac = null; } }
    if (ac && ac.state === 'suspended') { try { ac.resume(); } catch (e) { /* */ } }
    return ac;
  }
  function tone(freq, dur, type, vol, slide, delay) {
    var a = ctx(); if (!a) return;
    var t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  var SOUNDS = {
    jump: function () { tone(330, 0.14, 'sine', 0.05, 520); },
    double: function () { tone(520, 0.16, 'triangle', 0.05, 780); },
    land: function () { tone(140, 0.08, 'sine', 0.03, 90); },
    crystal: function () { tone(880, 0.12, 'sine', 0.05); tone(1320, 0.18, 'sine', 0.04, null, 0.06); },
    secret: function () { [660, 880, 1100, 1320].forEach(function (f, i) { tone(f, 0.2, 'triangle', 0.04, null, i * 0.07); }); },
    checkpoint: function () { tone(440, 0.2, 'triangle', 0.05); tone(660, 0.25, 'triangle', 0.04, null, 0.1); },
    dead: function () { tone(300, 0.3, 'sine', 0.05, 150); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.3, 'sine', 0.05, null, i * 0.11); }); },
    correct: function () { tone(660, 0.12, 'sine', 0.05); tone(990, 0.2, 'sine', 0.04, null, 0.08); },
    coin: function () { tone(1046, 0.1, 'square', 0.02); tone(1568, 0.12, 'square', 0.015, null, 0.05); }
  };
  MQ.Audio = {
    setEnabled: function (on) { enabled = !!on; if (on) ctx(); },
    play: function (name) { if (enabled && SOUNDS[name]) { try { SOUNDS[name](); } catch (e) { /* Ton ist optional */ } } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
