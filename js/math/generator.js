/* MatheQuest – dynamischer Aufgabengenerator (Kopfrechnen, Jg. 8, drei Lernpfade)
   Jede Aufgabe: { topic, level, key, tokens, instruction, answer, steps[], impulse, visual, traps[] }
   steps: letzter Schritt enthält das Ergebnis (wird in Hilfestufe 3 verdeckt). */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};
  var N = MQ.Num, num = N.num, pnum = N.pnum;

  function T(v, paren) { return { t: 'num', v: N.clean(v), paren: !!paren }; }
  function O(v) { return { t: 'op', v: v }; }
  function Fr(n, d) { return { t: 'frac', n: n, d: d }; }
  function X(v) { return { t: 'txt', v: v }; }
  var EQ = O('='), PLUS = O('+'), MINUS = O('−'), TIMES = O('·'), DIV = O(':');
  var SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  function sup(n) { return String(n).split('').map(function (c) { return SUP[c]; }).join(''); }
  function numAns(v, unit) { return { type: 'num', value: N.clean(v), unit: unit || '' }; }
  function fracAns(n, d) { var f = N.frac(n, d); return { type: 'frac', n: f.n, d: f.d }; }
  function fr(n, d) { return '[[' + n + '/' + d + ']]'; }
  function trap(list, value, pattern, correct) {
    value = N.clean(value);
    if (Math.abs(value - correct) > 1e-9 && isFinite(value)) list.push({ value: value, pattern: pattern });
  }

  /* --- wiederverwendbare Rechenwege --- */
  function addSteps(a, b, u) {
    var U = 10 * u, s = [], A = a, B = b;
    var hi = B - B % U;
    if (hi > 0 && B % U > 0) { s.push(num(A) + ' + ' + num(hi) + ' = ' + num(A + hi)); A += hi; B -= hi; }
    var toNext = (U - A % U) % U;
    if (toNext > 0 && B > toNext) { s.push(num(A) + ' + ' + num(toNext) + ' = ' + num(A + toNext)); A += toNext; B -= toNext; }
    s.push(num(A) + ' + ' + num(B) + ' = ' + num(A + B));
    return s;
  }
  function subSteps(a, b, u) {
    var U = 10 * u, s = [], A = a, B = b;
    var hi = B - B % U;
    if (hi > 0 && B % U > 0) { s.push(num(A) + ' − ' + num(hi) + ' = ' + num(A - hi)); A -= hi; B -= hi; }
    var toDown = A % U;
    if (toDown > 0 && B > toDown) { s.push(num(A) + ' − ' + num(toDown) + ' = ' + num(A - toDown)); A -= toDown; B -= toDown; }
    s.push(num(A) + ' − ' + num(B) + ' = ' + num(A - B));
    return s;
  }
  function lead(steps, sentence) { if (steps.length < 2) steps.unshift(sentence); return steps; }
  function nlJumps(start, parts) { return { kind: 'numberline', start: start, jumps: parts }; }
  function jumpParts(a, b, sign, u) { // Sprünge passend zum Rechenweg
    var U = 10 * u, out = [], A = a, B = b;
    var hi = B - B % U;
    if (hi > 0 && B % U > 0) { out.push(sign * hi); A += sign * hi; B -= hi; }
    var gap = sign > 0 ? (U - A % U) % U : A % U;
    if (gap > 0 && B > gap) { out.push(sign * gap); B -= gap; }
    out.push(sign * B);
    return out;
  }
  function plusMinus(a, b, plus, u, impulse) {
    var res = plus ? a + b : a - b, traps = [];
    trap(traps, res + 10 * u, 'zehner', res); trap(traps, res - 10 * u, 'zehner', res);
    trap(traps, plus ? a - b : a + b, 'operation', res);
    return {
      tokens: [T(a), plus ? PLUS : MINUS, T(b)], answer: numAns(res),
      steps: lead(plus ? addSteps(a, b, u) : subSteps(a, b, u), impulse),
      impulse: impulse, visual: nlJumps(a, jumpParts(a, b, plus ? 1 : -1, u)), traps: traps
    };
  }
  function mulSteps(a, b) {
    if (b === 10 || a === 10) { var o = a === 10 ? b : a; return [o + ' · 10: Hänge eine Null an.', a + ' · ' + b + ' = ' + a * b]; }
    if (b >= 6) return [a + ' · 5 = ' + a * 5, a + ' · ' + (b - 5) + ' = ' + a * (b - 5), a * 5 + ' + ' + a * (b - 5) + ' = ' + a * b];
    if (b === 5) return [a + ' · 10 = ' + a * 10, 'Die Hälfte davon: ' + a * 10 + ' : 2 = ' + a * 5];
    if (b === 4) return ['Verdopple zweimal: ' + a + ' · 2 = ' + a * 2, a * 2 + ' · 2 = ' + a * 4];
    if (b === 3) return [a + ' · 2 = ' + a * 2, a * 2 + ' + ' + a + ' = ' + a * 3];
    return ['Verdopple ' + a + '.', a + ' + ' + a + ' = ' + a * 2];
  }

  /* --- Themen --- */
  var topics = [];
  function topic(id, path, name, gen, opts) { topics.push({ id: id, path: path, name: name, gen: gen, frac: !!(opts && opts.frac) }); }

  // ===== Basis =====
  topic('b_add20', 'b', 'Plus bis 20', function (L, r) {
    if (L === 1) {
      var t = r.pick([0, 10]), a1 = r.int(1, 7), b = r.int(1, 9 - a1), a = t + a1;
      var st = t ? [a1 + ' + ' + b + ' = ' + (a1 + b), t + ' + ' + (a1 + b) + ' = ' + (a + b)] : ['Zähle von ' + a + ' aus ' + b + ' weiter.', a + ' + ' + b + ' = ' + (a + b)];
      return { tokens: [T(a), PLUS, T(b)], answer: numAns(a + b), steps: st, impulse: t ? 'Rechne zuerst mit den Einern.' : 'Zähle weiter.', visual: nlJumps(a, [b]), traps: [] };
    }
    if (L === 2) {
      var x = r.int(3, 9), y = r.int(Math.max(2, 11 - x), 9);
      return plusMinus(x, y, true, 1, 'Rechne erst bis 10. Dann weiter.');
    }
    var p = r.int(3, 9), s = r.int(Math.max(11, p + 2), p + 9), m = s - p, tr = [];
    trap(tr, s + p, 'operation', m);
    return {
      tokens: [T(p), PLUS, { t: 'blank' }, EQ, T(s)], instruction: 'Welche Zahl fehlt?', answer: numAns(m),
      steps: ['Von ' + p + ' bis 10 sind es ' + (10 - p) + '.', 'Von 10 bis ' + s + ' sind es ' + (s - 10) + '.', (10 - p) + ' + ' + (s - 10) + ' = ' + m],
      impulse: 'Wie viel fehlt bis 10? Wie viel dann noch?', visual: nlJumps(p, [10 - p, s - 10]), traps: tr
    };
  });

  topic('b_pm100', 'b', 'Plus/Minus bis 100', function (L, r) {
    var plus = r.chance(0.5), a, b;
    if (L === 1) {
      if (plus) { a = r.int(1, 8) * 10; b = r.int(1, 10 - a / 10) * 10; } else { a = r.int(2, 10) * 10; b = r.int(1, a / 10 - 1) * 10; }
      var res = plus ? a + b : a - b;
      return {
        tokens: [T(a), plus ? PLUS : MINUS, T(b)], answer: numAns(res),
        steps: ['Rechne mit Zehnern: ' + a / 10 + ' Z ' + (plus ? '+' : '−') + ' ' + b / 10 + ' Z = ' + res / 10 + ' Z', (plus ? a + ' + ' : a + ' − ') + b + ' = ' + res],
        impulse: 'Rechne mit Zehnern wie mit Einern.', visual: nlJumps(a, [plus ? b : -b]), traps: []
      };
    }
    if (L === 2) {
      var o = r.int(2, 9);
      if (plus) { a = r.int(1, 8) * 10 + o; b = r.int(Math.max(2, 10 - o), 9); }
      else { o = r.int(1, 8); a = r.int(2, 9) * 10 + o; b = r.int(o + 1, 9); }
      return plusMinus(a, b, plus, 1, plus ? 'Rechne erst bis zum nächsten Zehner.' : 'Rechne erst zurück bis zum Zehner.');
    }
    if (plus) { a = r.int(11, 79); b = r.int(11, 99 - a); } else { a = r.int(31, 99); b = r.int(11, a - 1); }
    return plusMinus(a, b, plus, 1, 'Rechne erst mit den Zehnern, dann mit den Einern.');
  });

  topic('b_pm1000', 'b', 'Plus/Minus bis 1000', function (L, r) {
    var plus = r.chance(0.5), a, b;
    if (L === 1) {
      if (plus) { a = r.int(1, 8) * 100; b = r.int(1, 10 - a / 100) * 100; } else { a = r.int(2, 10) * 100; b = r.int(1, a / 100 - 1) * 100; }
      var res = plus ? a + b : a - b;
      return {
        tokens: [T(a), plus ? PLUS : MINUS, T(b)], answer: numAns(res),
        steps: ['Rechne mit Hundertern: ' + a / 100 + ' H ' + (plus ? '+' : '−') + ' ' + b / 100 + ' H = ' + res / 100 + ' H', a + (plus ? ' + ' : ' − ') + b + ' = ' + res],
        impulse: 'Rechne mit Hundertern wie mit Einern.', visual: nlJumps(a, [plus ? b : -b]), traps: []
      };
    }
    if (L === 2) {
      var z = r.int(1, 9), h = r.int(1, 8);
      if (plus) { a = h * 100 + z * 10; b = r.int(Math.max(1, 10 - z), 9) * 10; if (a + b > 990) a -= 100; }
      else { z = r.int(1, 8); a = r.int(2, 9) * 100 + z * 10; b = r.int(z + 1, 9) * 10; }
      return plusMinus(a, b, plus, 10, plus ? 'Rechne erst bis zum nächsten Hunderter.' : 'Rechne erst zurück bis zum Hunderter.');
    }
    if (plus) { a = r.int(100, 880); b = r.int(11, Math.min(99, 999 - a)); } else { a = r.int(150, 999); b = r.int(11, 99); }
    return plusMinus(a, b, plus, 1, 'Rechne erst mit den Zehnern, dann mit den Einern.');
  });

  topic('b_mul', 'b', 'Einmaleins', function (L, r) {
    var a, b, tr = [];
    if (L === 3) {
      a = r.int(2, 9); b = r.int(2, 9);
      var big = r.chance(0.5);
      var res = a * b * 10;
      trap(tr, a * b, 'stellenwert', res); trap(tr, a * b * 100, 'stellenwert', res);
      return {
        tokens: big ? [T(a * 10), TIMES, T(b)] : [T(a), TIMES, T(b * 10)], answer: numAns(res),
        steps: ['Rechne ohne Null: ' + a + ' · ' + b + ' = ' + a * b, a * b + ' Zehner = ' + res],
        impulse: 'Rechne zuerst ohne die Null.', visual: { kind: 'dots', rows: a, cols: b, note: 'Jeder Punkt steht für 10.' }, traps: tr
      };
    }
    if (L === 1) { a = r.int(2, 10); b = r.pick([2, 5, 10]); } else { a = r.int(3, 9); b = r.int(3, 9); }
    if (r.chance(0.5)) { var t = a; a = b; b = t; }
    var steps = mulSteps(a, b), prod = a * b;
    trap(tr, a * (b - 1), 'einmaleins', prod); trap(tr, a * (b + 1), 'einmaleins', prod); trap(tr, a + b, 'operation', prod);
    return { tokens: [T(a), TIMES, T(b)], answer: numAns(prod), steps: steps, impulse: b >= 6 ? 'Nutze ' + a + ' · 5 als Hilfe.' : 'Nutze eine leichte Aufgabe als Hilfe.', visual: { kind: 'dots', rows: a, cols: b }, traps: tr };
  });

  topic('b_div', 'b', 'Division', function (L, r) {
    var d, q, p, tr = [];
    if (L === 3) {
      d = r.int(2, 9); q = r.int(2, 9); p = d * q * 10;
      trap(tr, q, 'stellenwert', q * 10); trap(tr, q * 100, 'stellenwert', q * 10);
      return {
        tokens: [T(p), DIV, T(d)], answer: numAns(q * 10),
        steps: [p + ' sind ' + d * q + ' Zehner.', d * q + ' : ' + d + ' = ' + q, 'Also ' + p + ' : ' + d + ' = ' + q * 10],
        impulse: 'Rechne mit Zehnern.', visual: { kind: 'dots', rows: d, cols: q, note: 'Jeder Punkt steht für 10.' }, traps: tr
      };
    }
    d = L === 1 ? r.pick([2, 5, 10]) : r.int(3, 9); q = r.int(2, 10); p = d * q;
    trap(tr, q + 1, 'einmaleins', q); trap(tr, q - 1, 'einmaleins', q); trap(tr, p - d, 'operation', q);
    return {
      tokens: [T(p), DIV, T(d)], answer: numAns(q),
      steps: ['Welche Zahl mal ' + d + ' ergibt ' + p + '?', q + ' · ' + d + ' = ' + p, 'Also ' + p + ' : ' + d + ' = ' + q],
      impulse: 'Denke an die passende Malaufgabe.', visual: { kind: 'dots', rows: d, cols: q, note: p + ' Punkte in ' + d + ' Reihen.' }, traps: tr
    };
  });

  // ===== Grundkurs =====
  topic('g_basic', 'g', 'Grundrechenarten', function (L, r) {
    var a, b, tr = [];
    if (L === 1) {
      var plus = r.chance(0.5);
      if (plus) { a = r.int(25, 79); b = r.int(12, 99 - a); } else { a = r.int(41, 99); b = r.int(12, a - 5); }
      return plusMinus(a, b, plus, 1, 'Rechne erst mit den Zehnern, dann mit den Einern.');
    }
    var mul = r.chance(0.5);
    if (mul) {
      a = L === 2 ? r.int(12, 29) : r.int(31, 99); b = r.int(3, 9);
      if (a % 10 === 0) a += 1;
      var t = a - a % 10, o = a % 10, res = a * b;
      trap(tr, t * b + o, 'teilprodukt', res); trap(tr, t * b, 'teilprodukt', res);
      return {
        tokens: [T(a), TIMES, T(b)], answer: numAns(res),
        steps: [t + ' · ' + b + ' = ' + t * b, o + ' · ' + b + ' = ' + o * b, t * b + ' + ' + o * b + ' = ' + res],
        impulse: 'Zerlege ' + a + ' in ' + t + ' und ' + o + '.', visual: { kind: 'area', a: [t, o], b: b }, traps: tr
      };
    }
    var d = r.int(3, 9), q = L === 2 ? r.int(11, 19) : r.int(21, 99);
    if (q % 10 === 0) q += 1;
    if (L === 3 && q * d > 999) q = Math.floor(999 / d);
    if (q % 10 === 0) q -= 1;
    var p = q * d, qt = q - q % 10, qo = q % 10;
    trap(tr, q + 10, 'stellenwert', q); trap(tr, q - 10, 'stellenwert', q);
    return {
      tokens: [T(p), DIV, T(d)], answer: numAns(q),
      steps: ['Zerlege: ' + p + ' = ' + qt * d + ' + ' + qo * d, qt * d + ' : ' + d + ' = ' + qt + ' und ' + qo * d + ' : ' + d + ' = ' + qo, qt + ' + ' + qo + ' = ' + q],
      impulse: 'Zerlege ' + p + ' in zwei Zahlen, die du leicht durch ' + d + ' teilen kannst.', visual: null, traps: tr
    };
  });

  topic('g_neg', 'g', 'Negative Zahlen', function (L, r) {
    var a, b, res, tok, steps, tr = [];
    if (L === 1) {
      if (r.chance(0.5)) { a = r.int(2, 15); b = r.int(2, 20); if (b === a) b++; res = -a + b; tok = [T(-a), PLUS, T(b)]; steps = ['Starte bei ' + num(-a) + '.', 'Gehe ' + b + ' Schritte nach rechts.', num(-a) + ' + ' + b + ' = ' + num(res)]; }
      else { a = r.int(1, 12); b = r.int(a + 1, 20); res = a - b; tok = [T(a), MINUS, T(b)]; steps = ['Starte bei ' + a + '. Gehe ' + b + ' Schritte nach links.', 'Bis 0 sind es ' + a + ' Schritte, dann noch ' + (b - a) + '.', a + ' − ' + b + ' = ' + num(res)]; }
      trap(tr, -res, 'vorzeichen', res);
      return { tokens: tok, answer: numAns(res), steps: steps, impulse: 'Stell dir den Zahlenstrahl vor.', visual: nlJumps(tok[0].v, [res - tok[0].v]), traps: tr };
    }
    if (L === 2) {
      a = r.int(1, 30); b = r.int(1, 30);
      var form = r.int(0, 3);
      if (form === 0) { res = a + b; tok = [T(a), MINUS, T(-b, true)]; steps = ['Minus und Minus wird Plus.', a + ' − (' + num(-b) + ') = ' + a + ' + ' + b, a + ' + ' + b + ' = ' + res]; }
      else if (form === 1) { res = -a - b; tok = [T(-a), MINUS, T(b)]; steps = ['Starte bei ' + num(-a) + '. Gehe ' + b + ' nach links.', 'Du bist noch weiter im Minus.', num(-a) + ' − ' + b + ' = ' + num(res)]; }
      else if (form === 2) { res = -a - b; tok = [T(-a), PLUS, T(-b, true)]; steps = ['Plus und Minus wird Minus.', num(-a) + ' + (' + num(-b) + ') = ' + num(-a) + ' − ' + b, num(-a) + ' − ' + b + ' = ' + num(res)]; }
      else { res = -a + b; tok = [T(-a), MINUS, T(-b, true)]; steps = ['Minus und Minus wird Plus.', num(-a) + ' − (' + num(-b) + ') = ' + num(-a) + ' + ' + b, num(-a) + ' + ' + b + ' = ' + num(res)]; }
      trap(tr, -res, 'vorzeichen', res);
      if (form === 0 || form === 3) trap(tr, tok[0].v - b, 'vorzeichen', res);
      return { tokens: tok, answer: numAns(res), steps: steps, impulse: 'Achte auf die Rechenzeichen und Vorzeichen.', visual: { kind: 'signs', mode: 'add' }, traps: tr };
    }
    a = r.int(2, 12); b = r.int(2, 12);
    var sa = r.chance(0.5) ? -1 : 1, sb = sa > 0 ? -1 : (r.chance(0.5) ? -1 : 1);
    var div = r.chance(0.5);
    if (div) { var p = a * b; res = sa * sb * a; tok = [T(sa * p), DIV, T(sb * b, true)]; steps = ['Vorzeichen: ' + (sa * sb > 0 ? 'gleiche Vorzeichen ergeben Plus.' : 'verschiedene Vorzeichen ergeben Minus.'), p + ' : ' + b + ' = ' + a, num(sa * p) + ' : ' + pnum(sb * b) + ' = ' + num(res)]; }
    else { res = sa * a * sb * b; tok = [T(sa * a), TIMES, T(sb * b, true)]; steps = ['Vorzeichen: ' + (sa * sb > 0 ? 'gleiche Vorzeichen ergeben Plus.' : 'verschiedene Vorzeichen ergeben Minus.'), a + ' · ' + b + ' = ' + a * b, num(sa * a) + ' · ' + pnum(sb * b) + ' = ' + num(res)]; }
    trap(tr, -res, 'vorzeichen', res);
    return { tokens: tok, answer: numAns(res), steps: steps, impulse: 'Rechne erst ohne Vorzeichen. Entscheide dann: Plus oder Minus?', visual: { kind: 'signs', mode: 'mul' }, traps: tr };
  });

  topic('g_dec', 'g', 'Dezimalzahlen', function (L, r) {
    var A, B, tr = [], res;
    if (L === 1) {
      var plus = r.chance(0.5);
      A = r.int(11, 89); B = r.int(11, 89);
      if (A % 10 === 0) A += 3; if (B % 10 === 0) B += 7;
      if (!plus && B >= A) { var t = A; A = B; B = t; if (A === B) A += 1; if (A % 10 === 0) A += 1; }
      res = (plus ? A + B : A - B) / 10;
      if (plus) trap(tr, Math.floor(A / 10) + Math.floor(B / 10) + ((A % 10) + (B % 10)) / 100, 'dezimal', res);
      trap(tr, res * 10, 'stellenwert', res);
      return {
        tokens: [T(A / 10), plus ? PLUS : MINUS, T(B / 10)], answer: numAns(res),
        steps: ['Rechne in Zehnteln: ' + A + (plus ? ' + ' : ' − ') + B + ' = ' + (plus ? A + B : A - B), (plus ? A + B : A - B) + ' Zehntel = ' + num(res)],
        impulse: 'Rechne in Zehnteln, also ohne Komma. Setze das Komma am Ende.', visual: { kind: 'placevalue', nums: [A / 10, B / 10], hideLast: false }, traps: tr
      };
    }
    if (L === 2) {
      var k = r.pick([1, 2]), mul = r.chance(0.5), f = Math.pow(10, k);
      var x = r.int(11, 999) / Math.pow(10, mul ? r.int(1, 2) : r.int(0, 1));
      if (x % 10 === 0) x += 1;
      res = mul ? x * f : x / f;
      trap(tr, mul ? x / f : x * f, 'stellenwert', res); trap(tr, mul ? x * 10 * f : x / f / 10, 'stellenwert', res);
      return {
        tokens: [T(x), mul ? TIMES : DIV, T(f)], answer: numAns(res),
        steps: ['Bei ' + (mul ? '· ' : ': ') + f + ' rückt jede Ziffer ' + (k === 1 ? 'eine Stelle' : 'zwei Stellen') + ' nach ' + (mul ? 'links' : 'rechts') + '.', num(x) + (mul ? ' · ' : ' : ') + f + ' = ' + num(res)],
        impulse: mul ? 'Mal 10 macht die Zahl größer.' : 'Geteilt durch 10 macht die Zahl kleiner.', visual: { kind: 'placevalue', nums: [x, res] }, traps: tr
      };
    }
    if (r.chance(0.6)) {
      var D = r.chance(0.5) ? r.int(2, 9) : r.int(11, 19), kk = r.int(2, 9);
      res = D * kk / 10;
      trap(tr, D * kk, 'stellenwert', res); trap(tr, D * kk / 100, 'stellenwert', res);
      return {
        tokens: [T(D / 10), TIMES, T(kk)], answer: numAns(res),
        steps: ['Rechne ohne Komma: ' + D + ' · ' + kk + ' = ' + D * kk, 'Ein Faktor hat 1 Stelle nach dem Komma. Das Ergebnis auch: ' + num(res)],
        impulse: 'Rechne zuerst ohne Komma.', visual: { kind: 'placevalue', nums: [D / 10, res] }, traps: tr
      };
    }
    var p = r.int(2, 9), q = r.int(2, 9);
    res = p * q / 100;
    trap(tr, p * q / 10, 'stellenwert', res);
    return {
      tokens: [T(p / 10), TIMES, T(q / 10)], answer: numAns(res),
      steps: ['Rechne ohne Komma: ' + p + ' · ' + q + ' = ' + p * q, 'Beide Faktoren zusammen haben 2 Stellen nach dem Komma.', 'Also: ' + num(res)],
      impulse: 'Zähle die Stellen nach dem Komma in beiden Faktoren.', visual: { kind: 'placevalue', nums: [p / 10, q / 10, res] }, traps: tr
    };
  });

  topic('g_frac', 'g', 'Brüche', function (L, r) {
    var d, a, c, tr = [], f, steps;
    if (L <= 2) {
      d = r.int(3, 12);
      if (L === 1) { a = r.int(1, d - 2); c = r.int(1, d - 1 - a); }
      else { a = r.int(2, d - 1); c = r.int(1, a - 1); }
      var n = L === 1 ? a + c : a - c;
      f = N.frac(n, d);
      steps = ['Die Nenner sind gleich. Rechne nur mit den Zählern.', fr(a, d) + (L === 1 ? ' + ' : ' − ') + fr(c, d) + ' = ' + fr(n, d)];
      if (f.d !== d) steps.push('Gekürzt: ' + fr(n, d) + ' = ' + (f.d === 1 ? f.n : fr(f.n, f.d)));
      if (L === 1) trap(tr, n / (2 * d), 'bruch', n / d);
      return { tokens: [Fr(a, d), L === 1 ? PLUS : MINUS, Fr(c, d)], answer: fracAns(n, d), steps: steps, impulse: 'Gleicher Nenner: Der Nenner bleibt gleich.', visual: { kind: 'fracbar', fracs: [[a, d], [c, d]] }, traps: tr };
    }
    d = r.int(2, 6); var k = r.int(2, 3), D = d * k;
    a = r.int(1, d - 1); c = r.int(1, D - 1);
    while (N.gcd(a, d) !== 1) a = r.int(1, d - 1);
    while (N.gcd(c, D) !== 1) c = r.int(1, D - 1);
    var plus = r.chance(0.5) || a * k <= c;
    var nn = plus ? a * k + c : a * k - c;
    if (nn === 0) { plus = true; nn = a * k + c; }
    f = N.frac(nn, D);
    steps = ['Erweitere ' + fr(a, d) + ' mit ' + k + ': ' + fr(a, d) + ' = ' + fr(a * k, D), fr(a * k, D) + (plus ? ' + ' : ' − ') + fr(c, D) + ' = ' + fr(nn, D)];
    if (f.d !== D) steps.push('Gekürzt: ' + (f.d === 1 ? f.n : fr(f.n, f.d)));
    trap(tr, (plus ? a + c : a - c) / (d + D), 'bruch', nn / D);
    return { tokens: [Fr(a, d), plus ? PLUS : MINUS, Fr(c, D)], answer: fracAns(nn, D), steps: steps, impulse: 'Mache die Nenner gleich. ' + D + ' ist ein gemeinsamer Nenner.', visual: { kind: 'fracbar', fracs: [[a * k, D], [c, D]] }, traps: tr };
  }, { frac: true });

  function pctSteps(p, base) {
    var res = p * base / 100, s;
    if (p === 50) s = ['50 % ist die Hälfte.', num(base) + ' : 2 = ' + num(res)];
    else if (p === 25) s = ['25 % ist ein Viertel.', num(base) + ' : 4 = ' + num(res)];
    else if (p === 10) s = ['10 % ist ein Zehntel.', num(base) + ' : 10 = ' + num(res)];
    else if (p === 1) s = ['1 % ist ein Hundertstel.', num(base) + ' : 100 = ' + num(res)];
    else if (p === 20) s = ['10 % von ' + num(base) + ' = ' + num(base / 10), '20 % = 2 · ' + num(base / 10) + ' = ' + num(res)];
    else if (p === 5) s = ['10 % von ' + num(base) + ' = ' + num(base / 10), '5 % ist die Hälfte davon: ' + num(res)];
    else if (p === 75) s = ['50 % = ' + num(base / 2) + ' und 25 % = ' + num(base / 4), '75 % = ' + num(base / 2) + ' + ' + num(base / 4) + ' = ' + num(res)];
    else if (p === 15) s = ['10 % = ' + num(base / 10) + ' und 5 % = ' + num(base / 20), '15 % = ' + num(base / 10) + ' + ' + num(base / 20) + ' = ' + num(res)];
    else if (p === 12.5) s = ['12,5 % ist ein Achtel.', num(base) + ' : 8 = ' + num(res)];
    else if (p % 10 === 0) s = ['10 % von ' + num(base) + ' = ' + num(base / 10), num(p) + ' % = ' + p / 10 + ' · ' + num(base / 10) + ' = ' + num(res)];
    else s = ['1 % von ' + num(base) + ' = ' + num(base / 100), num(p) + ' % = ' + num(p) + ' · ' + num(base / 100) + ' = ' + num(res)];
    return s;
  }
  function pctTask(p, base) {
    var res = N.clean(p * base / 100), tr = [];
    trap(tr, base - res, 'rest', res); trap(tr, p, 'prozentsatz', res);
    return { tokens: [{ t: 'num', v: p, unit: '%' }, X('von'), T(base)], answer: numAns(res), steps: pctSteps(p, base), impulse: p === 50 || p === 25 || p === 10 || p === 12.5 ? 'Denke an einen Bruchteil: Hälfte, Viertel, Zehntel …' : 'Berechne zuerst 10 % oder 1 %.', visual: { kind: 'pctbar', p: p, base: base }, traps: tr };
  }
  topic('g_pct', 'g', 'Prozentrechnung', function (L, r) {
    var p = r.pick(L === 1 ? [50, 10, 25] : L === 2 ? [20, 5, 75, 1] : [15, 30, 12.5, 40, 60]), base;
    if (p === 50) base = 2 * r.int(5, 60);
    else if (p === 10 || p === 20 || p === 30 || p === 40 || p === 60) base = 10 * r.int(2, 30);
    else if (p === 25 || p === 75) base = 4 * r.int(3, 30);
    else if (p === 5 || p === 15) base = 20 * r.int(1, 20);
    else if (p === 1) base = 100 * r.int(1, 30);
    else base = 8 * r.int(2, 25);
    return pctTask(p, base);
  });

  // ===== Erweiterungskurs =====
  topic('e_rat', 'e', 'Rationale Zahlen', function (L, r) {
    var tr = [], a, b, res, tok, steps;
    if (L === 1) {
      a = r.int(-50, 50); b = r.int(-50, 50);
      if (a === 0) a = -15; if (b === 0) b = 25;
      if (a % 10 === 0) a += a > 0 ? -5 : 5;
      var plus = r.chance(0.5);
      res = (plus ? a + b : a - b) / 10;
      tok = [T(a / 10), plus ? PLUS : MINUS, T(b / 10, true)];
      var eff = plus ? b : -b;
      steps = [plus ? (b < 0 ? 'Plus und Minus wird Minus.' : 'Addiere.') : (b < 0 ? 'Minus und Minus wird Plus.' : 'Subtrahiere.'),
        num(a / 10) + (eff >= 0 ? ' + ' + num(eff / 10) : ' − ' + num(-eff / 10)) + ' = ' + num(res)];
      trap(tr, -res, 'vorzeichen', res); trap(tr, (plus ? a - b : a + b) / 10, 'vorzeichen', res);
      return { tokens: tok, answer: numAns(res), steps: steps, impulse: 'Achte auf die Vorzeichen. Rechne in Zehnteln.', visual: nlJumps(a / 10, [eff / 10]), traps: tr };
    }
    var sa = r.chance(0.5) ? -1 : 1, sb = sa > 0 ? -1 : (r.chance(0.5) ? -1 : 1), div = r.chance(0.5);
    var sg = 'Vorzeichen: ' + (sa * sb > 0 ? 'gleiche Vorzeichen ergeben Plus.' : 'verschiedene Vorzeichen ergeben Minus.');
    if (L === 2) {
      a = r.int(2, 15); b = r.int(2, 12);
      if (div) { res = sa * sb * a; tok = [T(sa * a * b), DIV, T(sb * b, true)]; steps = [sg, a * b + ' : ' + b + ' = ' + a, num(sa * a * b) + ' : ' + pnum(sb * b) + ' = ' + num(res)]; }
      else { res = sa * sb * a * b; tok = [T(sa * a), TIMES, T(sb * b, true)]; steps = [sg, a + ' · ' + b + ' = ' + a * b, num(sa * a) + ' · ' + pnum(sb * b) + ' = ' + num(res)]; }
      trap(tr, -res, 'vorzeichen', res);
      return { tokens: tok, answer: numAns(res), steps: steps, impulse: 'Rechne ohne Vorzeichen. Bestimme dann das Vorzeichen.', visual: { kind: 'signs', mode: 'mul' }, traps: tr };
    }
    var D = r.int(2, 49); if (D % 10 === 0) D += 1; var k = r.int(2, 9);
    if (div) { res = sa * sb * D / 10; tok = [T(sa * D * k / 10), DIV, T(sb * k, true)]; steps = [sg, 'Rechne in Zehnteln: ' + D * k + ' : ' + k + ' = ' + D, num(sa * D * k / 10) + ' : ' + pnum(sb * k) + ' = ' + num(res)]; }
    else { res = sa * sb * D * k / 10; tok = [T(sa * D / 10), TIMES, T(sb * k, true)]; steps = [sg, 'Ohne Komma: ' + D + ' · ' + k + ' = ' + D * k, num(sa * D / 10) + ' · ' + pnum(sb * k) + ' = ' + num(res)]; }
    trap(tr, -res, 'vorzeichen', res); trap(tr, res * 10, 'stellenwert', res); trap(tr, res / 10, 'stellenwert', res);
    return { tokens: tok, answer: numAns(res), steps: steps, impulse: 'Rechne ohne Komma und ohne Vorzeichen. Setze beides am Ende.', visual: { kind: 'signs', mode: 'mul' }, traps: tr };
  });

  topic('e_frac', 'e', 'Brüche', function (L, r) {
    var b = r.int(2, 9), d = r.int(2, 9), tr = [], steps, f;
    while (d === b) d = r.int(2, 9);
    var a = r.int(1, b - 1), c = r.int(1, d - 1);
    while (N.gcd(a, b) !== 1) a = r.int(1, b - 1);
    while (N.gcd(c, d) !== 1) c = r.int(1, d - 1);
    if (L <= 2) {
      var plus = L === 1;
      if (!plus && a * d === c * b) { a = b - 1; c = 1; if (a * d === c * b) a = 1, c = d - 1; }
      if (!plus && a * d < c * b) { var t1 = a, t2 = b; a = c; b = d; c = t1; d = t2; }
      var Lc = N.lcm(b, d), x = a * Lc / b, y = c * Lc / d, n = plus ? x + y : x - y;
      f = N.frac(n, Lc);
      steps = ['Hauptnenner: ' + Lc, fr(a, b) + ' = ' + fr(x, Lc) + ' und ' + fr(c, d) + ' = ' + fr(y, Lc), fr(x, Lc) + (plus ? ' + ' : ' − ') + fr(y, Lc) + ' = ' + fr(n, Lc)];
      if (f.d !== Lc) steps.push('Gekürzt: ' + (f.d === 1 ? f.n : fr(f.n, f.d)));
      trap(tr, (plus ? a + c : a - c) / (plus ? b + d : Math.abs(b - d) || 1), 'bruch', n / Lc);
      return { tokens: [Fr(a, b), plus ? PLUS : MINUS, Fr(c, d)], answer: fracAns(n, Lc), steps: steps, impulse: 'Suche einen gemeinsamen Nenner.', visual: { kind: 'fracbar', fracs: [[x, Lc], [y, Lc]] }, traps: tr };
    }
    if (r.chance(0.5)) {
      f = N.frac(a * c, b * d);
      steps = ['Zähler mal Zähler, Nenner mal Nenner.', fr(a, b) + ' · ' + fr(c, d) + ' = ' + fr(a * c, b * d)];
      if (f.d !== b * d) steps.push('Gekürzt: ' + (f.d === 1 ? f.n : fr(f.n, f.d)));
      return { tokens: [Fr(a, b), TIMES, Fr(c, d)], answer: fracAns(a * c, b * d), steps: steps, impulse: 'Multipliziere oben mit oben und unten mit unten.', visual: { kind: 'fracbar', fracs: [[a, b], [c, d]] }, traps: tr };
    }
    f = N.frac(a * d, b * c);
    steps = ['Teilen heißt: mit dem Kehrwert malnehmen.', fr(a, b) + ' : ' + fr(c, d) + ' = ' + fr(a, b) + ' · ' + fr(d, c), '= ' + fr(a * d, b * c) + (f.d !== b * c ? ' = ' + (f.d === 1 ? f.n : fr(f.n, f.d)) : '')];
    trap(tr, (a * c) / (b * d), 'kehrwert', (a * d) / (b * c));
    return { tokens: [Fr(a, b), DIV, Fr(c, d)], answer: fracAns(a * d, b * c), steps: steps, impulse: 'Kehrwert: Zähler und Nenner tauschen.', visual: { kind: 'fracbar', fracs: [[a, b], [c, d]] }, traps: tr };
  }, { frac: true });

  topic('e_pct', 'e', 'Prozentrechnung', function (L, r) {
    var tr = [], res;
    if (L === 1) {
      var p = r.pick([15, 35, 45, 12, 8, 4, 30, 70]), base;
      base = (p % 5 === 0) ? 20 * r.int(2, 25) : 25 * r.int(2, 20);
      return pctTask(p, base);
    }
    if (L === 2) {
      if (r.chance(0.5)) {
        var pp = r.pick([5, 10, 20, 25, 50]), G = r.int(2, 40) * (100 / N.gcd(pp, 100)), W = pp * G / 100;
        trap(tr, W * pp / 100, 'grundwert', G); trap(tr, W + pp, 'operation', G);
        return {
          tokens: [X(num(pp) + ' % sind ' + num(W) + '.'), X('Wie viel sind 100 %?')], wordy: true, answer: numAns(G),
          steps: ['100 % sind ' + 100 / pp + '-mal so viel wie ' + pp + ' %.', num(W) + ' · ' + 100 / pp + ' = ' + num(G)],
          impulse: 'Wie oft passt ' + pp + ' % in 100 %?', visual: { kind: 'pctbar', p: pp, base: G, hideBase: true, known: W }, traps: tr
        };
      }
      var q, Gb, Wv, tries = 0;
      do { q = r.pick([5, 10, 20, 25, 40, 50, 60, 75]); Gb = r.pick([20, 40, 60, 80, 120, 200]); Wv = q * Gb / 100; tries++; } while (Wv % 1 !== 0 && tries < 50);
      if (Wv % 1 !== 0) { q = 50; Gb = 40; Wv = 20; }
      trap(tr, Wv, 'prozentsatz', q);
      var fq = N.frac(Wv, Gb);
      return {
        tokens: [X('Wie viel Prozent sind ' + num(Wv) + ' von ' + num(Gb) + '?')], wordy: true, answer: numAns(q, '%'),
        steps: ['Anteil: ' + fr(Wv, Gb) + (fq.d !== Gb ? ' = ' + fr(fq.n, fq.d) : ''), 'Erweitere auf Hundertstel: ' + fr(q, 100), 'Also ' + num(q) + ' %'],
        impulse: 'Schreibe den Anteil als Bruch. Erweitere auf Hundertstel.', visual: { kind: 'pctbar', p: q, base: Gb }, traps: tr
      };
    }
    if (r.chance(0.5)) {
      var price = 10 * r.int(3, 30), rp = r.pick([10, 20, 25, 30, 50]), disc = price * rp / 100;
      res = price - disc;
      trap(tr, disc, 'rest', res);
      return {
        tokens: [X('Eine Jacke kostet ' + N.money(price) + '.'), X('Es gibt ' + rp + ' % Rabatt. Wie viel kostet sie jetzt?')], wordy: true, answer: numAns(res, '€'),
        steps: [rp + ' % von ' + N.money(price) + ' = ' + N.money(disc), N.money(price) + ' − ' + N.money(disc) + ' = ' + N.money(res)],
        impulse: 'Berechne zuerst den Rabatt in Euro. Ziehe ihn dann ab.', visual: { kind: 'pctbar', p: 100 - rp, base: price }, traps: tr
      };
    }
    var K = 100 * r.int(2, 30), zp = r.pick([1, 2, 3, 4, 5, 1.5, 2.5]);
    res = N.clean(K * zp / 100);
    trap(tr, K + res, 'gesamt', res);
    return {
      tokens: [X('Du legst ' + N.money(K) + ' an. Zinssatz: ' + num(zp) + ' % pro Jahr.'), X('Wie viele Zinsen bekommst du nach einem Jahr?')], wordy: true, answer: numAns(res, '€'),
      steps: ['1 % von ' + N.money(K) + ' = ' + N.money(K / 100), num(zp) + ' % = ' + num(zp) + ' · ' + N.money(K / 100) + ' = ' + N.money(res)],
      impulse: 'Berechne zuerst 1 %.', visual: { kind: 'pctbar', p: zp, base: K }, traps: tr
    };
  });

  topic('e_pow', 'e', 'Potenzen', function (L, r) {
    var tr = [], n, res, tok, steps;
    if (L === 1) {
      n = r.int(11, 20);
      if (r.chance(0.5)) {
        res = n * n;
        trap(tr, n * 2, 'potenz', res);
        return { tokens: [{ t: 'pow', b: n, e: 2 }], answer: numAns(res), steps: [n + sup(2) + ' = ' + n + ' · ' + n, n + ' · 10 = ' + n * 10 + ' und ' + n + ' · ' + (n - 10) + ' = ' + n * (n - 10), n * 10 + ' + ' + n * (n - 10) + ' = ' + res], impulse: 'Hoch 2 heißt: die Zahl mal sich selbst.', visual: { kind: 'area', a: [10, n - 10], b: n }, traps: tr };
      }
      trap(tr, n * n / 2, 'wurzel', n);
      return { tokens: [{ t: 'sqrt', v: n * n }], answer: numAns(n), steps: ['Welche Zahl mal sich selbst ergibt ' + n * n + '?', n + ' · ' + n + ' = ' + n * n, '√' + n * n + ' = ' + n], impulse: 'Suche eine Zahl, die mal sich selbst ' + n * n + ' ergibt.', visual: null, traps: tr };
    }
    if (L === 2) {
      var pick = r.pick([[2, r.int(3, 10)], [3, r.int(2, 5)], [10, r.int(2, 6)], [5, 3], [4, 3]]), b = pick[0], e = pick[1];
      res = Math.pow(b, e);
      var chain = [], v = 1;
      for (var i = 0; i < e; i++) { v *= b; chain.push(num(v)); }
      trap(tr, b * e, 'potenz', res);
      return { tokens: [{ t: 'pow', b: b, e: e }], answer: numAns(res), steps: [b + sup(e) + ' = ' + new Array(e + 1).join(b + ' · ').slice(0, -3), 'Schritt für Schritt: ' + chain.join(' → '), b + sup(e) + ' = ' + num(res)], impulse: 'Multipliziere ' + b + ' genau ' + e + '-mal mit sich selbst.', visual: b <= 4 && e <= 3 ? { kind: 'dots', rows: b, cols: Math.pow(b, e - 1) } : null, traps: tr };
    }
    var kind = r.int(0, 3);
    if (kind === 0) {
      n = r.int(2, 9); var negOut = r.chance(0.5);
      res = negOut ? -n * n : n * n;
      tok = negOut ? [{ t: 'pow', b: n, e: 2, neg: true }] : [{ t: 'pow', b: -n, e: 2, paren: true }];
      steps = negOut ? ['Hier gehört das Minus nicht zur Potenz.', n + sup(2) + ' = ' + n * n, '−' + n + sup(2) + ' = ' + num(res)] : ['Die Klammer gehört zur Potenz.', '(' + num(-n) + ') · (' + num(-n) + ') = ' + n * n, '(' + num(-n) + ')' + sup(2) + ' = ' + num(res)];
      trap(tr, -res, 'vorzeichen', res);
      return { tokens: tok, answer: numAns(res), steps: steps, impulse: 'Achte genau auf die Klammer.', visual: { kind: 'signs', mode: 'mul' }, traps: tr };
    }
    if (kind === 1) {
      n = r.int(2, 4); res = -n * n * n;
      trap(tr, -res, 'vorzeichen', res);
      return { tokens: [{ t: 'pow', b: -n, e: 3, paren: true }], answer: numAns(res), steps: ['(' + num(-n) + ') · (' + num(-n) + ') = ' + n * n, n * n + ' · (' + num(-n) + ') = ' + num(res)], impulse: 'Drei Minuszeichen beim Malnehmen: Das Ergebnis ist negativ.', visual: { kind: 'signs', mode: 'mul' }, traps: tr };
    }
    if (kind === 2) {
      n = r.int(2, 9); res = n * n / 100;
      trap(tr, n * n / 10, 'stellenwert', res);
      return { tokens: [{ t: 'pow', b: n / 10, e: 2 }], answer: numAns(res), steps: ['Ohne Komma: ' + n + ' · ' + n + ' = ' + n * n, num(n / 10) + ' · ' + num(n / 10) + ' hat 2 Stellen nach dem Komma.', num(n / 10) + sup(2) + ' = ' + num(res)], impulse: 'Zähle die Stellen nach dem Komma.', visual: null, traps: tr };
    }
    n = r.int(2, 12); var sq = n * n / 100;
    trap(tr, n, 'stellenwert', n / 10);
    return { tokens: [{ t: 'sqrt', v: sq }], answer: numAns(n / 10), steps: ['Welche Zahl mal sich selbst ergibt ' + num(sq) + '?', num(n / 10) + ' · ' + num(n / 10) + ' = ' + num(sq), '√' + num(sq) + ' = ' + num(n / 10)], impulse: 'Denke an ' + n + ' · ' + n + ' = ' + n * n + '.', visual: null, traps: tr };
  });

  topic('e_order', 'e', 'Rechenreihenfolge', function (L, r) {
    var a, b, c, d, res, tok, steps, tr = [];
    if (L === 1) {
      a = r.int(2, 30); b = r.int(2, 9); c = r.int(2, 9);
      var form = r.int(0, 1);
      if (form === 0) { res = a + b * c; tok = [T(a), PLUS, T(b), TIMES, T(c)]; steps = ['Punkt vor Strich: zuerst ' + b + ' · ' + c + ' = ' + b * c, a + ' + ' + b * c + ' = ' + res]; trap(tr, (a + b) * c, 'reihenfolge', res); }
      else { if (a > b * c) a = r.int(1, b * c - 1); res = b * c - a; tok = [T(b), TIMES, T(c), MINUS, T(a)]; steps = ['Punkt vor Strich: zuerst ' + b + ' · ' + c + ' = ' + b * c, b * c + ' − ' + a + ' = ' + res]; trap(tr, b * (c - a), 'reihenfolge', res); }
      return { tokens: tok, answer: numAns(res), steps: steps, impulse: 'Punktrechnung (· und :) vor Strichrechnung (+ und −).', visual: { kind: 'order', tokens: tok }, traps: tr };
    }
    if (L === 2) {
      a = r.int(2, 15); b = r.int(2, 15); c = r.int(2, 9);
      var f2 = r.int(0, 2);
      if (f2 === 0) { res = (a + b) * c; tok = [{ t: 'lp' }, T(a), PLUS, T(b), { t: 'rp' }, TIMES, T(c)]; steps = ['Zuerst die Klammer: ' + a + ' + ' + b + ' = ' + (a + b), (a + b) + ' · ' + c + ' = ' + res]; trap(tr, a + b * c, 'reihenfolge', res); }
      else if (f2 === 1) { if (b <= c) b = c + r.int(1, 6); res = a * (b - c); tok = [T(a), TIMES, { t: 'lp' }, T(b), MINUS, T(c), { t: 'rp' }]; steps = ['Zuerst die Klammer: ' + b + ' − ' + c + ' = ' + (b - c), a + ' · ' + (b - c) + ' = ' + res]; trap(tr, a * b - c, 'reihenfolge', res); }
      else { var q = r.int(2, 9); c = r.int(2, 9); var s = q * c; a = r.int(s + 1, s + 30); b = a - s; res = q; tok = [{ t: 'lp' }, T(a), MINUS, T(b), { t: 'rp' }, DIV, T(c)]; steps = ['Zuerst die Klammer: ' + a + ' − ' + b + ' = ' + s, s + ' : ' + c + ' = ' + q]; trap(tr, a - b / c, 'reihenfolge', res); }
      return { tokens: tok, answer: numAns(res), steps: steps, impulse: 'Was in Klammern steht, rechnest du zuerst.', visual: { kind: 'order', tokens: tok }, traps: tr };
    }
    var f3 = r.int(0, 2);
    if (f3 === 0) { a = r.int(2, 20); b = r.int(3, 9); c = r.int(3, 9); if (a >= b * c) a = b * c - r.int(1, 5); res = a - b * c; tok = [T(a), MINUS, T(b), TIMES, T(c)]; steps = ['Punkt vor Strich: ' + b + ' · ' + c + ' = ' + b * c, a + ' − ' + b * c + ' = ' + num(res)]; trap(tr, (a - b) * c, 'reihenfolge', res); trap(tr, -res, 'vorzeichen', res); }
    else if (f3 === 1) { a = r.int(2, 12); b = a + r.int(1, 10); c = r.int(2, 9); res = (a - b) * c; tok = [{ t: 'lp' }, T(a), MINUS, T(b), { t: 'rp' }, TIMES, T(c)]; steps = ['Klammer zuerst: ' + a + ' − ' + b + ' = ' + num(a - b), pnum(a - b) + ' · ' + c + ' = ' + num(res)]; trap(tr, -res, 'vorzeichen', res); trap(tr, a - b * c, 'reihenfolge', res); }
    else { b = r.int(2, 9); var q3 = r.int(2, 9); a = b * q3; c = r.int(2, 9); d = r.int(2, 9); res = q3 + c * d; tok = [T(a), DIV, T(b), PLUS, T(c), TIMES, T(d)]; steps = ['Punkt vor Strich: ' + a + ' : ' + b + ' = ' + q3 + ' und ' + c + ' · ' + d + ' = ' + c * d, q3 + ' + ' + c * d + ' = ' + res]; trap(tr, (q3 + c) * d, 'reihenfolge', res); }
    return { tokens: tok, answer: numAns(res), steps: steps, impulse: 'Klammer zuerst, dann Punkt vor Strich.', visual: { kind: 'order', tokens: tok }, traps: tr };
  });

  /* --- Erzeugung mit Plausibilitätsprüfung und Wiederholungsschutz --- */
  var byId = {};
  topics.forEach(function (t) { byId[t.id] = t; });

  function selfCheck(task) {
    var a = task.answer;
    if (!a) return false;
    if (a.type === 'num') { if (!isFinite(a.value)) return false; }
    else if (a.type === 'frac') { if (!(a.d > 0) || !isFinite(a.n) || N.gcd(a.n, a.d) !== 1) return false; }
    if (!task.steps || task.steps.length < 2) return false;
    return true;
  }

  function generate(topicId, level, rng, avoidKeys) {
    var t = byId[topicId];
    if (!t) throw new Error('Unbekanntes Thema: ' + topicId);
    level = Math.max(1, Math.min(3, level | 0 || 1));
    avoidKeys = avoidKeys || [];
    var task, tries = 0;
    do {
      task = t.gen(level, rng);
      task.topic = topicId; task.level = level; task.frac = t.frac;
      task.instruction = task.instruction || (task.wordy ? 'Lies genau. Rechne im Kopf.' : 'Rechne im Kopf.');
      task.key = topicId + '|' + N.exprText(task.tokens);
      tries++;
    } while ((avoidKeys.indexOf(task.key) >= 0 || !selfCheck(task)) && tries < 40);
    if (!selfCheck(task)) throw new Error('Ungültige Aufgabe: ' + task.key);
    return task;
  }

  MQ.Generator = {
    topics: topics, byId: byId, generate: generate,
    forPath: function (path) { return topics.filter(function (t) { return t.path === path; }); },
    PATHS: { b: 'Basis', g: 'Grundkurs', e: 'Erweiterungskurs' }
  };
})(typeof window !== 'undefined' ? window : globalThis);
