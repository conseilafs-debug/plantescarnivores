/* Plantes Carnivores — JS global (menu, filtres espèces, sélecteur d'accueil, formulaire de contact) */
(function () {
  'use strict';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* Menu mobile */
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('site-menu');
  if (btn && menu) {
    btn.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) { menu.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    });
  }

  /* Filtres de la page /especes/ */
  var grid = document.getElementById('species-grid');
  if (grid && document.querySelector('.filters')) {
    var boxes = [].slice.call(document.querySelectorAll('[data-filter-group]'));
    var cards = [].slice.call(grid.querySelectorAll('.species-card'));
    var count = document.querySelector('.filter-count');
    var attr = { level: 'levels', place: 'place', climate: 'climate', winter: 'winter' };
    var apply = function () {
      var active = {};
      boxes.forEach(function (b) { if (b.checked) (active[b.dataset.filterGroup] = active[b.dataset.filterGroup] || []).push(b.value); });
      var shown = 0;
      cards.forEach(function (c) {
        var ok = Object.keys(active).every(function (g) {
          var have = (c.getAttribute('data-' + attr[g]) || '').split(' ');
          return active[g].some(function (v) { return have.indexOf(v) > -1; });
        });
        c.hidden = !ok; if (ok) shown++;
      });
      if (count) count.textContent = shown + ' fiche' + (shown > 1 ? 's' : '') + ' affichée' + (shown > 1 ? 's' : '') + (shown === 0 ? ' — essayez de décocher un filtre.' : '.');
    };
    boxes.forEach(function (b) { b.addEventListener('change', apply); });
    apply();
  }

  /* Sélecteur d'accueil */
  var hc = document.getElementById('home-chooser');
  var hcData = document.getElementById('chooser-data');
  if (hc && hcData) {
    var data = JSON.parse(hcData.textContent);
    var out = document.getElementById('home-chooser-result');
    var rank = { ok: 0, cond: 1, no: 2 };
    var label = { ok: 'Bien adaptée', cond: 'Possible sous conditions', no: 'Peu adaptée' };
    hc.addEventListener('submit', function (e) {
      e.preventDefault();
      var place = document.getElementById('hc-place').value;
      var level = Number(document.getElementById('hc-level').value);
      var items = data.genres.filter(function (g) { return g.level <= level; }).map(function (g) { return { g: g, v: g.places[place] }; });
      items.sort(function (a, b) { return rank[a.v] - rank[b.v] || a.g.level - b.g.level; });
      var good = items.filter(function (i) { return i.v !== 'no'; });
      var bad = items.filter(function (i) { return i.v === 'no'; });
      var placeLabel = data.places.filter(function (p) { return p.id === place; })[0].label;
      var html = '<h3>Pistes pour : ' + esc(placeLabel) + '</h3><ul class="res-list">' + good.map(function (i) {
        return '<li><span class="badge ' + i.v + '">' + label[i.v] + '</span><a href="' + i.g.url + '"><strong>' + esc(i.g.name) + '</strong></a><br>' + esc(i.g.notes[place].charAt(0).toUpperCase() + i.g.notes[place].slice(1)) + '.</li>';
      }).join('') + '</ul>';
      if (bad.length) html += '<p class="muted">Peu adaptées à ce lieu : ' + bad.map(function (i) { return '<a href="' + i.g.url + '">' + esc(i.g.name) + '</a>'; }).join(', ') + '.</p>';
      html += '<p class="muted">Ces pistes sont éditoriales et ne constituent jamais une recommandation universelle : lisez la fiche de la plante avant d\'acheter. Pour tenir compte de la lumière, de l\'hiver et de votre espace, utilisez l\'<a href="/outils/quelle-plante-carnivore/">outil complet</a>.</p>';
      out.innerHTML = html; out.hidden = false;
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  /* Formulaire de contact (ouvre la messagerie, rien n'est stocké) */
  var cf = document.getElementById('contact-form');
  if (cf) {
    cf.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = cf.elements; var st = cf.querySelector('.form-status');
      if (!f.nom.value.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value.trim()) || !f.message.value.trim()) {
        st.textContent = 'Merci de renseigner votre nom, une adresse e-mail valide et un message.'; return;
      }
      var body = f.message.value.trim() + '\n\n— ' + f.nom.value.trim() + ' (' + f.email.value.trim() + ')';
      window.location.href = 'mailto:' + cf.dataset.mailto + '?subject=' + encodeURIComponent('Message depuis le site Plantes Carnivores') + '&body=' + encodeURIComponent(body);
      st.textContent = 'Votre application de messagerie s\'ouvre avec le message prérempli. Si rien ne s\'ouvre, écrivez directement à ' + cf.dataset.mailto + '.';
    });
  }
})();
