/* Belohnungen, Missionen, Lernstand */
'use strict';
module.exports = function (MQ, t) {
  var S = MQ.Storage, R = MQ.Rewards, C = MQ.CONFIG;
  var s = S.fresh();
  var r1 = R.taskSolved(s, { firstTry: true, hints: 0 });
  t.eq(r1.coins, 10, '+10 Coins für richtige Aufgabe'); t.eq(s.xp, 10, '+10 XP');
  var r2 = R.taskSolved(s, { firstTry: true, hints: 3 });
  t.eq(r2.coins, 10, 'Mit Lernhilfe ebenfalls +10 Coins (keine Benachteiligung)');
  s.streak = 4; var r3 = R.taskSolved(s, { firstTry: true, hints: 0 });
  t.eq(r3.coins, 30, 'Fünf in Folge: +10 +20');
  s = S.fresh(); var sum = 0;
  for (var i = 0; i < 10; i++) sum += R.taskSolved(s, { firstTry: false, hints: 1 }).coins;
  t.eq(sum, 150, 'Tagesziel (10 Aufgaben) gibt einmalig +50');
  t.eq(R.taskSolved(s, { firstTry: false }).coins, 10, 'Tagesbonus nicht doppelt');
  s.day = '2000-01-01'; R.rollDay(s); t.ok(s.daily === 0 && !s.bonus, 'Neuer Tag setzt Tagesziel zurück');
  t.eq(R.xpLevel(0), 1, 'XP-Level 1 bei 0 XP'); t.eq(R.xpLevel(250), 3, 'XP-Level 3 bei 250 XP');

  s = S.fresh(); s.coins = 120;
  t.eq(R.buyMission(s, 2).reason, 'gesperrt', 'Level 2 erst nach Level 1');
  t.ok(R.buyMission(s, 1).ok && s.coins === 70, 'Mission 1 kostet 50 Coins');
  t.ok(R.buyMission(s, 1).already && s.coins === 70, 'Erneutes Freischalten bucht nicht doppelt ab');
  t.ok(!R.completeLevel(s, 2, 1, 1).ok, 'Unbezahltes Level kann nicht abgeschlossen werden');
  var c = R.completeLevel(s, 1, 3, 8, false);
  t.eq(c.stars, 1, '3 von 8 Kristallen → 1 Stern');
  t.eq(R.completeLevel(s, 1, 4, 8).stars, 2, '4 von 8 → 2 Sterne'); t.eq(R.completeLevel(s, 1, 8, 8).stars, 3, '8 von 8 → 3 Sterne');
  R.completeLevel(s, 1, 0, 8); t.eq(s.game.levels[1].stars, 3, 'Bestwert der Sterne bleibt erhalten');
  t.ok(R.levelAvailable(s, 2), 'Level 2 nach Abschluss von Level 1 verfügbar');
  var coins = s.coins; R.completeLevel(s, 1, 2, 8); t.eq(s.coins, coins, 'Wiederholung kostet nichts');
  s.coins = 10; t.eq(R.buyMission(s, 2).reason, 'coins', 'Zu wenige Coins → kein Kauf, kein Minusstand'); t.eq(s.coins, 10, 'Kontostand unverändert');
  s.coins = 400; t.ok(R.buyItem(s, 'bluete').ok && s.coins === 250, 'Shop: Blütenwind 150 Coins');
  t.ok(R.buyItem(s, 'bluete').already && s.coins === 250, 'Shop: kein Doppelkauf');

  // Lernstand
  var L = MQ.Learn, st = S.fresh(), task = { topic: 'b_mul', key: 'x' };
  for (i = 0; i < 5; i++) L.record(st, { topic: 'b_mul', key: 'k' + i }, { solved: true, firstTry: true, hints: 0 });
  t.eq(st.stats.b_mul.level, 2, 'Stufe steigt nach 5 sicheren Lösungen');
  L.record(st, task, { solved: true, firstTry: false, hints: 2, wrong: 1 });
  t.eq(st.stats.b_mul.level, 2, 'Eine Hilfe senkt die Stufe nicht');
  for (i = 0; i < 4; i++) L.record(st, { topic: 'b_mul', key: 'm' + i }, { solved: false, shown: true, wrong: 3 });
  t.eq(st.stats.b_mul.level, 1, 'Stufe sinkt nach mehreren angezeigten Lösungen');
  st = S.fresh();
  L.record(st, { topic: 'g_neg', key: 'a' }, { solved: true, wrong: 1, patterns: ['vorzeichen'] });
  t.eq(L.needs(st).length, 0, 'Ein einzelner Fehler gilt nicht als Fehlermuster');
  L.record(st, { topic: 'g_neg', key: 'b' }, { solved: true, wrong: 1, patterns: ['vorzeichen'] });
  L.record(st, { topic: 'e_rat', key: 'c' }, { solved: true, wrong: 1, patterns: ['vorzeichen'] });
  t.eq(L.needs(st)[0] && L.needs(st)[0].pattern, 'vorzeichen', 'Fehlermuster nach 3 verschiedenen Aufgaben erkannt');
  var rng = MQ.Num.createRng(3), counts = {};
  for (i = 0; i < 2000; i++) { var id = L.chooseTopic(st, 'g', rng); counts[id] = (counts[id] || 0) + 1; }
  t.ok(Object.keys(counts).length === 5 && counts.g_neg > counts.g_basic, 'Gemischtes Training: alle Themen, Übungsbedarf häufiger (' + JSON.stringify(counts) + ')');
};
