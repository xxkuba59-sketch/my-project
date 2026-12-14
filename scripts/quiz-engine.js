/* quiz-engine.js — silnik quizów dla serwisów edukacyjnych (bez zależności).
   QuizEngine.create({mount, questions:[{q,a:[],c,why}], time, storeKey, shuffle, onDone}) */
(function (g) {
  'use strict';
  var CSS = ''
  + '.qe{--_p:var(--panel,#141a24);--_l:var(--line,#2b3547);--_i:var(--ink,#eef);--_d:var(--dim,#9aa);--_a:var(--acc,#6cf);--_ok:var(--ok,#4ade80);--_bad:var(--bad,#f87171);color:var(--_i)}'
  + '.qe-top{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:12px;letter-spacing:1px;color:var(--_d);margin-bottom:8px}'
  + '.qe-top b{color:var(--_a);font-size:14px}'
  + '.qe-bar{height:7px;border-radius:99px;background:var(--_l);overflow:hidden;margin-bottom:16px}'
  + '.qe-bar i{display:block;height:100%;background:var(--_a);transition:width .25s;border-radius:99px}'
  + '.qe-q{font-size:clamp(16px,2.4vw,20px);font-weight:700;line-height:1.5;margin-bottom:14px}'
  + '.qe-opts{display:grid;gap:9px}'
  + '.qe-o{display:flex;gap:11px;align-items:center;text-align:left;font:inherit;color:var(--_i);background:var(--_p);border:1px solid var(--_l);border-radius:11px;padding:12px 14px;cursor:pointer;transition:.16s}'
  + '.qe-o:hover:not(:disabled){border-color:var(--_a);transform:translateX(4px)}'
  + '.qe-o:disabled{cursor:default}'
  + '.qe-o span{flex:none;width:24px;height:24px;display:grid;place-items:center;border-radius:7px;background:var(--_l);font-size:12px;font-weight:800}'
  + '.qe-o.ok{border-color:var(--_ok);color:var(--_ok);box-shadow:0 0 0 1px var(--_ok) inset}'
  + '.qe-o.ok span{background:var(--_ok);color:#04140a}'
  + '.qe-o.no{border-color:var(--_bad);color:var(--_bad)}'
  + '.qe-fb{margin-top:13px;padding:12px 14px;border-radius:11px;border:1px dashed var(--_l);font-size:13px;line-height:1.6;color:var(--_d);display:none}'
  + '.qe-fb.on{display:block}'
  + '.qe-fb b{color:var(--_i)}'
  + '.qe-next{margin-top:13px;font:inherit;font-weight:700;letter-spacing:1px;cursor:pointer;border:0;border-radius:10px;padding:11px 20px;background:var(--_a);color:#08111c;display:none}'
  + '.qe-next.on{display:inline-block}'
  + '.qe-next:hover{filter:brightness(1.12)}'
  + '.qe-res{text-align:center;padding:14px 6px}'
  + '.qe-res h3{font-size:clamp(20px,3.4vw,28px);margin-bottom:8px;color:var(--_a)}'
  + '.qe-res p{color:var(--_d);font-size:14px;line-height:1.7;margin-bottom:14px}'
  + '.qe-res b{color:var(--_i);font-size:19px}'
  + '.qe-time{font-variant-numeric:tabular-nums}';

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function inject() {
    if (document.getElementById('qe-css')) return;
    var s = document.createElement('style'); s.id = 'qe-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function create(o) {
    inject();
    var mount = typeof o.mount === 'string' ? document.querySelector(o.mount) : o.mount;
    if (!mount || !o.questions || !o.questions.length) return null;
    var src = o.questions, per = o.time || 0, key = o.storeKey || '', deck = [], idx = 0, score = 0,
        lock = false, tick = null, left = 0, dead = false;
    var root = document.createElement('div'); root.className = 'qe';
    mount.innerHTML = ''; mount.appendChild(root);

    function build() {
      deck = (o.shuffle === false ? src.slice() : shuffle(src)).map(function (q) {
        var order = o.shuffleAnswers === false ? q.a.map(function (_, i) { return i; }) : shuffle(q.a.map(function (_, i) { return i; }));
        return { q: q.q, why: q.why || '', a: order.map(function (i) { return q.a[i]; }), c: order.indexOf(q.c) };
      });
      idx = 0; score = 0; render();
    }
    function stop() { if (tick) { clearInterval(tick); tick = null; } }
    function head() {
      var best = key ? load(key) : null;
      return '<div class="qe-top"><span>PYTANIE <b>' + (idx + 1) + '/' + deck.length + '</b></span>'
        + '<span>WYNIK <b>' + score + '</b>' + (best ? ' · REKORD ' + best.score + '/' + best.total : '') + '</span>'
        + (per ? '<span class="qe-time">⏱ ' + Math.ceil(left) + ' s</span>' : '') + '</div>'
        + '<div class="qe-bar"><i style="width:' + (idx / deck.length * 100) + '%"></i></div>';
    }
    function render() {
      stop(); lock = false; left = per;
      var q = deck[idx];
      root.innerHTML = head() + '<div class="qe-q">' + esc(q.q) + '</div><div class="qe-opts">'
        + q.a.map(function (a, i) { return '<button class="qe-o" data-i="' + i + '"><span>' + (i + 1) + '</span>' + esc(a) + '</button>'; }).join('')
        + '</div><div class="qe-fb" role="status" aria-live="polite"></div><button class="qe-next">Dalej →</button>';
      root.querySelectorAll('.qe-o').forEach(function (b) { b.onclick = function () { answer(+b.dataset.i); }; });
      root.querySelector('.qe-next').onclick = advance;
      if (per) tick = setInterval(function () {
        left -= 0.1;
        var t = root.querySelector('.qe-time'); if (t) t.textContent = '⏱ ' + Math.max(0, Math.ceil(left)) + ' s';
        if (left <= 0) answer(-1);
      }, 100);
    }
    function answer(i) {
      if (lock || dead) return;
      lock = true; stop();
      var q = deck[idx], btns = root.querySelectorAll('.qe-o');
      btns.forEach(function (b) { b.disabled = true; });
      btns[q.c].classList.add('ok');
      var good = i === q.c;
      if (good) score++; else if (i >= 0) btns[i].classList.add('no');
      var fb = root.querySelector('.qe-fb');
      fb.innerHTML = '<b>' + (good ? '✓ Dobrze!' : i < 0 ? '⏱ Czas minął.' : '✗ Nie tym razem.') + '</b> ' + esc(q.why);
      fb.classList.add('on');
      var nx = root.querySelector('.qe-next');
      nx.textContent = idx + 1 >= deck.length ? 'Zobacz wynik →' : 'Dalej →';
      nx.classList.add('on'); nx.focus();
      var top = root.querySelector('.qe-top'); if (top) top.children[1].innerHTML = 'WYNIK <b>' + score + '</b>';
    }
    function advance() { idx++; idx >= deck.length ? finish() : render(); }
    function finish() {
      stop();
      var pct = Math.round(score / deck.length * 100), prev = key ? load(key) : null, rec = false;
      if (key && (!prev || score > prev.score)) { save(key, { score: score, total: deck.length, at: Date.now() }); rec = true; }
      var grade = pct === 100 ? 'Mistrzostwo!' : pct >= 80 ? 'Świetny wynik!' : pct >= 50 ? 'Dobra podstawa.' : 'Warto powtórzyć teorię.';
      root.innerHTML = '<div class="qe-res"><h3>' + grade + '</h3><p><b>' + score + ' / ' + deck.length + '</b> (' + pct + '%)'
        + (rec ? '<br>🏆 Nowy rekord zapisany w tej przeglądarce.' : prev ? '<br>Twój rekord: ' + prev.score + '/' + prev.total + '.' : '')
        + '</p><button class="qe-next on">↻ Zagraj ponownie</button></div>';
      root.querySelector('.qe-next').onclick = build;
      if (typeof o.onDone === 'function') o.onDone({ score: score, total: deck.length, pct: pct });
    }
    function onKey(e) {
      if (dead || /input|textarea|select/i.test(e.target.tagName)) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= 4 && !lock && root.querySelector('.qe-o')) { e.preventDefault(); answer(n - 1); }
      else if ((e.key === 'Enter' || e.key === ' ') && lock && root.querySelector('.qe-next.on')) { e.preventDefault(); advance(); }
    }
    document.addEventListener('keydown', onKey);
    build();
    return {
      restart: build,
      destroy: function () { dead = true; stop(); document.removeEventListener('keydown', onKey); mount.innerHTML = ''; }
    };
  }
  g.QuizEngine = { create: create };
})(window);