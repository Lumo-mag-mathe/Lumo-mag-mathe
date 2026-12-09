/* Automatisierte Mathe-Tests: unabhängige Nachrechnung jeder generierten Aufgabe */
'use strict';
module.exports = function (MQ, t) {
  var N = MQ.Num, G = MQ.Generator, V = MQ.Validator;

  // --- Unabhängiger Auswerter für Tokens (exakte Bruchrechnung) ---
  function toFrac(x) { // Dezimalzahl exakt als Bruch
    var s = String(x), k = 0;
    if (s.indexOf('e') >= 0) throw new Error('Exponentialschreibweise ' + s);
    if (s.indexOf('.') >= 0) k = s.split('.')[1].length;
    var d = Math.pow(10, k);
    return N.frac(Math.round(x * d), d);
  }
  function evalTokens(tokens) {
    // Gleichung mit Lücke: a + ? = s
    var blank = tokens.findIndex(function (x) { return x.t === 'blank'; });
    if (blank >= 0) {
      var eq = tokens.findIndex(function (x) { return x.t === 'op' && x.v === '='; });
      var right = evalTokens(tokens.slice(eq + 1));
      var left = tokens.slice(0, eq);
      // nur Form a + ? unterstützt
      if (left.length === 3 && left[1].v === '+' && blank === 2) return N.F.sub(right, toFrac(left[0].v));
      throw new Error('Lückenform nicht unterstützt');
    }
    var pos = 0;
    function peek() { return tokens[pos]; }
    function atom() {
      var tk = tokens[pos++];
      if (!tk) throw new Error('Ausdruck endet unerwartet');
      if (tk.t === 'num') return toFrac(tk.v);
      if (tk.t === 'frac') return N.frac(tk.n, tk.d);
      if (tk.t === 'pow') {
        var b = toFrac(tk.b), r = N.frac(1, 1);
        for (var i = 0; i < tk.e; i++) r = N.F.mul(r, b);
        return tk.neg ? N.F.mul(r, N.frac(-1, 1)) : r;
      }
      if (tk.t === 'sqrt') {
        var f = toFrac(tk.v), sn = Math.round(Math.sqrt(f.n)), sd = Math.round(Math.sqrt(f.d));
        if (sn * sn !== f.n || sd * sd !== f.d) throw new Error('Wurzel nicht rational');
        return N.frac(sn, sd);
      }
      if (tk.t === 'lp') { var v = expr(); if (tokens[pos++].t !== 'rp') throw new Error('Klammer fehlt'); return v; }
      throw new Error('Unerwartetes Token ' + JSON.stringify(tk));
    }
    function term() {
      var v = atom();
      while (peek() && peek().t === 'op' && (peek().v === '·' || peek().v === ':')) {
        var op = tokens[pos++].v, w = atom();
        if (op === ':' && w.n === 0) throw new Error('Division durch 0');
        v = op === ':' ? N.F.div(v, w) : N.F.mul(v, w);
      }
      return v;
    }
    function expr() {
      var v = term();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '−')) {
        var op = tokens[pos++].v, w = term();
        v = op === '+' ? N.F.add(v, w) : N.F.sub(v, w);
      }
      return v;
    }
    // Prozent: p % von G
    if (tokens.length === 3 && tokens[0].unit === '%' && tokens[1].t === 'txt') return N.F.mul(N.F.div(toFrac(tokens[0].v), N.frac(100, 1)), toFrac(tokens[2].v));
    var res = expr();
    if (pos !== tokens.length) throw new Error('Rest im Ausdruck');
    return res;
  }

  var rng = N.createRng(12345);
  var PER = 400; // Aufgaben je Thema und Stufe
  var total = 0, failures = [], wordy = 0, keysPerCell = {};
  G.topics.forEach(function (top) {
    [1, 2, 3].forEach(function (L) {
      var keys = {};
      for (var i = 0; i < PER; i++) {
        var task = G.generate(top.id, L, rng);
        total++;
        keys[task.key] = 1;
        try {
          var a = task.answer;
          var ansF = a.type === 'frac' ? N.frac(a.n, a.d) : toFrac(a.value);
          if (!task.wordy) {
            var ev = evalTokens(task.tokens);
            if (!N.F.eq(ev, ansF)) throw new Error('Nachrechnung ' + ev.n + '/' + ev.d + ' ≠ Lösung ' + N.answerText(a));
          } else wordy++;
          // Lösungsweg endet mit dem Ergebnis
          var last = N.plainText(task.steps[task.steps.length - 1]);
          var ansTxt = a.type === 'frac' ? (a.d === 1 ? N.num(a.n) : a.n + '/' + a.d) : N.num(a.value);
          if (last.indexOf(ansTxt) < 0 && !(a.unit === '€' && last.indexOf(N.money(a.value)) >= 0)) throw new Error('Letzter Schritt ohne Ergebnis: "' + last + '" erwartet ' + ansTxt);
          // Didaktische Grenzen
          if (top.path === 'b' && a.type === 'num' && (a.value < 0 || a.value % 1 !== 0)) throw new Error('Basis: negatives/nicht ganzzahliges Ergebnis');
          if (top.path === 'b' && a.value > 1000) throw new Error('Basis: Ergebnis > 1000');
          if (top.id === 'b_add20' && a.value > 20) throw new Error('Plus bis 20 überschritten');
          if (top.id === 'b_pm100' && (a.value > 100 || a.value < 0)) throw new Error('bis 100 überschritten');
          if (a.type === 'num' && Math.abs(a.value) > 1000000) throw new Error('Zahl zu groß für Kopfrechnen');
          if (a.type === 'num' && String(a.value).split('.')[1] && String(a.value).split('.')[1].length > 3) throw new Error('Mehr als 3 Nachkommastellen: ' + a.value);
          if (a.type === 'num' && Object.is(a.value, -0)) throw new Error('−0 als Ergebnis');
          // Fallen dürfen nie die richtige Lösung sein
          (task.traps || []).forEach(function (tr) { if (Math.abs(tr.value - (a.type === 'frac' ? a.n / a.d : a.value)) < 1e-9) throw new Error('Falle = Lösung'); });
          // Validator akzeptiert die eigene Lösung in mehreren Schreibweisen
          if (a.type === 'num') {
            var de = N.num(a.value).replace('−', '-').replace(/ /g, '');
            ['de', 'pt', 'unicode', 'unit'].forEach(function (k) {
              var inp = k === 'de' ? de : k === 'pt' ? de.replace(',', '.') : k === 'unicode' ? N.num(a.value) : de + ' ' + (a.unit || '');
              if (k === 'pt' && /^-?\d{1,3}\.\d{3}$/.test(inp)) return; // mehrdeutig, wird nachgefragt
              var c = V.check(task, inp);
              if (c.status !== 'correct') throw new Error('Validator lehnt eigene Lösung ab (' + k + ': "' + inp + '"): ' + c.status);
            });
            if (V.check(task, String(a.value + 1)).status === 'correct') throw new Error('Validator akzeptiert falsche Lösung');
          } else {
            if (V.check(task, { n: String(a.n), d: String(a.d) }).status !== 'correct') throw new Error('Bruch-Lösung abgelehnt');
            if (V.check(task, { n: String(a.n * 3), d: String(a.d * 3) }).status !== 'correct') throw new Error('Erweiterter Bruch abgelehnt');
            if (V.check(task, { n: String(a.n + 1), d: String(a.d) }).status === 'correct') throw new Error('Falscher Bruch akzeptiert');
          }
        } catch (e) {
          if (failures.length < 15) failures.push(top.id + ' L' + L + ': ' + N.exprText(task.tokens) + ' → ' + e.message);
          else failures.push('');
        }
      }
      keysPerCell[top.id + ' L' + L] = Object.keys(keys).length;
    });
  });
  t.ok(failures.length === 0, total + ' Aufgaben (15 Themen × 3 Stufen × ' + PER + ') unabhängig nachgerechnet, davon ' + wordy + ' Textaufgaben nur Lösungsweg-geprüft', failures.filter(Boolean).slice(0, 15).join('\n      '));
  var low = Object.keys(keysPerCell).filter(function (k) { return keysPerCell[k] < 8; });
  t.ok(low.length === 0, 'Vielfalt: jede Themen-Stufe liefert mindestens 8 verschiedene Aufgaben', low.map(function (k) { return k + '=' + keysPerCell[k]; }).join(', '));

  // Wiederholungsschutz
  var r2 = N.createRng(7), recent = [], dup = 0;
  for (var i = 0; i < 300; i++) {
    var tk = G.generate('b_mul', 2, r2, recent.slice(-10));
    if (recent.slice(-10).indexOf(tk.key) >= 0) dup++;
    recent.push(tk.key);
  }
  t.ok(dup === 0, 'Keine identische Aufgabe innerhalb der letzten 10 Aufgaben (300 Durchläufe)');

  // Eingabe-Parser
  var P = V.parseNumber;
  t.eq(P('3,5').value, 3.5, 'Dezimalkomma 3,5');
  t.eq(P('3.5').value, 3.5, 'Dezimalpunkt 3.5');
  t.eq(P('−7').value, -7, 'Unicode-Minus');
  t.eq(P('- 7').value, -7, 'Minus mit Leerzeichen');
  t.eq(P('12 €').value, 12, 'Euro-Zeichen wird ignoriert');
  t.eq(P('25 %').value, 25, 'Prozentzeichen wird ignoriert');
  t.eq(P('10 000').value, 10000, 'Tausender-Leerzeichen');
  t.eq(P('1.250,5').value, 1250.5, 'Tausenderpunkt mit Komma');
  t.eq(P('1.000').reason, 'ambiguous', '1.000 ist mehrdeutig und wird nachgefragt');
  t.eq(P(',5').value, 0.5, ',5 = 0,5');
  t.eq(P('3,5,1').reason, 'invalid', '3,5,1 ungültig');
  t.eq(P('abc').reason, 'invalid', 'Buchstaben ungültig');
  t.eq(P('').reason, 'empty', 'Leere Eingabe');

  var fT = { answer: { type: 'frac', n: 2, d: 3 }, traps: [] };
  t.eq(V.check(fT, { n: '4', d: '6' }).status, 'correct', 'Bruch 4/6 = 2/3 akzeptiert');
  t.ok(V.check(fT, { n: '4', d: '6' }).note.indexOf('2/3') >= 0, 'Hinweis auf gekürzte Form');
  t.eq(V.check(fT, { n: '2', d: '0' }).status, 'invalid', 'Nenner 0 abgefangen');
  t.eq(V.check({ answer: { type: 'frac', n: 2, d: 1 }, traps: [] }, { n: '2', d: '' }).status, 'correct', 'Ganze Zahl ohne Nenner');
  var euroT = { answer: { type: 'num', value: 2.2, unit: '€' }, traps: [] };
  t.eq(V.check(euroT, '2,20 €').status, 'correct', '2,20 € akzeptiert');
  t.eq(V.check(euroT, '220').pattern, 'einheit', '220 statt 2,20 € → Hinweis Einheit');

  // Formatierung
  t.eq(N.num(0.1 + 0.2), '0,3', '0,1 + 0,2 wird als 0,3 angezeigt');
  t.eq(N.num(-4), '−4', 'Negativ mit echtem Minuszeichen');
  t.eq(N.pnum(-4), '(−4)', 'Negative Zahl in Klammern');
  t.eq(N.money(3.7), '3,70 €', 'Geldbetrag 3,70 €');
  t.eq(N.num(1000000), '1 000 000', 'Tausendergruppen ab 5 Stellen');
};
