/* MatheQuest – Zahlen, Brüche, Zufall, deutsche Schreibweise */
(function (root) {
  'use strict';
  var MQ = root.MQ = root.MQ || {};

  function createRng(seed) {
    var s = (seed === undefined ? (Date.now() ^ (Math.random() * 1e9)) : seed) >>> 0;
    function next() {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      int: function (a, b) { return a + Math.floor(next() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      chance: function (p) { return next() < p; }
    };
  }

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }
  function lcm(a, b) { return Math.abs(a * b) / gcd(a, b); }
  function frac(n, d) {
    if (d === 0) throw new Error('Nenner 0');
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d) || 1;
    return { n: n / g, d: d / g };
  }
  var F = {
    add: function (a, b) { return frac(a.n * b.d + b.n * a.d, a.d * b.d); },
    sub: function (a, b) { return frac(a.n * b.d - b.n * a.d, a.d * b.d); },
    mul: function (a, b) { return frac(a.n * b.n, a.d * b.d); },
    div: function (a, b) { return frac(a.n * b.d, a.d * b.n); },
    eq: function (a, b) { return a.n * b.d === b.n * a.d; }
  };

  // Rundet Rechenfehler der Gleitkommazahlen weg (z. B. 0,1 + 0,2)
  function clean(x) {
    var r = Math.round(x * 1e9) / 1e9;
    return r === 0 ? 0 : r;
  }

  // Deutsche Zahlschreibweise: Dezimalkomma, echtes Minuszeichen, Leerzeichen-Gruppen ab 10 000
  function num(x) {
    x = clean(x);
    var neg = x < 0, a = Math.abs(x);
    var s = String(a);
    if (s.indexOf('e') >= 0) s = a.toFixed(9).replace(/0+$/, '').replace(/\.$/, '');
    var parts = s.split('.');
    var int = parts[0];
    if (int.length > 4) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (neg ? '−' : '') + int + (parts[1] ? ',' + parts[1] : '');
  }
  function pnum(x) { return clean(x) < 0 ? '(' + num(x) + ')' : num(x); }
  function money(x) { return num(clean(x)).replace(/^(−?\d+)$/, '$1,00').replace(/,(\d)$/, ',$10') + ' €'; }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fracHTML(n, d) {
    var neg = n < 0;
    return (neg ? '−' : '') + '<span class="frac" role="math" aria-label="' + Math.abs(n) + ' durch ' + d + '"><span>' + Math.abs(n) + '</span><span>' + d + '</span></span>';
  }
  // Schritt-Texte dürfen [[3/4]] für senkrechte Brüche enthalten
  function richText(s) {
    return esc(s).replace(/\[\[(-?\d+)\/(\d+)\]\]/g, function (m, n, d) { return fracHTML(+n, +d); });
  }
  function plainText(s) {
    return String(s).replace(/\[\[(-?\d+)\/(\d+)\]\]/g, function (m, n, d) { return n + '/' + d; });
  }

  /* Ausdrucks-Tokens:
     {t:'num', v}  {t:'op', v}  {t:'frac', n, d}  {t:'pow', b, e}
     {t:'sqrt', v} {t:'txt', v} {t:'blank'} {t:'lp'} {t:'rp'}
     paren:true => negative Zahl in Klammern */
  function tokenHTML(tk) {
    switch (tk.t) {
      case 'num': return esc(tk.paren ? pnum(tk.v) : num(tk.v)) + (tk.unit ? ' ' + esc(tk.unit) : '');
      case 'op': return '<span class="op">' + esc(tk.v) + '</span>';
      case 'frac': return tk.paren && tk.n < 0 ? '(' + fracHTML(tk.n, tk.d) + ')' : fracHTML(tk.n, tk.d);
      case 'pow': return (tk.neg ? '−' : '') + esc(tk.paren ? pnum(tk.b) : num(tk.b)) + '<sup>' + tk.e + '</sup>';
      case 'sqrt': return '<span class="sqrt">√<span class="rad">' + esc(num(tk.v)) + '</span></span>';
      case 'txt': return '<span class="txt">' + esc(tk.v) + '</span>';
      case 'blank': return '<span class="blank" aria-label="Lücke">?</span>';
      case 'lp': return '(';
      case 'rp': return ')';
    }
    return '';
  }
  function tokenText(tk) {
    switch (tk.t) {
      case 'num': return (tk.paren ? pnum(tk.v) : num(tk.v)) + (tk.unit ? ' ' + tk.unit : '');
      case 'op': return tk.v;
      case 'frac': return (tk.n < 0 && tk.paren) ? '(' + num(tk.n) + '/' + tk.d + ')' : num(tk.n) + '/' + tk.d;
      case 'pow': return (tk.neg ? '−' : '') + (tk.paren ? pnum(tk.b) : num(tk.b)) + '^' + tk.e;
      case 'sqrt': return '√' + num(tk.v);
      case 'txt': return tk.v;
      case 'blank': return '?';
      case 'lp': return '(';
      case 'rp': return ')';
    }
    return '';
  }
  function exprHTML(tokens) { return tokens.map(tokenHTML).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')'); }
  function exprText(tokens) { return tokens.map(tokenText).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')'); }

  function answerText(ans) {
    if (ans.type === 'frac') return ans.d === 1 ? num(ans.n) : num(ans.n) + '/' + ans.d;
    return num(ans.value) + (ans.unit ? ' ' + ans.unit : '');
  }
  function answerRich(ans) {
    if (ans.type === 'frac') return ans.d === 1 ? num(ans.n) : '[[' + ans.n + '/' + ans.d + ']]';
    return num(ans.value) + (ans.unit ? ' ' + ans.unit : '');
  }

  // Lokales Datum JJJJ-MM-TT (nicht UTC)
  function today(d) {
    d = d || new Date();
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  MQ.Num = {
    createRng: createRng, gcd: gcd, lcm: lcm, frac: frac, F: F, clean: clean,
    num: num, pnum: pnum, money: money, esc: esc, fracHTML: fracHTML,
    richText: richText, plainText: plainText, exprHTML: exprHTML, exprText: exprText,
    answerText: answerText, answerRich: answerRich, today: today
  };
})(typeof window !== 'undefined' ? window : globalThis);
