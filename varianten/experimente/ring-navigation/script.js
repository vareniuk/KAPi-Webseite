/* ==========================================================================
   KAPi · KaM·in – Experiment „Ring-Navigation“ – Verhalten
   Vanilla JS, keine Abhängigkeiten. Ohne JS bleibt alles sichtbar und bedienbar (normales Menü, Beschriftungen am Ring).
   Neu gegenüber Stil C: (1) Ring als Wegweiser im Hero, (2) Standortanzeige im Header-Logo,
   (3) Ring-Menü mit Fokus-Falle. Entfallen: Parallaxe (ruhiger).
   ========================================================================== */
(function () {
  'use strict';
  var html = document.documentElement;
  html.classList.add('js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Sprachumschalter (Mockup: nur Zustand, keine Übersetzung) ---------- */
  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      var lang = b.getAttribute('data-lang');
      document.querySelectorAll('[data-lang]').forEach(function (x) {
        x.setAttribute('aria-pressed', x.getAttribute('data-lang') === lang ? 'true' : 'false');
      });
    });
  });

  /* ---------- Header & Mobile-Navigation (Mechanik 3: Ring-Menü mit Fokus-Falle) ---------- */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  var panel = document.getElementById('nav-panel');
  var menuRing = document.getElementById('menu-ring');
  function onScrollHeader() { header.classList.toggle('is-scrolled', window.scrollY > 12); }
  onScrollHeader();
  window.addEventListener('scroll', onScrollHeader, { passive: true });

  var FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function visible(el) { return !!(el.getClientRects().length); }
  var inertTargets = Array.prototype.slice.call(document.querySelectorAll('main, .site-footer'));
  function panelFocusables() {
    // Reihenfolge wie auf dem Bildschirm: Logo, Sprache (ab 720 px), Schließen, dann das Panel (im DOM steht das Panel davor)
    var pill = Array.prototype.slice.call(header.querySelectorAll('.brand, .header-tools a, .header-tools button')).filter(function (el) { return el.matches(FOCUSABLE) && visible(el); });
    var list = Array.prototype.slice.call(panel.querySelectorAll(FOCUSABLE)).filter(visible);
    return pill.concat(list);
  }
  function setMenu(open) {
    var wasOpen = header.classList.contains('is-open');
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    document.body.style.overflow = open ? 'hidden' : '';
    // Seite hinter dem Menü für Tastatur UND Screenreader (Wischgesten) stilllegen
    inertTargets.forEach(function (el) { if (open) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
    if (open && !wasOpen) {
      // Fokus in das Panel: die erste Figur des Rings (oder der erste Link)
      var first = panel.querySelector('.ring-nav-menu .fig-link') || panel.querySelector('a[href]');
      if (first && visible(first)) first.focus({ preventScroll: true });
    }
  }
  if (toggle) {
    toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (!header.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); setMenu(false); toggle.focus(); return; }
      if (e.key === 'Tab') {
        // Fokus-Falle: Toggle + alle sichtbaren Elemente im Panel bilden einen Kreis (Reihenfolge selbst gesetzt,
        // weil der Toggle im DOM hinter dem Panel steht)
        var items = panelFocusables();
        if (!items.length) return;
        var n = items.length, i = items.indexOf(document.activeElement);
        e.preventDefault();
        if (i === -1) { items[e.shiftKey ? n - 1 : 1 % n].focus(); }
        else { items[(i + (e.shiftKey ? n - 1 : 1)) % n].focus(); }
      }
    });
    // auch das Logo („zur Startseite“) schließt das Menü – sonst bliebe es nach dem Tipp offen
    header.querySelectorAll('.nav-panel a, .brand').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* ---------- Sanftes Scrollen zu Ankern (auch für die SVG-Links im Ring) ----------
     Eigene, gedeckelte Animation (400–800 ms, ease-in-out) statt natives smooth: das brauchte zu weiten Zielen bis zu
     2,4 s – eher Warten als sanft. Ziel: Abschnittskopf genau unter der Pille (scroll-padding-top). Reduced Motion springt
     sofort; Rad, Touch oder eine Taste des Nutzers brechen die Animation ab. */
  var scrollAnim = null;
  function stopScrollAnim() { if (scrollAnim) { cancelAnimationFrame(scrollAnim); scrollAnim = null; } }
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, stopScrollAnim, { passive: true }); });
  function scrollToSection(target) {
    var pad = parseFloat(getComputedStyle(html).scrollPaddingTop) || 0;
    var start = window.scrollY;
    var maxY = Math.max(0, html.scrollHeight - window.innerHeight);
    // Der Header (#top, Ziel des Logos) klebt oben: sein rect.top ist beim Scrollen immer 0 – „zur Startseite“ heißt Seitenanfang
    var end = (target === header) ? 0 : Math.min(maxY, Math.max(0, Math.round(target.getBoundingClientRect().top + start - pad)));
    var dist = Math.abs(end - start);
    stopScrollAnim();
    if (reduceMotion || dist < 2) { window.scrollTo(0, end); return; }
    var duration = Math.max(400, Math.min(800, 300 + dist * 0.12)), t0 = null;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / duration);
      var eased = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, start + (end - start) * eased);
      scrollAnim = p < 1 ? requestAnimationFrame(step) : null;
    }
    scrollAnim = requestAnimationFrame(step);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip-link')) return;
    var id = a.getAttribute('href').slice(1);
    var target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    scrollToSection(target);
    if (history.pushState) history.pushState(null, '', '#' + id);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ---------- Mechanik 1 & 3: Ring-Navigation – Hover/Fokus-Zustand, Beschriftungen tippbar ---------- */
  document.querySelectorAll('.ring-nav').forEach(function (ring) {
    var links = Array.prototype.slice.call(ring.querySelectorAll('.fig-link'));
    var labels = Array.prototype.slice.call(ring.querySelectorAll('.ring-label'));
    function activate(fig) {
      links.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('data-fig') === fig); });
      if (fig) ring.setAttribute('data-active', fig); else ring.removeAttribute('data-active');
    }
    // Ein Zustand, eine Regel: sichtbarer Tastaturfokus gewinnt gegen die Maus, die Maus gegen nichts.
    // Nur :focus-visible zählt – programmatischer Fokus beim Öffnen des Menüs hebt keine Figur.
    function figOf(el) { return el ? el.getAttribute('data-fig') : null; }
    function focusedFig() { return figOf(links.filter(function (l) { return l.matches(':focus-visible'); })[0]); }
    function hoveredFig() { return figOf(links.concat(labels).filter(function (el) { return el.matches(':hover'); })[0]); }
    function sync() { activate(focusedFig() || hoveredFig()); }
    links.forEach(function (l) {
      l.addEventListener('mouseenter', sync);
      l.addEventListener('focus', sync);
      l.addEventListener('blur', sync); // beim Blur zählt der Fokus nicht mehr – bleibt die Maus auf einer Figur, übernimmt sie
    });
    ring.addEventListener('mouseleave', sync);
    // Beschriftung tippen = Figur tippen (die Beschriftung ist aria-hidden, der Link trägt den Namen)
    labels.forEach(function (label) {
      var fig = label.getAttribute('data-fig');
      label.addEventListener('mouseenter', sync);
      label.addEventListener('click', function () {
        var link = links.filter(function (l) { return l.getAttribute('data-fig') === fig; })[0];
        if (link) link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      });
    });
  });

  /* ---------- Erklärkasten: Namen am Hero-Ring zum Vergleich ausblenden (nur Zeigegeräte) ---------- */
  var labelsToggle = document.getElementById('labels-toggle');
  var heroRing = document.getElementById('hero-ring');
  if (labelsToggle && heroRing) labelsToggle.addEventListener('click', function () {
    var hide = labelsToggle.getAttribute('aria-pressed') !== 'true';
    labelsToggle.setAttribute('aria-pressed', hide ? 'true' : 'false');
    heroRing.classList.toggle('labels-hidden', hide);
    labelsToggle.textContent = hide ? 'Zum Vergleich: Namen am Ring wieder anzeigen' : 'Zum Vergleich: Namen am Ring ausblenden';
  });

  /* ---------- Mechanik 2: Standortanzeige im Header-Logo ---------- */
  var brandLogo = document.querySelector('.brand-logo');
  var locRing = brandLogo ? brandLogo.querySelector('.loc-ring') : null;
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav a[href^="#"]'));
  // Abschnitt → Figur. Abschnitte ohne eigene Figur (fig: null) „kleben“ an der zuletzt aktiven Figur, die Fußzeile an der
  // letzten – das Logo wechselt so genau fünfmal pro Seite (Einstieg: volle Farbe), jeder Wechsel bedeutet „neuer Bereich“.
  var lastFig = null;
  var SECTIONS = [
    { id: 'kamin', fig: 'bl' }, { id: 'programm', fig: 'l' }, { id: 'highlights', fig: null }, { id: 'angebote', fig: 't' },
    { id: 'aktuelles', fig: null }, { id: 'haltung', fig: null }, { id: 'ueber-uns', fig: null },
    { id: 'mitmachen', fig: 'r' }, { id: 'kontakt', fig: 'br' }, { id: 'newsletter', fig: null }
  ].map(function (s) { s.el = document.getElementById(s.id); s.fig = s.fig || lastFig; lastFig = s.fig; return s; }).filter(function (s) { return s.el; });
  var currentId = null, currentFig = null, locTicking = false;

  function updateLocation() {
    locTicking = false;
    var probe = window.innerHeight * 0.38; // Linie im oberen Drittel: ein Abschnitt „gilt“, sobald sein Kopf darüber liegt
    var active = null;
    for (var i = 0; i < SECTIONS.length; i++) {
      // der letzte Abschnitt, dessen Kopf über der Linie liegt – so bleibt am Seitenende (Fußzeile) die letzte Figur stehen
      if (SECTIONS[i].el.getBoundingClientRect().top <= probe) active = SECTIONS[i]; else break;
    }
    var id = active ? active.id : null, fig = active ? active.fig : null;
    if (id !== currentId) {
      currentId = id;
      navLinks.forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    if (fig !== currentFig && brandLogo) {
      currentFig = fig;
      if (fig) brandLogo.setAttribute('data-loc', fig); else brandLogo.removeAttribute('data-loc');
    }
    // leichte Drehung mit dem Scrollfortschritt: aufrecht am Seitenanfang, höchstens 12° am Ende (weich, nur transform)
    if (locRing && !reduceMotion) {
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var p = Math.min(1, Math.max(0, window.scrollY / max));
      var eased = p * p * (3 - 2 * p);
      locRing.style.setProperty('--rot', (eased * 12).toFixed(2) + 'deg');
    }
  }
  function requestLocation() { if (!locTicking) { locTicking = true; requestAnimationFrame(updateLocation); } }
  if (SECTIONS.length) {
    updateLocation();
    window.addEventListener('scroll', requestLocation, { passive: true });
    window.addEventListener('resize', requestLocation);
    window.addEventListener('load', requestLocation);
  }

  /* ---------- Programm: heutigen Tag hervorheben ----------
     Monatliche Einträge (data-monthly="n" = n-ter Wochentag im Monat) gelten nur an diesem einen Tag;
     an den anderen Mittwochen nennt die Notiz den nächsten Termin (Annahme: erster Mittwoch, siehe Badge). */
  var MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function nthWeekdayOfMonth(year, month, weekday, n) {
    var first = new Date(year, month, 1);
    var offset = (weekday - first.getDay() + 7) % 7;
    return new Date(year, month, 1 + offset + (n - 1) * 7);
  }
  function nextMonthly(now, weekday, n) {
    var d = nthWeekdayOfMonth(now.getFullYear(), now.getMonth(), weekday, n);
    if (d <= now) d = nthWeekdayOfMonth(now.getFullYear(), now.getMonth() + 1, weekday, n);
    return d;
  }
  function isMonthlyToday(it, now) {
    var n = Number(it.getAttribute('data-monthly'));
    return !n || Math.ceil(now.getDate() / 7) === n;
  }
  function markToday(now) {
    var items = Array.prototype.slice.call(document.querySelectorAll('.tl-item[data-day]'));
    var note = document.getElementById('prog-note');
    if (!items.length) return;
    now = now || new Date();
    var today = now.getDay();
    var dayTitle = function (it) { return it.querySelector('.tl-day').firstChild.textContent.trim(); };
    var itemTitle = function (it) { return it.querySelector('.tl-title').firstChild.textContent.trim(); };
    var timeText = function (it) { return it.querySelector('.tl-time').textContent.trim(); };
    var isFixed = function (it) { return !it.querySelector('.tl-time-text'); }; // „nach Vereinbarung/Ankündigung“ ist kein fester Termin
    var messages = [];
    // Monatlicher Termin am heutigen Wochentag, aber nicht heute: sagen, wann er stattfindet
    items.forEach(function (it) {
      var n = Number(it.getAttribute('data-monthly'));
      if (n && Number(it.getAttribute('data-day')) === today && !isMonthlyToday(it, now)) {
        var d = nextMonthly(now, today, n);
        messages.push('Heute kein ' + itemTitle(it) + ' – der nächste ist am Mittwoch, ' + d.getDate() + '. ' + MONTHS[d.getMonth()] + ' (Annahme: erster Mittwoch im Monat).');
      }
    });
    // Angebot „nach Vereinbarung“ am heutigen Wochentag: nennen, aber nicht als HEUTE markieren (sonst wirkt es wie „heute offen“)
    items.forEach(function (it) {
      if (today !== 0 && Number(it.getAttribute('data-day')) === today && !isFixed(it)) {
        messages.push('Heute (' + dayTitle(it) + '): ' + itemTitle(it) + ' ' + timeText(it) + ' – kein fester Termin.');
      }
    });
    var todays = items.filter(function (it) { return today !== 0 && Number(it.getAttribute('data-day')) === today && isMonthlyToday(it, now) && isFixed(it); });
    if (todays.length) {
      todays.forEach(function (it) { it.classList.add('is-today'); });
      var label = document.createElement('span');
      label.className = 'today-label';
      label.textContent = 'Heute';
      todays[0].querySelector('.tl-day').appendChild(label);
    } else {
      // Kein Angebot heute: nächsten wöchentlichen Termin nennen (monatliche überspringen)
      var next = null;
      for (var i = 1; i <= 7 && !next; i++) {
        var d = (today + i) % 7;
        if (d === 0) continue;
        next = items.filter(function (it) { return Number(it.getAttribute('data-day')) === d && !it.hasAttribute('data-monthly') && isFixed(it); })[0] || null;
      }
      if (next) messages.push('Nächster Termin: ' + dayTitle(next) + ', ' + timeText(next) + ' – ' + itemTitle(next));
    }
    if (note) { note.textContent = messages.join(' '); note.hidden = !messages.length; }
  }
  markToday();

  /* ---------- Drucken ---------- */
  var printBtn = document.getElementById('print-btn');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  /* ---------- Zeitleiste: geschwungene Kurve durch die Punkte ---------- */
  var timeline = document.getElementById('timeline');
  var curvePath = timeline ? timeline.querySelector('.tl-curve path') : null;
  var curveDrawn = false;
  function drawCurve() {
    if (!timeline || !curvePath) return;
    var dots = timeline.querySelectorAll('.tl-dot');
    if (!dots.length) return;
    var tr = timeline.getBoundingClientRect();
    var W = Math.max(1, Math.round(tr.width)), H = Math.max(1, Math.round(tr.height));
    var pts = Array.prototype.map.call(dots, function (d) {
      var r = d.getBoundingClientRect();
      return { x: r.left + r.width / 2 - tr.left, y: r.top + r.height / 2 - tr.top };
    });
    var svg = curvePath.ownerSVGElement;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var d = 'M' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i], p1 = pts[i + 1], my = ((p0.y + p1.y) / 2).toFixed(1);
      d += ' C' + p0.x.toFixed(1) + ' ' + my + ' ' + p1.x.toFixed(1) + ' ' + my + ' ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1);
    }
    curvePath.setAttribute('d', d);
    timeline.classList.add('has-curve');
    if (!reduceMotion) {
      var len = curvePath.getTotalLength();
      curvePath.style.strokeDasharray = len + ' ' + len;
      curvePath.style.strokeDashoffset = curveDrawn ? '0' : String(len);
    }
  }
  function revealCurve() {
    if (!curvePath || curveDrawn) return;
    curveDrawn = true;
    requestAnimationFrame(function () { requestAnimationFrame(function () { curvePath.style.strokeDashoffset = '0'; }); });
  }
  if (timeline) {
    drawCurve();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawCurve);
    window.addEventListener('load', drawCurve);
    if ('ResizeObserver' in window) { new ResizeObserver(function () { drawCurve(); }).observe(timeline); }
    else window.addEventListener('resize', drawCurve);
    if (reduceMotion || !('IntersectionObserver' in window)) { curveDrawn = true; }
    else {
      var tio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { revealCurve(); tio.disconnect(); } });
      }, { threshold: 0.08 });
      tio.observe(timeline);
    }
  }

  /* ---------- Scroll-Reveal ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  function showAll() { reveals.forEach(function (el) { el.classList.add('is-in'); }); }
  if (reduceMotion || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    reveals.forEach(function (el) { io.observe(el); });
    setTimeout(showAll, 3000); // Sicherheitsnetz
  }

  /* ---------- Count-up ---------- */
  var counters = Array.prototype.slice.call(document.querySelectorAll('.count[data-count]'));
  function formatNumber(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function countUp(el) {
    var target = Number(el.getAttribute('data-count')) || 0;
    var duration = 1500, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatNumber(target * eased);
      if (p < 1) requestAnimationFrame(step); else el.textContent = formatNumber(target);
    }
    requestAnimationFrame(step);
  }
  if (counters.length && !reduceMotion && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Formulare: mailto ohne Backend ---------- */
  // TODO: prüfen – später durch Backend / Newsletter-Tool ersetzen
  var helpForm = document.getElementById('help-form');
  if (helpForm) helpForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = helpForm.querySelector('#f-name').value.trim();
    var email = helpForm.querySelector('#f-email').value.trim();
    var msg = helpForm.querySelector('#f-msg').value.trim();
    var langField = helpForm.querySelector('#f-lang');
    var lang = langField ? langField.value : '';
    var body = 'Name: ' + name + '\nE-Mail: ' + email + (lang ? '\nAntwort bitte auf: ' + lang : '') + '\n\nNachricht:\n' + msg;
    window.location.href = 'mailto:info@kam-in.de?subject=' + encodeURIComponent('Ich möchte mitmachen') + '&body=' + encodeURIComponent(body);
  });
  var newsForm = document.getElementById('news-form');
  if (newsForm) newsForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = newsForm.querySelector('#n-email').value.trim();
    window.location.href = 'mailto:info@kam-in.de?subject=' + encodeURIComponent('Monatsprogramm abonnieren') + '&body=' + encodeURIComponent('Bitte schickt mir das Monatsprogramm an: ' + email);
  });
})();
