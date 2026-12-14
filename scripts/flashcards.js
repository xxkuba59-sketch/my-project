/* flashcards.js — fiszki z powtórkami rozłożonymi w czasie (system Leitnera).
   Flashcards.create({mount, cards:[{f,b,tag}], storeKey, perSession}) */
(function (g) {
  'use strict';
  var DAYS = [0, 1, 3, 7, 16, 30];
  var CSS = ''
  + '.fc{--_p:var(--panel,#141a24);--_l:var(--line,#2b3547);--_i:var(--ink,#eef);--_d:var(--dim,#9aa);--_a:var(--acc,#6cf);--_a2:var(--acc2,#f6a);--_ok:var(--ok,#4ade80);--_bad:var(--bad,#f87171);color:var(--_i)}'
  + '.fc-stats{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}'
  + '.fc-st{flex:1;min-width:88px;border:1px solid var(--_l);border-radius:10px;padding:8px 10px;background:var(--_p)}'
  + '.fc-st span{display:block;font-size:9px;letter-spacing:2px;color:var(--_d)}'
  + '.fc-st b{font-size:17px;color:var(--_a)}'
  + '.fc-card{perspective:1100px;cursor:pointer;margin-bottom:12px}'
  + '.fc-in{position:relative;min-height:180px;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.4,1.4,.5,1)}'
  + '.fc-card.flip .fc-in{transform:rotateY(180deg)}'
  + '.fc-s{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border:1px solid var(--_l);border-radius:14px;background:var(--_p);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;padding:22px;text-align:center}'
  + '.fc-s.back{transform:rotateY(180deg);border-color:var(--_a);box-shadow:0 0 26px -12px var(--_a)}'
  + '.fc-tag{font-size:9px;letter-spacing:2px;color:var(--_a2);border:1px solid var(--_l);border-radius:99px;padding:3px 10px}'
  + '.fc-t{font-size:clamp(17px,2.6vw,22px);font-weight:700;line-height:1.45}'
  + '.fc-h{font-size:11px;color:var(--_d)}'
  + '.fc-g{display:none;gap:8px;flex-wrap:wrap}'
  + '.fc-g.on{display:flex}'
  + '.fc-g button{flex:1;min-width:104px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;border-radius:10px;padding:11px 8px;border:1px solid var(--_l);background:var(--_p);color:var(--_i);transition:.15s}'
  + '.fc-g button:hover{transform:translateY(-2px)}'
  + '.fc-g .g0:hover{border-color:var(--_bad);color:var(--_bad)}'
  + '.fc-g .g1:hover{border-color:var(--_a2);color:var(--_a2)}'
  + '.fc-g .g2:hover{border-color:var(--_ok);color:var(--_ok)}'
  + '.fc-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:11px;font-size:11px;color:var(--_d);flex-wrap:wrap}'
  + '.fc-mini{font:inherit;font-size:11px;cursor:pointer;background:none;border:1px solid var(--_l);color:var(--_d);border-radius:8px;padding:6px 11px}'
  + '.fc-mini:hover{border-color:var(--_a);color:var(--_a)}'
  + '.fc-done{text-align:center;border:1px dashed var(--_l);border-radius:14px;padding:26px 18px}'
  + '.fc-done h3{color:var(--_a);margin-bottom:8px;font-size:20px}'
  + '.fc-done p{color:var(--_d);font-size:13px;line-height:1.7;margin-bottom:14px}';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function inject() { if (document.getElementById('fc-css')) return; var s = document.createElement('style'); s.id = 'fc-css'; s.textContent = CSS; document.head.appendChild(s); }
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function today() { return Math.floor(Date.now() / 864e5); }

  function create(o) {
    inject();
    var mount = typeof o.mount === 'string' ? document.querySelector(o.mount) : o.mount;
    if (!mount || !o.cards || !o.cards.length) return null;
    var cards = o.cards, key = o.storeKey || 'fc.default', max = o.perSession || 8;
    var db = load(key), queue = [], pos = 0, flipped = false, dead = false, forced = false;
    var root = document.createElement('div'); root.className = 'fc';
    mount.innerHTML = ''; mount.appendChild(root);

    function rec(i) { return db[i] || (db[i] = { box: 0, due: 0, seen: 0 }); }
    function dueList() { var t = today(), out = []; cards.forEach(function (_, i) { if (rec(i).due <= t) out.push(i); }); return out; }
    function mastered() { return cards.filter(function (_, i) { return rec(i).box >= 4; }).length; }
    function start(force) {
      forced = !!force;
      var list = force ? cards.map(function (_, i) { return i; }) : dueList();
      queue = list.sort(function () { return Math.random() - 0.5; }).slice(0, max);
      pos = 0; flipped = false; render();
    }
    function stats() {
      return '<div class="fc-stats"><div class="fc-st"><span>DO POWTÓRKI</span><b>' + dueList().length + '</b></div>'
        + '<div class="fc-st"><span>OPANOWANE</span><b>' + mastered() + '/' + cards.length + '</b></div>'
        + '<div class="fc-st"><span>SESJA</span><b>' + Math.min(pos + 1, queue.length) + '/' + queue.length + '</b></div></div>';
    }
    function render() {
      if (!queue.length) {
        var next = Math.min.apply(null, cards.map(function (_, i) { return rec(i).due; }));
        var days = Math.max(0, next - today());
        root.innerHTML = stats() + '<div class="fc-done"><h3>✓ Wszystko powtórzone</h3><p>'
          + (days ? 'Kolejna powtórka za ' + days + ' dn. Opanowane: ' + mastered() + '/' + cards.length + '.' : 'Świetna robota — wróć jutro, aby utrwalić pamięć.')
          + '</p><button class="fc-mini fc-again">Powtórz mimo to</button></div>';
        root.querySelector('.fc-again').onclick = function () { start(true); };
        return;
      }
      if (pos >= queue.length) {
        root.innerHTML = stats() + '<div class="fc-done"><h3>Sesja zakończona</h3><p>Przejrzano ' + queue.length + ' fiszek. Opanowane łącznie: '
          + mastered() + '/' + cards.length + '. Kolejne terminy wyznaczył algorytm Leitnera.</p>'
          + '<button class="fc-mini fc-again">Nowa sesja</button></div>';
        root.querySelector('.fc-again').onclick = function () { start(forced); };
        return;
      }
      var c = cards[queue[pos]];
      root.innerHTML = stats()
        + '<div class="fc-card' + (flipped ? ' flip' : '') + '" tabindex="0" role="button" aria-label="Odwróć fiszkę"><div class="fc-in">'
        + '<div class="fc-s front">' + (c.tag ? '<span class="fc-tag">' + esc(c.tag) + '</span>' : '') + '<div class="fc-t">' + esc(c.f) + '</div><div class="fc-h">kliknij lub wciśnij spację, aby zobaczyć odpowiedź</div></div>'
        + '<div class="fc-s back"><div class="fc-t">' + esc(c.b) + '</div><div class="fc-h">oceń, jak dobrze to znałeś</div></div>'
        + '</div></div>'
        + '<div class="fc-g' + (flipped ? ' on' : '') + '"><button class="g0">1 · Jeszcze nie</button><button class="g1">2 · Prawie</button><button class="g2">3 · Umiem</button></div>'
        + '<div class="fc-foot"><span>Pudełko ' + rec(queue[pos]).box + '/5 · powtórki: 1 → 3 → 7 → 16 → 30 dni</span><button class="fc-mini fc-reset">Wyzeruj postępy</button></div>';
      var card = root.querySelector('.fc-card');
      card.onclick = flip;
      card.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); flip(); } };
      root.querySelectorAll('.fc-g button').forEach(function (b, i) { b.onclick = function () { grade(i); }; });
      root.querySelector('.fc-reset').onclick = function () { db = {}; save(key, db); start(false); };
    }
    function flip() { flipped = !flipped; render(); }
    function grade(g) {
      if (!flipped) { flip(); return; }
      var r = rec(queue[pos]);
      r.seen++;
      if (g === 0) r.box = 0;
      else if (g === 1) r.box = Math.max(0, r.box);
      else r.box = Math.min(5, r.box + 1);
      r.due = today() + DAYS[r.box];
      save(key, db);
      pos++; flipped = false; render();
    }
    function onKey(e) {
      if (dead || /input|textarea|select/i.test(e.target.tagName)) return;
      if (!queue.length || pos >= queue.length) return;
      if (e.key === ' ') { e.preventDefault(); flip(); }
      else if (flipped && ['1', '2', '3'].indexOf(e.key) > -1) { e.preventDefault(); grade(+e.key - 1); }
    }
    document.addEventListener('keydown', onKey);
    start(false);
    return {
      restart: function () { start(false); },
      reset: function () { db = {}; save(key, db); start(false); },
      destroy: function () { dead = true; document.removeEventListener('keydown', onKey); mount.innerHTML = ''; }
    };
  }
  g.Flashcards = { create: create, DAYS: DAYS };
})(window);