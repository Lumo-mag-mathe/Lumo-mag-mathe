/* MatheQuest – Grafik des Adventure Runners (Canvas 2D, organischer Stil, Parallax) */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};
  var E = MQ.Engine, P = MQ.CONFIG.physics, VH = 540, TAU = Math.PI * 2;

  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }

  function create(canvas, opts) {
    var ctx = canvas.getContext('2d');
    var R = { canvas: canvas, ctx: ctx, w: 960, scale: 1, dpr: 1, time: 0, parts: [], flies: [], opts: opts, cam: 0, face: { happy: 0, blink: 0, land: 0 } };
    var skin = MQ.CONFIG.shop.filter(function (s) { return s.id === opts.skin; })[0] || MQ.CONFIG.shop[0];

    R.resize = function () {
      var rect = canvas.getBoundingClientRect();
      var low = opts.settings.quality === 'niedrig';
      R.dpr = low ? 1 : Math.min(2, root.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(rect.width * R.dpr));
      canvas.height = Math.max(1, Math.round(rect.height * R.dpr));
      R.scale = canvas.height / VH;
      R.w = canvas.width / R.scale;
      if (R.w < 640) { R.scale = canvas.width / 640; R.w = 640; }
      R.offY = (canvas.height / R.scale - VH) / 2;
    };

    function quality() { return opts.settings.quality === 'niedrig' ? 0 : 1; }
    function motion() { return opts.settings.reduceMotion ? 0 : 1; }

    /* ---------- Hintergrund ---------- */
    function sky(th) {
      var g = ctx.createLinearGradient(0, 0, 0, VH);
      g.addColorStop(0, th.sky[0]); g.addColorStop(0.6, th.sky[1]); g.addColorStop(1, th.sky[2]);
      ctx.fillStyle = g; ctx.fillRect(-10, -R.offY - 10, R.w + 20, VH + R.offY * 2 + 20);
      var sx = R.w * 0.72, sy = 170, rg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 320);
      rg.addColorStop(0, rgba('#fff1c9', 0.55 * th.light)); rg.addColorStop(0.4, rgba('#ffe0a0', 0.18 * th.light)); rg.addColorStop(1, 'rgba(255,230,170,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, -R.offY, R.w, VH + R.offY * 2);
      if (quality()) { // Lichtstrahlen
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (var i = 0; i < 4; i++) {
          var x0 = sx - 80 + i * 70 + Math.sin(R.time * 0.2 * motion() + i) * 12, a = 0.05 * th.light;
          ctx.fillStyle = 'rgba(255,240,200,' + a + ')';
          ctx.beginPath(); ctx.moveTo(x0, -R.offY); ctx.lineTo(x0 + 40, -R.offY); ctx.lineTo(x0 - 160 + i * 20, VH); ctx.lineTo(x0 - 260 + i * 20, VH); ctx.fill();
        }
        ctx.restore();
      }
    }
    function hills(color, par, base, amp, seed) {
      var off = R.cam * par;
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-10, VH + R.offY);
      for (var x = -10; x <= R.w + 20; x += 16) {
        var wx = x + off;
        var y = base - amp * (0.55 * Math.sin(wx / 260 + seed) + 0.3 * Math.sin(wx / 113 + seed * 2) + 0.15 * Math.sin(wx / 47 + seed));
        ctx.lineTo(x, y);
      }
      ctx.lineTo(R.w + 20, VH + R.offY); ctx.fill();
    }
    function trees(color, par, spacing, base, sizeK, seed, glow) {
      var off = R.cam * par, first = Math.floor((off - 200) / spacing), last = Math.floor((off + R.w + 200) / spacing);
      for (var i = first; i <= last; i++) {
        var hh = hash(i + seed), x = i * spacing - off + hh * spacing * 0.6, s = (0.7 + hh * 0.6) * sizeK;
        ctx.fillStyle = color;
        ctx.beginPath(); // Stamm, leicht geschwungen
        ctx.moveTo(x - 9 * s, base); ctx.quadraticCurveTo(x - 4 * s, base - 80 * s, x - 6 * s, base - 150 * s);
        ctx.lineTo(x + 6 * s, base - 150 * s); ctx.quadraticCurveTo(x + 4 * s, base - 80 * s, x + 11 * s, base); ctx.fill();
        var sway = Math.sin(R.time * 0.6 * motion() + i) * 3 * s;
        [[0, -175, 58], [-38, -150, 42], [36, -145, 46], [-10, -215, 40], [22, -195, 36]].forEach(function (c, k) {
          ctx.beginPath(); ctx.arc(x + c[0] * s + sway * (k % 2 ? 1 : -0.5), base + c[1] * s, c[2] * s * (0.85 + hash(i * 7 + k) * 0.3), 0, TAU); ctx.fill();
        });
        if (glow && quality() && hh > 0.55) { // leuchtende Pilze am Fuß
          var gx = x + 14 * s, gy = base - 6;
          var rg = ctx.createRadialGradient(gx, gy, 1, gx, gy, 22);
          rg.addColorStop(0, 'rgba(160,255,220,0.45)'); rg.addColorStop(1, 'rgba(160,255,220,0)');
          ctx.fillStyle = rg; ctx.fillRect(gx - 22, gy - 22, 44, 44);
          ctx.fillStyle = '#bff7e1'; ctx.beginPath(); ctx.ellipse(gx, gy - 4, 6, 3.5, 0, Math.PI, 0); ctx.fill();
        }
      }
    }
    function waterfall(th) {
      if (!th.waterfall) return;
      var x = th.waterfall - R.cam * 0.45;
      if (x < -200 || x > R.w + 200) return;
      ctx.fillStyle = rgba('#3a6f73', 0.9); ctx.beginPath(); ctx.ellipse(x + 50, 150, 120, 60, 0, 0, TAU); ctx.fill();
      var g = ctx.createLinearGradient(0, 120, 0, 430);
      g.addColorStop(0, 'rgba(200,240,245,0.75)'); g.addColorStop(1, 'rgba(160,220,230,0.25)');
      ctx.fillStyle = g; ctx.fillRect(x, 130, 100, 310);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      for (var i = 0; i < 9; i++) {
        var lx = x + 8 + i * 11, o = ((R.time * 160 * motion() + i * 47) % 300);
        ctx.beginPath(); ctx.moveTo(lx, 130 + o); ctx.lineTo(lx, 130 + Math.min(300, o + 40)); ctx.stroke();
      }
      var mg = ctx.createRadialGradient(x + 50, 430, 10, x + 50, 430, 120);
      mg.addColorStop(0, 'rgba(230,250,255,0.5)'); mg.addColorStop(1, 'rgba(230,250,255,0)');
      ctx.fillStyle = mg; ctx.fillRect(x - 80, 320, 260, 200);
    }

    /* ---------- Welt ---------- */
    function gaps(L, th) {
      for (var i = 0; i < L.ground.length - 1; i++) {
        var a = L.ground[i][1], b = L.ground[i + 1][0];
        if (b <= a) continue;
        var x0 = a - R.cam, x1 = b - R.cam;
        if (x1 < -20 || x0 > R.w + 20) continue;
        if (th.mood === 'ravine' || th.mood === 'heart' && i % 2) {
          var g = ctx.createLinearGradient(0, 430, 0, VH);
          g.addColorStop(0, 'rgba(40,60,80,0.0)'); g.addColorStop(1, 'rgba(10,18,30,0.9)');
          ctx.fillStyle = g; ctx.fillRect(x0 - 2, 430, x1 - x0 + 4, VH - 430 + R.offY);
          ctx.fillStyle = 'rgba(220,235,245,0.12)';
          for (var k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse((x0 + x1) / 2 + Math.sin(R.time * 0.3 * motion() + k) * 30, 500 + k * 12, (x1 - x0) * 0.6, 18, 0, 0, TAU); ctx.fill(); }
        } else {
          var wg = ctx.createLinearGradient(0, 455, 0, VH);
          wg.addColorStop(0, '#5fa6a6'); wg.addColorStop(1, '#1d4a55');
          ctx.fillStyle = wg; ctx.fillRect(x0 - 4, 458, x1 - x0 + 8, VH - 458 + R.offY);
          ctx.strokeStyle = 'rgba(230,255,250,0.45)'; ctx.lineWidth = 2;
          for (var j = 0; j < (x1 - x0) / 40; j++) {
            var wx = x0 + 15 + j * 40 + Math.sin(R.time * 1.4 * motion() + j) * 6;
            ctx.beginPath(); ctx.moveTo(wx, 466 + (j % 3) * 9); ctx.quadraticCurveTo(wx + 8, 463 + (j % 3) * 9, wx + 16, 466 + (j % 3) * 9); ctx.stroke();
          }
        }
      }
    }
    function groundSeg(g, idx) {
      var x0 = g[0] - R.cam, x1 = g[1] - R.cam, top = g[2], r = 16;
      if (x1 < -40 || x0 > R.w + 40) return;
      var sg = ctx.createLinearGradient(0, top, 0, VH);
      sg.addColorStop(0, '#4a3b2b'); sg.addColorStop(1, '#1e1914');
      ctx.fillStyle = sg; ctx.beginPath();
      ctx.moveTo(x0, VH + R.offY); ctx.lineTo(x0, top + r); ctx.quadraticCurveTo(x0, top, x0 + r, top);
      ctx.lineTo(x1 - r, top); ctx.quadraticCurveTo(x1, top, x1, top + r); ctx.lineTo(x1, VH + R.offY); ctx.fill();
      // Steinchen im Erdreich
      ctx.fillStyle = 'rgba(120,100,80,0.35)';
      for (var s = Math.max(g[0], Math.floor((R.cam - 50) / 60) * 60); s < Math.min(g[1], R.cam + R.w + 50); s += 60) {
        var h = hash(s + idx * 13);
        ctx.beginPath(); ctx.ellipse(s - R.cam + h * 40, top + 30 + h * 60, 6 + h * 6, 4 + h * 3, h, 0, TAU); ctx.fill();
      }
      // Grasrand, wellig
      var gg = ctx.createLinearGradient(0, top - 6, 0, top + 16);
      gg.addColorStop(0, '#7cc066'); gg.addColorStop(1, '#3d7a45');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(x0 + 2, top + 12);
      for (var x = x0 + 2; x <= x1 - 2; x += 12) ctx.lineTo(x, top - 2 + Math.sin((x + R.cam) / 23) * 2);
      ctx.lineTo(x1 - 2, top + 12);
      for (x = x1 - 2; x >= x0 + 2; x -= 18) ctx.lineTo(x, top + 12 + Math.sin((x + R.cam) / 17) * 3);
      ctx.fill();
      if (quality()) { // Grashalme, im Wind
        ctx.strokeStyle = '#8fd377'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
        var from = Math.max(x0 + 6, -10), to = Math.min(x1 - 6, R.w + 10);
        for (x = from - ((from + R.cam) % 9); x < to; x += 9) {
          var wh = hash(Math.round(x + R.cam)), hgt = 6 + wh * 9, sw = Math.sin(R.time * 2 * motion() + (x + R.cam) / 40) * 3;
          ctx.moveTo(x, top); ctx.quadraticCurveTo(x + sw * 0.4, top - hgt * 0.6, x + sw, top - hgt);
        }
        ctx.stroke();
      }
    }
    function decor(L) {
      // Pilze und Blüten am Wegesrand (feste Positionen je Level)
      var from = Math.floor(R.cam / 140) - 1, to = Math.floor((R.cam + R.w) / 140) + 1;
      for (var i = from; i <= to; i++) {
        var wx = i * 140 + hash(i + L.n * 31) * 80, gy = E.groundAt(L, wx);
        if (gy == null) continue;
        var blocked = L.solids.some(function (s) { return s.kind !== 'ground' && wx > s.x0 - 20 && wx < s.x1 + 20; }) || L.hazards.some(function (h) { return wx > h.x - 20 && wx < h.x + h.w + 20; });
        if (blocked) continue;
        var x = wx - R.cam, h = hash(i * 3 + L.n);
        if (h < 0.45) {
          ctx.fillStyle = '#e9dcc3'; ctx.fillRect(x - 2, gy - 10, 4, 10);
          var cg = ctx.createRadialGradient(x, gy - 12, 1, x, gy - 12, 18);
          cg.addColorStop(0, 'rgba(255,190,150,0.55)'); cg.addColorStop(1, 'rgba(255,190,150,0)');
          if (quality()) { ctx.fillStyle = cg; ctx.fillRect(x - 18, gy - 30, 36, 36); }
          ctx.fillStyle = '#e8875f'; ctx.beginPath(); ctx.ellipse(x, gy - 10, 9, 6, 0, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#fbe3c9'; ctx.beginPath(); ctx.arc(x - 3, gy - 13, 1.6, 0, TAU); ctx.arc(x + 3, gy - 12, 1.3, 0, TAU); ctx.fill();
        } else if (h < 0.75) {
          ctx.strokeStyle = '#5c9c55'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, gy); ctx.quadraticCurveTo(x + 3, gy - 10, x + 1, gy - 18); ctx.stroke();
          ctx.fillStyle = h < 0.6 ? '#f3d27a' : '#c9b6f0';
          for (var p = 0; p < 5; p++) { ctx.beginPath(); ctx.ellipse(x + 1 + Math.cos(p * 1.26) * 4, gy - 18 + Math.sin(p * 1.26) * 4, 3, 2, p * 1.26, 0, TAU); ctx.fill(); }
        }
      }
    }
    function obstacle(o) {
      var x = o.x - R.cam, y = o.top, w = o.w, h = o.h, bot = y + h;
      if (x + w < -30 || x > R.w + 30) return;
      ctx.save();
      if (o.type === 'root') {
        ctx.fillStyle = '#6b4a32'; ctx.beginPath();
        ctx.moveTo(x - 6, bot); ctx.bezierCurveTo(x + w * 0.1, y - 4, x + w * 0.6, y - 6, x + w + 6, bot);
        ctx.lineTo(x + w - 8, bot); ctx.bezierCurveTo(x + w * 0.55, y + 12, x + w * 0.25, y + 12, x + 8, bot); ctx.fill();
        ctx.strokeStyle = '#8a6544'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 4, bot - 6); ctx.bezierCurveTo(x + w * 0.3, y + 2, x + w * 0.6, y + 2, x + w - 2, bot - 8); ctx.stroke();
        ctx.fillStyle = '#7fbf6a'; ctx.beginPath(); ctx.ellipse(x + w * 0.45, y + 2, 9, 4, -0.2, 0, TAU); ctx.fill();
      } else if (o.type === 'rock') {
        var rg = ctx.createLinearGradient(x, y, x + w, bot);
        rg.addColorStop(0, '#9aa39a'); rg.addColorStop(1, '#4d5650');
        ctx.fillStyle = rg; ctx.beginPath();
        ctx.moveTo(x, bot); ctx.bezierCurveTo(x - 4, y + h * 0.3, x + w * 0.2, y - 4, x + w * 0.55, y);
        ctx.bezierCurveTo(x + w + 4, y + 2, x + w + 4, y + h * 0.6, x + w, bot); ctx.fill();
        ctx.fillStyle = '#6fae5a'; ctx.beginPath(); ctx.ellipse(x + w * 0.45, y + 4, w * 0.38, 7, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.ellipse(x + w * 0.3, y + h * 0.35, 6, 10, 0.4, 0, TAU); ctx.fill();
      } else if (o.type === 'log') {
        var lg = ctx.createLinearGradient(0, y, 0, bot);
        lg.addColorStop(0, '#8a6242'); lg.addColorStop(1, '#4b3322');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x + 10, y); ctx.lineTo(x + w - 10, y); ctx.quadraticCurveTo(x + w, y, x + w, y + h / 2); ctx.quadraticCurveTo(x + w, bot, x + w - 10, bot); ctx.lineTo(x + 10, bot); ctx.quadraticCurveTo(x, bot, x, y + h / 2); ctx.quadraticCurveTo(x, y, x + 10, y); ctx.fill();
        ctx.fillStyle = '#c9a476'; ctx.beginPath(); ctx.ellipse(x + 8, y + h / 2, 8, h / 2 - 2, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#8a6242'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x + 8, y + h / 2, 4, h / 4, 0, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#6fae5a'; ctx.beginPath(); ctx.ellipse(x + w * 0.6, y + 2, w * 0.25, 6, 0, Math.PI, 0); ctx.fill();
      } else { // Baumstumpf
        var sg = ctx.createLinearGradient(x, 0, x + w, 0);
        sg.addColorStop(0, '#5a3e2a'); sg.addColorStop(0.5, '#7d5a3d'); sg.addColorStop(1, '#4a3322');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(x - 10, bot); ctx.quadraticCurveTo(x, bot - 10, x + 2, y + 8); ctx.lineTo(x + w - 2, y + 8); ctx.quadraticCurveTo(x + w, bot - 10, x + w + 10, bot); ctx.fill();
        ctx.fillStyle = '#c9a476'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 8, w / 2, 8, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#9b7a52'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 8, w / 4, 4, 0, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#7fbf6a'; ctx.beginPath(); ctx.ellipse(x + w * 0.3, y + 4, 8, 4, 0.3, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    function thorn(hz) {
      var x = hz.x - R.cam, y = hz.top, w = hz.w, bot = hz.bottom;
      if (x + w < -30 || x > R.w + 30) return;
      ctx.fillStyle = '#4b2f4a'; ctx.beginPath(); ctx.moveTo(x - 4, bot);
      for (var i = 0; i <= 6; i++) { var px = x + i * w / 6, py = i % 2 ? y - 4 : y + 8; ctx.quadraticCurveTo(px - w / 12, py - 6, px, py); }
      ctx.lineTo(x + w + 4, bot); ctx.fill();
      ctx.strokeStyle = '#6e4767'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(x, bot - 4); ctx.bezierCurveTo(x + w * 0.3, y - 6, x + w * 0.6, y + 20, x + w, y + 2); ctx.stroke();
      ctx.fillStyle = '#efe2d0';
      for (i = 0; i < w / 10; i++) { // helle Dornen
        var tx = x + 5 + i * 10, ty = y + 6 + (i % 2) * 8;
        ctx.beginPath(); ctx.moveTo(tx - 3, ty + 3); ctx.lineTo(tx, ty - 7); ctx.lineTo(tx + 3, ty + 3); ctx.fill();
      }
    }
    function platform(p, t) {
      var pos = E.platPos(p, t), x = pos.x - R.cam, y = pos.y, w = p.w;
      if (x + w < -30 || x > R.w + 30) return;
      if (p.type === 'cap') {
        ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x + w / 2 - 7, y + 6, 14, 440 - y > 0 ? Math.min(440 - y, 120) : 20);
        var cg = ctx.createLinearGradient(0, y - 18, 0, y + 10);
        cg.addColorStop(0, '#e98e6b'); cg.addColorStop(1, '#a9503f');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(x - 4, y + 8); ctx.bezierCurveTo(x, y - 24, x + w, y - 24, x + w + 4, y + 8); ctx.quadraticCurveTo(x + w / 2, y + 14, x - 4, y + 8); ctx.fill();
        ctx.fillStyle = '#fbe9d8'; [[0.25, -6], [0.55, -10], [0.78, -3]].forEach(function (d) { ctx.beginPath(); ctx.arc(x + w * d[0], y + d[1], 4, 0, TAU); ctx.fill(); });
      } else if (p.type === 'lily') {
        ctx.fillStyle = '#4f9a5a'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 6, w / 2 + 4, 10, 0, 0.15, TAU - 0.15); ctx.lineTo(x + w / 2, y + 6); ctx.fill();
        ctx.strokeStyle = '#7cc47e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 5, w / 2, 7, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        ctx.fillStyle = '#f6c6d8'; ctx.beginPath(); ctx.ellipse(x + w * 0.3, y - 2, 6, 4, -0.5, 0, TAU); ctx.ellipse(x + w * 0.3 + 6, y - 2, 6, 4, 0.5, 0, TAU); ctx.fill();
      } else { // schwebendes Blatt
        var tilt = Math.sin(t * 1.3) * 0.04 * motion();
        ctx.save(); ctx.translate(x + w / 2, y + 4); ctx.rotate(tilt);
        var lg = ctx.createLinearGradient(0, -10, 0, 14);
        lg.addColorStop(0, '#9ed27a'); lg.addColorStop(1, '#3f8a4c');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-w / 2 - 10, 0); ctx.bezierCurveTo(-w / 4, -14, w / 4, -14, w / 2 + 12, 2); ctx.bezierCurveTo(w / 4, 16, -w / 4, 14, -w / 2 - 10, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(230,255,210,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w / 2 - 6, 0); ctx.quadraticCurveTo(0, -2, w / 2 + 8, 2); ctx.stroke();
        ctx.restore();
        if (quality()) { var gg = ctx.createRadialGradient(x + w / 2, y + 20, 2, x + w / 2, y + 20, 50); gg.addColorStop(0, 'rgba(190,255,200,0.18)'); gg.addColorStop(1, 'rgba(190,255,200,0)'); ctx.fillStyle = gg; ctx.fillRect(x - 10, y - 20, w + 20, 80); }
      }
    }
    function crystal(cx, cy, i) {
      var x = cx - R.cam, y = cy + Math.sin(R.time * 2.2 * motion() + i) * 4;
      if (x < -30 || x > R.w + 30) return;
      var g = ctx.createRadialGradient(x, y, 2, x, y, 26);
      g.addColorStop(0, 'rgba(170,255,240,0.6)'); g.addColorStop(1, 'rgba(120,230,220,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 26, y - 26, 52, 52);
      var cg = ctx.createLinearGradient(x - 8, y - 14, x + 8, y + 14);
      cg.addColorStop(0, '#e8fffb'); cg.addColorStop(0.5, '#62d6c9'); cg.addColorStop(1, '#2a8f98');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(x, y - 15); ctx.quadraticCurveTo(x + 9, y - 6, x + 8, y + 2); ctx.quadraticCurveTo(x + 4, y + 12, x, y + 14); ctx.quadraticCurveTo(x - 4, y + 12, x - 8, y + 2); ctx.quadraticCurveTo(x - 9, y - 6, x, y - 15); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(x - 3, y - 5, 2, 5, 0.3, 0, TAU); ctx.fill();
    }
    function seed(cx, cy) {
      var x = cx - R.cam, y = cy + Math.sin(R.time * 1.6 * motion()) * 5;
      if (x < -30 || x > R.w + 30) return;
      var g = ctx.createRadialGradient(x, y, 2, x, y, 34);
      g.addColorStop(0, 'rgba(255,230,150,0.75)'); g.addColorStop(1, 'rgba(255,210,120,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 34, y - 34, 68, 68);
      ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.ellipse(x, y + 2, 9, 11, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7fbf6a'; ctx.beginPath(); ctx.ellipse(x + 5, y - 10, 7, 3.5, -0.6, 0, TAU); ctx.fill();
    }
    function lantern(x, gy, active) {
      x -= R.cam;
      if (x < -40 || x > R.w + 40) return;
      ctx.strokeStyle = '#4f8a52'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, gy); ctx.quadraticCurveTo(x - 6, gy - 40, x + 4, gy - 70); ctx.stroke();
      if (active) { var g = ctx.createRadialGradient(x + 4, gy - 76, 2, x + 4, gy - 76, 46); g.addColorStop(0, 'rgba(255,220,140,0.8)'); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - 46, gy - 126, 100, 100); }
      ctx.fillStyle = active ? '#ffd98a' : '#9fb59c';
      ctx.beginPath(); ctx.moveTo(x + 4, gy - 64); ctx.bezierCurveTo(x - 12, gy - 70, x - 8, gy - 90, x + 4, gy - 92); ctx.bezierCurveTo(x + 16, gy - 90, x + 20, gy - 70, x + 4, gy - 64); ctx.fill();
    }
    function portal(L) {
      var x = L.goal - R.cam + 20, gy = E.groundAt(L, L.goal - 5) || 440, cy = gy - 70;
      if (x < -120 || x > R.w + 120) return;
      var g = ctx.createRadialGradient(x, cy, 10, x, cy, 90);
      g.addColorStop(0, 'rgba(255,245,210,0.85)'); g.addColorStop(0.5, 'rgba(170,240,220,0.35)'); g.addColorStop(1, 'rgba(170,240,220,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 90, cy - 90, 180, 180);
      ctx.strokeStyle = '#7fbf6a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(x, cy, 38, 62, 0, 0, TAU); ctx.stroke();
      for (var i = 0; i < 10; i++) {
        var a = i / 10 * TAU + R.time * 0.6 * motion();
        ctx.fillStyle = i % 2 ? '#9ed27a' : '#f3d27a';
        ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 40, cy + Math.sin(a) * 64, 7, 3.5, a, 0, TAU); ctx.fill();
      }
    }

    /* ---------- Lumo, der Moosgeist ---------- */
    function lumo(st) {
      var cx = st.x + P.playerW / 2 - R.cam, feet = st.y + P.playerH, t = R.time;
      var air = !st.onGround, dead = st.status === 'dead';
      var land = R.face.land, sy = 1, sx = 1;
      if (air) { sy = 1 + Math.max(-0.12, Math.min(0.14, -st.vy / 4000)); sx = 1 / sy; }
      if (land > 0) { sy = 1 - land * 0.25; sx = 1 + land * 0.2; }
      var run = st.onGround && st.status === 'run' ? Math.sin(t * 18) : 0, bob = Math.abs(run) * 2;
      var r = 19;
      ctx.save(); ctx.translate(cx, feet - bob);
      if (opts.companion) { // Glühwürmchen-Begleiter
        var fx = -30 + Math.cos(t * 2) * 10, fy = -58 + Math.sin(t * 3) * 8, fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 14);
        fg.addColorStop(0, 'rgba(255,250,180,0.95)'); fg.addColorStop(1, 'rgba(255,240,150,0)');
        ctx.fillStyle = fg; ctx.fillRect(fx - 14, fy - 14, 28, 28);
      }
      if (quality()) { var ag = ctx.createRadialGradient(0, -r, 4, 0, -r, 44); ag.addColorStop(0, rgba(skin.glow, 0.35)); ag.addColorStop(1, rgba(skin.glow, 0)); ctx.fillStyle = ag; ctx.fillRect(-44, -r - 44, 88, 88); }
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, bob + 1, 16, 4, 0, 0, TAU); ctx.fill();
      // Füße
      ctx.fillStyle = skin.body[1];
      ctx.beginPath(); ctx.ellipse(-7 + run * 5, -2, 7, 4.5, 0, 0, TAU); ctx.ellipse(7 - run * 5, -2, 7, 4.5, 0, 0, TAU); ctx.fill();
      ctx.scale(sx, sy);
      // Körper: runder, leicht asymmetrischer Tropfen
      var bg = ctx.createRadialGradient(-6, -r - 8, 3, 0, -r, r + 6);
      bg.addColorStop(0, skin.glow); bg.addColorStop(0.35, skin.body[0]); bg.addColorStop(1, skin.body[1]);
      ctx.fillStyle = bg; ctx.beginPath();
      ctx.moveTo(0, -2); ctx.bezierCurveTo(-r - 2, -2, -r - 3, -r - 4, -r + 2, -r - 10);
      ctx.bezierCurveTo(-r + 6, -2 * r - 2, r - 4, -2 * r - 4, r, -r - 8);
      ctx.bezierCurveTo(r + 3, -r + 2, r - 1, -2, 0, -2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.08)'; [[-9, -10, 3], [8, -14, 2.5], [-2, -6, 2]].forEach(function (m) { ctx.beginPath(); ctx.arc(m[0], m[1], m[2], 0, TAU); ctx.fill(); });
      // Blattspross
      var sw = Math.sin(t * 3) * 0.15 * motion() + (air ? -st.vy / 3000 : 0);
      ctx.save(); ctx.translate(2, -2 * r - 4); ctx.rotate(sw);
      ctx.strokeStyle = '#4f8a52'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -8); ctx.stroke();
      ctx.fillStyle = '#9ed27a'; ctx.beginPath(); ctx.ellipse(-6, -10, 7, 3.5, -0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7fbf6a'; ctx.beginPath(); ctx.ellipse(6, -12, 7, 3.5, 0.5, 0, TAU); ctx.fill();
      ctx.restore();
      // Augen
      var blink = R.face.blink > 0, ey = -r - 3;
      [[-5, 0], [7, 1]].forEach(function (e) {
        if (R.face.happy > 0 && !dead) { ctx.strokeStyle = '#1d2a2a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(e[0], ey + 2, 4.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); return; }
        if (blink) { ctx.strokeStyle = '#1d2a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e[0] - 4, ey); ctx.lineTo(e[0] + 4, ey); ctx.stroke(); return; }
        ctx.fillStyle = '#fbfff8'; ctx.beginPath(); ctx.ellipse(e[0], ey, 5.2, dead ? 6.5 : 6.2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#1d2a2a'; ctx.beginPath(); ctx.arc(e[0] + (dead ? 0 : 1.6), ey + (air ? -1 : 0.5), dead ? 2 : 3, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e[0] + 2.6, ey - 2, 1.1, 0, TAU); ctx.fill();
      });
      ctx.fillStyle = rgba('#f4a6a0', 0.45); ctx.beginPath(); ctx.ellipse(-10, -r + 4, 3.5, 2, 0, 0, TAU); ctx.ellipse(13, -r + 5, 3.5, 2, 0, 0, TAU); ctx.fill();
      if (dead) { ctx.strokeStyle = '#1d2a2a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(2, -r + 6, 2.5, 0, TAU); ctx.stroke(); }
      ctx.restore();
    }

    /* ---------- Partikel ---------- */
    function spawn(n, x, y, color, spread, up, size) {
      if (!quality() && n > 3) n = 3;
      if (!motion()) n = Math.min(n, 2);
      for (var i = 0; i < n; i++) R.parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * spread, vy: -Math.random() * up, life: 0, max: 0.5 + Math.random() * 0.5, color: color, size: size || 3 });
    }
    function particles(dt) {
      for (var i = R.parts.length - 1; i >= 0; i--) {
        var p = R.parts[i]; p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt;
        if (p.life > p.max) { R.parts.splice(i, 1); continue; }
        ctx.globalAlpha = 1 - p.life / p.max; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x - R.cam, p.y, p.size, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function fireflies(dt) {
      if (!quality()) return;
      var want = motion() ? 14 : 5;
      while (R.flies.length < want) R.flies.push({ x: Math.random() * R.w, y: 120 + Math.random() * 300, p: Math.random() * TAU, s: 0.5 + Math.random() });
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      R.flies.forEach(function (f) {
        f.p += dt * f.s * motion(); f.x += Math.cos(f.p) * 12 * dt * motion() - 8 * dt * motion(); f.y += Math.sin(f.p * 1.3) * 10 * dt * motion();
        if (f.x < -20) f.x = R.w + 20;
        var a = 0.35 + 0.35 * Math.sin(f.p * 3), g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 9);
        g.addColorStop(0, 'rgba(255,250,190,' + a + ')'); g.addColorStop(1, 'rgba(255,250,190,0)');
        ctx.fillStyle = g; ctx.fillRect(f.x - 9, f.y - 9, 18, 18);
      });
      ctx.restore();
    }

    R.fx = function (ev, st) {
      var cx = st.x + P.playerW / 2, feet = st.y + P.playerH;
      if (ev === 'land') { R.face.land = 1; spawn(6, cx, feet, 'rgba(220,210,180,0.8)', 120, 60, 2.5); }
      if (ev === 'jump' || ev === 'double') spawn(ev === 'double' ? 8 : 4, cx, feet, ev === 'double' ? 'rgba(200,255,230,0.9)' : 'rgba(220,210,180,0.7)', 100, 40, 2.5);
      if (ev === 'crystal' || ev === 'secret') { R.face.happy = 0.6; spawn(10, cx + 10, st.y + 10, ev === 'secret' ? '#ffe29a' : '#a8fff0', 220, 200, 2.5); }
      if (ev === 'checkpoint') spawn(10, cx, st.y, '#ffe29a', 160, 160, 2.5);
    };

    R.draw = function (st, dt) {
      R.time += dt;
      var L = st.level, th = L.theme;
      R.face.happy = Math.max(0, R.face.happy - dt); R.face.land = Math.max(0, R.face.land - dt * 5);
      R.face.blink = R.face.blink > 0 ? R.face.blink - dt : (Math.random() < dt * 0.35 ? 0.12 : 0);
      var target = st.x - R.w * 0.28;
      R.cam = Math.max(0, R.cam ? lerp(R.cam, target, Math.min(1, dt * 8)) : target);
      ctx.setTransform(R.scale, 0, 0, R.scale, 0, R.offY * R.scale);
      sky(th);
      hills(th.far, 0.1, 330, 60, L.n);
      if (quality()) trees(rgba(th.far, 0.9), 0.2, 150, 380, 0.75, L.n * 5, false);
      hills(th.hill, 0.3, 400, 45, L.n * 3);
      waterfall(th);
      trees(th.hill, 0.45, 210, 450, 1, L.n * 9, true);
      if (th.mist) { var mg = ctx.createLinearGradient(0, 300, 0, 470); mg.addColorStop(0, 'rgba(220,235,230,0)'); mg.addColorStop(1, 'rgba(220,235,230,' + th.mist * 0.5 + ')'); ctx.fillStyle = mg; ctx.fillRect(0, 300, R.w, 170); }
      gaps(L, th);
      L.ground.forEach(groundSeg);
      decor(L);
      L.checkpoints.forEach(function (cx, i) { lantern(cx + 40, E.groundAt(L, cx + 40) || 440, st.cp >= i); });
      portal(L);
      L.platforms.forEach(function (p) { platform(p, st.t); });
      L.obstacles.forEach(obstacle);
      L.hazards.forEach(thorn);
      L.crystals.forEach(function (c, i) { if (!st.collected[i]) crystal(c[0], c[1], i); });
      if (L.secret && !st.secret) seed(L.secret[0], L.secret[1]);
      lumo(st);
      particles(dt);
      fireflies(dt);
      var fg = ctx.createLinearGradient(0, 470, 0, VH + R.offY);
      fg.addColorStop(0, 'rgba(10,25,25,0)'); fg.addColorStop(1, 'rgba(10,25,25,0.55)');
      ctx.fillStyle = fg; ctx.fillRect(0, 470, R.w, VH - 470 + R.offY);
    };
    R.resize();
    return R;
  }

  MQ.Renderer = { create: create };
})(typeof window !== 'undefined' ? window : globalThis);
