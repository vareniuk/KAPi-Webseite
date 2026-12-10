/* ==========================================================================
   KAPi · KaM·in – Stilrichtung „Weich und organisch“ – Verhalten
   Vanilla JS, keine Abhängigkeiten. Ohne JS bleibt alles sichtbar.
   Bewegung: Parallaxe der Formen, Reveal, Zeitleisten-Kurve, Count-up – nur transform/opacity.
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

  /* ---------- Header & Mobile-Navigation ---------- */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  function onScrollHeader() { header.classList.toggle('is-scrolled', window.scrollY > 12); }
  onScrollHeader();
  window.addEventListener('scroll', onScrollHeader, { passive: true });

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
    header.querySelectorAll('.nav-panel a, .brand').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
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
    if (target === header) {
      /* Der Header ist sticky und steht immer bei 0 – „zur Startseite“ heißt also: ganz nach oben. */
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    } else {
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
    if (history.pushState) history.pushState(null, '', '#' + id);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ---------- Programm: heutigen Tag hervorheben ---------- */
  function markToday() {
    var items = Array.prototype.slice.call(document.querySelectorAll('.tl-item[data-day]'));
    var note = document.getElementById('prog-note');
    if (!items.length) return;
    var today = new Date().getDay();
    var todays = items.filter(function (it) { return Number(it.getAttribute('data-day')) === today && today !== 0; });
    if (todays.length) {
      todays.forEach(function (it) { it.classList.add('is-today'); });
      var label = document.createElement('span');
      label.className = 'today-label';
      label.textContent = 'Heute';
      todays[0].querySelector('.tl-day').appendChild(label);
      if (note) note.hidden = true;
      return;
    }
    // Kein Angebot heute: nächsten wöchentlichen Termin nennen (monatliche überspringen)
    var next = null;
    for (var i = 1; i <= 7 && !next; i++) {
      var d = (today + i) % 7;
      if (d === 0) continue;
      next = items.filter(function (it) { return Number(it.getAttribute('data-day')) === d && !it.querySelector('.badge'); })[0] || null;
    }
    if (next && note) {
      var day = next.querySelector('.tl-day').textContent.trim();
      var title = next.querySelector('.tl-title').firstChild.textContent.trim();
      var time = next.querySelector('.tl-time').textContent.trim();
      note.textContent = 'Nächster Termin: ' + day + ', ' + time + ' – ' + title;
      note.hidden = false;
    }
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
    // Kurve beginnt am ersten und endet am letzten Punkt – keine senkrechten Strichenden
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
    // zwei Frames warten, damit die Transition vom vollen Offset startet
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

  /* ---------- Parallaxe: Formen gleiten mit eigener Geschwindigkeit ---------- */
  var px = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var pxData = [];
  function measureParallax() {
    pxData = px.map(function (el) {
      el.style.transform = '';
      var r = el.getBoundingClientRect();
      return { el: el, speed: parseFloat(el.getAttribute('data-parallax')) || 0, top: r.top + window.scrollY, h: r.height };
    });
  }
  var pxTicking = false;
  function updateParallax() {
    pxTicking = false;
    var vh = window.innerHeight, sy = window.scrollY;
    var factor = window.innerWidth < 720 ? 0.5 : 1;
    pxData.forEach(function (d) {
      var center = d.top + d.h / 2 - (sy + vh / 2);
      if (Math.abs(center) > vh * 1.5) return;
      d.el.style.transform = 'translate3d(0,' + (-center * d.speed * factor).toFixed(1) + 'px,0)';
    });
  }
  function requestParallax() { if (!pxTicking) { pxTicking = true; requestAnimationFrame(updateParallax); } }
  if (px.length && !reduceMotion) {
    measureParallax(); updateParallax();
    window.addEventListener('scroll', requestParallax, { passive: true });
    window.addEventListener('resize', function () { measureParallax(); requestParallax(); });
    window.addEventListener('load', function () { measureParallax(); requestParallax(); });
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
