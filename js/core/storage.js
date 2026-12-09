/* MatheQuest – lokale, versionierte Speicherung mit Migration, Reparatur, Export/Import */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};
  var C = MQ.CONFIG;

  var LEVEL_COUNT = 5;

  function fresh() {
    var levels = {};
    for (var i = 1; i <= LEVEL_COUNT; i++) levels[i] = { paid: false, stars: 0, best: 0, done: false, secret: false };
    return {
      v: C.schema, created: Date.now(), coins: 0, xp: 0, total: 0, streak: 0,
      day: MQ.Num.today(), daily: 0, bonus: false,
      path: null, topic: { b: 'mix', g: 'mix', e: 'mix' },
      stats: {}, errs: [], recent: [], legacyStats: {},
      game: { levels: levels, crystals: 0, skin: 'moos', owned: ['moos'], companion: false },
      achievements: {},
      settings: JSON.parse(JSON.stringify(C.defaultSettings)),
      legacy: null
    };
  }

  function int(x, def) { x = Number(x); return isFinite(x) ? Math.max(0, Math.floor(x)) : def; }
  function bool(x) { return x === true; }

  // Repariert und vervollständigt einen (evtl. beschädigten) Spielstand
  function normalize(o) {
    var d = fresh();
    if (!o || typeof o !== 'object') return d;
    d.created = int(o.created, d.created);
    d.coins = int(o.coins, 0); d.xp = int(o.xp, 0); d.total = int(o.total, 0); d.streak = int(o.streak, 0);
    d.day = typeof o.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.day) ? o.day : d.day;
    d.daily = int(o.daily, 0); d.bonus = bool(o.bonus);
    d.path = ['b', 'g', 'e'].indexOf(o.path) >= 0 ? o.path : null;
    if (o.topic && typeof o.topic === 'object') ['b', 'g', 'e'].forEach(function (p) { if (typeof o.topic[p] === 'string') d.topic[p] = o.topic[p]; });
    if (o.stats && typeof o.stats === 'object') Object.keys(o.stats).forEach(function (k) {
      if (!MQ.Generator.byId[k]) return;
      var s = o.stats[k] || {};
      d.stats[k] = { ok: int(s.ok, 0), err: int(s.err, 0), tasks: int(s.tasks, 0), first: int(s.first, 0), hint: int(s.hint, 0), shown: int(s.shown, 0),
        level: Math.min(3, Math.max(1, int(s.level, 1))), hist: Array.isArray(s.hist) ? s.hist.filter(function (x) { return x === 0 || x === 1 || x === 0.5; }).slice(-12) : [] };
    });
    if (Array.isArray(o.errs)) d.errs = o.errs.filter(function (e) { return e && typeof e.p === 'string' && typeof e.tp === 'string'; }).slice(-60);
    if (Array.isArray(o.recent)) d.recent = o.recent.filter(function (k) { return typeof k === 'string'; }).slice(-15);
    if (o.legacyStats && typeof o.legacyStats === 'object') d.legacyStats = o.legacyStats;
    var g = o.game || {};
    if (g.levels) for (var i = 1; i <= LEVEL_COUNT; i++) {
      var l = g.levels[i] || {};
      d.game.levels[i] = { paid: bool(l.paid), stars: Math.min(3, int(l.stars, 0)), best: int(l.best, 0), done: bool(l.done) || int(l.stars, 0) > 0, secret: bool(l.secret) };
    }
    d.game.crystals = int(g.crystals, 0);
    var ids = C.shop.map(function (s) { return s.id; });
    if (Array.isArray(g.owned)) d.game.owned = ['moos'].concat(g.owned.filter(function (x) { return ids.indexOf(x) >= 0 && x !== 'moos'; }));
    d.game.skin = d.game.owned.indexOf(g.skin) >= 0 ? g.skin : 'moos';
    d.game.companion = bool(g.companion) && d.game.owned.indexOf('gluehwurm') >= 0;
    if (o.achievements && typeof o.achievements === 'object') Object.keys(o.achievements).forEach(function (k) { d.achievements[k] = o.achievements[k]; });
    var st = o.settings || {};
    d.settings.sound = bool(st.sound); d.settings.reduceMotion = bool(st.reduceMotion);
    d.settings.quality = st.quality === 'niedrig' ? 'niedrig' : 'hoch';
    d.settings.speed = st.speed === 0.8 ? 0.8 : 1;
    d.settings.fontScale = [1, 1.15, 1.3].indexOf(st.fontScale) >= 0 ? st.fontScale : 1;
    d.legacy = o.legacy || null;
    return d;
  }

  /* Migration aus Core 0.1 / 0.2 (flaches Objekt) */
  var SKIN_MAP = { cyan: 'moos', pink: 'bluete', gold: 'sonne' };
  var PATH_BY_NAME = { 'Basis': 'b', 'Grundkurs': 'g', 'Erweiterungskurs': 'e' };
  function migrateLegacy(s, fromKey) {
    var d = fresh();
    d.coins = int(s.coins, 0); d.xp = int(s.xp, 0); d.total = int(s.total, 0); d.streak = int(s.streak, 0);
    var todayDe = new Date().toLocaleDateString('de-DE');
    if (s.day === todayDe) { d.daily = int(s.daily, 0); d.bonus = bool(s.bonus); }
    if (s.stats && typeof s.stats === 'object') Object.keys(s.stats).forEach(function (label) {
      var parts = label.split(' · '), path = PATH_BY_NAME[parts[0]], v = s.stats[label] || {};
      var t = path && MQ.Generator.forPath(path).filter(function (x) { return x.name === parts[1]; })[0];
      if (t) {
        var st = d.stats[t.id] || { ok: 0, err: 0, tasks: 0, first: 0, hint: 0, shown: 0, level: 1, hist: [] };
        st.ok += int(v.ok, 0); st.err += int(v.err, 0); st.tasks += int(v.ok, 0);
        d.stats[t.id] = st;
        if (!d.path) d.path = path;
      } else d.legacyStats[label] = { ok: int(v.ok, 0), err: int(v.err, 0) };
    });
    if (s.stars && typeof s.stars === 'object') Object.keys(s.stars).forEach(function (k) {
      var i = int(k, -1) + 1; if (i >= 1 && i <= LEVEL_COUNT) { var st = Math.min(3, int(s.stars[k], 0)); d.game.levels[i].stars = st; d.game.levels[i].done = st > 0; }
    });
    if (s.paid && typeof s.paid === 'object') Object.keys(s.paid).forEach(function (k) {
      var i = int(k, -1) + 1; if (i >= 1 && i <= LEVEL_COUNT && s.paid[k]) d.game.levels[i].paid = true;
    });
    if (Array.isArray(s.skins)) s.skins.forEach(function (x) { var m = SKIN_MAP[x]; if (m && d.game.owned.indexOf(m) < 0) d.game.owned.push(m); });
    d.game.skin = SKIN_MAP[s.skin] && d.game.owned.indexOf(SKIN_MAP[s.skin]) >= 0 ? SKIN_MAP[s.skin] : 'moos';
    d.legacy = { from: fromKey, time: Number(s.time) || 0, best: int(s.best, 0), records: s.records || null };
    return d;
  }

  function storageOK() {
    try { var k = '__mq_test'; root.localStorage.setItem(k, '1'); root.localStorage.removeItem(k); return true; } catch (e) { return false; }
  }

  var memoryOnly = false;
  function load() {
    var notice = null, raw = null;
    if (!storageOK()) { memoryOnly = true; return { state: fresh(), notice: 'Speichern ist in diesem Browser nicht möglich. Dein Fortschritt geht beim Schließen verloren.' }; }
    try { raw = root.localStorage.getItem(C.storageKey); } catch (e) { raw = null; }
    if (raw) {
      try {
        var obj = JSON.parse(raw);
        if (!obj || typeof obj !== 'object' || obj.v > C.schema) throw new Error('Format');
        return { state: normalize(obj), notice: null };
      } catch (e) {
        try { root.localStorage.setItem(C.storageKey + '-defekt-' + Date.now(), raw); } catch (e2) { /* ignorieren */ }
        notice = 'Der Spielstand war beschädigt. Eine Sicherung wurde angelegt, und wir starten neu.';
      }
    }
    for (var i = 0; i < C.legacyKeys.length; i++) {
      var old = null;
      try { old = JSON.parse(root.localStorage.getItem(C.legacyKeys[i])); } catch (e) { old = null; }
      if (old && typeof old === 'object') {
        var st = migrateLegacy(old, C.legacyKeys[i]);
        save(st);
        return { state: st, notice: 'Dein Spielstand aus ' + (C.legacyKeys[i] === 'mathequest-core-02' ? 'Core 0.2' : 'Core 0.1') + ' wurde übernommen.' };
      }
    }
    return { state: fresh(), notice: notice };
  }

  function save(state) {
    if (memoryOnly) return false;
    try { root.localStorage.setItem(C.storageKey, JSON.stringify(state)); return true; } catch (e) { return false; }
  }

  function exportJSON(state) {
    return JSON.stringify({ app: 'MatheQuest', version: MQ.VERSION, exported: new Date().toISOString(), data: state });
  }
  function importJSON(text) {
    var obj;
    try { obj = JSON.parse(String(text).trim()); } catch (e) { return { ok: false, error: 'Die Datei ist kein gültiger Spielstand.' }; }
    if (!obj || typeof obj !== 'object') return { ok: false, error: 'Die Datei ist kein gültiger Spielstand.' };
    if (obj.app === 'MatheQuest' && obj.data) return { ok: true, state: normalize(obj.data) };
    if ('coins' in obj && 'xp' in obj) return { ok: true, state: obj.v === C.schema ? normalize(obj) : migrateLegacy(obj, 'import') };
    return { ok: false, error: 'Die Datei ist kein MatheQuest-Spielstand.' };
  }
  function reset() { var s = fresh(); save(s); return s; }

  MQ.Storage = { fresh: fresh, normalize: normalize, migrateLegacy: migrateLegacy, load: load, save: save, exportJSON: exportJSON, importJSON: importJSON, reset: reset, LEVEL_COUNT: LEVEL_COUNT, isMemoryOnly: function () { return memoryOnly; } };
})(typeof window !== 'undefined' ? window : globalThis);
