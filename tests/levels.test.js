/* Spieltests: Sprungphysik, Kontrollpunkte, Erreichbarkeit aller Ziele, Kristalle und Geheimnisse.
   Ein Such-Bot (Strahlsuche) spielt jedes Level mit derselben Spiellogik wie im Browser. */
'use strict';
module.exports = function (MQ, t) {
  var E = MQ.Engine, P = MQ.CONFIG.physics, LV = MQ.Levels, DT = P.fixedDt;

  // ---------- Physik ----------
  function flat() { return { ground: [[0, 5000, 440]], obstacles: [], hazards: [], platforms: [], crystals: [], checkpoints: [], goal: 4900, doubleJump: true }; }
  function apex(holdFrames) {
    var s = E.create(flat()), y0 = s.y, minY = s.y;
    E.press(s);
    for (var i = 0; i < 240; i++) { if (i === holdFrames) E.release(s); E.step(s, DT); minY = Math.min(minY, s.y); }
    return y0 - minY;
  }
  var hi = apex(999), lo = apex(2);
  t.ok(hi > 120 && hi < 160, 'Hoher Sprung (gehalten): ' + hi.toFixed(0) + ' px');
  t.ok(lo > 30 && lo < 75, 'Kurzer Sprung (angetippt): ' + lo.toFixed(0) + ' px – variable Sprunghöhe');

  var s = E.create(flat()), y0 = s.y, m = s.y;
  E.press(s); for (var i = 0; i < 40; i++) E.step(s, DT);
  E.press(s); for (i = 0; i < 200; i++) { E.step(s, DT); m = Math.min(m, s.y); }
  t.ok(y0 - m > hi + 60, 'Doppelsprung erreicht mehr Höhe: ' + (y0 - m).toFixed(0) + ' px');

  var L1 = { ground: [[0, 300, 440], [800, 2000, 440]], obstacles: [], hazards: [], platforms: [], crystals: [], checkpoints: [], goal: 1900 };
  s = E.create(L1);
  while (s.onGround) E.step(s, DT);           // läuft über die Kante
  for (i = 0; i < 8; i++) E.step(s, DT);        // ~0,07 s zu spät
  E.press(s); E.step(s, DT);
  t.ok(s.vy < 0, 'Kulanzzeit: Sprung kurz nach der Kante wird noch ausgeführt');

  function flat1() { var f = flat(); f.doubleJump = false; return f; }
  s = E.create(flat1()); E.press(s); E.release(s);
  for (i = 0; i < 300 && !(s.onGround && s.vy === 0 && i > 10); i++) E.step(s, DT);
  var landedAt = i; s = E.create(flat1()); E.press(s); E.release(s);
  for (i = 0; i < landedAt - 10; i++) E.step(s, DT);
  E.press(s); var jumped = false;
  for (i = 0; i < 30; i++) { E.step(s, DT); if (s.events.indexOf('jump') >= 0 && i > 0) jumped = true; s.events = []; }
  t.ok(jumped, 'Sprungpuffer: Tippen kurz vor der Landung löst den Sprung bei der Landung aus');

  var L2 = { ground: [[0, 2000, 440]], obstacles: [{ type: 'rock', x: 400, w: 60, h: 80 }], hazards: [], platforms: [], crystals: [], checkpoints: [], goal: 1900 };
  s = E.create(L2); for (i = 0; i < 400 && s.status === 'run'; i++) E.step(s, DT);
  t.ok(s.status === 'dead' && s.cause === 'rock', 'Kollision mit Felsen wird erkannt');
  E.respawn(s); t.ok(s.status === 'run' && s.x === s.cpX, 'Neustart am Levelanfang/Kontrollpunkt');

  // ---------- Leveldaten ----------
  LV.forEach(function (L) {
    E.prepare(L);
    var problems = [];
    var starts = [L.start || 60].concat(L.checkpoints);
    starts.forEach(function (x) {
      if (E.groundAt(L, x + 10) == null || E.groundAt(L, x + P.playerW) == null) problems.push('kein Boden bei ' + x);
      var nextDanger = Infinity;
      L.solids.forEach(function (so) { if (so.kind !== 'ground' && so.x0 > x) nextDanger = Math.min(nextDanger, so.x0); if (so.kind === 'ground' && so.x0 > x && so.top < E.groundAt(L, x + 10) - P.stepTolerance) nextDanger = Math.min(nextDanger, so.x0); });
      L.hazards.forEach(function (h) { if (h.x > x) nextDanger = Math.min(nextDanger, h.x); });
      L.ground.forEach(function (g) { if (g[1] > x && g[1] < nextDanger) nextDanger = Math.min(nextDanger, g[1] + 1e-6); });
      if (nextDanger - (x + P.playerW) < 120) problems.push('Kontrollpunkt ' + x + ' zu nah an Gefahr (' + Math.round(nextDanger - x - P.playerW) + ' px)');
      L.solids.forEach(function (so) { if (so.kind !== 'ground' && x + P.playerW > so.x0 && x < so.x1) problems.push('Kontrollpunkt ' + x + ' in Hindernis'); });
    });
    L.crystals.forEach(function (c, k) {
      L.solids.forEach(function (so) { if (c[0] > so.x0 && c[0] < so.x1 && c[1] > so.top + 4) problems.push('Kristall ' + k + ' steckt im Boden/Hindernis'); });
    });
    t.ok(problems.length === 0, 'Level ' + L.n + ' „' + L.name + '“: Start und Kontrollpunkte sicher, Kristalle frei', problems.join('; '));
  });
  var sig = LV.map(function (L) { return L.ground.length + '/' + L.obstacles.length + '/' + L.hazards.length + '/' + L.platforms.length + '/' + (L.platforms.some(function (p) { return p.move; }) ? 'M' : '-'); });
  t.ok(new Set(sig).size === LV.length, 'Alle 5 Level haben eine eigene Streckenführung (' + sig.join(', ') + ')');

  // ---------- Such-Bot ----------
  // Strahlsuche über Eingabefolgen (alle 0,05 s: nichts / halten / drücken / antippen).
  // mode 'goal': nur Vielfalt; mode 'collect': bevorzugt Zustände mit mehr Kristallen; target: ein bestimmter Kristall
  var FR = 6;
  function key(s, withItems) { return Math.round(s.x / 4) + ':' + Math.round(s.y / 3) + ':' + Math.round(s.vy / 60) + ':' + s.jumps + ':' + (s.held ? 1 : 0) + ':' + s.plat + (withItems ? ':' + s.collected.map(Number).join('') + (s.secret ? 'S' : '') : ''); }
  function search(L, opts) {
    var beam = [E.create(L, opts)], won = [], B = opts.beam || 160, steps = 0;
    var scoreFn = opts.target != null ? function (s) { return opts.target === 'secret' ? (s.secret ? 1 : 0) : (s.collected[opts.target] ? 1 : 0); } : function (s) { return E.count(s) * 10 + (s.secret ? 5 : 0); };
    var share = opts.mode === 'goal' ? 0 : opts.target != null ? 0.5 : 0.4;
    while (beam.length && steps < 4000) {
      steps++;
      var next = [], seen = {};
      beam.forEach(function (st) {
        for (var a = 0; a < 4; a++) {
          var c = E.clone(st);
          if (a === 0) E.release(c); else if (a === 1) { if (!c.held) continue; } else E.press(c);
          for (var f = 0; f < FR && c.status === 'run'; f++) { E.step(c, DT); if (a === 3 && f === 0) E.release(c); }
          if (c.status === 'dead') continue;
          if (c.status === 'won') { won.push(c); continue; }
          var k = key(c, share > 0); if (seen[k]) continue; seen[k] = 1; next.push(c);
        }
      });
      if (opts.firstWin && won.length) break;
      if (opts.target != null && won.some(function (w) { return scoreFn(w) > 0; })) break;
      if (next.length > B) {
        var keep = Math.floor(B * share), top = [];
        if (keep) { next.sort(function (p, q) { return scoreFn(q) - scoreFn(p); }); top = next.slice(0, keep); next = next.slice(keep); }
        next.sort(function (p, q) { return p.y - q.y || p.vy - q.vy; });
        var need = B - keep, k2 = next.length / need, div = [];
        for (var j = 0; j < need; j++) div.push(next[Math.floor(j * k2)]);
        beam = top.concat(div);
      } else beam = next;
    }
    return won;
  }

  LV.forEach(function (L) {
    var t0 = Date.now();
    var goal = search(L, { mode: 'goal', beam: 200, firstWin: true });
    t.ok(goal.length > 0, 'Level ' + L.n + ': Zielportal erreichbar');
    var runs = search(L, { mode: 'collect', beam: 260 });
    var bestC = runs.reduce(function (m, s) { return Math.max(m, E.count(s)); }, 0);
    var reach = L.crystals.map(function (c, i) { return runs.some(function (s) { return s.collected[i]; }); });
    var secret = runs.some(function (s) { return s.secret; });
    reach.forEach(function (ok, i) { if (!ok) reach[i] = search(L, { target: i, beam: 200 }).some(function (s) { return s.collected[i]; }); });
    if (!secret) secret = search(L, { target: 'secret', beam: 200 }).some(function (s) { return s.secret; });
    var missing = reach.map(function (ok, i) { return ok ? null : i + '@' + L.crystals[i]; }).filter(Boolean);
    t.ok(missing.length === 0, 'Level ' + L.n + ': jeder der ' + L.crystals.length + ' Kristalle ist erreichbar (mit Ziel danach)', 'nicht erreichbar: ' + missing.join(' '));
    t.ok(secret, 'Level ' + L.n + ': versteckter Glühsamen erreichbar');
    t.ok(bestC === L.crystals.length, 'Level ' + L.n + ': alle Kristalle in einem Lauf (3 Sterne) – Bot schafft ' + bestC + '/' + L.crystals.length);
    var fails = [];
    L.checkpoints.forEach(function (cp, ci) {
      [0.37, 1.13, 1.9, 2.71].forEach(function (tt) { if (!search(L, { mode: 'goal', fromCheckpoint: ci, t0: tt, beam: 200, firstWin: true }).length) fails.push(cp + '@' + tt + 's'); });
    });
    t.ok(fails.length === 0, 'Level ' + L.n + ': von allen ' + L.checkpoints.length + ' Kontrollpunkten bei 4 verschiedenen Startzeiten lösbar (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)', 'nicht lösbar: ' + fails.join(', '));
  });
};
