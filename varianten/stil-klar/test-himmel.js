/* ============================================================
   TEST-SCHALTER „Himmel“ – NUR ZUM ZEIGEN IM TEAM.
   VOR DER VERÖFFENTLICHUNG LÖSCHEN:
   1. diese Datei (test-himmel.js) löschen
   2. in index.html die Zeile <script src="test-himmel.js"></script> löschen
   Ohne diese Datei wählt die Seite den Himmel wie gehabt nach der Uhrzeit.
   ============================================================ */
(function () {
  var hero = document.querySelector('.hero');
  var header = document.querySelector('.site-header');
  var brand = header && header.querySelector('.brand');
  if (!hero || !brand) return;
  var zeiten = ['morgen', 'tag', 'abend', 'nacht'];
  var namen = { morgen: 'Morgen', tag: 'Tag', abend: 'Abend', nacht: 'Nacht' };

  var css = document.createElement('style');
  css.textContent =
    '.test-sky{display:inline-flex;align-items:center;gap:6px;margin-left:14px;min-height:34px;padding:0 12px;border-radius:99px;' +
    'border:1px dashed currentColor;background:transparent;color:inherit;font:600 12px/1 var(--sans);letter-spacing:.06em;cursor:pointer;opacity:.85}' +
    '.test-sky:hover{opacity:1}.test-sky small{font-weight:500;opacity:.7;letter-spacing:.12em;text-transform:uppercase;font-size:10px}' +
    '.test-sky:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.test-sky{flex:none;white-space:nowrap}.site-header .brand{flex:none}' +
    '@media (max-width:480px){.test-sky{margin:0 -12px;padding:0 8px;font-size:11px;letter-spacing:.03em}.test-sky small{display:none}}' +
    '@media (max-width:380px){.site-header .logo{width:126px}}';
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'test-sky';
  btn.setAttribute('aria-label', 'Test: Himmel wechseln');
  btn.title = 'Nur zum Testen: Tageszeit des Himmels wechseln';
  brand.insertAdjacentElement('afterend', btn);

  function zeige(z) {
    hero.setAttribute('data-zeit', z);
    header.setAttribute('data-zeit', z);
    btn.innerHTML = '<small>Test</small> ' + namen[z] + ' ↻';
  }
  zeige(hero.getAttribute('data-zeit') || 'tag');
  btn.addEventListener('click', function () {
    var i = zeiten.indexOf(hero.getAttribute('data-zeit'));
    zeige(zeiten[(i + 1) % zeiten.length]);
  });
})();
