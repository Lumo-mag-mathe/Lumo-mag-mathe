/* MatheQuest – Welt 1: Der magische Wald (5 handgestaltete Level)
   ground: [x0, x1, Oberkante]  obstacles: feste Hindernisse (Wurzel, Fels, Stamm, Baumstumpf)
   hazards: Dornenranken (Berührung = Neustart am Kontrollpunkt)  platforms: Pilzhüte, Seerosen, Blätter
   crystals: [x, y]  secret: versteckter Glühsamen  checkpoints: x-Positionen  goal: Zielportal */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};

  function ob(type, x, w, h) { return { type: type, x: x, w: w, h: h }; }
  function th(x, w, h) { return { type: 'thorn', x: x, w: w, h: h || 28 }; }
  function pf(type, x, y, w, move) { return { type: type, x: x, y: y, w: w, move: move || null }; }

  var WORLD = {
    id: 1, name: 'Der magische Wald',
    intro: 'Lumo, ein kleiner Moosgeist, sucht die verlorenen Energiekristalle des Waldes.',
    levels: [
      {
        n: 1, name: 'Lichtung der Glühpilze', doubleJump: false,
        teach: 'Tippe kurz für einen kleinen Sprung. Halte länger gedrückt für einen hohen Sprung.',
        theme: { sky: ['#1d3f45', '#3f6b5c', '#e9c98a'], hill: '#2c5a4e', far: '#3b6b5e', light: 0.55, mist: 0.25, mood: 'dawn' },
        ground: [[0, 1400, 440], [1490, 2600, 440], [2690, 3950, 440]],
        obstacles: [ob('root', 500, 50, 30), ob('root', 860, 44, 34), ob('rock', 1150, 70, 58), ob('root', 1850, 50, 30), ob('rock', 2150, 80, 66), ob('stump', 3020, 50, 96), ob('root', 3400, 56, 30)],
        hazards: [],
        platforms: [pf('cap', 2330, 362, 96)],
        crystals: [[300, 404], [525, 360], [700, 404], [1185, 330], [1445, 370], [1650, 404], [1875, 362], [2190, 322], [2378, 330], [2645, 370], [3045, 290], [3430, 360], [3700, 404]],
        secret: [2420, 220],
        checkpoints: [1700, 2800], goal: 3880
      },
      {
        n: 2, name: 'Wurzelpfad', doubleJump: true,
        teach: 'Neu: Doppelsprung. Tippe in der Luft noch einmal.',
        theme: { sky: ['#17333a', '#2f5a52', '#c9b27a'], hill: '#24493f', far: '#335e51', light: 0.4, mist: 0.3, mood: 'roots' },
        ground: [[0, 950, 440], [950, 1550, 380], [1550, 2150, 440], [2280, 2950, 440], [2950, 3550, 330], [3780, 5200, 440]],
        obstacles: [ob('root', 600, 50, 32), ob('log', 1200, 150, 46), ob('stump', 1850, 60, 150), ob('rock', 3200, 70, 60), ob('stump', 4050, 60, 140), ob('root', 4700, 50, 30)],
        hazards: [th(2550, 80, 28)],
        platforms: [pf('cap', 2500, 330, 96), pf('cap', 4300, 330, 96)],
        crystals: [[400, 404], [625, 360], [1000, 330], [1275, 280], [1500, 340], [1880, 200], [2100, 404], [2215, 380], [2545, 290], [2800, 404], [3235, 200], [3610, 300], [4080, 220], [4350, 290], [4725, 360], [5000, 404]],
        secret: [3420, 120],
        checkpoints: [1650, 3000, 4450], goal: 5150
      },
      {
        n: 3, name: 'Bach der Seerosen', doubleJump: true,
        teach: 'Springe über den Bach. Seerosen tragen dich.',
        theme: { sky: ['#183843', '#2d6066', '#bcd6b0'], hill: '#22504c', far: '#2f6662', light: 0.5, mist: 0.45, mood: 'water', waterfall: 2600 },
        ground: [[0, 850, 440], [1050, 1750, 440], [2150, 2850, 440], [3350, 3950, 420], [4150, 5300, 440]],
        obstacles: [ob('root', 500, 50, 30), ob('rock', 1400, 70, 60), ob('log', 3600, 130, 44), ob('stump', 4600, 55, 120), ob('root', 5000, 50, 30)],
        hazards: [th(2450, 70, 28)],
        platforms: [pf('lily', 1900, 432, 100), pf('lily', 2990, 432, 90), pf('lily', 3170, 432, 90)],
        crystals: [[400, 404], [950, 320], [1430, 320], [1820, 360], [1950, 390], [2070, 360], [2485, 330], [2700, 404], [2920, 360], [3080, 360], [3220, 390], [3300, 330], [3665, 330], [4050, 320], [4628, 240], [5100, 404]],
        secret: [3080, 200],
        checkpoints: [1200, 2250, 3450, 4250], goal: 5250
      },
      {
        n: 4, name: 'Schwebende Blätter', doubleJump: true,
        teach: 'Die Blätter bewegen sich. Lande in ihrer Mitte.',
        theme: { sky: ['#1b2f45', '#3a5a6a', '#d9c3a0'], hill: '#253f4c', far: '#365468', light: 0.45, mist: 0.55, mood: 'ravine' },
        ground: [[0, 900, 440], [1500, 2200, 440], [2950, 3500, 440], [4150, 5400, 440]],
        obstacles: [ob('root', 500, 50, 30), ob('rock', 1800, 70, 60), ob('stump', 4500, 55, 130), ob('root', 5100, 50, 30)],
        hazards: [th(3150, 70, 28), th(3350, 60, 28), th(4800, 90, 28)],
        platforms: [
          pf('leaf', 1060, 420, 120, { ax: 'y', amp: 30, period: 3 }), pf('leaf', 1270, 400, 120, { ax: 'x', amp: 40, period: 2.6, phase: 1 }),
          pf('leaf', 2350, 420, 120, { ax: 'y', amp: 30, period: 3.2 }), pf('leaf', 2590, 390, 120, { ax: 'x', amp: 45, period: 2.8, phase: 2 }), pf('cap', 2790, 410, 96),
          pf('leaf', 3660, 420, 120, { ax: 'y', amp: 35, period: 3 }), pf('leaf', 3900, 390, 120, { ax: 'x', amp: 40, period: 2.6, phase: 0.5 })
        ],
        crystals: [[400, 404], [1000, 360], [1120, 340], [1240, 320], [1350, 320], [1440, 360], [1830, 320], [2290, 350], [2410, 340], [2650, 300], [2838, 360], [3185, 320], [3380, 320], [3720, 340], [3960, 300], [4530, 250], [4845, 330], [5200, 404]],
        secret: [2650, 170],
        checkpoints: [1600, 3000, 4250], goal: 5350
      },
      {
        n: 5, name: 'Herz des Waldes', doubleJump: true,
        teach: 'Alles, was du gelernt hast. Das Herz des Waldes wartet.',
        theme: { sky: ['#1a2440', '#3d4f6e', '#f0c98e'], hill: '#2a3c52', far: '#3e5270', light: 0.7, mist: 0.35, mood: 'heart' },
        ground: [[0, 800, 440], [800, 1300, 370], [1300, 1600, 440], [1800, 2400, 440], [2400, 2900, 320], [3150, 3700, 440], [4300, 4900, 400], [5100, 6300, 440]],
        obstacles: [ob('root', 500, 50, 30), ob('log', 950, 160, 44), ob('stump', 2100, 55, 150), ob('rock', 2600, 80, 62), ob('stump', 3450, 55, 120), ob('log', 4500, 140, 46), ob('root', 5400, 50, 32), ob('stump', 5800, 60, 140)],
        hazards: [th(1400, 90, 28), th(3250, 80, 28), th(5600, 90, 28)],
        platforms: [pf('cap', 1400, 330, 96), pf('leaf', 3870, 420, 120, { ax: 'y', amp: 30, period: 3 }), pf('leaf', 4080, 400, 110, { ax: 'x', amp: 40, period: 2.4, phase: 1.5 })],
        crystals: [[400, 404], [525, 360], [860, 330], [1030, 280], [1445, 290], [1700, 330], [2000, 404], [2128, 200], [2450, 280], [2640, 200], [2800, 280], [3025, 290], [3290, 320], [3480, 240], [3930, 350], [4130, 330], [4570, 300], [4800, 364], [5000, 320], [5425, 360], [5640, 320], [5830, 220], [6050, 404]],
        secret: [2700, 90],
        checkpoints: [1900, 3520, 5200], goal: 6250
      }
    ]
  };

  MQ.World1 = WORLD;
  MQ.Levels = WORLD.levels;
})(typeof window !== 'undefined' ? window : globalThis);
