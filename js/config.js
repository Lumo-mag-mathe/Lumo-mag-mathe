/* MatheQuest – zentrale Konfiguration (alle Werte hier anpassbar) */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};

  MQ.VERSION = '0.3.0';
  MQ.CONFIG = {
    storageKey: 'mathequest-core-03',
    legacyKeys: ['mathequest-core-02', 'mathequest-core-01'],
    schema: 3,

    rewards: {
      correct: 10,            // richtig gelöste Aufgabe
      correctWithHelp: 10,    // richtig mit Lernhilfe (gleichwertig!)
      streakBonus: 20,        // fünf richtige in Folge
      streakLength: 5,
      dailyGoalBonus: 50,
      dailyGoal: 10,          // Aufgaben pro Tag
      xpPerTask: 10,
      xpPerLevel: 100         // wie in Core 0.2: Level = 1 + XP/100
    },
    missionCost: 50,          // einmalig je Level, Wiederholung kostenlos
    maxAttempts: 3,           // danach wird die Lösung angeboten

    shop: [
      { id: 'moos', name: 'Moosfunke', cost: 0, kind: 'skin', body: ['#8fd39a', '#3f9a7a'], glow: '#c9f7c4' },
      { id: 'bluete', name: 'Blütenwind', cost: 150, kind: 'skin', body: ['#f4b6c8', '#c2668f'], glow: '#ffe1ea' },
      { id: 'sonne', name: 'Sonnenharz', cost: 250, kind: 'skin', body: ['#f7d58a', '#c98a35'], glow: '#fff0c2' },
      { id: 'nacht', name: 'Nachtfalter', cost: 250, kind: 'skin', body: ['#8a9fe0', '#3c4a94'], glow: '#d6defc' },
      { id: 'kristall', name: 'Kristallseele', cost: 300, kind: 'skin', body: ['#9fe7e0', '#2f8f9a'], glow: '#e0fffb' },
      { id: 'gluehwurm', name: 'Glühwürmchen-Begleiter', cost: 300, kind: 'companion' }
    ],

    physics: {
      gravity: 2300,
      jumpVelocity: 800,
      doubleJumpVelocity: 700,
      releaseGravityFactor: 2.6, // früh loslassen = niedriger Sprung
      maxFall: 1100,
      runSpeed: 250,
      coyoteTime: 0.10,          // Kulanzzeit an Kanten (s)
      jumpBuffer: 0.13,          // Sprungpuffer (s)
      stepTolerance: 10,
      playerW: 30,
      playerH: 36,
      hazardInset: 6,
      fallLimit: 640,
      fixedDt: 1 / 120
    },

    defaultSettings: {
      sound: false,
      reduceMotion: false,
      quality: 'hoch',     // 'hoch' | 'niedrig'
      speed: 1,            // 1 = normal, 0.8 = ruhig
      fontScale: 1
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
