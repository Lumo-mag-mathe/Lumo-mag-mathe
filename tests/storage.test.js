/* Speicherstand: Migration 0.1/0.2, Reparatur, Export/Import */
'use strict';
module.exports = function (MQ, t) {
  var S = MQ.Storage, store = t.store;
  function clear() { Object.keys(store).forEach(function (k) { delete store[k]; }); }
  var todayDe = new Date().toLocaleDateString('de-DE');

  // Originalformat Core 0.2 (aus der hochgeladenen Datei abgeleitet)
  clear();
  store['mathequest-core-02'] = JSON.stringify({ coins: 140, xp: 230, streak: 3, total: 23, day: todayDe, daily: 4, bonus: false,
    stats: { 'Basis · Einmaleins': { ok: 7, err: 2 }, 'Erweiterungskurs · Brüche': { ok: 3, err: 1 }, 'Grundkurs · Unbekannt': { ok: 1, err: 0 } },
    best: 5, time: 12.5, stars: { 0: 3, 1: 1 }, paid: { 0: true, 1: true, 2: true }, skins: ['cyan', 'pink'], skin: 'pink', records: { 0: 6 } });
  var r = S.load(), s = r.state;
  t.ok(/0\.2/.test(r.notice || ''), 'Core-0.2-Spielstand wird erkannt und gemeldet');
  t.eq(s.coins, 140, 'Coins übernommen'); t.eq(s.xp, 230, 'XP übernommen'); t.eq(s.total, 23, 'Gelöste Aufgaben übernommen');
  t.eq(s.daily, 4, 'Tagesfortschritt von heute übernommen');
  t.eq(s.stats.b_mul.ok, 7, 'Statistik „Basis · Einmaleins“ → Thema b_mul');
  t.eq(s.stats.e_frac.err, 1, 'Statistik „Erweiterungskurs · Brüche“ → Thema e_frac');
  t.ok(!!s.legacyStats['Grundkurs · Unbekannt'], 'Unbekannte Statistik bleibt erhalten');
  t.eq(s.game.levels[1].stars, 3, 'Sterne Level 1 übernommen'); t.ok(s.game.levels[2].done, 'Level 2 gilt als geschafft');
  t.ok(s.game.levels[3].paid && !s.game.levels[3].done, 'Bezahltes Level 3 bleibt freigeschaltet');
  t.ok(s.game.owned.indexOf('bluete') >= 0 && s.game.skin === 'bluete', 'Skin pink → Blütenwind übernommen und ausgewählt');
  t.ok(!!store['mathequest-core-02'], 'Alter Spielstand bleibt als Sicherung erhalten');
  t.ok(!!store['mathequest-core-03'], 'Neuer Spielstand gespeichert');
  t.eq(S.load().notice, null, 'Zweites Laden migriert nicht erneut');

  // Core 0.1
  clear();
  store['mathequest-core-01'] = JSON.stringify({ coins: 60, xp: 50, streak: 0, total: 5, day: '1.1.2020', daily: 5, bonus: true, stats: { 'Grundkurs · Negative Zahlen': { ok: 5, err: 3 } }, best: 2, time: 30 });
  s = S.load().state;
  t.eq(s.coins, 60, 'Core 0.1: Coins übernommen'); t.eq(s.daily, 0, 'Core 0.1: alter Tag → Tagesziel neu');
  t.eq(s.stats.g_neg.ok, 5, 'Core 0.1: Statistik übernommen'); t.eq(s.path, 'g', 'Lernpfad aus Statistik abgeleitet');
  t.eq(s.legacy.time, 30, 'Restspielzeit aus 0.1 wird aufbewahrt');

  // Beschädigte Daten
  clear();
  store['mathequest-core-03'] = '{kaputt';
  r = S.load();
  t.ok(/beschädigt/.test(r.notice || '') && r.state.coins === 0, 'Beschädigter Spielstand → Sicherung + Neustart');
  t.ok(Object.keys(store).some(function (k) { return k.indexOf('defekt') >= 0; }), 'Sicherungskopie des defekten Stands angelegt');

  var rep = S.normalize({ coins: -5, xp: 'abc', game: { levels: { 1: { stars: 9, paid: 'ja' } }, skin: 'gibtsnicht' }, settings: { speed: 3 } });
  t.ok(rep.coins === 0 && rep.xp === 0 && rep.game.levels[1].stars === 3 && rep.game.levels[1].paid === false && rep.game.skin === 'moos' && rep.settings.speed === 1, 'Ungültige Werte werden repariert');

  // Export / Import
  s = S.fresh(); s.coins = 77; s.game.levels[2].stars = 2;
  var ex = S.exportJSON(s), im = S.importJSON(ex);
  t.ok(im.ok && im.state.coins === 77 && im.state.game.levels[2].stars === 2, 'Export → Import ergibt denselben Stand');
  t.ok(!S.importJSON('hallo').ok, 'Ungültiger Import wird abgelehnt');
  t.ok(S.importJSON(JSON.stringify({ coins: 5, xp: 10, stats: {} })).ok, 'Import eines alten 0.2-Exports möglich');
  clear();
  var rs = S.reset();
  t.ok(rs.coins === 0 && !!store['mathequest-core-03'], 'Zurücksetzen');
};
