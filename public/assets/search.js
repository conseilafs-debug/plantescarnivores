/* Recherche interne : index statique /search-index.json, calcul côté navigateur */
(function () {
  'use strict';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var norm = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  var stem = function (t) { t = t.replace(/(es|s|x)$/, ''); return t.length > 3 ? t : t; };
  var SYN = { dionea: 'dionee', dionaea: 'dionee', venus: 'dionee', noir: 'noire', noirs: 'noire', noircit: 'noire', hivernage: 'hiver', hivernal: 'hiver', lampe: 'led', eclairage: 'lumiere', osmose: 'osmosee', pluie: 'pluie', terre: 'substrat', terreau: 'substrat', mouche: 'insecte', mouches: 'insecte', rempoter: 'rempotage', arroser: 'arrosage', urne: 'urnes', piege: 'pieges' };
  var qs = new URLSearchParams(location.search).get('q') || '';
  var inputs = [].slice.call(document.querySelectorAll('input[name=q]'));
  inputs.forEach(function (i) { i.value = qs; });
  var status = document.getElementById('search-status');
  var box = document.getElementById('search-results');
  var empty = document.getElementById('search-empty');
  var tokens = norm(qs).split(/[^a-z0-9]+/).filter(function (t) { return t.length > 1; }).map(function (t) { return SYN[t] || t; }).map(stem);
  if (!tokens.length) { if (status) status.textContent = ''; return; }
  if (empty) empty.hidden = true;
  if (status) status.textContent = 'Recherche en cours…';
  fetch('/search-index.json').then(function (r) { return r.json(); }).then(function (idx) {
    var docs = idx.map(function (d) { return { d: d, t: norm(d.t), de: norm(d.d), c: norm(d.c), k: norm(d.k) }; });
    var run = function (mode) {
      return docs.map(function (x) {
        var s = 0, hits = 0;
        tokens.forEach(function (t) {
          var h = 0;
          if (x.t.indexOf(t) > -1) h += 8;
          if (x.de.indexOf(t) > -1) h += 3;
          if (x.c.indexOf(t) > -1) h += 2;
          if (x.k.indexOf(t) > -1) h += 1;
          if (h) hits++;
          s += h;
        });
        if (mode === 'and' && hits < tokens.length) return null;
        if (!hits) return null;
        return { d: x.d, s: s + hits * 4 };
      }).filter(Boolean).sort(function (a, b) { return b.s - a.s; });
    };
    var res = run('and'); if (!res.length) res = run('or');
    res = res.slice(0, 30);
    if (status) status.textContent = res.length ? res.length + ' résultat' + (res.length > 1 ? 's' : '') + ' pour « ' + qs + ' »' : 'Aucun résultat pour « ' + qs + ' ». Essayez un terme plus simple (ex. « Dionée », « eau », « substrat ») ou parcourez le plan du site.';
    box.innerHTML = res.map(function (r) {
      return '<article class="result"><h3><a href="' + r.d.u + '">' + esc(r.d.t) + '</a></h3><p>' + esc(r.d.d) + '</p>' + (r.d.c ? '<span class="tag">' + esc(r.d.c) + '</span>' : '') + '</article>';
    }).join('');
  }).catch(function () { if (status) status.textContent = 'La recherche est momentanément indisponible. Parcourez le plan du site.'; });
})();
