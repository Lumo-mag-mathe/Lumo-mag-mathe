/* MatheQuest – Lernstand: Statistik, Stufenanpassung, Fehlermuster, Themenwahl */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};

  function stat(state, id) {
    return state.stats[id] || (state.stats[id] = { ok: 0, err: 0, tasks: 0, first: 0, hint: 0, shown: 0, level: 1, hist: [] });
  }

  /* outcome: {solved, firstTry, hints, shown, wrong, patterns[]}
     Stufe steigt, wenn 4 der letzten 5 Aufgaben im ersten Versuch ohne Hilfe gelöst wurden.
     Stufe sinkt, wenn 3 der letzten 4 nicht im ersten Versuch gelingen. Danach beginnt die Zählung neu. */
  function record(state, task, o) {
    var s = stat(state, task.topic), ev = null;
    s.tasks++;
    if (o.solved) s.ok++;
    s.err += o.wrong || 0;
    if (o.solved && o.firstTry && !o.hints) s.first++;
    if (o.hints) s.hint++;
    if (o.shown) s.shown++;
    var score = o.shown ? 0 : (o.solved && o.firstTry && !o.hints) ? 1 : (o.solved ? 0.5 : 0);
    s.hist.push(score);
    if (s.hist.length > 12) s.hist = s.hist.slice(-12);
    var last5 = s.hist.slice(-5), last4 = s.hist.slice(-4);
    if (s.level < 3 && last5.length === 5 && last5.filter(function (x) { return x === 1; }).length >= 4) { s.level++; s.hist = []; ev = 'up'; }
    else if (s.level > 1 && last4.length === 4 && last4.filter(function (x) { return x < 1; }).length >= 3 && last4.filter(function (x) { return x === 0; }).length >= 2) { s.level--; s.hist = []; ev = 'down'; }
    (o.patterns || []).forEach(function (p) { if (p) state.errs.push({ tp: task.topic, p: p, k: task.key }); });
    if (state.errs.length > 60) state.errs = state.errs.slice(-60);
    state.recent.push(task.key);
    if (state.recent.length > 15) state.recent = state.recent.slice(-15);
    return ev;
  }

  // Ein Fehlermuster gilt erst als Übungsbedarf, wenn es in mind. 3 verschiedenen Aufgaben auftrat.
  function needs(state) {
    var map = {};
    state.errs.slice(-40).forEach(function (e) {
      var m = map[e.p] || (map[e.p] = { p: e.p, keys: {}, topics: {} });
      m.keys[e.k || Math.random()] = 1; m.topics[e.tp] = 1;
    });
    return Object.keys(map).map(function (k) { var m = map[k]; return { pattern: k, count: Object.keys(m.keys).length, topics: Object.keys(m.topics) }; })
      .filter(function (m) { return m.count >= 3; }).sort(function (a, b) { return b.count - a.count; });
  }

  // Gemischtes Training: schwächere und neue Themen etwas häufiger, nie ausschließlich
  function chooseTopic(state, path, rng, lastTopic) {
    var list = MQ.Generator.forPath(path), w = [], sum = 0;
    var weak = {};
    needs(state).forEach(function (n) { n.topics.forEach(function (t) { weak[t] = 1; }); });
    list.forEach(function (t) {
      var s = state.stats[t.id], x = 1;
      if (!s || s.tasks < 3) x += 1;
      else { var h = s.hist.slice(-5); if (h.length) x += 1 - h.reduce(function (a, b) { return a + b; }, 0) / h.length; }
      if (weak[t.id]) x += 0.7;
      if (t.id === lastTopic) x *= 0.5;
      w.push(x); sum += x;
    });
    var r = rng.next() * sum;
    for (var i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i].id; }
    return list[list.length - 1].id;
  }

  function level(state, id) { return state.stats[id] ? state.stats[id].level : 1; }

  MQ.Learn = { record: record, needs: needs, chooseTopic: chooseTopic, level: level, stat: stat };
})(typeof window !== 'undefined' ? window : globalThis);
