/* Outils interactifs : choix de plante, diagnostic, volume de pot, mélange de substrat, éclairage */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var num = function (id) { return parseFloat(String($(id).value).replace(',', '.')); };
  var fmt = function (n, d) { return n.toLocaleString('fr-FR', { maximumFractionDigits: d == null ? 2 : d }); };
  var show = function (el, html) { el.innerHTML = html; el.hidden = false; el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
  var radio = function (form, name) { var r = form.querySelector('input[name=' + name + ']:checked'); return r ? r.value : ''; };

  /* ───── 1. Quelle plante carnivore choisir ? ───── */
  var PLANTS = [
    { id: 'dionee', name: 'Dionée', url: '/dionee/', indoor: 'cond', outdoor: 'ok', light: 3, rest: true, frost: 'light', tropical: false, level: 1, size: 1, wow: 3 },
    { id: 'sarracenia', name: 'Sarracenia', url: '/sarracenia/', indoor: 'no', outdoor: 'ok', light: 3, rest: true, frost: 'yes', tropical: false, level: 1, size: 2, wow: 3 },
    { id: 'drosera', name: 'Drosera capensis et aliciae', url: '/drosera-especes/', indoor: 'ok', outdoor: 'cond', light: 2, rest: false, frost: 'light', tropical: false, level: 1, size: 1, wow: 2 },
    { id: 'ventrata', name: 'Nepenthes × ventrata', url: '/nepenthes-ventrata/', indoor: 'cond', outdoor: 'no', light: 2, rest: false, frost: 'no', tropical: true, level: 2, size: 3, wow: 3 },
    { id: 'pinguicula', name: 'Pinguicula mexicaines', url: '/pinguicula/', indoor: 'ok', outdoor: 'cond', light: 2, rest: false, frost: 'no', tropical: false, level: 1, size: 1, wow: 1 },
    { id: 'utricularia', name: 'Utricularia terrestres', url: '/utricularia/', indoor: 'cond', outdoor: 'cond', light: 2, rest: false, frost: 'no', tropical: true, level: 2, size: 1, wow: 1 },
    { id: 'cephalotus', name: 'Cephalotus', url: '/cephalotus/', indoor: 'cond', outdoor: 'cond', light: 3, rest: true, frost: 'light', tropical: false, level: 3, size: 1, wow: 2 },
    { id: 'heliamphora', name: 'Heliamphora', url: '/heliamphora/', indoor: 'no', outdoor: 'no', light: 3, rest: false, frost: 'no', tropical: true, level: 3, size: 2, wow: 3 }
  ];
  function scorePlant(p, a) {
    var s = 0, why = [], check = [];
    var loc = a.lieu === 'interieur' ? p.indoor : p.outdoor;
    if (loc === 'ok') { s += 3; why.push('bien adaptée à ce lieu'); }
    else if (loc === 'cond') { check.push('adaptée à ce lieu seulement sous conditions (voir la fiche)'); }
    else { s -= 6; check.push('peu adaptée à ce lieu'); }
    var def = p.light - a.lumiere;
    if (def <= 0) { s += 1; why.push('votre luminosité correspond à son besoin'); }
    else if (def === 1) { s -= 2; check.push('lumière un peu juste : prévoir un meilleur emplacement ou une lampe LED'); }
    else { s -= 5; check.push('lumière nettement insuffisante pour cette plante'); }
    var canRest = a.repos === 'oui' || a.hiver === 'frais' || a.hiver === 'gel';
    if (a.hiver === 'gel') {
      if (p.frost === 'yes') { s += 1; why.push('supporte le gel'); }
      else if (p.frost === 'light') { s -= 1; check.push('ne tolère que des gelées légères : protéger le pot'); }
      else { s -= 5; check.push('craint le gel : à rentrer en hiver'); }
    }
    if (a.hiver === 'frais' && p.tropical && p.id !== 'heliamphora') { s -= 4; check.push('demande des températures plus douces en hiver'); }
    if (p.rest && !canRest) { s -= 3; check.push('a besoin d\'un repos hivernal frais que vous ne pouvez pas offrir'); }
    if (p.rest && canRest) { s += 1; why.push('profite d\'un repos hivernal frais'); }
    if (p.level > a.niveau) { s -= 2 * (p.level - a.niveau); check.push('demande plus d\'expérience que votre niveau actuel'); }
    else if (p.level === 1) why.push('culture accessible');
    if (p.size > a.espace) { s -= 1; check.push('prend de la place à l\'âge adulte'); }
    if (a.wow === 'oui' && p.wow === 3) { s += 1; why.push('très spectaculaire'); }
    return { p: p, s: s, why: why, check: check };
  }
  var quiz = $('plant-quiz');
  if (quiz) {
    quiz.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = { lieu: radio(quiz, 'lieu'), lumiere: +radio(quiz, 'lumiere'), hiver: radio(quiz, 'hiver'), repos: radio(quiz, 'repos'), niveau: +radio(quiz, 'niveau'), espace: +radio(quiz, 'espace'), wow: radio(quiz, 'wow') };
      var res = PLANTS.map(function (p) { return scorePlant(p, a); }).sort(function (x, y) { return y.s - x.s; });
      var row = function (r, tag, cls) {
        return '<li><span class="badge ' + cls + '">' + tag + '</span><a href="' + r.p.url + '"><strong>' + esc(r.p.name) + '</strong></a>' +
          (r.why.length ? '<br><span>Points favorables : ' + esc(r.why.join(', ')) + '.</span>' : '') +
          (r.check.length ? '<br><span>À vérifier : ' + esc(r.check.join(' ; ')) + '.</span>' : '') + '</li>';
      };
      var good = res.filter(function (r) { return r.s >= 4; }), maybe = res.filter(function (r) { return r.s >= 1 && r.s < 4; }), no = res.filter(function (r) { return r.s < 1; });
      var html = '<h2>Pistes pour votre situation</h2>';
      if (good.length) html += '<h3>Bonnes pistes</h3><ul class="res-list">' + good.map(function (r) { return row(r, 'Bon candidat', 'ok'); }).join('') + '</ul>';
      if (maybe.length) html += '<h3>Possibles, sous conditions</h3><ul class="res-list">' + maybe.map(function (r) { return row(r, 'Sous conditions', 'cond'); }).join('') + '</ul>';
      if (!good.length && !maybe.length) html += '<p>Aucune plante ne correspond bien à cette combinaison : améliorer la lumière (fenêtre plus ensoleillée ou lampe LED) ou offrir un hiver frais élargit nettement les possibilités.</p>';
      if (no.length) html += '<details><summary>Peu adaptées pour l\'instant (' + no.length + ')</summary><ul class="res-list">' + no.map(function (r) { return row(r, 'Peu adaptée', 'no'); }).join('') + '</ul></details>';
      html += '<p class="muted">Ces pistes ne sont jamais une recommandation universelle. Chaque genre a ses propres besoins en eau, en substrat et en température : lisez la fiche avant d\'acheter, et voyez le <a href="/choisir-plante-carnivore/">guide du choix</a>.</p>';
      show($('quiz-result'), html);
    });
  }

  /* ───── 2. Diagnostic « Ma plante a un problème » ───── */
  var diagForm = $('diag-form');
  if (diagForm && $('diag-data')) {
    var D = JSON.parse($('diag-data').textContent);
    var titles = null;
    var loadTitles = fetch('/search-index.json').then(function (r) { return r.json(); }).then(function (idx) { titles = {}; idx.forEach(function (d) { titles[d.u] = d.t; }); }).catch(function () { titles = {}; });
    diagForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var sym = D.symptoms.filter(function (s) { return s.id === radio(diagForm, 'symptom'); })[0];
      var ctx = {}; Object.keys(D.contexts).forEach(function (k) { ctx[k] = diagForm.elements[k] ? diagForm.elements[k].value : ''; });
      loadTitles.then(function () {
        var scored = sym.causes.filter(function (c) { return !c.only || ctx.species === 'autre' || c.only.indexOf(ctx.species) > -1; }).map(function (c) {
          var s = c.w, matched = [];
          Object.keys(c.when || {}).forEach(function (k) { if (ctx[k] && c.when[k].indexOf(ctx[k]) > -1) { s += 2; matched.push(k); } });
          return { c: c, s: s, matched: matched };
        }).sort(function (a, b) { return b.s - a.s; });
        var item = function (r, i) {
          return '<li><strong>' + (i + 1) + '. ' + esc(r.c.t) + '</strong>' + (r.matched.length ? ' <span class="badge cond">Colle avec votre situation</span>' : '') + '<br>' + esc(r.c.d) +
            '<br>' + (r.c.l || []).map(function (u) { return '<a href="' + u + '">' + esc((titles && titles[u]) || 'Guide associé') + '</a>'; }).join(' · ') + '</li>';
        };
        var html = '<h2>Pistes à vérifier : ' + esc(sym.label) + '</h2>';
        if (!scored.length) html += '<p>Aucune piste spécifique pour ce couple symptôme/plante. Consultez la page <a href="/problemes-plantes-carnivores/">Problèmes</a>.</p>';
        else html += '<ol class="res-list">' + scored.slice(0, 4).map(item).join('') + '</ol>' + (scored.length > 4 ? '<details><summary>Autres pistes (' + (scored.length - 4) + ')</summary><ol class="res-list" start="5">' + scored.slice(4).map(function (r, i) { return item(r, i + 4); }).join('') + '</ol></details>' : '');
        html += '<p class="muted">Ce classement est indicatif : plusieurs causes peuvent produire le même symptôme et se cumuler. Vérifiez d\'abord l\'eau (mesure TDS), la lumière et l\'humidité du substrat avant de changer plusieurs choses à la fois.</p>';
        show($('diag-result'), html);
      });
    });
  }

  /* ───── 3. Volume de pot ───── */
  var potForm = $('pot-form');
  if (potForm) {
    potForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var D = num('p-d'), b = num('p-b'), h = num('p-h'), m = num('p-m') || 0;
      if (!(D > 0) || !(h > 0)) { show($('pot-result'), '<p>Saisissez un diamètre et une hauteur positifs.</p>'); return; }
      var d = b > 0 ? b : D;
      var vol = function (H) { var R = D / 2, r = d / 2; return Math.PI * H / 3 * (R * R + R * r + r * r) / 1000; };
      var total = vol(h), hu = Math.max(h - m, 0);
      // volume utile : tronc de cône jusqu'à la hauteur utile (rayon haut recalculé)
      var Ru = d / 2 + (D / 2 - d / 2) * (hu / h);
      var useful = Math.PI * hu / 3 * (Ru * Ru + Ru * (d / 2) + (d / 2) * (d / 2)) / 1000;
      show($('pot-result'), '<h2>Résultat</h2><p>Volume théorique du pot : <span class="big-number">' + fmt(total) + ' L</span> (' + fmt(total * 1000, 0) + ' mL)</p><p>Volume de substrat utile avec ' + fmt(m, 1) + ' cm sous le bord : <strong>' + fmt(useful) + ' L</strong> (' + fmt(useful * 1000, 0) + ' mL).</p><p><a class="btn btn-small" href="/outils/melange-substrat/?v=' + encodeURIComponent(fmt(useful, 2).replace(/\s/g, '').replace(',', '.')) + '">Calculer le mélange pour ce volume</a></p><p class="muted">Calcul sur les dimensions intérieures, pot supposé rond. Les pots à parois très épaisses ou à base rétrécie donnent un volume réel légèrement différent.</p>');
    });
  }

  /* ───── 4. Mélange de substrat ───── */
  var mixForm = $('mix-form');
  if (mixForm) {
    var vParam = new URLSearchParams(location.search).get('v');
    if (vParam && !isNaN(parseFloat(vParam))) $('m-v').value = parseFloat(vParam);
    [].slice.call(mixForm.querySelectorAll('[data-preset]')).forEach(function (b) {
      b.addEventListener('click', function () { var p = b.dataset.preset.split(','); $('m-t').value = p[0]; $('m-p').value = p[1]; $('m-s').value = p[2]; mixForm.requestSubmit(); });
    });
    mixForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var V = num('m-v'), t = num('m-t') || 0, p = num('m-p') || 0, s = num('m-s') || 0, sum = t + p + s;
      if (!(V > 0)) { show($('mix-result'), '<p>Saisissez un volume positif.</p>'); return; }
      if (Math.abs(sum - 100) > 0.01) { show($('mix-result'), '<p><strong>Les pourcentages totalisent ' + fmt(sum, 1) + ' %.</strong> Ajustez-les pour obtenir 100 %.</p>'); return; }
      var rows = [['Tourbe blonde sans engrais', t], ['Perlite', p], ['Sable siliceux lavé', s]].filter(function (r) { return r[1] > 0; });
      show($('mix-result'), '<h2>Quantités pour ' + fmt(V) + ' L de mélange</h2><div class="table-wrap"><table><thead><tr><th scope="col">Composant</th><th scope="col">Part</th><th scope="col">Volume</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + fmt(r[1], 1) + ' %</td><td>' + fmt(V * r[1] / 100) + ' L (' + fmt(V * r[1] * 10, 0) + ' mL)</td></tr>'; }).join('') + '</tbody></table></div><p class="muted">Mesurez les composants à sec, puis mélangez et humidifiez avec de l\'eau pure. N\'utilisez ni tourbe enrichie, ni perlite additionnée, ni sable calcaire. Les proportions varient selon le genre : voir <a href="/quel-substrat-pour-quelle-plante-carnivore/">quel substrat pour quelle plante</a>.</p>');
    });
  }

  /* ───── 5. Éclairage (estimation pédagogique) ───── */
  var lightForm = $('light-form');
  if (lightForm) {
    // Repère ICPS pour la Dionée : ~25 W réels par zone de 25 cm de diamètre, ~14 h/jour. Facteurs des autres groupes : hypothèses pédagogiques.
    var BASE = 25 / (Math.PI * 12.5 * 12.5); // W par cm²
    lightForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var L = num('l-l'), W = num('l-w'), n = num('l-n'), h = num('l-h'), g = parseFloat($('l-g').value);
      if (!(L > 0 && W > 0 && n > 0 && h > 0)) { show($('light-result'), '<p>Renseignez toutes les valeurs.</p>'); return; }
      var area = L * W, watts = area * BASE * g, lo = watts * 0.8, hi = watts * 1.2, per = area / n;
      var html = '<h2>Estimation</h2><p>Puissance LED réelle (consommée) : <span class="big-number">≈ ' + fmt(Math.round(watts), 0) + ' W</span><br><span class="muted">fourchette indicative : ' + fmt(Math.round(lo), 0) + ' à ' + fmt(Math.round(hi), 0) + ' W réels pour ' + fmt(area, 0) + ' cm²</span></p>';
      html += '<p>Consommation : environ ' + fmt(watts * h / 1000) + ' kWh par jour pour ' + fmt(h, 0) + ' h d\'éclairage.</p>';
      if (per < 100) html += '<p><strong>Surface serrée :</strong> ' + fmt(per, 0) + ' cm² par plante. Comptez plutôt 100 à 150 cm² par petite plante pour que chaque feuillage reçoive de la lumière.</p>';
      if (h < 10 || h > 16) html += '<p>Durée inhabituelle : la plupart des plantes carnivores sont cultivées sous 12 à 14 h de lumière par jour en saison de croissance.</p>';
      html += '<p class="muted">Méthode : repère de l\'ICPS pour la Dionée (environ 25 W réels de LED blanche pour une zone de 25 cm de diamètre, 14 h par jour), ramené à votre surface ; les coefficients appliqués aux autres groupes sont des hypothèses pédagogiques. Les watts annoncés sur les emballages sont souvent théoriques : vérifiez la puissance réelle consommée. Réglez ensuite la hauteur selon la réaction de la plante : voir <a href="/distance-duree-eclairage-plante-carnivore/">distance et durée d\'éclairage</a>.</p>';
      show($('light-result'), html);
    });
  }
})();
