/* MatheQuest – Antwortprüfung (Dezimalkomma und -punkt, Brüche, Einheiten, Fehlermuster) */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};
  var N = MQ.Num;

  var PATTERN_TEXT = {
    zehner: 'Prüfe den Zehnerübergang noch einmal.',
    operation: 'Schau genau auf das Rechenzeichen.',
    einmaleins: 'Fast! Prüfe die Einmaleins-Aufgabe noch einmal.',
    stellenwert: 'Achte auf die Stellen: Einer, Zehner, Hunderter, Komma.',
    teilprodukt: 'Hast du beide Teile malgenommen?',
    vorzeichen: 'Achte auf das Vorzeichen: Plus oder Minus?',
    dezimal: 'Zehntel und Zehntel ergeben bei 10 oder mehr einen Einer.',
    bruch: 'Nenner werden nicht addiert. Mache die Nenner gleich.',
    kehrwert: 'Beim Teilen musst du mit dem Kehrwert malnehmen.',
    rest: 'Lies genau: Was ist gesucht?',
    prozentsatz: 'Gesucht ist ein Wert, nicht der Prozentsatz.',
    grundwert: 'Gesucht sind 100 %. Das ist mehr als ' + 'der Teil.',
    gesamt: 'Gesucht sind nur die Zinsen, nicht das ganze Geld.',
    potenz: 'Hoch heißt: mal sich selbst, nicht mal den Exponenten.',
    wurzel: 'Die Wurzel ist nicht die Hälfte.',
    reihenfolge: 'Denke an die Reihenfolge: Klammer, dann Punkt vor Strich.',
    einheit: 'Gib den Betrag in Euro an.'
  };
  var PATTERN_NAME = {
    zehner: 'Zehnerübergang', operation: 'Rechenzeichen verwechselt', einmaleins: 'Einmaleins',
    stellenwert: 'Stellenwert und Komma', teilprodukt: 'Zerlegen beim Malnehmen', vorzeichen: 'Vorzeichen',
    dezimal: 'Dezimalzahlen', bruch: 'Brüche addieren', kehrwert: 'Brüche teilen', rest: 'Genau lesen',
    prozentsatz: 'Prozentsatz und Prozentwert', grundwert: 'Grundwert', gesamt: 'Zinsen', potenz: 'Potenzen',
    wurzel: 'Wurzeln', reihenfolge: 'Rechenreihenfolge', einheit: 'Einheiten'
  };

  // Liefert {ok, value} | {ok:false, reason:'empty'|'invalid'|'ambiguous', options}
  function parseNumber(raw) {
    var s = String(raw == null ? '' : raw).trim();
    s = s.replace(/[−–—]/g, '-').replace(/\s*(€|eur|euro|%|prozent)\s*$/i, '').trim();
    if (s === '') return { ok: false, reason: 'empty' };
    // Tausender-Leerzeichen: 10 000
    if (/^[+-]?\d{1,3}([   ]\d{3})+(,\d+)?$/.test(s)) s = s.replace(/[   ]/g, '');
    s = s.replace(/^([+-])\s+/, '$1');
    if (/^[+-]?\d+$/.test(s)) return { ok: true, value: parseInt(s, 10) };
    if (/^[+-]?\d*,\d+$/.test(s)) return { ok: true, value: parseFloat(s.replace(',', '.')) };
    if (/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(s)) return { ok: true, value: parseFloat(s.replace(/\./g, '').replace(',', '.')) };
    if (/^[+-]?\d{1,3}(\.\d{3})+$/.test(s)) {
      // 1.000 kann tausend oder eins bedeuten -> nachfragen, nicht werten
      return { ok: false, reason: 'ambiguous', options: [parseFloat(s), parseFloat(s.replace(/\./g, ''))] };
    }
    if (/^[+-]?\d*\.\d+$/.test(s)) return { ok: true, value: parseFloat(s) };
    return { ok: false, reason: 'invalid' };
  }
  function parseInt2(raw) {
    var s = String(raw == null ? '' : raw).trim().replace(/[−–]/g, '-').replace(/\s+/g, '');
    if (s === '') return { ok: false, reason: 'empty' };
    if (!/^[+-]?\d+$/.test(s)) return { ok: false, reason: 'invalid' };
    return { ok: true, value: parseInt(s, 10) };
  }

  function close(a, b) { return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)); }

  function findTrap(task, value) {
    for (var i = 0; i < (task.traps || []).length; i++) if (close(value, task.traps[i].value)) return task.traps[i].pattern;
    if (task.answer.unit === '€' && close(value, task.answer.value * 100)) return 'einheit';
    return null;
  }

  /* input: Text (Zahl) oder {n, d} bei Bruchaufgaben.
     Ergebnis: {status:'correct'|'wrong'|'invalid'|'ambiguous'|'empty', message, pattern, note} */
  function check(task, input) {
    var ans = task.answer;
    if (ans.type === 'frac') {
      var nIn = input && typeof input === 'object' ? input.n : input, dIn = input && typeof input === 'object' ? input.d : '';
      var pn = parseInt2(nIn), pd = String(dIn == null ? '' : dIn).trim() === '' ? { ok: true, value: 1, implicit: true } : parseInt2(dIn);
      if (!pn.ok && pn.reason === 'empty') return { status: 'empty', message: 'Trage den Zähler ein.' };
      if (!pn.ok || !pd.ok) return { status: 'invalid', message: 'Schreibe ganze Zahlen in Zähler und Nenner.' };
      if (pd.value === 0) return { status: 'invalid', message: 'Der Nenner darf nicht 0 sein.' };
      var given = N.frac(pn.value, pd.value);
      if (N.F.eq(given, ans)) {
        var reduced = (Math.abs(pn.value) === Math.abs(given.n) && pd.value === given.d) || pd.implicit;
        return { status: 'correct', note: reduced ? '' : 'Gekürzt ist das ' + (ans.d === 1 ? N.num(ans.n) : ans.n + '/' + ans.d) + '.' };
      }
      var pat = findTrap(task, given.n / given.d);
      return { status: 'wrong', pattern: pat, message: pat ? PATTERN_TEXT[pat] : 'Noch nicht richtig. Prüfe deinen Rechenweg.' };
    }
    var p = parseNumber(input);
    if (!p.ok) {
      if (p.reason === 'empty') return { status: 'empty', message: 'Gib zuerst ein Ergebnis ein.' };
      if (p.reason === 'ambiguous') return { status: 'ambiguous', message: 'Meinst du ' + N.num(p.options[1]) + ' oder ' + N.num(p.options[0]) + '? Schreibe ohne Punkt, zum Beispiel ' + N.num(p.options[1]) + ' oder ' + N.num(p.options[0]).replace(/^(\d+)$/, '$1,0') + '.' };
      return { status: 'invalid', message: 'Das ist keine Zahl. Beispiel: 12 oder 2,5 oder −3' };
    }
    if (close(p.value, ans.value)) return { status: 'correct' };
    var pt = findTrap(task, p.value);
    return { status: 'wrong', pattern: pt, message: pt ? PATTERN_TEXT[pt] : 'Noch nicht richtig. Prüfe deinen Rechenweg.' };
  }

  MQ.Validator = { parseNumber: parseNumber, check: check, PATTERN_TEXT: PATTERN_TEXT, PATTERN_NAME: PATTERN_NAME };
})(typeof window !== 'undefined' ? window : globalThis);
