/* MatheQuest – Spielschleife und Eingabe (Ein-Finger-Steuerung, Tastatur, Auto-Pause) */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};
  var E = MQ.Engine, P = MQ.CONFIG.physics;

  /* opts: {stage (Element), canvas, level, settings, skin, companion, onEnd(result), onPauseChange(paused), onStatus(text)} */
  function create(opts) {
    var level = opts.level, st = null, R = MQ.Renderer.create(opts.canvas, opts);
    var phase = 'ready', paused = false, raf = 0, last = 0, acc = 0, destroyed = false;
    var speed = opts.settings.speed || 1;

    function newRun() { st = E.create(level); R.parts.length = 0; phase = 'ready'; update(); }
    function update() {
      if (!opts.onHud) return;
      var total = level.crystals.length, got = E.count(st);
      opts.onHud({ crystals: got, total: total, progress: Math.min(1, st.x / level.goal), phase: phase, paused: paused, cause: st.cause, secret: st.secret });
    }

    function handleEvents() {
      if (!st.events.length) return;
      st.events.forEach(function (ev) {
        R.fx(ev, st);
        if (ev === 'jump' || ev === 'double' || ev === 'crystal' || ev === 'secret' || ev === 'checkpoint' || ev === 'land') MQ.Audio.play(ev);
        if (ev === 'dead') { MQ.Audio.play('dead'); phase = 'dead'; }
        if (ev === 'win') { MQ.Audio.play('win'); phase = 'won'; }
      });
      st.events = [];
      update();
      if (phase === 'won') {
        setTimeout(function () { if (!destroyed) opts.onEnd({ collected: E.count(st), total: level.crystals.length, secret: st.secret, deaths: st.deaths }); }, 900);
      }
    }

    function frame(now) {
      if (destroyed) return;
      raf = root.requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      if (!paused && phase === 'run') {
        acc += dt * speed;
        var n = 0;
        while (acc >= P.fixedDt && n < 10 && st.status === 'run') { E.step(st, P.fixedDt); acc -= P.fixedDt; n++; handleEvents(); }
        if (st.status !== 'run') acc = 0;
        if (Math.random() < 0.1) update();
      }
      R.draw(st, paused ? 0 : dt * (phase === 'run' ? speed : 0.5));
    }

    function down() {
      if (paused) return;
      MQ.Audio.play('none');
      if (phase === 'ready') { phase = 'run'; update(); return; }
      if (phase === 'dead') { E.respawn(st); st.events = []; phase = 'run'; update(); return; }
      if (phase === 'run') E.press(st);
    }
    function up() { if (st) E.release(st); }

    function isUI(e) { return e.target && e.target.closest && e.target.closest('button, a, input, select, .no-jump'); }
    function onPointerDown(e) { if (isUI(e)) return; e.preventDefault(); try { opts.stage.setPointerCapture(e.pointerId); } catch (x) { /* */ } down(); }
    function onPointerUp(e) { if (isUI(e)) return; up(); }
    function onKey(e) {
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (e.type === 'keydown' && !e.repeat) setPaused(!paused); return; }
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') {
        if (e.target && e.target.closest && e.target.closest('button') && e.code !== 'Space') return;
        e.preventDefault();
        if (e.type === 'keydown') { if (!e.repeat) { if (paused) return; down(); } }
        else up();
      }
    }
    function onVis() { if (document.hidden) setPaused(true); }
    function onBlur() { setPaused(true); }
    function onResize() { R.resize(); }

    function setPaused(p) {
      if (phase === 'won') return;
      if (p === paused) return;
      paused = p; if (st) E.release(st);
      if (opts.onPauseChange) opts.onPauseChange(paused);
      update();
    }

    opts.stage.addEventListener('pointerdown', onPointerDown);
    opts.stage.addEventListener('pointerup', onPointerUp);
    opts.stage.addEventListener('pointercancel', onPointerUp);
    opts.stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onKey);
    document.addEventListener('visibilitychange', onVis);
    root.addEventListener('blur', onBlur);
    root.addEventListener('resize', onResize);
    root.addEventListener('orientationchange', onResize);

    newRun();
    last = root.performance ? root.performance.now() : Date.now();
    raf = root.requestAnimationFrame(frame);

    return {
      pause: function () { setPaused(true); },
      resume: function () { setPaused(false); },
      restart: function () { newRun(); setPaused(false); },
      isPaused: function () { return paused; },
      resize: onResize,
      destroy: function () {
        destroyed = true; root.cancelAnimationFrame(raf);
        opts.stage.removeEventListener('pointerdown', onPointerDown);
        opts.stage.removeEventListener('pointerup', onPointerUp);
        opts.stage.removeEventListener('pointercancel', onPointerUp);
        document.removeEventListener('keydown', onKey);
        document.removeEventListener('keyup', onKey);
        document.removeEventListener('visibilitychange', onVis);
        root.removeEventListener('blur', onBlur);
        root.removeEventListener('resize', onResize);
        root.removeEventListener('orientationchange', onResize);
      }
    };
  }
  MQ.Runner = { create: create };
})(typeof window !== 'undefined' ? window : globalThis);
