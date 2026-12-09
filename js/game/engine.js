/* MatheQuest – Adventure Runner: reine Spiellogik (ohne Grafik, testbar)
   Koordinaten: x nach rechts, y nach unten, Spielhöhe 540. Spieler = Rechteck (x,y = links oben). */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};
  var P = MQ.CONFIG.physics;

  function groundAt(level, x) { // Oberkante des Bodens an Stelle x (null = Abgrund)
    for (var i = 0; i < level.ground.length; i++) { var g = level.ground[i]; if (x >= g[0] && x < g[1]) return g[2]; }
    return null;
  }

  // Bereitet Leveldaten einmalig vor (Hindernisse stehen auf dem Boden)
  function prepare(level) {
    if (level._ready) return level;
    level.solids = level.ground.map(function (g) { return { x0: g[0], x1: g[1], top: g[2], bottom: 2000, kind: 'ground' }; });
    (level.obstacles || []).forEach(function (o) {
      var gy = groundAt(level, o.x + o.w / 2);
      o.top = gy - o.h;
      level.solids.push({ x0: o.x, x1: o.x + o.w, top: o.top, bottom: gy, kind: o.type, ref: o });
    });
    (level.hazards || []).forEach(function (h) { var gy = h.y != null ? h.y : groundAt(level, h.x + h.w / 2); h.top = gy - h.h; h.bottom = gy; });
    level.solids.sort(function (a, b) { return a.x0 - b.x0; });
    level._ready = true;
    return level;
  }

  function platPos(p, t) {
    if (!p.move) return { x: p.x, y: p.y };
    var o = p.move.amp * Math.sin(2 * Math.PI * t / p.move.period + (p.move.phase || 0));
    return p.move.ax === 'x' ? { x: p.x + o, y: p.y } : { x: p.x, y: p.y + o };
  }

  function create(level, opts) {
    prepare(level);
    opts = opts || {};
    var sx = level.start || 60;
    var st = {
      level: level, t: opts.t0 || 0, x: sx, y: groundAt(level, sx + 10) - P.playerH, vx: P.runSpeed, vy: 0,
      onGround: true, coyote: 0, buffer: 0, held: false, jumps: 0, plat: -1,
      collected: level.crystals.map(function () { return false; }), secret: false,
      cp: -1, cpX: sx, cpCollected: null, cpSecret: false,
      status: 'run', cause: null, events: [], allowDouble: !!level.doubleJump, airTime: 0, deaths: 0
    };
    st.cpCollected = st.collected.slice();
    if (opts.fromCheckpoint != null) {
      var cx = level.checkpoints[opts.fromCheckpoint];
      st.cp = opts.fromCheckpoint; st.cpX = cx; st.x = cx; st.y = groundAt(level, cx + 10) - P.playerH;
    }
    return st;
  }

  function clone(s) {
    var c = {};
    for (var k in s) if (Object.prototype.hasOwnProperty.call(s, k)) c[k] = s[k];
    c.collected = s.collected.slice(); c.cpCollected = s.cpCollected.slice(); c.events = [];
    return c;
  }

  function press(s) { s.buffer = P.jumpBuffer; s.held = true; }
  function release(s) { s.held = false; }

  function die(s, cause) { if (s.status !== 'run') return; s.status = 'dead'; s.cause = cause; s.deaths++; s.events.push('dead'); }

  function respawn(s) {
    var L = s.level;
    s.x = s.cpX; s.y = groundAt(L, s.x + 10) - P.playerH; s.vy = 0; s.onGround = true; s.jumps = 0; s.plat = -1;
    s.coyote = 0; s.buffer = 0; s.held = false; s.collected = s.cpCollected.slice(); s.secret = s.cpSecret;
    s.status = 'run'; s.cause = null; s.events.push('respawn');
  }

  function overlapX(x, w, x0, x1) { return x + w > x0 + 1 && x < x1 - 1; }

  function step(s, dt) {
    if (s.status !== 'run') return;
    var L = s.level, W = P.playerW, H = P.playerH, i;
    var tPrev = s.t; s.t += dt;

    // bewegliche Plattformen: Spieler mitnehmen
    if (s.onGround && s.plat >= 0) {
      var pl = L.platforms[s.plat], a = platPos(pl, tPrev), b = platPos(pl, s.t);
      s.x += b.x - a.x; s.y = b.y - H;
    }

    // Sprung (mit Puffer, Kulanzzeit, Doppelsprung)
    if (s.buffer > 0) {
      if (s.onGround || s.coyote > 0) { s.vy = -P.jumpVelocity; s.onGround = false; s.coyote = 0; s.jumps = 1; s.buffer = 0; s.plat = -1; s.events.push('jump'); }
      else if (s.allowDouble && s.jumps < 2) { s.vy = -P.doubleJumpVelocity; s.jumps = 2; s.buffer = 0; s.events.push('double'); }
    }
    s.buffer = Math.max(0, s.buffer - dt);
    s.coyote = Math.max(0, s.coyote - dt);

    if (!s.onGround) {
      var g = P.gravity * (s.vy < 0 && !s.held ? P.releaseGravityFactor : 1);
      s.vy = Math.min(P.maxFall, s.vy + g * dt);
      s.airTime += dt;
    }

    // waagerecht: an Kanten hochsteigen oder anstoßen
    var nx = s.x + s.vx * dt;
    for (i = 0; i < L.solids.length; i++) {
      var so = L.solids[i];
      if (so.x0 > nx + W) break;
      if (s.x + W <= so.x0 + 0.01 && nx + W > so.x0 && s.y + H > so.top && s.y < so.bottom) {
        if (s.y + H <= so.top + P.stepTolerance && s.vy >= -50) { s.y = so.top - H; }
        else { s.x = so.x0 - W; die(s, so.kind === 'ground' ? 'wall' : so.kind); return; }
      }
    }
    s.x = nx;

    // senkrecht: Landen auf Boden, Hindernissen und Plattformen
    var ny = s.y + s.vy * dt, landed = false;
    if (s.vy >= 0) {
      var best = null, bestIdx = -1;
      for (i = 0; i < L.solids.length; i++) {
        var q = L.solids[i];
        if (q.x0 > s.x + W) break;
        if (overlapX(s.x, W, q.x0, q.x1) && s.y + H <= q.top + 0.5 && ny + H >= q.top && (best === null || q.top < best)) { best = q.top; bestIdx = -1; }
      }
      for (i = 0; i < L.platforms.length; i++) {
        var p = L.platforms[i], pp = platPos(p, s.t), p0 = platPos(p, tPrev);
        if (overlapX(s.x, W, pp.x, pp.x + p.w) && s.y + H <= Math.max(pp.y, p0.y) + 1 && ny + H >= pp.y && (best === null || pp.y < best)) { best = pp.y; bestIdx = i; }
      }
      if (best !== null) {
        ny = best - H; landed = true;
        if (!s.onGround && s.airTime > 0.05) s.events.push('land');
        s.vy = 0; s.onGround = true; s.jumps = 0; s.plat = bestIdx; s.airTime = 0;
      }
    }
    s.y = ny;

    // noch Halt unter den Füßen?
    if (s.onGround && !landed) {
      var support = false;
      if (s.plat >= 0) { var cp = platPos(L.platforms[s.plat], s.t); support = overlapX(s.x, W, cp.x, cp.x + L.platforms[s.plat].w) && Math.abs(s.y + H - cp.y) < 2; }
      if (!support) {
        s.plat = -1;
        for (i = 0; i < L.solids.length; i++) { var r = L.solids[i]; if (r.x0 > s.x + W) break; if (overlapX(s.x, W, r.x0, r.x1) && Math.abs(s.y + H - r.top) < 1.5) { support = true; break; } }
      }
      if (!support) { s.onGround = false; s.coyote = s.jumps === 0 ? P.coyoteTime : 0; s.vy = Math.max(s.vy, 0); }
    }

    // Gefahren (mit nachsichtigem Rand)
    var ins = P.hazardInset;
    for (i = 0; i < (L.hazards || []).length; i++) {
      var hz = L.hazards[i];
      if (s.x + W - ins > hz.x + ins && s.x + ins < hz.x + hz.w - ins && s.y + H - ins > hz.top + ins && s.y + ins < hz.bottom) { die(s, hz.type); return; }
    }
    if (s.y > P.fallLimit) { die(s, 'fall'); return; }

    // Sammeln
    var cx = s.x + W / 2, cy = s.y + H / 2;
    for (i = 0; i < L.crystals.length; i++) {
      if (s.collected[i]) continue;
      var c = L.crystals[i];
      if (Math.abs(c[0] - cx) < W / 2 + 13 && Math.abs(c[1] - cy) < H / 2 + 13) { s.collected[i] = true; s.events.push('crystal'); }
    }
    if (L.secret && !s.secret && Math.abs(L.secret[0] - cx) < W / 2 + 13 && Math.abs(L.secret[1] - cy) < H / 2 + 13) { s.secret = true; s.events.push('secret'); }

    // Kontrollpunkte und Ziel
    var nextCp = L.checkpoints[s.cp + 1];
    if (nextCp != null && s.x >= nextCp && s.onGround) {
      s.cp++; s.cpX = nextCp; s.cpCollected = s.collected.slice(); s.cpSecret = s.secret; s.events.push('checkpoint');
    }
    if (s.x + W >= L.goal) { s.status = 'won'; s.events.push('win'); }
  }

  function count(s) { var n = 0; for (var i = 0; i < s.collected.length; i++) if (s.collected[i]) n++; return n; }

  MQ.Engine = { create: create, step: step, press: press, release: release, respawn: respawn, clone: clone, count: count, groundAt: groundAt, platPos: platPos, prepare: prepare };
})(typeof window !== 'undefined' ? window : globalThis);
