/* MatheQuest – MatheCoins, XP, Tagesziel, Missionen, Shop, Erfolge */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};
  var C = MQ.CONFIG, R = C.rewards;

  var ACHIEVEMENTS = [
    { id: 'kristall1', name: 'Erster Energiekristall', text: 'Du hast deinen ersten Kristall gesammelt.' },
    { id: 'aufgaben10', name: 'Zehn Matheaufgaben', text: 'Zehn Aufgaben erfolgreich bearbeitet.' },
    { id: 'aufgaben100', name: 'Hundert Matheaufgaben', text: 'Hundert Aufgaben erfolgreich bearbeitet.' },
    { id: 'thema', name: 'Thema gemeistert', text: 'Ein Thema hat die höchste Stufe erreicht.' },
    { id: 'drei', name: 'Drei-Sterne-Meister', text: 'Ein Level mit drei Sternen abgeschlossen.' },
    { id: 'sammler', name: 'Kristallsammler', text: '50 Kristalle gesammelt.' },
    { id: 'samen', name: 'Spurenleser', text: 'Einen versteckten Glühsamen gefunden.' },
    { id: 'wald', name: 'Waldentdecker', text: 'Alle fünf Level im Magischen Wald geschafft.' }
  ];

  function grant(state, id, events) {
    if (state.achievements[id]) return;
    state.achievements[id] = MQ.Num.today();
    var a = ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
    events.push({ type: 'achievement', id: id, name: a ? a.name : id });
  }

  function rollDay(state, today) {
    today = today || MQ.Num.today();
    if (state.day !== today) { state.day = today; state.daily = 0; state.bonus = false; }
  }

  function xpLevel(xp) { return 1 + Math.floor(xp / R.xpPerLevel); }

  /* Aufgabe gelöst. Hilfen ändern die Belohnung nicht. Eine angezeigte Lösung zählt nicht als gelöst. */
  function taskSolved(state, opts) {
    rollDay(state);
    var ev = [], coins = opts.hints ? R.correctWithHelp : R.correct;
    var before = xpLevel(state.xp);
    state.total++; state.daily++; state.xp += R.xpPerTask;
    if (opts.firstTry) {
      state.streak++;
      if (state.streak % R.streakLength === 0) { coins += R.streakBonus; ev.push({ type: 'streak', coins: R.streakBonus }); }
    } else state.streak = 0;
    if (state.daily >= R.dailyGoal && !state.bonus) { state.bonus = true; coins += R.dailyGoalBonus; ev.push({ type: 'daily', coins: R.dailyGoalBonus }); }
    state.coins += coins;
    if (xpLevel(state.xp) > before) ev.push({ type: 'levelup', level: xpLevel(state.xp) });
    if (state.total >= 10) grant(state, 'aufgaben10', ev);
    if (state.total >= 100) grant(state, 'aufgaben100', ev);
    if (opts.levelUp3) grant(state, 'thema', ev);
    return { coins: coins, xp: R.xpPerTask, events: ev };
  }
  function taskNotSolved(state) { state.streak = 0; }

  function levelState(state, i) { return state.game.levels[i]; }
  function levelAvailable(state, i) { return i === 1 || !!(state.game.levels[i - 1] && state.game.levels[i - 1].done); }

  // Einmalig bezahlen; doppelte Aufrufe buchen nichts doppelt ab
  function buyMission(state, i) {
    var l = levelState(state, i);
    if (!l) return { ok: false, reason: 'unbekannt' };
    if (l.paid) return { ok: true, already: true };
    if (!levelAvailable(state, i)) return { ok: false, reason: 'gesperrt' };
    if (state.coins < C.missionCost) return { ok: false, reason: 'coins' };
    state.coins -= C.missionCost; l.paid = true;
    return { ok: true };
  }

  function starsFor(collected, total) {
    if (total <= 0) return 3;
    return 1 + (collected * 2 >= total ? 1 : 0) + (collected >= total ? 1 : 0);
  }

  function completeLevel(state, i, collected, total, secret, levelCount) {
    var l = levelState(state, i), ev = [];
    if (!l || !l.paid) return { ok: false, events: ev };
    var stars = starsFor(collected, total), first = !l.done;
    l.done = true;
    l.stars = Math.max(l.stars, stars);
    var newBest = collected > l.best; l.best = Math.max(l.best, collected);
    if (secret && !l.secret) { l.secret = true; grant(state, 'samen', ev); }
    if (stars === 3) grant(state, 'drei', ev);
    var allDone = true;
    for (var k = 1; k <= (levelCount || 5); k++) if (!state.game.levels[k] || !state.game.levels[k].done) allDone = false;
    if (allDone) grant(state, 'wald', ev);
    return { ok: true, stars: stars, first: first, newBest: newBest, events: ev };
  }

  function addCrystals(state, n) {
    var ev = [];
    state.game.crystals += n;
    if (state.game.crystals >= 1) grant(state, 'kristall1', ev);
    if (state.game.crystals >= 50) grant(state, 'sammler', ev);
    return ev;
  }

  function buyItem(state, id) {
    var item = C.shop.filter(function (s) { return s.id === id; })[0];
    if (!item) return { ok: false, reason: 'unbekannt' };
    if (state.game.owned.indexOf(id) >= 0) return { ok: true, already: true };
    if (state.coins < item.cost) return { ok: false, reason: 'coins' };
    state.coins -= item.cost; state.game.owned.push(id);
    return { ok: true };
  }

  MQ.Rewards = { ACHIEVEMENTS: ACHIEVEMENTS, rollDay: rollDay, xpLevel: xpLevel, taskSolved: taskSolved, taskNotSolved: taskNotSolved,
    levelAvailable: levelAvailable, buyMission: buyMission, starsFor: starsFor, completeLevel: completeLevel, addCrystals: addCrystals, buyItem: buyItem };
})(typeof window !== 'undefined' ? window : globalThis);
