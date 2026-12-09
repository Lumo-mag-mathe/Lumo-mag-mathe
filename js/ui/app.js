/* MatheQuest – Benutzeroberfläche (Ansichten, Training, Weltkarte, Shop, Fortschritt, Einstellungen) */
(function () {
  'use strict';
  var MQ = window.MQ, N = MQ.Num, G = MQ.Generator, V = MQ.Validator, H = MQ.Hints, Lr = MQ.Learn, R = MQ.Rewards, S = MQ.Storage, C = MQ.CONFIG;
  var esc = N.esc, $ = function (id) { return document.getElementById(id); };
  var rng = N.createRng(), state, view = $('view');

  /* ---------- Hilfsfunktionen ---------- */
  function save() { S.save(state); renderChips(); }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    $('toasts').appendChild(t); setTimeout(function () { t.remove(); }, 3800);
  }
  function dialog(title, html, buttons) {
    var box = $('dlg');
    box.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlgt"><div class="card"><h2 id="dlgt">' + esc(title) + '</h2>' + html + '<div class="actions" id="dlgb"></div></div></div>';
    var prev = document.activeElement;
    function close() { box.innerHTML = ''; if (prev && prev.focus) prev.focus(); }
    buttons.forEach(function (b, i) {
      var el = document.createElement('button'); el.className = 'btn ' + (b.cls || ''); el.textContent = b.label;
      el.onclick = function () { close(); if (b.action) b.action(); };
      $('dlgb').appendChild(el); if (i === buttons.length - 1) setTimeout(function () { el.focus(); }, 30);
    });
    box.querySelector('.dlg').addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    return close;
  }
  function coinSVG() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#e3a62f"/><circle cx="12" cy="12" r="7" fill="#f5c862"/><path d="M12 6.5l1.6 3.4 3.6.4-2.7 2.4.8 3.6L12 14.6 8.7 16.3l.8-3.6-2.7-2.4 3.6-.4z" fill="#fff4cf"/></svg>'; }
  function crystalSVG() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c3 3 6 6 5 10-1 5-3 9-5 10-2-1-4-5-5-10-1-4 2-7 5-10z" fill="#62d6c9"/><path d="M12 2c-3 3-6 6-5 10 .5 2 1.2 4 2 6 0-6 1.5-11 3-16z" fill="#c7fff6"/></svg>'; }
  function starsHTML(n, cls) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '★' : '<span class="off">★</span>'; return '<span class="' + (cls || 'stars') + '" aria-label="' + n + ' von 3 Sternen">' + s + '</span>'; }
  function lumoSVG(skinId, extra) {
    var s = C.shop.filter(function (x) { return x.id === skinId; })[0] || C.shop[0], id = 'g' + skinId + (extra || '');
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="' + id + '" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="' + s.glow + '"/><stop offset=".4" stop-color="' + s.body[0] + '"/><stop offset="1" stop-color="' + s.body[1] + '"/></radialGradient></defs>' +
      '<ellipse cx="50" cy="92" rx="26" ry="5" fill="rgba(0,0,0,.18)"/><ellipse cx="38" cy="86" rx="10" ry="6" fill="' + s.body[1] + '"/><ellipse cx="62" cy="86" rx="10" ry="6" fill="' + s.body[1] + '"/>' +
      '<path d="M50 88C20 88 18 60 26 46 34 28 66 26 76 44 86 62 78 88 50 88z" fill="url(#' + id + ')"/>' +
      '<path d="M52 30q-2-10 0-14" stroke="#4f8a52" stroke-width="3" fill="none"/><ellipse cx="44" cy="15" rx="9" ry="4.5" fill="#9ed27a" transform="rotate(-25 44 15)"/><ellipse cx="60" cy="13" rx="9" ry="4.5" fill="#7fbf6a" transform="rotate(25 60 13)"/>' +
      '<ellipse cx="42" cy="56" rx="7" ry="8.5" fill="#fbfff8"/><ellipse cx="60" cy="57" rx="7" ry="8.5" fill="#fbfff8"/><circle cx="44" cy="57" r="4" fill="#1d2a2a"/><circle cx="62" cy="58" r="4" fill="#1d2a2a"/><circle cx="45.5" cy="54.5" r="1.4" fill="#fff"/><circle cx="63.5" cy="55.5" r="1.4" fill="#fff"/>' +
      '<ellipse cx="32" cy="66" rx="5" ry="3" fill="rgba(244,166,160,.5)"/><ellipse cx="70" cy="67" rx="5" ry="3" fill="rgba(244,166,160,.5)"/></svg>';
  }
  function ring(val, max) {
    var p = Math.min(1, val / max), r = 26, c = 2 * Math.PI * r;
    return '<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="Tagesziel ' + Math.min(val, max) + ' von ' + max + '"><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="rgba(160,190,160,.35)" stroke-width="7"/><circle cx="32" cy="32" r="' + r + '" fill="none" stroke="#6fae5a" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (c * p) + ' ' + c + '" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" font-size="15" font-weight="800" fill="currentColor">' + Math.min(val, max) + '/' + max + '</text></svg>';
  }
  function applySettings() {
    var s = state.settings;
    document.documentElement.style.setProperty('--fs', s.fontScale);
    document.documentElement.classList.toggle('rm', s.reduceMotion);
    MQ.Audio.setEnabled(s.sound);
  }

  /* ---------- Kopfzeile ---------- */
  function renderChips() {
    R.rollDay(state);
    var lvl = R.xpLevel(state.xp), inLvl = state.xp % C.rewards.xpPerLevel;
    $('chips').innerHTML =
      '<span class="chip" title="MatheCoins">' + coinSVG() + state.coins + '<span class="sr"> MatheCoins</span></span>' +
      '<span class="chip" title="Erfahrung">Stufe ' + lvl + ' <span class="xpbar" aria-hidden="true"><i style="width:' + inLvl + '%"></i></span><small>' + state.xp + ' XP</small></span>' +
      '<span class="chip" title="Tagesziel">Heute ' + Math.min(state.daily, C.rewards.dailyGoal) + '/' + C.rewards.dailyGoal + (state.bonus ? ' ✓' : '') + '</span>';
  }

  /* ---------- Router ---------- */
  var routes = { start: viewStart, training: viewTraining, welt: viewWorld, shop: viewShop, fortschritt: viewProgress, einstellungen: viewSettings };
  function route() {
    var name = (location.hash || '#start').slice(1);
    if (!routes[name]) name = 'start';
    if (name !== 'training' && cur && !cur.solved && (cur.attempts > 0 || cur.shown)) { finishUnsolved(); cur = null; }
    document.querySelectorAll('nav.tabs a').forEach(function (a) { if (a.getAttribute('href') === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    routes[name]();
    view.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  /* ---------- Start ---------- */
  function sceneSVG() {
    return '<svg class="scene" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3f45"/><stop offset=".65" stop-color="#3f6b5c"/><stop offset="1" stop-color="#e9c98a"/></linearGradient><radialGradient id="sun" cx=".7" cy=".35" r=".5"><stop offset="0" stop-color="#fff1c9" stop-opacity=".8"/><stop offset="1" stop-color="#fff1c9" stop-opacity="0"/></radialGradient><radialGradient id="cg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a8fff0" stop-opacity=".9"/><stop offset="1" stop-color="#a8fff0" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="400" height="300" fill="url(#sk)"/><rect width="400" height="300" fill="url(#sun)"/>' +
      '<path d="M0 190 Q60 150 120 175 T240 165 T400 160 V300 H0z" fill="#3b6b5e"/>' +
      '<g fill="#2c5a4e"><rect x="40" y="120" width="10" height="90"/><circle cx="45" cy="110" r="34"/><circle cx="22" cy="130" r="22"/><circle cx="68" cy="128" r="24"/><rect x="330" y="110" width="12" height="100"/><circle cx="336" cy="100" r="38"/><circle cx="310" cy="125" r="24"/><circle cx="362" cy="122" r="26"/></g>' +
      '<path d="M0 230 Q80 205 160 222 T320 215 T400 220 V300 H0z" fill="#24493f"/>' +
      '<path d="M0 255 Q100 240 200 250 T400 248 V300 H0z" fill="#4a3b2b"/><path d="M0 255 Q100 240 200 250 T400 248 V258 Q300 256 200 260 T0 265z" fill="#6fae5a"/>' +
      '<circle cx="290" cy="200" r="22" fill="url(#cg)"/><path d="M290 186c4 4 8 8 7 13-1 6-4 11-7 13-3-2-6-7-7-13-1-5 3-9 7-13z" fill="#62d6c9"/>' +
      '<g transform="translate(150 168) scale(.9)">' + lumoSVG(state.game.skin, 'h').replace('<svg viewBox="0 0 100 100" aria-hidden="true">', '').replace('</svg>', '') + '</g>' +
      '<g fill="#fff9c4" opacity=".8"><circle cx="90" cy="150" r="2"/><circle cx="250" cy="120" r="1.6"/><circle cx="210" cy="180" r="1.8"/><circle cx="360" cy="190" r="1.5"/></g></svg>';
  }
  function nextLevel() {
    for (var i = 1; i <= S.LEVEL_COUNT; i++) if (!state.game.levels[i].done) return i;
    return S.LEVEL_COUNT;
  }
  function pathPicker(onPick) {
    var d = { b: 'Zahlenraum bis 1000, Einmaleins, Plus und Minus. Mit Bildern als Hilfe.', g: 'Grundrechenarten, negative Zahlen, Dezimalzahlen, Brüche, Prozente.', e: 'Rationale Zahlen, Brüche, Prozente und Zinsen, Potenzen, Rechenregeln.' };
    var h = '<div class="paths" role="group" aria-label="Lernpfad wählen">';
    ['b', 'g', 'e'].forEach(function (p) { h += '<button class="path" data-path="' + p + '" aria-pressed="' + (state.path === p) + '"><b>' + G.PATHS[p] + '</b>' + d[p] + '</button>'; });
    return h + '</div><p class="muted" style="margin-top:10px">Alle Lernpfade sind gleichwertig: gleiche Coins, gleiche Spiele, gleiche Belohnungen. Du kannst jederzeit wechseln.</p>';
  }
  function bindPaths(after) {
    view.querySelectorAll('[data-path]').forEach(function (b) { b.onclick = function () { state.path = b.dataset.path; cur = null; save(); after(); }; });
  }
  function viewStart() {
    R.rollDay(state);
    var nl = nextLevel(), L = MQ.Levels[nl - 1];
    var h = '';
    if (notice) { h += '<div class="notice" role="status">' + esc(notice) + '</div>'; notice = null; }
    h += '<section class="card hero"><div class="txt"><h1>Willkommen im magischen Wald</h1><p>Löse Matheaufgaben, sammle MatheCoins und hilf Lumo, die Energiekristalle zurückzubringen.</p>' +
      '<div class="goal">' + ring(state.daily, C.rewards.dailyGoal) + '<div><b>Tagesziel</b><br><span style="color:#cfe3d5">' + (state.bonus ? 'Geschafft! +' + C.rewards.dailyGoalBonus + ' Coins' : (C.rewards.dailyGoal - Math.min(state.daily, C.rewards.dailyGoal)) + ' Aufgaben bis zum Bonus') + '</span></div></div>' +
      '<div class="row"><a class="btn primary" href="#training">Mathetraining starten</a><a class="btn" href="#welt">Abenteuer: ' + esc(L.name) + '</a></div></div>' + sceneSVG() + '</section>';
    if (!state.path) h += '<section class="card"><h2>Wähle deinen Lernpfad</h2>' + pathPicker() + '</section>';
    h += '<div class="grid">' +
      '<section class="card"><h3>So funktioniert es</h3><ol class="steps"><li>Aufgaben lösen, bei Bedarf mit Hilfe.</li><li>Pro Aufgabe +' + C.rewards.correct + ' Coins und +' + C.rewards.xpPerTask + ' XP.</li><li>Level im Abenteuer freischalten (' + C.missionCost + ' Coins).</li><li>Kristalle sammeln, Sterne holen, Lumo gestalten.</li></ol></section>' +
      '<section class="card"><h3>Dein Stand</h3><p><b>' + state.total + '</b> Aufgaben gelöst<br><b>' + state.game.crystals + '</b> Kristalle gesammelt<br><b>' + countStars() + '</b> von 15 Sternen</p><a class="btn small" href="#fortschritt">Mein Fortschritt</a></section>' +
      '</div>';
    view.innerHTML = h;
    bindPaths(viewStart);
  }
  function countStars() { var n = 0; for (var i = 1; i <= S.LEVEL_COUNT; i++) n += state.game.levels[i].stars; return n; }

  /* ---------- Training ---------- */
  var cur = null, repeatTopic = null;
  function topicLabel(t) { return t.name; }
  function newTask(similarTo) {
    var path = state.path || 'g', sel = state.topic[path] || 'mix', topic;
    if (similarTo) topic = similarTo.topic;
    else if (sel !== 'mix' && G.byId[sel] && G.byId[sel].path === path) topic = sel;
    else if (repeatTopic && G.byId[repeatTopic].path === path) { topic = repeatTopic; repeatTopic = null; }
    else topic = Lr.chooseTopic(state, path, rng, cur && cur.task.topic);
    var level = similarTo ? similarTo.level : Lr.level(state, topic);
    var task = G.generate(topic, level, rng, state.recent.slice(-10).concat(similarTo ? [similarTo.key] : []));
    cur = { task: task, attempts: 0, hints: 0, shown: false, solved: false, patterns: [], locked: false, panels: [], fb: null, self: !!similarTo };
  }
  function finishUnsolved() {
    if (!cur || cur.solved || cur.recorded) return;
    if (cur.attempts > 0 || cur.shown) {
      Lr.record(state, cur.task, { solved: false, shown: cur.shown, wrong: cur.attempts, hints: cur.hints, patterns: cur.patterns });
      repeatTopic = cur.task.topic;
    }
    cur.recorded = true; save();
  }
  function viewTraining() {
    if (!state.path) {
      view.innerHTML = '<section class="card"><h1>Mathetraining</h1><h2>Wähle zuerst deinen Lernpfad</h2>' + pathPicker() + '</section>';
      bindPaths(viewTraining); return;
    }
    if (!cur || cur.task.topic && G.byId[cur.task.topic].path !== state.path) newTask();
    var path = state.path, sel = state.topic[path] || 'mix';
    var opts = '<option value="mix">Gemischt (empfohlen)</option>' + G.forPath(path).map(function (t) {
      return '<option value="' + t.id + '"' + (sel === t.id ? ' selected' : '') + '>' + esc(topicLabel(t)) + ' · Stufe ' + Lr.level(state, t.id) + '</option>';
    }).join('');
    view.innerHTML = '<div class="trainhead"><div><span class="sr">Lernpfad</span><div class="seg" role="group" aria-label="Lernpfad">' +
      ['b', 'g', 'e'].map(function (p) { return '<button data-p="' + p + '" aria-pressed="' + (p === path) + '">' + G.PATHS[p] + '</button>'; }).join('') + '</div></div>' +
      '<label>Thema<select id="topicSel">' + opts + '</select></label></div>' +
      '<section class="card task" id="taskCard"></section>' +
      '<div class="session" id="session"></div>';
    view.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { finishUnsolved(); state.path = b.dataset.p; cur = null; save(); viewTraining(); }; });
    $('topicSel').onchange = function () { finishUnsolved(); state.topic[path] = this.value; save(); newTask(); renderTask(); };
    renderTask();
  }
  function renderSession() {
    var dots = ''; for (var i = 0; i < C.rewards.streakLength; i++) dots += '<i class="' + (i < state.streak % C.rewards.streakLength ? 'on' : '') + '"></i>';
    $('session').innerHTML = '<span>Tagesziel: <b>' + Math.min(state.daily, C.rewards.dailyGoal) + '/' + C.rewards.dailyGoal + '</b></span><span>Serie: <span class="dots5" aria-label="Serie ' + (state.streak % C.rewards.streakLength) + ' von 5">' + dots + '</span> (5 richtig im ersten Versuch = +' + C.rewards.streakBonus + ')</span>';
  }
  function renderTask() {
    var t = cur.task, card = $('taskCard');
    var topic = G.byId[t.topic];
    var inputHTML = t.frac
      ? '<div class="fracin"><label class="sr" for="inN">Zähler</label><input id="inN" inputmode="numeric" autocomplete="off" placeholder="Zähler"><hr aria-hidden="true"><label class="sr" for="inD">Nenner</label><input id="inD" inputmode="numeric" autocomplete="off" placeholder="Nenner"></div>'
      : '<label class="sr" for="inA">Dein Ergebnis</label><input id="inA" inputmode="decimal" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="?">';
    var hintDots = ''; for (var i = 1; i <= 5; i++) hintDots += '<i class="' + (i <= cur.hints ? 'on' : '') + '"></i>';
    card.innerHTML = '<p class="muted" style="margin:0">' + esc(G.PATHS[topic.path]) + ' · ' + esc(topic.name) + ' · Stufe ' + t.level + (cur.self ? ' · <b>Jetzt du allein</b>' : '') + '</p>' +
      '<p class="instr">' + esc(t.instruction) + (t.frac ? ' Gib das Ergebnis als Bruch ein.' : '') + (t.answer.unit === '%' ? ' Antwort in %.' : t.answer.unit === '€' ? ' Antwort in €.' : '') + '</p>' +
      '<div class="expr' + (t.wordy ? ' wordy' : '') + '" aria-label="' + esc(N.exprText(t.tokens)) + '">' + N.exprHTML(t.tokens) + (t.wordy || t.tokens.some(function (x) { return x.t === 'blank'; }) ? '' : ' <span class="op">=</span> <span class="blank" aria-hidden="true">?</span>') + '</div>' +
      '<form class="answer" id="ansForm" autocomplete="off">' + inputHTML +
      (t.frac ? '' : '<div class="helpkeys"><button type="button" data-k="−" aria-label="Minuszeichen einfügen">−</button><button type="button" data-k="," aria-label="Komma einfügen">,</button></div>') + '</form>' +
      '<div class="actions" id="acts"></div>' +
      '<div class="fb" id="fb" aria-live="polite"></div>' +
      '<div class="hintbar"><span class="muted">Hilfe</span><span class="dots5" aria-label="' + cur.hints + ' von 5 Hilfestufen genutzt">' + hintDots + '</span></div>' +
      '<div class="hints" id="hints">' + cur.panels.join('') + '</div>';
    renderActions();
    if (cur.fb) showFb(cur.fb.cls, cur.fb.html);
    var form = $('ansForm');
    form.onsubmit = function (e) { e.preventDefault(); if (cur.solved || cur.locked) { newTask(); renderTask(); } else check(); };
    form.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { insertChar(b.dataset.k); }; });
    var first = $('inA') || $('inN');
    if (cur.solved || cur.locked) form.querySelectorAll('input,button').forEach(function (x) { x.disabled = true; });
    if (first && !first.disabled && window.matchMedia('(pointer:fine)').matches) first.focus();
    if ($('inN')) $('inN').addEventListener('keydown', function (e) { if (e.key === '/' ) { e.preventDefault(); $('inD').focus(); } });
    renderSession();
  }
  function insertChar(ch) {
    var inp = $('inA'); if (!inp || inp.disabled) return;
    if (ch === '−') { inp.value = /^[-−]/.test(inp.value) ? inp.value.replace(/^[-−]/, '') : '−' + inp.value; }
    else { var s = inp.selectionStart != null ? inp.selectionStart : inp.value.length; inp.value = inp.value.slice(0, s) + ch + inp.value.slice(inp.selectionEnd != null ? inp.selectionEnd : s); }
    inp.focus();
  }
  function renderActions() {
    var a = $('acts'), h = '';
    if (cur.solved || cur.locked) h = '<button class="btn primary" id="bNext">' + (cur.shown && !cur.solved ? 'Neue ähnliche Aufgabe' : 'Weiter') + '</button>';
    else {
      h = '<button class="btn primary" id="bCheck">Prüfen</button>';
      if (cur.hints < 5) h += '<button class="btn" id="bHint">' + (cur.hints === 0 ? 'Hilfe' : 'Nächste Hilfe') + ' (' + H.STAGES[cur.hints].name + ')</button>';
      if (cur.attempts >= 2 || cur.hints >= 3) h += '<button class="btn ghost" id="bShow">Lösung ansehen</button>';
      h += '<button class="btn ghost" id="bSkip">Andere Aufgabe</button>';
    }
    a.innerHTML = h;
    if ($('bCheck')) $('bCheck').onclick = check;
    if ($('bHint')) $('bHint').onclick = hint;
    if ($('bShow')) $('bShow').onclick = showSolution;
    if ($('bSkip')) $('bSkip').onclick = function () { finishUnsolved(); newTask(); renderTask(); };
    if ($('bNext')) $('bNext').onclick = function () { var similar = cur.shown && !cur.solved ? cur.task : null; newTask(similar); renderTask(); };
    if ($('bNext')) setTimeout(function () { $('bNext') && $('bNext').focus(); }, 30);
  }
  function showFb(cls, html) { var f = $('fb'); f.className = 'fb ' + cls; f.innerHTML = html; cur.fb = { cls: cls, html: html }; }
  function readInput() { return cur.task.frac ? { n: $('inN').value, d: $('inD').value } : $('inA').value; }
  function check() {
    var res = V.check(cur.task, readInput());
    if (res.status === 'empty' || res.status === 'invalid' || res.status === 'ambiguous') { showFb('info', esc(res.message)); return; }
    if (res.status === 'correct') {
      cur.solved = true; cur.recorded = true;
      if (cur.shown) { showFb('info', 'Richtig. Weil du die Lösung angesehen hast, zählt diese Aufgabe nicht. Probiere jetzt eine neue.'); renderTask(); return; }
      var before = Lr.level(state, cur.task.topic);
      var ev = Lr.record(state, cur.task, { solved: true, firstTry: cur.attempts === 0, hints: cur.hints, wrong: cur.attempts, patterns: cur.patterns });
      var rw = R.taskSolved(state, { firstTry: cur.attempts === 0, hints: cur.hints, levelUp3: ev === 'up' && Lr.level(state, cur.task.topic) === 3 && before === 2 });
      save(); MQ.Audio.play('correct');
      var msg = '<b>Richtig!</b> +' + rw.coins + ' Coins · +' + rw.xp + ' XP' + (cur.hints ? ' (mit Hilfe – gut gemacht!)' : '');
      if (res.note) msg += '<br>' + esc(res.note);
      rw.events.forEach(function (e) {
        if (e.type === 'streak') msg += '<br>Fünf in Folge! +' + e.coins + ' Bonus-Coins';
        if (e.type === 'daily') msg += '<br>Tagesziel geschafft! +' + e.coins + ' Coins';
        if (e.type === 'levelup') toast('Neue Erfahrungsstufe: ' + e.level);
        if (e.type === 'achievement') toast('Erfolg: ' + e.name);
      });
      if (ev === 'up') msg += '<br>Du rechnest sicher. Ab jetzt: Stufe ' + Lr.level(state, cur.task.topic) + '.';
      if (ev === 'down') msg += '<br>Wir üben noch etwas auf Stufe ' + Lr.level(state, cur.task.topic) + '.';
      showFb('good', msg);
      renderTask();
      return;
    }
    cur.attempts++;
    if (res.pattern) cur.patterns.push(res.pattern);
    if (cur.attempts === 1) { R.taskNotSolved(state); save(); }
    if (cur.attempts >= C.maxAttempts) {
      showFb('warn', esc(res.message) + '<br>Schau dir die Hilfe oder die Lösung an. Danach bekommst du eine ähnliche Aufgabe.');
    } else showFb('warn', esc(res.message) + (cur.hints < 5 ? ' Du kannst auch eine Hilfe nutzen.' : ''));
    var inp = $('inA') || $('inN'); if (inp) { inp.select && inp.select(); }
    renderActions();
  }
  function hint() {
    var n = cur.hints + 1, st = H.stage(cur.task, n, rng);
    cur.hints = n;
    if (st.replace) {
      var old = cur.task;
      newTask(old); cur.panels = ['<div class="hint"><h4>Hilfestufe 5 · ' + esc(st.title) + '</h4>' + st.html + '</div>'];
      renderTask(); return;
    }
    cur.panels.push('<div class="hint"><h4>Stufe ' + n + ' · ' + esc(st.title) + '</h4>' + st.html + '</div>');
    renderTask();
  }
  function showSolution() {
    cur.shown = true; cur.locked = true;
    finishUnsolved();
    cur.panels.push('<div class="hint"><h4>Lösung</h4>' + H.solutionHTML(cur.task) + '</div>');
    showFb('info', 'Die Lösung zählt nicht als selbst gelöst. Gleich kommt eine ähnliche Aufgabe – die schaffst du allein.');
    renderTask();
  }

  /* ---------- Abenteuer / Weltkarte ---------- */
  var selLevel = null, runner = null;
  function viewWorld() {
    if (selLevel == null) selLevel = nextLevel();
    var pts = [[70, 250], [190, 175], [320, 230], [450, 140], [585, 190]];
    var svg = '<svg viewBox="0 0 660 300" role="group" aria-label="Weltkarte: Der magische Wald"><defs><linearGradient id="ms" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d5a4e"/><stop offset="1" stop-color="#1c3f37"/></linearGradient><radialGradient id="mg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff1c9" stop-opacity=".7"/><stop offset="1" stop-color="#fff1c9" stop-opacity="0"/></radialGradient></defs><rect width="660" height="300" fill="url(#ms)"/>';
    for (var k = 0; k < 18; k++) { var tx = (k * 97) % 660, ty = 40 + ((k * 53) % 220); svg += '<g fill="#244c42" opacity=".9"><circle cx="' + tx + '" cy="' + ty + '" r="' + (16 + k % 3 * 6) + '"/><circle cx="' + (tx + 14) + '" cy="' + (ty + 8) + '" r="' + (12 + k % 2 * 5) + '"/></g>'; }
    svg += '<path d="M10 280 C120 300 120 160 190 175 S280 260 320 230 S400 120 450 140 S560 230 640 160" fill="none" stroke="#c9b27a" stroke-width="14" stroke-linecap="round" opacity=".55"/><path d="M10 280 C120 300 120 160 190 175 S280 260 320 230 S400 120 450 140 S560 230 640 160" fill="none" stroke="#e9d8a8" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>';
    pts.forEach(function (p, i) {
      var n = i + 1, l = state.game.levels[n], avail = R.levelAvailable(state, n), sel = n === selLevel;
      var fill = l.done ? '#6fae5a' : (l.paid ? '#3f8f6b' : (avail ? '#c9821f' : '#5b6e66'));
      svg += '<g class="node" tabindex="0" role="button" data-lv="' + n + '" aria-label="Level ' + n + ': ' + esc(MQ.Levels[i].name) + ', ' + (l.done ? l.stars + ' Sterne' : avail ? (l.paid ? 'freigeschaltet' : 'kann freigeschaltet werden') : 'gesperrt') + '">' +
        (sel ? '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="46" fill="url(#mg)"/>' : '') +
        '<circle class="n" cx="' + p[0] + '" cy="' + p[1] + '" r="24" fill="' + fill + '" stroke="#fbfdf8" stroke-width="' + (sel ? 5 : 3) + '"/>' +
        '<text x="' + p[0] + '" y="' + (p[1] + 7) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#fff">' + (avail || l.paid ? n : '•') + '</text>' +
        '<text x="' + p[0] + '" y="' + (p[1] + 44) + '" text-anchor="middle" font-size="16" fill="#f3c54f">' + '★'.repeat(l.stars) + '<tspan fill="#7d9188">' + '★'.repeat(3 - l.stars) + '</tspan></text></g>';
    });
    svg += '<path d="M600 60c6 6 12 12 10 20-2 10-6 18-10 20-4-2-8-10-10-20-2-8 4-14 10-20z" fill="#62d6c9" opacity=".9"/></svg>';
    var L = MQ.Levels[selLevel - 1], ls = state.game.levels[selLevel], avail = R.levelAvailable(state, selLevel), half = Math.ceil(L.crystals.length / 2);
    var action;
    if (ls.paid) action = '<button class="btn primary" id="play">' + (ls.done ? 'Nochmal spielen (kostenlos)' : 'Spielen') + '</button>';
    else if (!avail) action = '<p class="muted">Schaffe zuerst Level ' + (selLevel - 1) + '.</p>';
    else if (state.coins >= C.missionCost) action = '<button class="btn amber" id="buy">Freischalten · ' + C.missionCost + ' Coins</button>';
    else action = '<p>Dir fehlen noch <b>' + (C.missionCost - state.coins) + ' Coins</b>. Das sind etwa ' + Math.ceil((C.missionCost - state.coins) / C.rewards.correct) + ' Aufgaben.</p><a class="btn primary" href="#training">Zum Mathetraining</a>';
    view.innerHTML = '<h1>Welt 1: Der magische Wald</h1><p class="muted">' + esc(MQ.World1.intro) + '</p>' +
      '<div class="card map" style="padding:0">' + svg + '</div>' +
      '<section class="card lvlpanel"><div><h2>Level ' + selLevel + ': ' + esc(L.name) + '</h2><p>' + esc(L.teach) + '</p>' +
      '<ul class="crit"><li>' + starsHTML(1) + ' Ziel erreichen</li><li>' + starsHTML(2) + ' mindestens ' + half + ' von ' + L.crystals.length + ' Kristallen</li><li>' + starsHTML(3) + ' alle ' + L.crystals.length + ' Kristalle</li></ul>' +
      '<p class="muted">Steuerung: Tippen, Klicken oder Leertaste = Springen. Länger halten = höher. ' + (L.doubleJump ? 'In der Luft noch einmal = Doppelsprung. ' : '') + 'Esc = Pause.</p>' +
      '<div class="row">' + action + '</div></div><div style="text-align:right">' + starsHTML(ls.stars) + '<br><span class="muted">Bestwert: ' + ls.best + '/' + L.crystals.length + ' Kristalle' + (ls.secret ? '<br>Glühsamen gefunden' : '') + '</span></div></section>' +
      '<h2>Weitere Welten</h2><div class="worlds">' + ['Tal der Wasserfälle', 'Kristallhöhlen', 'Schwebende Inseln', 'Der verlorene Tempel'].map(function (w, i) { return '<div class="world"><b>Welt ' + (i + 2) + ': ' + w + '</b>In Planung (spätere Version)</div>'; }).join('') + '</div>';
    view.querySelectorAll('.node').forEach(function (n) {
      function pick() { selLevel = +n.dataset.lv; viewWorld(); var b = $('play') || $('buy'); if (b) b.focus(); }
      n.addEventListener('click', pick); n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    if ($('buy')) $('buy').onclick = function () {
      dialog('Level freischalten?', '<p>„' + esc(L.name) + '“ kostet einmalig <b>' + C.missionCost + ' Coins</b>. Danach hast du ' + (state.coins - C.missionCost) + ' Coins. Wiederholen ist danach immer kostenlos.</p>', [
        { label: 'Abbrechen' },
        { label: 'Freischalten', cls: 'amber', action: function () { var r = R.buyMission(state, selLevel); save(); if (r.ok) { MQ.Audio.play('coin'); toast('Level ' + selLevel + ' freigeschaltet'); } viewWorld(); } }
      ]);
    };
    if ($('play')) $('play').onclick = function () { startLevel(selLevel); };
  }

  function startLevel(n) {
    var L = MQ.Levels[n - 1], g = $('game');
    if (!state.game.levels[n].paid) return;
    g.hidden = false; document.body.style.overflow = 'hidden';
    g.innerHTML = '<canvas aria-label="Spielfläche. Tippen zum Springen."></canvas>' +
      '<div class="hud"><span class="lv">' + esc(L.name) + '</span><span class="prog" aria-hidden="true"><i id="hprog"></i></span><span class="cr">' + crystalSVG() + '<span id="hcr">0/' + L.crystals.length + '</span></span><button id="hpause" aria-label="Pause">❚❚</button></div>' +
      '<div class="overlay" id="ov"></div><div class="rotate" id="rot">Tipp: Querformat zeigt mehr vom Weg</div>';
    var ov = $('ov');
    function msgReady() {
      ov.innerHTML = '<div class="msg tapthrough"><h2>Level ' + n + ': ' + esc(L.name) + '</h2><p>' + esc(L.teach) + '</p><ul class="crit"><li>' + starsHTML(1) + ' Ziel</li><li>' + starsHTML(2) + ' ' + Math.ceil(L.crystals.length / 2) + ' Kristalle</li><li>' + starsHTML(3) + ' alle ' + L.crystals.length + '</li></ul><p><b>Tippe irgendwo, um loszulaufen.</b></p></div>';
    }
    function hud(h) {
      $('hcr').textContent = h.crystals + '/' + h.total; $('hprog').style.width = (h.progress * 100) + '%';
      if (h.paused) {
        ov.innerHTML = '<div class="msg no-jump"><h2>Pause</h2><div class="btns"><button class="btn primary" id="pRes">Weiter</button><button class="btn" id="pRe">Neu starten</button><button class="btn" id="pFs">Vollbild</button><button class="btn" id="pEx">Zur Karte</button></div></div>';
        $('pRes').onclick = function () { runner.resume(); }; $('pRe').onclick = function () { runner.restart(); };
        $('pEx').onclick = closeGame; $('pFs').onclick = fullscreen;
        if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) $('pFs').hidden = true;
        setTimeout(function () { $('pRes') && $('pRes').focus(); }, 30);
      } else if (h.phase === 'ready') msgReady();
      else if (h.phase === 'dead') ov.innerHTML = '<div class="msg tapthrough"><h2>Hoppla!</h2><p>' + (h.cause === 'fall' ? 'Lumo ist ins Wasser gefallen.' : h.cause === 'thorn' ? 'Vorsicht, Dornen!' : 'Lumo ist angestoßen.') + ' Nichts geht verloren.</p><p><b>Tippe, um am letzten Kontrollpunkt weiterzulaufen.</b></p></div>';
      else ov.innerHTML = '';
    }
    runner = MQ.Runner.create({
      stage: g, canvas: g.querySelector('canvas'), level: L, settings: state.settings, skin: state.game.skin, companion: state.game.companion,
      onHud: hud, onPauseChange: function () { /* HUD zeigt Pause */ },
      onEnd: function (res) {
        var r = R.completeLevel(state, n, res.collected, res.total, res.secret, S.LEVEL_COUNT);
        var evs = R.addCrystals(state, res.collected).concat(r.events || []);
        save();
        var next = n < S.LEVEL_COUNT ? n + 1 : null;
        ov.innerHTML = '<div class="msg no-jump"><h2>Geschafft!</h2><div>' + starsHTML(r.stars, 'bigstars') + '</div><p>' + res.collected + ' von ' + res.total + ' Kristallen' + (res.secret ? ' · Glühsamen gefunden!' : '') + '</p>' +
          (evs.length ? '<p>' + evs.filter(function (e) { return e.type === 'achievement'; }).map(function (e) { return 'Neuer Erfolg: ' + esc(e.name); }).join('<br>') + '</p>' : '') +
          '<div class="btns"><button class="btn" id="rAgain">Nochmal</button><button class="btn" id="rMap">Zur Karte</button>' + (next ? '<button class="btn primary" id="rNext">Weiter zu Level ' + next + '</button>' : '') + '</div></div>';
        $('rAgain').onclick = function () { runner.restart(); };
        $('rMap').onclick = closeGame;
        if ($('rNext')) $('rNext').onclick = function () { closeGame(); selLevel = next; location.hash = '#welt'; viewWorld(); };
        setTimeout(function () { var b = $('rNext') || $('rMap'); b && b.focus(); }, 50);
      }
    });
    $('hpause').onclick = function () { if (runner.isPaused()) runner.resume(); else runner.pause(); };
    msgReady();
  }
  function fullscreen() {
    var g = $('game');
    try { (g.requestFullscreen || g.webkitRequestFullscreen).call(g); } catch (e) { toast('Vollbild ist hier nicht möglich.'); }
    if (runner) setTimeout(runner.resize, 300);
  }
  function closeGame() {
    if (runner) { runner.destroy(); runner = null; }
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* */ }
    var g = $('game'); g.hidden = true; g.innerHTML = ''; document.body.style.overflow = '';
    renderChips(); if ((location.hash || '#start') === '#welt') viewWorld();
  }

  /* ---------- Shop & Sammlung ---------- */
  function viewShop() {
    var h = '<h1>Shop &amp; Sammlung</h1><p class="muted">Alles hier ist nur zum Gestalten. Es macht das Spiel nicht leichter. Preise in MatheCoins, kein echtes Geld.</p><div class="grid">';
    C.shop.forEach(function (it) {
      var own = state.game.owned.indexOf(it.id) >= 0, active = it.kind === 'skin' ? state.game.skin === it.id : state.game.companion;
      var pic = it.kind === 'skin' ? lumoSVG(it.id, 's') : '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="ff"><stop offset="0" stop-color="#fffbd0"/><stop offset="1" stop-color="#fff0a0" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="40" fill="url(#ff)"/><ellipse cx="50" cy="52" rx="10" ry="13" fill="#f3d27a"/><ellipse cx="38" cy="40" rx="12" ry="7" fill="#dff3ff" opacity=".8"/><ellipse cx="62" cy="40" rx="12" ry="7" fill="#dff3ff" opacity=".8"/></svg>';
      var btn = own ? (active ? '<button class="btn small" disabled>Aktiv</button>' : '<button class="btn small primary" data-use="' + it.id + '">' + (it.kind === 'skin' ? 'Auswählen' : 'Mitnehmen') + '</button>')
        : '<button class="btn small amber" data-buy="' + it.id + '"' + (state.coins < it.cost ? ' disabled' : '') + '>Kaufen</button>';
      if (own && it.kind === 'companion' && active) btn = '<button class="btn small" data-off="1">Zu Hause lassen</button>';
      h += '<div class="card item">' + pic + '<b>' + esc(it.name) + '</b>' + (own ? '<span class="muted">Gehört dir</span>' : '<span class="price">' + coinSVG() + it.cost + '</span>') + btn + '</div>';
    });
    h += '</div><section class="card"><h2>Sammlung</h2><p><b>' + state.game.crystals + '</b> Energiekristalle insgesamt · <b>' + countStars() + '</b> von 15 Sternen</p>' +
      '<p>Versteckte Glühsamen:</p><div class="seeds">' + [1, 2, 3, 4, 5].map(function (i) { return '<span class="' + (state.game.levels[i].secret ? 'on' : '') + '" title="Level ' + i + '"></span>'; }).join('') + '</div>' +
      '<h3 style="margin-top:18px">Erfolge</h3><div class="badges">' + R.ACHIEVEMENTS.map(function (a) { var got = state.achievements[a.id]; return '<div class="badge' + (got ? ' got' : '') + '"><span class="ic" aria-hidden="true">' + (got ? '★' : '?') + '</span><span><b>' + esc(a.name) + '</b><br><small>' + esc(a.text) + '</small></span></div>'; }).join('') + '</div></section>';
    view.innerHTML = h;
    view.querySelectorAll('[data-buy]').forEach(function (b) {
      b.onclick = function () {
        var it = C.shop.filter(function (x) { return x.id === b.dataset.buy; })[0];
        dialog(it.name + ' kaufen?', '<p>Preis: <b>' + it.cost + ' Coins</b>. Danach hast du ' + (state.coins - it.cost) + ' Coins.</p>', [{ label: 'Abbrechen' }, { label: 'Kaufen', cls: 'amber', action: function () {
          if (R.buyItem(state, it.id).ok) { if (it.kind === 'skin') state.game.skin = it.id; else state.game.companion = true; save(); MQ.Audio.play('coin'); toast(it.name + ' gehört jetzt dir.'); } viewShop();
        } }]);
      };
    });
    view.querySelectorAll('[data-use]').forEach(function (b) { b.onclick = function () { var it = C.shop.filter(function (x) { return x.id === b.dataset.use; })[0]; if (it.kind === 'skin') state.game.skin = it.id; else state.game.companion = true; save(); viewShop(); }; });
    view.querySelectorAll('[data-off]').forEach(function (b) { b.onclick = function () { state.game.companion = false; save(); viewShop(); }; });
  }

  /* ---------- Fortschritt ---------- */
  function viewProgress() {
    var needs = Lr.needs(state), strong = [], practice = [];
    G.topics.forEach(function (t) {
      var s = state.stats[t.id]; if (!s || s.tasks < 3) return;
      var rate = s.ok / Math.max(1, s.tasks);
      if (s.level >= 2 && rate >= 0.8) strong.push(t); else if (rate < 0.6) practice.push(t);
    });
    var rows = G.topics.filter(function (t) { return state.stats[t.id]; }).map(function (t) {
      var s = state.stats[t.id], d = ''; for (var i = 1; i <= 3; i++) d += '<i class="' + (i <= s.level ? 'on' : '') + '"></i>';
      return '<tr><td>' + esc(t.name) + ' <small class="muted">(' + G.PATHS[t.path] + ')</small></td><td><span class="lvdots" aria-label="Stufe ' + s.level + ' von 3">' + d + '</span></td><td class="n">' + s.ok + '</td><td class="n">' + s.tasks + '</td><td class="n">' + s.hint + '</td></tr>';
    }).join('');
    var legacy = Object.keys(state.legacyStats || {});
    view.innerHTML = '<h1>Mein Fortschritt</h1><p class="muted">Nur für dich. Hier gibt es keine Rangliste.</p>' +
      '<div class="kpis"><div class="kpi"><div class="big">' + state.total + '</div>Aufgaben gelöst</div><div class="kpi"><div class="big">' + state.xp + '</div>XP · Stufe ' + R.xpLevel(state.xp) + '</div><div class="kpi"><div class="big">' + Math.min(state.daily, C.rewards.dailyGoal) + '/' + C.rewards.dailyGoal + '</div>Tagesziel</div><div class="kpi"><div class="big">' + Object.keys(state.achievements).length + '</div>Erfolge</div></div>' +
      '<div class="grid" style="margin-top:18px"><section class="card"><h2>Das kannst du schon</h2>' + (strong.length ? '<ul>' + strong.map(function (t) { return '<li>' + esc(t.name) + '</li>'; }).join('') + '</ul>' : '<p class="muted">Löse ein paar Aufgaben. Dann siehst du hier deine Stärken.</p>') + '</section>' +
      '<section class="card"><h2>Hier lohnt sich Üben</h2>' + (needs.length || practice.length ? '<ul>' + needs.map(function (n) { return '<li>' + esc(V.PATTERN_NAME[n.pattern] || n.pattern) + ' <small class="muted">(' + n.count + '-mal aufgefallen)</small></li>'; }).join('') + practice.map(function (t) { return '<li>' + esc(t.name) + '</li>'; }).join('') + '</ul><p class="muted">Im gemischten Training kommen diese Themen etwas öfter.</p>' : '<p class="muted">Noch nichts aufgefallen. Ein einzelner Fehler zählt hier nicht.</p>') + '</section></div>' +
      '<section class="card"><h2>Themen</h2>' + (rows ? '<div style="overflow-x:auto"><table class="stats"><thead><tr><th>Thema</th><th>Stufe</th><th class="n" style="text-align:right">gelöst</th><th style="text-align:right">bearbeitet</th><th style="text-align:right">mit Hilfe</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="muted">Noch keine Aufgaben bearbeitet.</p>') +
      (legacy.length ? '<p class="muted" style="margin-top:10px">Aus früheren Versionen übernommen: ' + legacy.map(function (k) { return esc(k) + ' (' + state.legacyStats[k].ok + ' gelöst)'; }).join(', ') + '</p>' : '') + '</section>';
  }

  /* ---------- Einstellungen ---------- */
  function viewSettings() {
    var s = state.settings;
    function sw(id, on, label, help) { return '<div class="set"><div class="lab"><b id="l' + id + '">' + label + '</b><span class="muted">' + help + '</span></div><button class="switch" role="switch" id="' + id + '" aria-checked="' + on + '" aria-labelledby="l' + id + '"></button></div>'; }
    function seg(id, val, list, label, help) { return '<div class="set"><div class="lab"><b>' + label + '</b><span class="muted">' + help + '</span></div><div class="seg" role="group" aria-label="' + label + '">' + list.map(function (o) { return '<button data-set="' + id + '" data-v="' + o[0] + '" aria-pressed="' + (String(val) === String(o[0])) + '">' + o[1] + '</button>'; }).join('') + '</div></div>'; }
    view.innerHTML = '<h1>Einstellungen</h1><section class="card">' +
      sw('sSound', s.sound, 'Soundeffekte', 'Selbst erzeugte, leise Klänge. Standard: aus (Klassenraum).') +
      sw('sMotion', s.reduceMotion, 'Animationen reduzieren', 'Weniger Bewegung und Partikel.') +
      seg('quality', s.quality, [['hoch', 'Hoch'], ['niedrig', 'Niedrig']], 'Grafikqualität', 'Niedrig für ältere Tablets.') +
      seg('speed', s.speed, [[1, 'Normal'], [0.8, 'Ruhig']], 'Spieltempo', 'Ruhig: Das Spiel läuft langsamer.') +
      seg('fontScale', s.fontScale, [[1, 'Normal'], [1.15, 'Groß'], [1.3, 'Sehr groß']], 'Schriftgröße', 'Für alle Texte.') +
      '</section><section class="card"><h2>Lernpfad</h2>' + pathPicker() + '</section>' +
      '<section class="card"><h2>Spielstand</h2><p>Dein Fortschritt wird nur auf diesem Gerät gespeichert. <b>Wenn Browserdaten gelöscht werden, ist er weg.</b> Sichere ihn deshalb ab und zu.</p>' +
      (S.isMemoryOnly() ? '<p class="notice">In diesem Browser ist Speichern nicht möglich.</p>' : '') +
      '<div class="row"><button class="btn" id="exDl">Als Datei sichern</button><button class="btn" id="exCp">Als Text kopieren</button></div>' +
      '<div class="row" style="margin-top:10px"><label class="btn" for="imFile">Datei laden</label><input type="file" id="imFile" accept=".json,application/json,text/plain" class="sr"><button class="btn" id="imTx">Text einfügen</button></div>' +
      '<div id="exBox" style="margin-top:10px"></div>' +
      '<div class="row" style="margin-top:14px"><button class="btn ghost" id="reset">Spielstand zurücksetzen</button></div></section>' +
      '<section class="card"><h2>Datenschutz</h2><p>Keine Anmeldung, keine Werbung, kein Tracking. Es werden keine Daten an Server gesendet. Coins und XP kann man nicht mit Geld kaufen.</p><p class="muted">Version ' + MQ.VERSION + '</p></section>';
    function toggle(id, key, after) { $(id).onclick = function () { s[key] = !s[key]; save(); applySettings(); if (after) after(); viewSettings(); $(id).focus(); }; }
    toggle('sSound', 'sound', function () { if (s.sound) MQ.Audio.play('correct'); });
    toggle('sMotion', 'reduceMotion');
    view.querySelectorAll('[data-set]').forEach(function (b) { b.onclick = function () { var k = b.dataset.set, v = b.dataset.v; s[k] = k === 'quality' ? v : parseFloat(v); save(); applySettings(); viewSettings(); }; });
    bindPaths(viewSettings);
    $('exDl').onclick = function () {
      var data = S.exportJSON(state), ok = false;
      try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = 'mathequest-spielstand-' + N.today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); ok = true; } catch (e) { ok = false; }
      $('exBox').innerHTML = '<p class="muted">' + (ok ? 'Falls kein Download startet, kopiere den Text:' : 'Download nicht möglich. Kopiere den Text:') + '</p><textarea readonly aria-label="Spielstand als Text">' + esc(data) + '</textarea>';
    };
    $('exCp').onclick = function () {
      var data = S.exportJSON(state);
      $('exBox').innerHTML = '<textarea readonly id="exT" aria-label="Spielstand als Text">' + esc(data) + '</textarea>';
      try { navigator.clipboard.writeText(data).then(function () { toast('Spielstand kopiert.'); }, function () { $('exT').select(); toast('Bitte markierten Text kopieren.'); }); } catch (e) { $('exT').select(); }
    };
    function doImport(text) {
      var r = S.importJSON(text);
      if (!r.ok) { toast(r.error); return; }
      dialog('Spielstand laden?', '<p>Der aktuelle Spielstand wird ersetzt. Geladen: ' + r.state.coins + ' Coins, ' + r.state.xp + ' XP, ' + r.state.total + ' Aufgaben.</p>', [{ label: 'Abbrechen' }, { label: 'Laden', cls: 'primary', action: function () { state = r.state; cur = null; save(); applySettings(); toast('Spielstand geladen.'); viewSettings(); } }]);
    }
    $('imFile').onchange = function () { var f = this.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { doImport(rd.result); }; rd.readAsText(f); this.value = ''; };
    $('imTx').onclick = function () {
      $('exBox').innerHTML = '<label for="imT" class="muted">Spielstand-Text hier einfügen:</label><textarea id="imT"></textarea><div class="row" style="margin-top:8px"><button class="btn primary" id="imGo">Laden</button></div>';
      $('imT').focus(); $('imGo').onclick = function () { doImport($('imT').value); };
    };
    $('reset').onclick = function () {
      dialog('Wirklich zurücksetzen?', '<p>Alle Coins, XP, Sterne und Einstellungen auf diesem Gerät werden gelöscht. Das kann man nicht rückgängig machen. Tipp: Sichere vorher deinen Spielstand.</p>', [
        { label: 'Abbrechen' }, { label: 'Zurücksetzen', cls: 'amber', action: function () { state = S.reset(); cur = null; applySettings(); save(); toast('Spielstand zurückgesetzt.'); viewSettings(); } }
      ]);
    };
  }

  /* ---------- Start ---------- */
  var loaded = S.load(), notice = loaded.notice;
  state = loaded.state;
  if (!state.legacy && state.total === 0 && state.xp === 0 && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) state.settings.reduceMotion = true;
  $('ver').textContent = MQ.VERSION;
  applySettings(); renderChips();
  window.addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
  route();
  if (notice && location.hash && location.hash !== '#start') { toast(notice); notice = null; }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.self === window.top) {
    try { navigator.serviceWorker.register('sw.js').catch(function () { /* optional */ }); } catch (e) { /* */ }
  }
  MQ.App = { state: function () { return state; }, current: function () { return cur; }, startLevel: startLevel, closeGame: closeGame };
})();
