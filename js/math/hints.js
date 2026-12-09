/* MatheQuest – fünfstufiges Lernhilfesystem mit Bildern (SVG/HTML) */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};
  var N = MQ.Num, num = N.num, esc = N.esc;

  var STAGES = [
    { id: 1, name: 'Denkimpuls' },
    { id: 2, name: 'Bild' },
    { id: 3, name: 'Schritte' },
    { id: 4, name: 'Beispiel' },
    { id: 5, name: 'Selbst probieren' }
  ];

  function niceStep(span) {
    var c = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
    for (var i = 0; i < c.length; i++) if (span / c[i] <= 12) return c[i];
    return 1000;
  }

  function numberline(v) {
    var pts = [v.start], x = v.start;
    v.jumps.forEach(function (j) { x = N.clean(x + j); pts.push(x); });
    var lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts);
    var step = niceStep(Math.max(hi - lo, 1));
    lo = Math.floor(lo / step) * step - step; hi = Math.ceil(hi / step) * step + step;
    var W = 640, H = 150, L = 30, R = W - 30, Y = 104;
    function px(val) { return L + (val - lo) / (hi - lo) * (R - L); }
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="vis" role="img" aria-label="Zahlenstrahl">';
    s += '<line x1="' + L + '" y1="' + Y + '" x2="' + R + '" y2="' + Y + '" class="axis"/>';
    for (var t = lo; t <= hi + 1e-9; t = N.clean(t + step)) {
      var tx = px(t);
      s += '<line x1="' + tx + '" y1="' + (Y - 6) + '" x2="' + tx + '" y2="' + (Y + 6) + '" class="tick"/>';
      s += '<text x="' + tx + '" y="' + (Y + 26) + '" class="tl">' + esc(num(t)) + '</text>';
    }
    for (var i = 1; i < pts.length; i++) {
      var a = px(pts[i - 1]), b = px(pts[i]), mid = (a + b) / 2, h = Math.min(60, Math.abs(b - a) * 0.6 + 16);
      s += '<path d="M' + a + ' ' + (Y - 4) + ' Q' + mid + ' ' + (Y - 4 - h * 1.6) + ' ' + b + ' ' + (Y - 4) + '" class="arc"/>';
      s += '<text x="' + mid + '" y="' + (Y - 10 - h * 0.85) + '" class="jl">' + (v.jumps[i - 1] >= 0 ? '+' : '−') + esc(num(Math.abs(v.jumps[i - 1]))) + '</text>';
      s += '<circle cx="' + b + '" cy="' + Y + '" r="5" class="' + (i === pts.length - 1 ? 'end' : 'mid') + '"/>';
    }
    s += '<circle cx="' + px(pts[0]) + '" cy="' + Y + '" r="6" class="start"/>';
    s += '</svg><p class="vcap">Start bei <b>' + esc(num(v.start)) + '</b>. Der letzte Punkt ist dein Ergebnis.</p>';
    return s;
  }

  function dots(v) {
    if (v.rows * v.cols > 160) return null;
    var r = 9, g = 24, W = v.cols * g + 20 + (v.cols > 5 ? 8 : 0), H = v.rows * g + 20 + (v.rows > 5 ? 8 : 0);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="vis dots" style="max-width:' + Math.min(520, W * 1.6) + 'px" role="img" aria-label="' + v.rows + ' Reihen mit je ' + v.cols + ' Punkten">';
    for (var y = 0; y < v.rows; y++) for (var x = 0; x < v.cols; x++) {
      var cx = 10 + g / 2 + x * g + (x >= 5 ? 8 : 0), cy = 10 + g / 2 + y * g + (y >= 5 ? 8 : 0);
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="' + ((x >= 5) !== (y >= 5) ? 'd2' : 'd1') + '"/>';
    }
    s += '</svg><p class="vcap">' + v.rows + ' Reihen, in jeder Reihe ' + v.cols + ' Punkte.' + (v.note ? ' ' + esc(v.note) : '') + '</p>';
    return s;
  }

  function area(v) {
    var tot = v.a[0] + v.a[1], W = 520, H = 120, w0 = Math.max(120, (W - 20) * v.a[0] / tot), w1 = W - 20 - w0;
    var s = '<svg viewBox="0 0 ' + W + ' ' + (H + 30) + '" class="vis" role="img" aria-label="Rechteck in zwei Teile zerlegt">';
    s += '<rect x="10" y="20" width="' + w0 + '" height="' + H + '" rx="10" class="p1"/><rect x="' + (10 + w0) + '" y="20" width="' + w1 + '" height="' + H + '" rx="10" class="p2"/>';
    s += '<text x="' + (10 + w0 / 2) + '" y="' + (20 + H / 2 + 6) + '" class="al">' + v.a[0] + ' · ' + v.b + '</text>';
    s += '<text x="' + (10 + w0 + w1 / 2) + '" y="' + (20 + H / 2 + 6) + '" class="al">' + v.a[1] + ' · ' + v.b + '</text>';
    s += '<text x="' + (10 + w0 / 2) + '" y="14" class="tl">' + v.a[0] + '</text><text x="' + (10 + w0 + w1 / 2) + '" y="14" class="tl">' + v.a[1] + '</text>';
    s += '<text x="' + (W / 2) + '" y="' + (H + 46) + '" class="tl">Höhe: ' + v.b + '</text></svg>';
    return s + '<p class="vcap">Rechne beide Teile aus. Addiere sie dann.</p>';
  }

  function fracbar(v) {
    var out = '<div class="fbars">';
    v.fracs.forEach(function (f) {
      var n = f[0], d = f[1], bars = Math.max(1, Math.ceil(n / d));
      if (d > 40) return;
      for (var b = 0; b < bars; b++) {
        out += '<div class="fbar" role="img" aria-label="' + n + ' von ' + d + ' Teilen">';
        for (var i = 0; i < d; i++) out += '<span class="' + (b * d + i < n ? 'on' : '') + '"></span>';
        out += '</div>';
      }
      out += '<div class="flab">' + N.fracHTML(n, d) + '</div>';
    });
    return out + '</div><p class="vcap">Jeder Balken ist ein Ganzes. Die gefärbten Teile zeigen den Bruch.</p>';
  }

  function pctbar(v) {
    var p = Math.min(100, v.p);
    var top = v.hideBase ? esc(num(v.known)) : '?';
    return '<div class="pbar" role="img" aria-label="Prozentstreifen ' + esc(num(v.p)) + ' Prozent"><div class="pfill" style="width:' + p + '%"></div></div>' +
      '<div class="plabels"><span>0</span><span style="left:' + p + '%">' + top + '</span><span style="left:100%">' + (v.hideBase ? '?' : esc(num(v.base))) + '</span></div>' +
      '<div class="plabels pl2"><span>0 %</span><span style="left:' + p + '%">' + esc(num(v.p)) + ' %</span><span style="left:100%">100 %</span></div>' +
      '<p class="vcap">Der ganze Streifen sind 100 %.</p>';
  }

  function placevalue(v) {
    var cols = [['T', 1000], ['H', 100], ['Z', 10], ['E', 1], ['z', 0.1], ['h', 0.01], ['t', 0.001], ['zt', 0.0001]];
    var maxInt = 1, maxDec = 0;
    v.nums.forEach(function (x) {
      var s = String(Math.abs(N.clean(x))).split('.');
      maxInt = Math.max(maxInt, s[0].length); maxDec = Math.max(maxDec, s[1] ? s[1].length : 0);
    });
    var use = cols.filter(function (c) { return c[1] >= 1 ? String(c[1]).length <= maxInt : String(c[1]).length - 2 <= Math.max(1, maxDec); });
    var h = '<table class="pv"><thead><tr>' + use.map(function (c) { return '<th' + (c[1] === 0.1 ? ' class="comma"' : '') + '>' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>';
    v.nums.forEach(function (x, i) {
      var s = String(Math.abs(N.clean(x))).split('.'), ip = s[0], dp = s[1] || '';
      var hide = i === v.nums.length - 1 && v.nums.length > 1 && v.hideLast !== false;
      h += '<tr>' + use.map(function (c) {
        var dg = '';
        if (c[1] >= 1) { var k = String(c[1]).length; dg = ip.length >= k ? ip[ip.length - k] : ''; }
        else { var j = String(c[1]).length - 3; dg = dp[j] || ''; }
        return '<td' + (c[1] === 0.1 ? ' class="comma"' : '') + '>' + (hide && dg !== '' ? '?' : dg) + '</td>';
      }).join('') + '</tr>';
    });
    return h + '</tbody></table><p class="vcap">T Tausender, H Hunderter, Z Zehner, E Einer | z Zehntel, h Hundertstel, t Tausendstel.' + (v.nums.length > 1 && v.hideLast !== false ? ' Die letzte Zeile ist gesucht.' : '') + '</p>';
  }

  function signs(v) {
    if (v.mode === 'add') return '<table class="signs"><tr><td>+ (+)</td><td>wird</td><td><b>+</b></td></tr><tr><td>− (−)</td><td>wird</td><td><b>+</b></td></tr><tr><td>+ (−)</td><td>wird</td><td><b>−</b></td></tr><tr><td>− (+)</td><td>wird</td><td><b>−</b></td></tr></table><p class="vcap">Zwei gleiche Zeichen werden Plus. Zwei verschiedene werden Minus.</p>';
    return '<table class="signs"><tr><td>plus · plus</td><td>=</td><td><b>plus</b></td></tr><tr><td>minus · minus</td><td>=</td><td><b>plus</b></td></tr><tr><td>plus · minus</td><td>=</td><td><b>minus</b></td></tr><tr><td>minus · plus</td><td>=</td><td><b>minus</b></td></tr></table><p class="vcap">Das gilt auch beim Teilen.</p>';
  }

  function order(v) {
    var tk = v.tokens, html = [], depth = 0, inPar = [];
    tk.forEach(function (t, i) { if (t.t === 'lp') depth++; inPar[i] = depth > 0; if (t.t === 'rp') depth--; });
    var punkt = {};
    tk.forEach(function (t, i) { if (t.t === 'op' && (t.v === '·' || t.v === ':') && !inPar[i]) { punkt[i - 1] = punkt[i] = punkt[i + 1] = 1; } });
    tk.forEach(function (t, i) {
      var c = inPar[i] ? 'hk' : punkt[i] ? 'hp' : '';
      html.push('<span class="' + c + '">' + N.exprHTML([t]) + '</span>');
    });
    return '<div class="ordexpr">' + html.join(' ') + '</div><p class="vcap"><span class="hk">1. Klammer</span> <span class="hp">2. Punkt (· :)</span> 3. Strich (+ −)</p>';
  }

  function visualHTML(task) {
    var v = task.visual, out = null;
    if (v) {
      if (v.kind === 'numberline') out = numberline(v);
      else if (v.kind === 'dots') out = dots(v);
      else if (v.kind === 'area') out = area(v);
      else if (v.kind === 'fracbar') out = fracbar(v);
      else if (v.kind === 'pctbar') out = pctbar(v);
      else if (v.kind === 'placevalue') out = placevalue(v);
      else if (v.kind === 'signs') out = signs(v);
      else if (v.kind === 'order') out = order(v);
    }
    return out || '<p>Hier hilft ein Zerlegen:</p><p class="step">' + N.richText(task.steps[0]) + '</p>';
  }

  function stepsHTML(steps, hideLast) {
    var list = hideLast ? steps.slice(0, -1) : steps;
    return '<ol class="steps">' + list.map(function (s) { return '<li>' + N.richText(s) + '</li>'; }).join('') + (hideLast ? '<li class="you">Den letzten Schritt rechnest du selbst.</li>' : '') + '</ol>';
  }

  /* stage(task, n, rng) -> {title, html, replace?} */
  function stage(task, n, rng) {
    if (n === 1) return { title: 'Denkimpuls', html: '<p class="impulse">' + esc(task.impulse) + '</p>' };
    if (n === 2) return { title: 'Bild', html: visualHTML(task) };
    if (n === 3) return { title: 'Schritt für Schritt', html: stepsHTML(task.steps, true) };
    if (n === 4) {
      var sim = MQ.Generator.generate(task.topic, task.level, rng, [task.key]);
      return { title: 'Beispiel: ähnliche Aufgabe', html: '<p class="simexpr">' + N.exprHTML(sim.tokens) + (sim.wordy ? '' : ' = ' + N.richText(N.answerRich(sim.answer))) + '</p>' + stepsHTML(sim.steps, false) + '<p class="vcap">Rechne deine Aufgabe genauso.</p>' };
    }
    return { title: 'Selbst probieren', replace: true, html: '<p>Hier ist eine neue, ähnliche Aufgabe. Versuche sie allein. Du bekommst die volle Belohnung.</p>' };
  }

  function solutionHTML(task) {
    return stepsHTML(task.steps, false) + '<p class="sol">Lösung: <b>' + N.richText(N.answerRich(task.answer)) + '</b></p>';
  }

  MQ.Hints = { STAGES: STAGES, stage: stage, visualHTML: visualHTML, solutionHTML: solutionHTML };
})(typeof window !== 'undefined' ? window : globalThis);
