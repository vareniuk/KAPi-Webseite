/* ==========================================================================
   KAPi · KaM·in – Stilrichtung „Plakativ und mutig“ – Verhalten
   Vanilla JS, keine Abhängigkeiten. Ohne JS bleibt alles sichtbar; bei reduced-motion keine Bewegung.
   ========================================================================== */
(function () {
  'use strict';
  var html = document.documentElement;
  html.classList.add('js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* ---------- Sprachumschalter (Mockup: nur Zustand, keine Übersetzung) ---------- */
  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      var lang = b.getAttribute('data-lang');
      document.querySelectorAll('[data-lang]').forEach(function (x) {
        x.setAttribute('aria-pressed', x.getAttribute('data-lang') === lang ? 'true' : 'false');
      });
    });
  });

  /* ---------- Header & Mobile-Navigation ---------- */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');

  function setMenu(open) {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (toggle) {
    toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    });
    header.querySelectorAll('.nav-panel a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* ---------- Sanftes Scrollen zu Ankern ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip-link')) return;
    var id = a.getAttribute('href').slice(1);
    var target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    if (history.pushState) history.pushState(null, '', '#' + id);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ---------- Scroll: Header-Zustand, Ring-Drehung (CSS-Variable --scroll), Stacking-Cards ---------- */
  var cards = Array.prototype.slice.call(document.querySelectorAll('.stack-card'));
  var heroRing = document.querySelector('.hero-ring');
  var ticking = false;

  function updateCards() {
    // Jede Karte schrumpft leicht, sobald die nächste über sie schiebt (--p: 0..1)
    for (var i = 0; i < cards.length - 1; i++) {
      var next = cards[i + 1].getBoundingClientRect();
      var top = cards[i].getBoundingClientRect().top;
      var h = cards[i].offsetHeight || 1;
      var p = Math.min(1, Math.max(0, (top + h - next.top) / h));
      cards[i].style.setProperty('--p', p.toFixed(3));
    }
  }
  function onFrame() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    header.classList.toggle('is-scrolled', y > 8);
    if (!reduceMotion) {
      html.style.setProperty('--scroll', String(Math.round(y)));
      if (cards.length) updateCards();
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } }
  onFrame();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  // Nach der Einfahr-Animation übernimmt die Scroll-Drehung den Ring (sonst überschreibt die Animation den transform).
  // --scroll0 merkt sich den Scrollstand bei der Übergabe: die Drehung zählt ab hier, kein Sprung bei frühem Scrollen.
  if (heroRing && !reduceMotion) {
    var goLive = function (e) {
      if (e && e.target !== heroRing) return;
      if (heroRing.classList.contains('is-live')) return;
      html.style.setProperty('--scroll0', String(Math.round(window.scrollY || window.pageYOffset)));
      heroRing.classList.add('is-live');
    };
    heroRing.addEventListener('animationend', goLive);
    setTimeout(goLive, 2200);
  }

  /* ---------- Programm: heutigen Tag hervorheben ---------- */
  function markToday() {
    var groups = Array.prototype.slice.call(document.querySelectorAll('.prog-group[data-day]'));
    var note = document.getElementById('prog-note');
    if (!groups.length) return;
    var today = new Date().getDay(); // 0 = Sonntag … 6 = Samstag
    var found = null;
    groups.forEach(function (g) {
      g.classList.remove('is-today');
      var old = g.querySelector('.today-label'); if (old) old.remove();
      if (Number(g.getAttribute('data-day')) === today && today !== 0) found = g;
    });
    if (found) {
      found.classList.add('is-today');
      var label = document.createElement('span');
      label.className = 'today-label';
      label.textContent = 'Heute';
      found.querySelector('.prog-day').appendChild(label);
      if (note) note.hidden = true;
      return;
    }
    // Kein Angebot heute (Sonntag/Dienstag): nächsten wöchentlichen Termin nennen (monatliche Angebote überspringen)
    var next = null, row = null;
    for (var i = 1; i <= 7 && !next; i++) {
      var d = (today + i) % 7;
      if (d === 0) continue;
      var group = groups.filter(function (g) { return Number(g.getAttribute('data-day')) === d; })[0];
      if (!group) continue;
      var weekly = Array.prototype.filter.call(group.querySelectorAll('.prog-row'), function (r) { return !r.querySelector('.badge'); })[0];
      if (weekly) { next = group; row = weekly; }
    }
    if (!next) {
      next = groups.filter(function (g) { return Number(g.getAttribute('data-day')) !== 0; })[0] || null;
      row = next ? next.querySelector('.prog-row') : null;
    }
    if (next && row && note) {
      var dayName = next.querySelector('.day-name').textContent.trim();
      var title = row.querySelector('.prog-title').textContent.trim();
      var time = row.querySelector('.prog-time').textContent.trim();
      var badge = row.querySelector('.badge');
      note.textContent = 'Nächster Termin: ' + dayName + ', ' + time + ' – ' + title + (badge ? ' (' + badge.textContent.trim() + ')' : '');
      note.hidden = false;
    }
  }
  markToday();

  /* ---------- Drucken ---------- */
  var printBtn = document.getElementById('print-btn');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  /* ---------- Scroll-Reveal ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  function showAll() { reveals.forEach(function (el) { el.classList.add('is-in'); }); }
  if (reduceMotion || !hasIO) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    reveals.forEach(function (el) { io.observe(el); });
    setTimeout(showAll, 3500); // Sicherheitsnetz
  }

  /* ---------- Farbwechsel des Hintergrunds: der Abschnitt in der Bildschirmmitte färbt body + Header ---------- */
  var toned = Array.prototype.slice.call(document.querySelectorAll('[data-tone]')).filter(function (el) { return el !== document.body; });
  if (hasIO && toned.length) {
    var tio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) document.body.setAttribute('data-tone', en.target.getAttribute('data-tone'));
      });
    }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
    toned.forEach(function (el) { tio.observe(el); });
  }

  /* ---------- Zahlen hochzählen ---------- */
  var counters = Array.prototype.slice.call(document.querySelectorAll('.count[data-count]'));
  function formatNumber(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function countUp(el) {
    var target = Number(el.getAttribute('data-count')) || 0;
    var duration = 1600, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatNumber(target * eased);
      if (p < 1) requestAnimationFrame(step); else el.textContent = formatNumber(target);
    }
    requestAnimationFrame(step);
  }
  if (counters.length && !reduceMotion && hasIO) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.3 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- Formulare: mailto ohne Backend (TODO: später Backend / Newsletter-Tool) ---------- */
  var helpForm = document.getElementById('help-form');
  if (helpForm) helpForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = helpForm.querySelector('#f-name').value.trim();
    var email = helpForm.querySelector('#f-email').value.trim();
    var msg = helpForm.querySelector('#f-msg').value.trim();
    var langField = helpForm.querySelector('#f-lang');
    var body = 'Name: ' + name + '\nE-Mail: ' + email + (langField ? '\nAntwort bitte auf: ' + langField.value : '') + '\n\nNachricht:\n' + msg;
    window.location.href = 'mailto:info@kam-in.de?subject=' + encodeURIComponent('Ich möchte mitmachen') + '&body=' + encodeURIComponent(body);
  });
  var newsForm = document.getElementById('news-form');
  if (newsForm) newsForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = newsForm.querySelector('#n-email').value.trim();
    window.location.href = 'mailto:info@kam-in.de?subject=' + encodeURIComponent('Monatsprogramm abonnieren') + '&body=' + encodeURIComponent('Bitte schickt mir das Monatsprogramm an: ' + email);
  });
})();
