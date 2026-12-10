/* KAPi · Stil D „Ruhe“ – kleine, ruhige Helfer. Ohne Skript bleibt alles lesbar. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('.site-header');
  var hero = document.querySelector('.hero');
  var fixedPage = document.body.getAttribute('data-page');
  var now = new Date();

  /* 1 · Himmel nach Tageszeit: morgen 5–11, tag 11–17, abend 17–21, nacht 21–5 */
  var h = now.getHours();
  var zeit = h >= 5 && h < 11 ? 'morgen' : h >= 11 && h < 17 ? 'tag' : h >= 17 && h < 21 ? 'abend' : 'nacht';
  if (hero) { hero.setAttribute('data-zeit', zeit); header.setAttribute('data-zeit', zeit); }

  /* 2 · Begrüßung in vielen Sprachen (alle Zeichen sind in Caveat Brush enthalten) */
  var greets = [
    ['Willkommen', 'Deutsch', 'de'], ['Welcome', 'Englisch', 'en'], ['Bienvenue', 'Französisch', 'fr'],
    ['Benvenuti', 'Italienisch', 'it'], ['Bienvenidos', 'Spanisch', 'es'], ['Witamy', 'Polnisch', 'pl'],
    ['Mirë se vini', 'Albanisch', 'sq'], ['Bem-vindos', 'Portugiesisch', 'pt'], ['Karibu', 'Swahili', 'sw'],
    ['Welkom', 'Niederländisch', 'nl'], ['Tervetuloa', 'Finnisch', 'fi'], ['Velkommen', 'Dänisch', 'da']
  ];
  var word = document.querySelector('.greet-word');
  var lang = document.querySelector('.greet-lang');
  if (!reduce && word) {
    var gi = 0, timer = null;
    var step = function () {
      gi = (gi + 1) % greets.length;
      word.classList.add('is-out'); lang.classList.add('is-out');
      setTimeout(function () {
        word.textContent = greets[gi][0]; word.lang = greets[gi][2];
        lang.textContent = greets[gi][1];
        word.classList.remove('is-out'); lang.classList.remove('is-out');
      }, 700);
    };
    var start = function () { if (!timer) timer = setInterval(step, 3600); };
    var stop = function () { clearInterval(timer); timer = null; };
    start();
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  }

  /* 3 · Heute im KaM·in (Wochenprogramm; Feierabendtreff = 1. Mittwoch im Monat) */
  var plan = [
    { t: 1, von: '15:00', bis: '16:30', titel: 'Wir sprechen Deutsch' },
    { t: 1, von: '16:30', bis: '18:00', titel: 'Hausaufgabenhilfe / ABC' },
    { t: 3, von: '18:00', bis: '22:00', titel: 'Feierabendtreff', ersterImMonat: true },
    { t: 4, von: '15:00', bis: '17:00', titel: 'Nadelspielereien' },
    { t: 5, von: '15:00', bis: '17:00', titel: 'Spieletreff' }
  ];
  var tage = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var min = function (s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; };
  var amTag = function (d) {
    var wd = d.getDay() || 7;
    return plan.filter(function (e) { return e.t === wd && (!e.ersterImMonat || d.getDate() <= 7); });
  };
  var box = document.getElementById('today');
  if (box) {
    var text = box.querySelector('.today-text');
    var jetzt = now.getHours() * 60 + now.getMinutes();
    var heute = amTag(now).filter(function (e) { return min(e.bis) > jetzt; });
    var msg = '';
    if (heute.length) {
      var e = heute[0];
      if (min(e.von) <= jetzt) { msg = 'Gerade im KaM·in: ' + e.titel + ' · bis ' + e.bis + ' Uhr'; box.classList.add('is-live'); }
      else msg = 'Heute im KaM·in: ' + e.titel + ' · ab ' + e.von + ' Uhr';
    } else {
      for (var i = 1; i <= 14 && !msg; i++) {
        var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
        var l = amTag(d);
        if (l.length) msg = 'Nächster Termin: ' + (i === 1 ? 'morgen' : tage[d.getDay()]) + ', ' + l[0].von + ' Uhr · ' + l[0].titel;
      }
    }
    if (msg) text.textContent = msg;
    /* Heutige Zeilen im Wochenprogramm markieren */
    var wd = now.getDay() || 7;
    document.querySelectorAll('.week li').forEach(function (li) {
      if (+li.getAttribute('data-tag') !== wd) return;
      if (li.hasAttribute('data-monatlich') && now.getDate() > 7) return;
      li.classList.add('is-today');
    });
  }

  /* 4 · Kopf: Pille nach dem Himmel, Standort im Logo */
  var onScroll = function () { header.classList.toggle('is-scrolled', !hero || window.scrollY > hero.offsetHeight - 140); };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  var secs = Array.prototype.slice.call(document.querySelectorAll('main [data-sec]'));
  var links = document.querySelectorAll('.nav a[data-sec]');
  /* data-sec = Kopf im Logo, data-nav = Menüpunkt (Über uns hat zwei Teile: Bürgertreff und KAPi) */
  var setActive = function (id, nav) {
    if (id) header.setAttribute('data-active', id); else header.removeAttribute('data-active');
    links.forEach(function (a) { if (a.getAttribute('data-sec') === nav) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  };
  var pick = function () {
    if (fixedPage) return;
    var mid = window.innerHeight * 0.4, cur = null, nav = null;
    secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) { cur = s.getAttribute('data-sec'); nav = s.getAttribute('data-nav') || cur; } });
    setActive(cur, nav);
  };
  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; pick(); }); } }, { passive: true });
  window.addEventListener('resize', pick);
  pick();

  /* Logo führt ganz nach oben */
  document.querySelectorAll('a[href="#top"]').forEach(function (a) {
    a.addEventListener('click', function (ev) { ev.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  });

  /* 5 · Menü (Telefon): natives <dialog> – Fokus bleibt drin, Esc schließt */
  var menu = document.getElementById('menu');
  var openBtn = document.querySelector('.menu-btn');
  if (menu && typeof menu.showModal === 'function') {
    openBtn.addEventListener('click', function () { menu.showModal(); openBtn.setAttribute('aria-expanded', 'true'); });
    menu.addEventListener('close', function () { openBtn.setAttribute('aria-expanded', 'false'); });
    menu.querySelector('.menu-close').addEventListener('click', function () { menu.close(); openBtn.focus(); });
    menu.addEventListener('click', function (ev) {
      var a = ev.target.closest('a');
      if (a) menu.close();
    });
  } else if (openBtn) {
    openBtn.addEventListener('click', function () { location.hash = 'kamin'; });
  }

  /* 6 · Sanftes Einblenden */
  if (!reduce && 'IntersectionObserver' in window) {
    var els = document.querySelectorAll('.sec-head, .week li, .offers li, .steps li, .news li, .stats li, .quote blockquote, .split-text, .contact-list');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
  }

  /* 7 · Einrasten: Kommt beim Scrollen ein neuer Bereich ins Bild, rückt er ganz nach oben.
     Richtungsbewusst, damit kleine Bewegungen nicht zurückspringen; lange Bereiche bleiben frei lesbar. */
  if (!fixedPage) {
    var stops = [].slice.call(document.querySelectorAll('.hero, main > section'));
    var lastY = window.scrollY, dir = 0, auto = false, idle = null;
    var hasEnd = 'onscrollend' in window;
    function settle() {
      if (auto) { auto = false; return; }
      if (document.querySelector('dialog[open]')) return;
      var vh = window.innerHeight, best = null;
      stops.forEach(function (s) {
        var top = s.getBoundingClientRect().top;
        var ok = dir > 0 ? (top > 2 && top <= vh * 0.6) : (top < -2 && top >= -vh * 0.4);
        if (ok && (best === null || Math.abs(top) < Math.abs(best))) best = top;
      });
      if (best === null) return;
      auto = true;
      window.scrollTo({ top: Math.round(window.scrollY + best), behavior: reduce ? 'auto' : 'smooth' });
    }
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (y !== lastY) dir = y > lastY ? 1 : -1;
      lastY = y;
      if (!hasEnd) { clearTimeout(idle); idle = setTimeout(settle, 160); }
    }, { passive: true });
    if (hasEnd) window.addEventListener('scrollend', settle);
  }
})();
