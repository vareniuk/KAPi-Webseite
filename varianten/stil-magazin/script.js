/* ==========================================================================
   KAPi · KaM·in – Stilrichtung „Magazin / Editorial“ – Verhalten
   Vanilla JS, keine Abhängigkeiten. Ohne JS bleibt alles sichtbar.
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

  /* ---------- Masthead & Mobile-Navigation ---------- */
  var header = document.querySelector('.masthead');
  var toggle = document.querySelector('.nav-toggle');
  var toggleWord = toggle ? toggle.querySelector('.nav-toggle-word') : null;

  function setMenu(open) {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    if (toggleWord) toggleWord.textContent = open ? toggleWord.getAttribute('data-close') : toggleWord.getAttribute('data-open');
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

  /* ---------- Programm: heutigen Tag markieren ---------- */
  (function markToday() {
    var groups = Array.prototype.slice.call(document.querySelectorAll('.prog-group[data-day]'));
    var note = document.getElementById('prog-note');
    if (!groups.length) return;
    var today = new Date().getDay();
    var found = null;
    groups.forEach(function (g) {
      if (Number(g.getAttribute('data-day')) === today && today !== 0) found = g;
    });
    if (found) {
      var dot = found.querySelector('.dot');
      var color = dot && dot.style.getPropertyValue('--c') ? dot.style.getPropertyValue('--c').trim() : '#1d1d1b';
      found.classList.add('is-today');
      found.style.setProperty('--today-color', color);
      var label = document.createElement('span');
      label.className = 'today-label';
      // Monatliche Termine ehrlich kennzeichnen: „Heute · 1× im Monat“ statt bloß „Heute“
      var rows = found.querySelectorAll('.prog-row');
      var allMonthly = Array.prototype.every.call(rows, function (r) { return r.querySelector('.badge'); });
      label.textContent = allMonthly ? 'Heute · ' + rows[0].querySelector('.badge').textContent.trim() : 'Heute';
      found.querySelector('.prog-day').appendChild(label);
      return;
    }
    // Kein Angebot heute (Sonntag/Dienstag): nächsten wöchentlichen Termin nennen; monatliche überspringen
    var next = null, row = null;
    for (var i = 1; i <= 7 && !next; i++) {
      var d = (today + i) % 7;
      if (d === 0) continue;
      var group = groups.filter(function (g) { return Number(g.getAttribute('data-day')) === d; })[0];
      if (!group) continue;
      var weekly = Array.prototype.filter.call(group.querySelectorAll('.prog-row'), function (r) { return !r.querySelector('.badge'); })[0];
      if (weekly) { next = group; row = weekly; }
    }
    if (next && row && note) {
      var dayName = next.querySelector('.prog-day-name').textContent.trim();
      var title = row.querySelector('.prog-title').firstChild.textContent.trim();
      var time = row.querySelector('.prog-time').textContent.trim();
      note.textContent = 'Nächster Termin: ' + dayName + ', ' + time + ' – ' + title;
      note.hidden = false;
    }
  })();

  var printBtn = document.getElementById('print-btn');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  /* ---------- Scroll-Reveal ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal, .scroller, .haltung, .prog-group'));
  function showAll() { reveals.forEach(function (el) { el.classList.add('is-in'); }); }
  if (reduceMotion || !hasIO) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
    setTimeout(showAll, 4000); // Sicherheitsnetz
  }

  /* ---------- Count-up ---------- */
  var counters = Array.prototype.slice.call(document.querySelectorAll('.count[data-count]'));
  function formatNumber(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function countUp(el) {
    var target = Number(el.getAttribute('data-count')) || 0, duration = 1600, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / duration), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatNumber(target * eased);
      if (p < 1) requestAnimationFrame(step); else el.textContent = formatNumber(target);
    }
    requestAnimationFrame(step);
  }
  if (counters.length && !reduceMotion && hasIO) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- KaM·in: Sticky-Schritte (Index links folgt dem Scrollen rechts) ---------- */
  var steps = Array.prototype.slice.call(document.querySelectorAll('.step[data-step]'));
  var stepsWrap = document.querySelector('.steps');
  var stepCurrent = document.querySelector('.step-current');
  var kaminSection = document.querySelector('.kamin');
  if (steps.length && stepsWrap && hasIO && !reduceMotion) {
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        steps.forEach(function (s) { s.classList.remove('is-active'); });
        en.target.classList.add('is-active');
        stepsWrap.classList.add('has-active');
        var n = en.target.getAttribute('data-step');
        if (stepCurrent) stepCurrent.textContent = '0' + n;
        if (kaminSection) kaminSection.setAttribute('data-step', n); // Bühne links: Tönung wechselt, Zeichen dreht
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    steps.forEach(function (s) { sio.observe(s); });
  }

  /* ---------- Hero: leise Parallaxe des Zeichens ---------- */
  var heroRing = document.querySelector('.hero-figure .foto-ring');
  if (heroRing && !reduceMotion) {
    var ticking = false;
    function parallax() {
      ticking = false;
      var y = window.scrollY || 0;
      if (y > window.innerHeight * 1.5) return;
      heroRing.style.setProperty('--py', String(Math.round(y * -0.12)));
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }, { passive: true });
    parallax();
  }

  /* ---------- Angebote: horizontaler Scroller, Fortschritt, Pfeile ---------- */
  var track = document.getElementById('offers-track');
  var progress = document.getElementById('offers-progress');
  if (track) {
    function updateProgress() {
      var max = track.scrollWidth - track.clientWidth;
      var p = max > 0 ? track.scrollLeft / max : 1;
      var visible = max > 0 ? track.clientWidth / track.scrollWidth : 1;
      if (progress) {
        progress.style.setProperty('--p', String(visible + (1 - visible) * p));
      }
    }
    track.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
    document.querySelectorAll('.scroller-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var card = track.querySelector('.offer');
        var w = card ? card.getBoundingClientRect().width + 24 : 400;
        track.scrollBy({ left: Number(b.getAttribute('data-dir')) * w, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });
  }

  /* ---------- Formulare: mailto ohne Backend ---------- */
  var helpForm = document.getElementById('help-form');
  if (helpForm) helpForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = helpForm.querySelector('#f-name').value.trim();
    var email = helpForm.querySelector('#f-email').value.trim();
    var msg = helpForm.querySelector('#f-msg').value.trim();
    var lang = helpForm.querySelector('#f-lang').value;
    var body = 'Name: ' + name + '\nE-Mail: ' + email + '\nAntwort bitte auf: ' + lang + '\n\nNachricht:\n' + msg;
    window.location.href = 'mailto:info@kam-in.de?subject=' + encodeURIComponent('Ich möchte mitmachen') + '&body=' + encodeURIComponent(body);
  });
  var newsForm = document.getElementById('news-form');
  if (newsForm) newsForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = newsForm.querySelector('#n-email').value.trim();
    window.location.href = 'mailto:info@kam-in.de?subject=' + encodeURIComponent('Monatsprogramm abonnieren') + '&body=' + encodeURIComponent('Bitte schickt mir das Monatsprogramm an: ' + email);
  });
})();
