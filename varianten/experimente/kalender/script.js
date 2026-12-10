/* ==========================================================================
   KAPi · KaM·in - Experiment „Programm-Kalender“ - Verhalten
   Vanilla JS, keine Abhängigkeiten. Termine entstehen aus den Regeln in programm.json (eigene Datumslogik,
   Montag als Wochenstart, ISO-Kalenderwoche). Ansichten: Woche (mobil: Tag mit Wochenstreifen), Monat, Jahr, Liste.
   Detail als <dialog> (Popover ab 900 px, Sheet darunter), .ics client-seitig mit TZID Europe/Berlin.
   Ohne JS bleibt die statische Wochentabelle sichtbar; schlägt das Laden fehl, ebenfalls (html.js-failed).
   ========================================================================== */
(function () {
  'use strict';
  var html = document.documentElement;
  html.classList.add('js');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mqDesk = window.matchMedia('(min-width: 900px)');
  var mqWide = window.matchMedia('(min-width: 1100px)');
  var mqNarrow = window.matchMedia('(max-width: 599.98px)');

  /* ---------- Header & Mobile-Navigation (Stil C) ---------- */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  function onScrollHeader() { header.classList.toggle('is-scrolled', window.scrollY > 12); }
  onScrollHeader();
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  /* Offenes Menü (unter 1024 px): Seite dahinter ist inert (kein Fokus, kein Vorlesen), der Fokus wandert in den ersten
     Menüpunkt und Tab kreist innerhalb der Pille (Logo · Menüpunkte · Komm vorbei · Sprache · Toggle). Schließen: Escape → Toggle. */
  var pageParts = Array.prototype.slice.call(document.querySelectorAll('main, .site-footer'));
  function setMenu(open) {
    var was = header.classList.contains('is-open');
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    pageParts.forEach(function (n) { if (open) n.setAttribute('inert', ''); else n.removeAttribute('inert'); });
    syncScrollLock();
    if (open && !was) { var first = header.querySelector('.nav-panel a'); if (first) first.focus(); }
  }
  function menuFocusables() {
    return Array.prototype.filter.call(header.querySelectorAll('a[href], button:not([disabled])'), function (n) { return n.getClientRects().length > 0; });
  }
  if (toggle) {
    toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (!header.classList.contains('is-open')) return;
      if (e.key === 'Escape') { setMenu(false); toggle.focus(); return; }
      if (e.key !== 'Tab') return;
      var list = menuFocusables(); if (!list.length) return;
      var first = list[0], last = list[list.length - 1], a = document.activeElement, inside = header.contains(a);
      if (e.shiftKey && (a === first || !inside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !inside)) { e.preventDefault(); first.focus(); }
    });
    header.querySelectorAll('.nav-panel a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }
  /* Sprachumschalter: nur Deutsch aktiv - die anderen Knöpfe sind disabled, ihr Zustand bleibt korrekt */

  /* Hintergrund steht, solange das Menü oder ein Sheet (Detail mobil, Tagesliste) offen ist - wie bei Apple-Sheets.
     Das Popover ab 900 px sperrt nicht: es folgt seinem Auslöser beim Scrollen. */
  function syncScrollLock() {
    var sheetOpen = Array.prototype.some.call(document.querySelectorAll('dialog[open]'), function (d) { return d.classList.contains('sheet') || d.classList.contains('is-sheet'); });
    /* Die Sperre liegt auf <html> (Klasse is-locked): html hat overflow-x: clip, deshalb würde overflow auf <body> nicht bis zum Viewport
       durchreichen. Verschwindet dabei eine klassische Scrollleiste, gleicht --sbw ihre Breite als padding-right aus (nichts springt). */
    var lock = header.classList.contains('is-open') || sheetOpen;
    if (lock && !html.classList.contains('is-locked')) html.style.setProperty('--sbw', (window.innerWidth - html.clientWidth) + 'px');
    html.classList.toggle('is-locked', lock);
  }

  /* ---------- Datum: eigene Logik, Montag = 1 … Sonntag = 7 ---------- */
  var DAY_MS = 86400000;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function mk(y, m, d) { return new Date(y, m, d, 12, 0, 0, 0); } /* Mittag: kein Sommerzeit-Kippen */
  function parseISO(s) { var p = s.split('-'); return mk(+p[0], +p[1] - 1, +p[2]); }
  function iso(dt) { return dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()); }
  function addDays(dt, n) { return mk(dt.getFullYear(), dt.getMonth(), dt.getDate() + n); }
  function addMonths(dt, n) { var t = mk(dt.getFullYear(), dt.getMonth() + n, 1); var last = daysInMonth(t.getFullYear(), t.getMonth()); return mk(t.getFullYear(), t.getMonth(), Math.min(dt.getDate(), last)); }
  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
  function isoDow(dt) { return (dt.getDay() + 6) % 7 + 1; }
  function startOfWeek(dt) { return addDays(dt, 1 - isoDow(dt)); }
  function sameDay(a, b) { return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function diffDays(a, b) { return Math.round((mk(b.getFullYear(), b.getMonth(), b.getDate()) - mk(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS); }
  function isoWeek(dt) {
    var thu = addDays(dt, 4 - isoDow(dt));
    var y = thu.getFullYear();
    var week = Math.floor(diffDays(mk(y, 0, 1), thu) / 7) + 1;
    return { week: week, year: y };
  }
  function nthWeekday(y, m, dow, n) {
    var first = mk(y, m, 1);
    var day = 1 + (dow - isoDow(first) + 7) % 7 + (n - 1) * 7;
    return day <= daysInMonth(y, m) ? mk(y, m, day) : null;
  }
  function timeToHours(t) { var p = t.split(':'); return (+p[0]) + (+p[1]) / 60; }
  function todayDate() { var n = new Date(); return mk(n.getFullYear(), n.getMonth(), n.getDate()); }

  var MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  var DAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  var DAYS_LETTER = ['M', 'D', 'M', 'D', 'F', 'S', 'S'];
  var BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  function dayName(dt) { return DAYS[isoDow(dt) - 1]; }
  function longDate(dt, withYear) { return dayName(dt) + ', ' + dt.getDate() + '. ' + MONTHS[dt.getMonth()] + (withYear ? ' ' + dt.getFullYear() : ''); }
  function shortDate(dt) { return dt.getDate() + '. ' + MONTHS[dt.getMonth()]; }

  var COLOR_KEYS = ['gruen', 'blau', 'orange', 'gelb', 'rot', 'pink', 'sonder'];
  function colorStyle(key) {
    if (COLOR_KEYS.indexOf(key) < 0) key = 'sonder';
    return '--c:var(--' + key + ');--bg:var(--' + key + '-pastel);--deep:var(--' + key + '-deep)';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function firstSentence(s) { var m = String(s || '').match(/^.*?[.!?](\s|$)/); return m ? m[0].trim() : s; }

  /* ---------- Daten ---------- */
  var DATA = null, RANGE = null;
  function loadData(cb) {
    var inline = document.getElementById('programm-data'), fallback = null;
    try { fallback = JSON.parse(inline.textContent); } catch (e) { fallback = null; }
    if (location.protocol === 'file:' || !window.fetch) { cb(fallback); return; }
    fetch('programm.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        /* Die eingebettete Kopie ist nur für die Doppelklick-Vorschau - weicht sie ab, hier ein Hinweis für die Pflege */
        if (fallback && JSON.stringify(fallback) !== JSON.stringify(data)) console.warn('Programm-Kalender: programm.json und die eingebettete Kopie in index.html (script#programm-data) unterscheiden sich - bitte angleichen.');
        cb(data);
      })
      .catch(function () { cb(fallback); });
  }
  function closedInfo(dt) {
    var s = iso(dt);
    for (var i = 0; i < DATA.ausnahmen.length; i++) {
      var a = DATA.ausnahmen[i], von = a.von || a.datum, bis = a.bis || a.datum;
      if (s >= von && s <= bis) return a;
    }
    return null;
  }
  function inRange(dt) { var s = iso(dt); return s >= RANGE.von && s <= RANGE.bis; }
  function repLabel(typ) {
    return { woechentlich: 'jede Woche', monatlich: 'einmal im Monat', vereinbarung: 'nach Vereinbarung', ankuendigung: 'nach Ankündigung', einzel: 'einmaliger Termin' }[typ] || '';
  }
  /* Ein Termin (Vorkommen) - aus Angebot + Datum oder aus einem Sondertermin */
  function occ(a, dt) {
    var w = a.wiederholung, timed = !!(w.von && w.bis);
    return {
      key: a.id + '@' + iso(dt), id: a.id, date: dt, dateISO: iso(dt), timed: timed,
      von: w.von || '', bis: w.bis || '', start: timed ? timeToHours(w.von) : null, end: timed ? timeToHours(w.bis) : null,
      titel: a.titel, kurz: a.kurz || a.titel, farbe: a.farbe, beschreibung: a.beschreibung, ort: a.ort, hinweis: a.hinweis || '',
      rep: w.typ, angebot: a, sonder: false
    };
  }
  function occSonder(s, dt) {
    var timed = !!(s.von && s.bis);
    return {
      key: s.id + '@' + s.datum, id: s.id, date: dt, dateISO: s.datum, timed: timed,
      von: s.von || '', bis: s.bis || '', start: timed ? timeToHours(s.von) : null, end: timed ? timeToHours(s.bis) : null,
      titel: s.titel, kurz: s.kurz || s.titel, farbe: s.farbe || 'sonder', beschreibung: s.beschreibung, ort: s.ort || DATA.ort.adresse, hinweis: '',
      rep: 'einzel', angebot: null, sonder: true, offerId: s.angebot || null
    };
  }
  /* Gilt die Regel eines Angebots an diesem Tag? (ohne Rücksicht auf geschlossene Tage und Gültigkeit) */
  function offerOn(a, dt) {
    var w = a.wiederholung;
    if (w.wochentag !== isoDow(dt)) return false;
    if (w.typ === 'woechentlich' || w.typ === 'vereinbarung') return true;
    if (w.typ === 'monatlich') { var nth = nthWeekday(dt.getFullYear(), dt.getMonth(), w.wochentag, w.nthWochentag || 1); return !!(nth && sameDay(nth, dt)); }
    return false;
  }
  /* Alle Termine eines Tages, sortiert (feste Zeiten zuerst). Geschlossene Tage: nur Sondertermine. */
  function eventsOn(dt) {
    var list = [], s = iso(dt);
    if (!closedInfo(dt) && inRange(dt)) DATA.angebote.forEach(function (a) { if (offerOn(a, dt)) list.push(occ(a, dt)); });
    DATA.sondertermine.forEach(function (sd) { if (sd.datum === s) list.push(occSonder(sd, dt)); });
    list.sort(function (a, b) { if (a.timed !== b.timed) return a.timed ? -1 : 1; return (a.start || 0) - (b.start || 0); });
    return list;
  }
  function findOcc(key) {
    var at = key.indexOf('@'); if (at < 0) return null;
    var dt = parseISO(key.slice(at + 1));
    return eventsOn(dt).filter(function (o) { return o.key === key; })[0] || null;
  }
  /* Nächstes Vorkommen eines Angebots ab heute (Legende/Angebots-Chip). viaOffer: das Detail sagt „Nächster Termin“;
     skipped: Termine davor, die wegen geschlossener Tage ausfallen - so ist der Sprung (z. B. in den Februar) erklärt. */
  function nextOcc(a) {
    var t = today, skipped = [];
    for (var i = 0; i < 400; i++) {
      var dt = addDays(t, i), hits = eventsOn(dt).filter(function (o) { return o.id === a.id || o.offerId === a.id; });
      if (hits.length) { var o = hits[0]; if (o.sonder) o.nextOf = a; o.viaOffer = true; o.skipped = skipped; return o; }
      var c = closedInfo(dt); if (c && inRange(dt) && offerOn(a, dt)) skipped.push({ date: dt, grund: c.grund });
    }
    var o2 = occ(a, t); o2.date = null; o2.dateISO = ''; o2.viaOffer = true; return o2;
  }

  /* ---------- Zustand & Routing (#woche/2026-12-10) ---------- */
  var state = { view: null, date: null, selDay: null, listEnd: null };
  var today = todayDate();
  function parseHash() {
    var m = location.hash.match(/^#(woche|monat|jahr|liste)(?:\/(\d{4}-\d{2}-\d{2}))?$/);
    if (!m) return null;
    return { view: m[1], date: m[2] ? parseISO(m[2]) : today };
  }
  function writeHash() {
    /* Durchgehend replaceState: „Zurück“ soll die Seite verlassen, nicht durch alle besuchten Tabs führen.
       Nur der Sprung Jahr → Monat ist ein echter Link (#monat/…) und legt einen Eintrag an. */
    var h = '#' + state.view + '/' + iso(state.date);
    if (location.hash === h) return;
    history.replaceState(null, '', h);
  }
  function setView(view, date, opts) {
    opts = opts || {};
    var viewChanged = view !== state.view, moved = false;
    state.view = view;
    if (date) state.date = date;
    /* Woche/Tag: Sonntags ist geschlossen - gezeigt wird der Montag danach. Das Datum selbst wird verschoben,
       damit Hash und Anzeige übereinstimmen und der Sonntagshinweis nicht an jeder weiteren Woche klebt. */
    if (view === 'woche' && isoDow(state.date) === 7) { state.date = addDays(state.date, 1); moved = true; }
    if (view === 'liste' && (viewChanged || opts.resetList)) state.listEnd = addDays(state.date, 13);
    if (view === 'monat' && (viewChanged || opts.resetSel || !state.selDay || state.selDay.getMonth() !== state.date.getMonth() || state.selDay.getFullYear() !== state.date.getFullYear())) {
      state.selDay = (today.getMonth() === state.date.getMonth() && today.getFullYear() === state.date.getFullYear()) ? today : mk(state.date.getFullYear(), state.date.getMonth(), 1);
    }
    if (!opts.fromHash || moved) writeHash();
    render(!opts.silent);
  }

  /* ---------- Rendern ---------- */
  var el = {};
  ['calendar', 'period-main', 'period-sub', 'print-period', 'legend', 'notice', 'view-woche', 'view-monat', 'view-jahr', 'view-liste', 'btn-today', 'btn-prev', 'btn-next', 'btn-print', 'btn-ics-all', 'detail', 'detail-inner', 'day-sheet', 'day-sheet-inner', 'print-page', 'static-week']
    .forEach(function (id) { el[id] = document.getElementById(id); });
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.seg[role="tab"]'));

  function setPeriod(main, sub, mainHTML) {
    if (mainHTML) el['period-main'].innerHTML = mainHTML; else el['period-main'].textContent = main;
    el['period-sub'].textContent = sub;
    el['print-period'].textContent = main + (sub ? ' · ' + sub : '');
  }
  function setNotice(text) { el.notice.textContent = text || ''; el.notice.hidden = !text; }
  function rangeNotice(from, to) {
    if (iso(to) < RANGE.von) return 'Für diesen Zeitraum liegt noch kein Programm vor. Das Wochenprogramm gilt ab ' + shortDate(parseISO(RANGE.von)) + ' ' + parseISO(RANGE.von).getFullYear() + '.';
    if (iso(from) > RANGE.bis) return 'Für diesen Zeitraum liegt noch kein Programm vor. Das Wochenprogramm ist bis ' + shortDate(parseISO(RANGE.bis)) + ' ' + parseISO(RANGE.bis).getFullYear() + ' geplant (Annahme).';
    if (iso(to) > RANGE.bis) return 'Für Tage nach dem ' + shortDate(parseISO(RANGE.bis)) + ' ' + parseISO(RANGE.bis).getFullYear() + ' liegt noch kein Programm vor (Annahme: Gültigkeit).';
    if (iso(from) < RANGE.von) return 'Das Wochenprogramm gilt ab ' + shortDate(parseISO(RANGE.von)) + ' ' + parseISO(RANGE.von).getFullYear() + ' (Annahme).';
    return '';
  }

  function render(animate) {
    var view = state.view;
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-view') === view;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
    });
    ['woche', 'monat', 'jahr', 'liste'].forEach(function (v) {
      var panel = el['view-' + v];
      panel.hidden = v !== view;
      panel.classList.remove('is-in');
    });
    var active = el['view-' + view];
    if (view === 'woche') renderWeek(active);
    else if (view === 'monat') renderMonth(active);
    else if (view === 'jahr') renderYear(active);
    else renderList(active);
    if (animate && !reduceMotion) { void active.offsetWidth; active.classList.add('is-in'); }
    el['print-page'].textContent = '@page { size: A4 ' + (view === 'woche' ? 'landscape' : 'portrait') + '; margin: 12mm; }';
    el['btn-prev'].setAttribute('aria-label', { woche: mqDesk.matches ? 'Vorherige Woche' : 'Vorheriger Tag', monat: 'Vorheriger Monat', jahr: 'Vorheriges Jahr', liste: 'Zwei Wochen zurück' }[view]);
    el['btn-next'].setAttribute('aria-label', { woche: mqDesk.matches ? 'Nächste Woche' : 'Nächster Tag', monat: 'Nächster Monat', jahr: 'Nächstes Jahr', liste: 'Zwei Wochen vor' }[view]);
  }

  /* Bausteine */
  function dayHeadHTML(dt, cls) {
    var isToday = sameDay(dt, today);
    return '<div class="day-head' + (isToday ? ' is-today' : '') + (cls || '') + '">' +
      '<span class="dow">' + DAYS_SHORT[isoDow(dt) - 1] + '</span>' +
      '<span class="dnum">' + dt.getDate() + '</span>' +
      (isToday ? '<span class="visually-hidden">Heute</span>' : '') + '</div>';
  }
  function evLabel(o) {
    return o.titel + ', ' + longDate(o.date) + (o.timed ? ', ' + o.von + ' bis ' + o.bis + ' Uhr' : ', ' + repLabel(o.rep));
  }
  function evBlockHTML(o, gs, gh) {
    var s = Math.max(gs, o.start), e = Math.min(gs + gh, o.end);
    if (e <= s) return '';
    var dur = e - s;
    var title = o.kurz && o.kurz !== o.titel ? '<span class="ev-title-full">' + esc(o.titel) + '</span><span class="ev-title-short" aria-hidden="true">' + esc(o.kurz) + '</span>' : esc(o.titel);
    return '<button class="ev' + (o.farbe === 'sonder' ? ' is-sonder' : '') + (dur < 1.25 ? ' is-short' : '') + '" type="button" data-occ="' + esc(o.key) + '" style="' + colorStyle(o.farbe) + ';--start:' + (s - gs) + ';--dur:' + dur + '" aria-label="' + esc(evLabel(o)) + '">' +
      '<span class="ev-title">' + title + '</span><span class="ev-time">' + esc(o.von + ' - ' + o.bis) + '</span></button>';
  }
  /* Hinweis-Chip für Angebote ohne feste Zeit; mit lead (z. B. „Sa, 12. Dezember“) steht der Titel in der zweiten Zeile */
  function noteChipHTML(o, lead) {
    var b = lead ? esc(lead) : esc(o.titel), small = lead ? esc(o.titel) + ' ' + repLabel(o.rep) : repLabel(o.rep);
    return '<button class="note-chip' + (lead ? ' note-chip-inline' : '') + '" type="button" data-occ="' + esc(o.key) + '" aria-label="' + esc(evLabel(o)) + '"><span class="dot" style="' + colorStyle(o.farbe) + '"></span><span class="note-text"><b>' + b + '</b><small>' + small + '</small></span></button>';
  }
  function isNV(o) { return o.rep === 'vereinbarung'; } /* „nach Vereinbarung“: kein fester Termin, nur Hinweis */
  function agendaHTML(list, withDesc) {
    if (!list.length) return '';
    return '<ul class="agenda">' + list.map(function (o) {
      var meta = o.timed ? '<strong class="nowrap">' + esc(o.von + ' - ' + o.bis) + '\u00a0Uhr</strong>' : '<strong>' + repLabel(o.rep) + '</strong>';
      return '<li><button class="ag-item" type="button" data-occ="' + esc(o.key) + '" style="' + colorStyle(o.farbe) + '" aria-label="' + esc(evLabel(o)) + '"><span class="ag-bar"></span><span class="ag-body">' +
        '<span class="ag-title">' + esc(o.titel) + '</span>' +
        '<span class="ag-meta">' + meta + ' · ' + esc(o.ort) + '</span>' +
        (withDesc ? '<span class="ag-desc">' + esc(firstSentence(o.beschreibung)) + '</span>' : '') +
        '</span></button></li>';
    }).join('') + '</ul>';
  }
  function dayEmptyText(dt) {
    var c = closedInfo(dt);
    if (c) return 'Geschlossen: ' + c.grund + '.';
    if (isoDow(dt) === 7) return 'Kein Termin. Sonntags ist das KaM·in geschlossen.';
    if (!inRange(dt)) return 'Für diesen Tag liegt noch kein Programm vor.';
    return 'Kein fester Termin an diesem Tag. Vorbeikommen geht trotzdem: Mo - Sa am Nachmittag.';
  }
  function relDay(dt) {
    var n = diffDays(today, dt);
    return n === 0 ? 'Heute' : n === 1 ? 'Morgen' : n === -1 ? 'Gestern' : '';
  }

  /* --- Woche (Desktop: Mo - Sa; mobil: ein Tag mit Wochenstreifen) --- */
  function renderWeek(root) {
    var focus = state.date; /* nie ein Sonntag: setView verschiebt auf den Montag danach */
    var monday = startOfWeek(focus), days = [], i;
    for (i = 0; i < 6; i++) days.push(addDays(monday, i));
    var kw = isoWeek(monday), kwEnd = isoWeek(days[5]);
    var sub = 'KW ' + kw.week + ' · ' + (kw.year === days[5].getFullYear() ? kw.year : kw.year + '/' + days[5].getFullYear());
    if (monday.getMonth() === days[5].getMonth()) var main = monday.getDate() + '. - ' + days[5].getDate() + '. ' + MONTHS[monday.getMonth()];
    else main = monday.getDate() + '. ' + MONTHS[monday.getMonth()] + ' - ' + days[5].getDate() + '. ' + MONTHS[days[5].getMonth()];
    var desk = mqDesk.matches || printMode; /* im Druck immer die Woche (A4 quer), auch vom Handy */
    var cols = desk ? days : [focus];
    var mainHTML = null;
    if (!desk) {
      main = longDate(focus);
      /* unter 600 px: „Do, 10. Dezember“ - der volle Wochentag bleibt fürs Vorlesen und im Druckkopf erhalten */
      if (mqNarrow.matches) mainHTML = '<span aria-hidden="true">' + DAYS_SHORT[isoDow(focus) - 1] + '</span><span class="visually-hidden">' + dayName(focus) + '</span>, ' + esc(shortDate(focus));
    }
    setPeriod(main, sub, mainHTML);
    /* Heute Sonntag: erklären, warum die kommende Woche (bzw. der Montag) steht - nur genau dort, nicht beim Weiterblättern */
    var sundayNote = '';
    if (isoDow(today) === 7 && sameDay(desk ? monday : focus, addDays(today, 1))) sundayNote = 'Heute ist Sonntag - das KaM·in ist geschlossen. ' + (desk ? 'Das ist die kommende Woche.' : 'Hier geht es mit Montag weiter.');
    setNotice([sundayNote, rangeNotice(monday, days[5])].filter(Boolean).join(' '));

    /* Zeitraster: Desktop immer 14 - 22 Uhr (ruhig, Wochen gleich hoch); mobil endet es mit dem letzten Termin des Tages, mindestens 14 - 18 Uhr */
    var gs = 14, gh = 8;
    if (!desk) {
      var maxEnd = 18;
      eventsOn(focus).forEach(function (o) { if (o.timed && o.end > maxEnd) maxEnd = o.end; });
      gh = Math.min(8, Math.max(4, Math.ceil(maxEnd) - gs));
    }
    var allClosed = cols.every(function (dt) { return !!closedInfo(dt); });
    /* Mobil: hat der Tag keinen festen Termin, steht eine Hinweiszeile statt eines leeren Rasters */
    var showGrid = desk || eventsOn(focus).some(function (o) { return o.timed; });
    var h = '';
    if (!desk) {
      h += '<div class="day-strip" role="group" aria-label="Tag der Woche wählen">' + days.map(function (dt) {
        var evs = eventsOn(dt), colors = [];
        evs.forEach(function (o) { if (!isNV(o) && colors.indexOf(o.farbe) < 0 && colors.length < 3) colors.push(o.farbe); });
        return '<button class="strip-day' + (sameDay(dt, today) ? ' is-today' : '') + '" type="button" data-date="' + iso(dt) + '" aria-pressed="' + (sameDay(dt, focus) ? 'true' : 'false') + '" aria-label="' + esc(longDate(dt)) + (sameDay(dt, today) ? ', heute' : '') + ', ' + evs.length + (evs.length === 1 ? ' Termin' : ' Termine') + '">' +
          '<span class="dow">' + DAYS_SHORT[isoDow(dt) - 1] + '</span><span class="dnum">' + dt.getDate() + '</span>' +
          '<span class="dots" aria-hidden="true">' + colors.map(function (c) { return '<i style="' + colorStyle(c) + '"></i>'; }).join('') + '</span></button>';
      }).join('') + '</div>';
    }
    h += '<div class="week" style="--cols:' + cols.length + ';--grid-hours:' + gh + '">';
    if (desk) h += '<div class="week-head"><div class="week-corner"></div>' + cols.map(function (dt) { return dayHeadHTML(dt); }).join('') + '</div>';
    if (allClosed) {
      /* Ganze Woche (oder mobil: der Tag) geschlossen: ein Banner statt derselben Notiz in jeder Spalte */
      var c0 = closedInfo(cols[0]), cv = parseISO(c0.von || c0.datum), cb = parseISO(c0.bis || c0.datum);
      h += '<p class="closed-banner"><strong>Geschlossen ' + esc(sameDay(cv, cb) ? longDate(cv) : shortDate(cv) + ' - ' + shortDate(cb) + (cv.getFullYear() !== cb.getFullYear() ? ' ' + cb.getFullYear() : '')) + ':</strong> ' + esc(c0.grund) + '.</p>';
    }
    if (showGrid) {
      h += '<div class="week-body"><div class="hours" aria-hidden="true">';
      for (i = 0; i <= gh; i++) h += '<span class="hour" style="--h:' + i + '">' + (gs + i) + ':00</span>';
      h += '</div>';
      var now = new Date(), nowH = now.getHours() + now.getMinutes() / 60;
      cols.forEach(function (dt) {
        var evs = eventsOn(dt), closed = closedInfo(dt), isToday = sameDay(dt, today);
        h += '<div class="day-col' + (isToday ? ' is-today' : '') + (closed ? ' is-closed' : '') + '" role="group" aria-label="' + esc(longDate(dt)) + '">';
        if (closed && !allClosed) h += '<p class="closed-note"><strong>Geschlossen</strong>' + esc(closed.grund) + '</p>';
        else if (!closed && !inRange(dt)) h += '<p class="closed-note"><strong>Noch kein Programm</strong></p>';
        evs.forEach(function (o) { if (o.timed) h += evBlockHTML(o, gs, gh); });
        if (isToday && nowH >= gs && nowH <= gs + gh) h += '<div class="now-line" style="--now:' + (nowH - gs).toFixed(3) + '" aria-hidden="true"></div>';
        h += '</div>';
      });
      h += '</div>';
    } else if (!allClosed) h += '<p class="day-empty">' + esc(dayEmptyText(focus)) + '</p>';
    /* Hinweiszeile unter den Spalten: Angebote „nach Vereinbarung“ (ohne Raster als einfache Zeile) */
    var notes = cols.map(function (dt) { return eventsOn(dt).filter(function (o) { return !o.timed; }); });
    if (notes.some(function (n) { return n.length; })) {
      if (showGrid) h += '<div class="week-notes"><div></div>' + notes.map(function (n) { return '<div class="day-note">' + n.map(noteChipHTML).join('') + '</div>'; }).join('') + '</div>';
      else h += '<p class="list-note">' + notes[0].map(function (o) { return noteChipHTML(o); }).join('') + '</p>';
    }
    h += '</div>';
    /* Ohne festen Termin: Angebote „nach Ankündigung“ */
    var ank = DATA.angebote.filter(function (a) { return a.wiederholung.typ === 'ankuendigung'; });
    if (ank.length) {
      h += '<div class="week-extra"><span class="week-extra-label">Ohne festen Termin:</span>' + ank.map(function (a) {
        return '<button class="note-chip note-chip-inline" type="button" data-offer="' + esc(a.id) + '"><span class="dot" style="' + colorStyle(a.farbe) + '"></span><span class="note-text"><b>' + esc(a.titel) + '</b><small>' + repLabel(a.wiederholung.typ) + '</small></span></button>';
      }).join('') + '</div>';
    }
    root.innerHTML = h;
  }

  /* --- Monat --- */
  function monthCellHTML(dt, y, m) {
    var evs = eventsOn(dt), other = dt.getMonth() !== m, closed = closedInfo(dt), isToday = sameDay(dt, today);
    var chipEvs = evs.filter(function (o) { return !isNV(o); }); /* Musikwerkstatt n. V. ist kein fester Termin - kein Chip */
    var shown = chipEvs.slice(0, 3), more = chipEvs.length - shown.length;
    var label = longDate(dt, dt.getFullYear() !== y) + (isToday ? ', heute' : '') + (closed ? ', geschlossen' : '') + ', ' + (evs.length ? evs.length + (evs.length === 1 ? ' Termin: ' : ' Termine: ') + evs.map(function (o) { return o.kurz; }).join(', ') : 'kein Termin');
    return '<button class="mday' + (other ? ' is-other' : '') + (isToday ? ' is-today' : '') + (isoDow(dt) === 7 ? ' is-sunday' : '') + (closed ? ' is-closed' : '') + '" type="button" data-date="' + iso(dt) + '" aria-pressed="' + (state.selDay && sameDay(dt, state.selDay) ? 'true' : 'false') + '" aria-label="' + esc(label) + '">' +
      '<span class="dnum">' + dt.getDate() + '</span>' +
      (closed && !other ? '<span class="closed-tag"><span class="closed-long">Geschlossen</span><span class="closed-short" aria-hidden="true">geschl.</span></span>' : '') +
      (shown.length ? '<span class="chips">' + shown.map(function (o) { return '<span class="chip' + (o.farbe === 'sonder' ? ' is-sonder' : '') + '" style="' + colorStyle(o.farbe) + '"><span class="chip-text">' + esc(o.kurz) + '</span></span>'; }).join('') + (more > 0 ? '<span class="chip-more">+' + more + '</span>' : '') + '</span>' : '') +
      '</button>';
  }
  function dayPanelHTML(dt, titleId, headingTag) {
    var evs = eventsOn(dt), rel = relDay(dt);
    var sub = (rel ? rel + ' · ' : '') + (evs.length ? evs.length + (evs.length === 1 ? ' Termin' : ' Termine') : 'kein Termin');
    return '<' + headingTag + ' class="dp-title" id="' + titleId + '">' + longDate(dt, dt.getFullYear() !== today.getFullYear()) + '</' + headingTag + '>' +
      '<p class="dp-sub">' + sub + '</p>' + (evs.length ? agendaHTML(evs, false) : '<p class="ag-empty">' + esc(dayEmptyText(dt)) + '</p>');
  }
  function renderMonth(root) {
    var y = state.date.getFullYear(), m = state.date.getMonth();
    var first = mk(y, m, 1), gridStart = startOfWeek(first), cells = [], i;
    for (i = 0; i < 42; i++) cells.push(addDays(gridStart, i));
    setPeriod(MONTHS[m], String(y));
    setNotice(rangeNotice(first, mk(y, m, daysInMonth(y, m))));
    var h = '<div class="month-layout"><div class="month"><div class="month-dows" aria-hidden="true">' + DAYS_SHORT.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>';
    h += '<div class="month-grid" role="group" aria-label="' + MONTHS[m] + ' ' + y + ' - Tag wählen">' + cells.map(function (dt) { return monthCellHTML(dt, y, m); }).join('') + '</div></div>';
    h += '<aside class="day-panel" aria-labelledby="day-panel-title">' + dayPanelHTML(state.selDay, 'day-panel-title', 'h3') + '</aside></div>';
    root.innerHTML = h;
  }

  /* --- Jahr --- */
  function renderYear(root) {
    var y = state.date.getFullYear();
    setPeriod(String(y), 'Januar - Dezember');
    setNotice(rangeNotice(mk(y, 0, 1), mk(y, 11, 31)));
    var h = '<div class="year">';
    for (var m = 0; m < 12; m++) {
      var first = mk(y, m, 1), lead = isoDow(first) - 1, n = daysInMonth(y, m), isCur = (today.getFullYear() === y && today.getMonth() === m);
      h += '<a class="mini' + (isCur ? ' is-current' : '') + '" href="#monat/' + iso(first) + '" aria-label="' + MONTHS[m] + ' ' + y + ' - Monatsansicht öffnen">';
      h += '<span class="mini-title">' + MONTHS[m] + '</span><span class="mini-dows" aria-hidden="true">' + DAYS_LETTER.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</span><span class="mini-grid" aria-hidden="true">';
      for (var i = 0; i < lead; i++) h += '<span class="md md-empty"></span>';
      for (var d = 1; d <= n; d++) {
        var dt = mk(y, m, d), evs = eventsOn(dt), colors = [], sonder = false;
        evs.forEach(function (o) { if (o.sonder) sonder = true; if (!isNV(o) && colors.indexOf(o.farbe) < 0 && colors.length < 3) colors.push(o.farbe); });
        h += '<span class="md' + (sameDay(dt, today) ? ' is-today' : '') + (sonder ? ' is-sonder' : '') + (isoDow(dt) === 7 ? ' is-sunday' : '') + (closedInfo(dt) ? ' is-closed' : '') + '"><span class="md-num">' + d + '</span><span class="md-dots">' + colors.map(function (c) { return '<i style="' + colorStyle(c) + '"></i>'; }).join('') + '</span></span>';
      }
      h += '</span></a>';
    }
    h += '</div>';
    h += '<p class="year-legend"><span><i class="key key-today"></i>Heute</span><span><i class="key key-sonder"></i>Sondertermin (Fest, Workshop)</span><span><i class="key key-closed" aria-hidden="true">24</i>geschlossen</span><span>Punkte: Angebote in ihrer Farbe · Monat antippen öffnet die Monatsansicht</span></p>';
    root.innerHTML = h;
  }

  /* --- Liste (Agenda) --- */
  function renderList(root) {
    var start = state.date, end = state.listEnd || addDays(start, 13);
    var isTodayStart = sameDay(start, today);
    setPeriod(isTodayStart ? 'Ab heute' : 'Ab ' + dayName(start), isTodayStart ? longDate(start, true) : shortDate(start) + ' ' + start.getFullYear());
    setNotice(rangeNotice(start, end));
    var h = '<div class="list">', any = false, lastClosed = null;
    for (var dt = start; iso(dt) <= iso(end); dt = addDays(dt, 1)) {
      var closed = closedInfo(dt);
      if (closed && closed !== lastClosed) {
        lastClosed = closed;
        var cv = parseISO(closed.von || closed.datum), cb = parseISO(closed.bis || closed.datum);
        h += '<section class="list-day"><h3 class="list-day-title"><span class="list-rel">Geschlossen</span><span class="list-date">' + esc(sameDay(cv, cb) ? longDate(cv) : shortDate(cv) + ' - ' + shortDate(cb)) + '</span></h3><p class="list-closed">' + esc(closed.grund) + '. Danach geht es weiter wie gewohnt.</p></section>';
      }
      var evs = eventsOn(dt), fixed = evs.filter(function (o) { return !isNV(o); }), nv = evs.filter(isNV);
      /* „Heute“ steht immer - auch ohne festen Termin: „Ist heute was?“ ist die erste Frage (geschlossen: der Block oben sagt es schon) */
      var todayEmpty = sameDay(dt, today) && !closed && !fixed.length;
      if (!evs.length && !todayEmpty) continue;
      var rel = relDay(dt), dateLabel = rel ? longDate(dt) : shortDate(dt) + (dt.getFullYear() !== today.getFullYear() ? ' ' + dt.getFullYear() : '');
      /* „nach Vereinbarung“ (Musikwerkstatt): eine kompakte Hinweiszeile je Samstag statt eines Agenda-Eintrags */
      var nvLine = nv.length ? '<p class="list-note">' + nv.map(function (o) { return noteChipHTML(o, (rel || DAYS_SHORT[isoDow(dt) - 1]) + ', ' + shortDate(dt)); }).join('') + '</p>' : '';
      if (todayEmpty) { any = true; h += '<section class="list-day is-today" aria-label="' + esc(longDate(dt)) + '"><h3 class="list-day-title"><span class="list-rel">Heute</span><span class="list-date">' + dateLabel + '</span></h3><p class="ag-empty">' + esc(dayEmptyText(dt)) + '</p>' + nvLine + '</section>'; continue; }
      if (!fixed.length) { h += '<section class="list-day list-day-note" aria-label="' + esc(longDate(dt)) + '">' + nvLine + '</section>'; continue; }
      any = true;
      h += '<section class="list-day' + (sameDay(dt, today) ? ' is-today' : '') + '" aria-label="' + esc(longDate(dt)) + '"><h3 class="list-day-title"><span class="list-rel">' + (rel || dayName(dt)) + '</span><span class="list-date">' + dateLabel + '</span></h3>' + agendaHTML(fixed, true) + nvLine + '</section>';
    }
    if (!any) h += '<p class="ag-empty">Keine Termine in diesem Zeitraum.</p>';
    h += '<div class="list-more"><button class="btn btn-soft" type="button" id="btn-more">Weitere zwei Wochen laden</button></div></div>';
    root.innerHTML = h;
  }

  /* ---------- Legende ---------- */
  function renderLegend() {
    el.legend.innerHTML = DATA.angebote.map(function (a) {
      return '<li><button type="button" data-offer="' + esc(a.id) + '"><span class="dot" style="' + colorStyle(a.farbe) + '"></span>' + esc(a.titel) + '</button></li>';
    }).join('');
  }

  /* ---------- Detail: Popover / Sheet ---------- */
  var lastTrigger = null, lastDayTrigger = null;
  function closeIcon() { return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; }
  function detailHTML(o) {
    var when, time = o.timed ? '<span class="nowrap">' + esc(o.von) + ' - ' + esc(o.bis) + '\u00a0Uhr</span>' : repLabel(o.rep);
    var dateText = o.date ? longDate(o.date, o.date.getFullYear() !== today.getFullYear()) : '';
    if (!o.date) when = '<strong>' + repLabel(o.rep) + '</strong> - Termine stehen im Aushang und auf der Startseite unter „Aktuelles“.';
    else if (o.viaOffer && isNV(o)) when = '<strong>' + dayName(o.date) + 's ' + repLabel(o.rep) + '</strong> · nächster ' + dayName(o.date) + ': ' + esc(shortDate(o.date)) + (o.date.getFullYear() !== today.getFullYear() ? ' ' + o.date.getFullYear() : '');
    else if (o.nextOf || o.viaOffer) when = '<strong>Nächster Termin' + (/Beispieltermin/.test(o.beschreibung) ? ' (Beispiel)' : '') + ':</strong> ' + dateText + ' · ' + time;
    else when = '<strong>' + dateText + '</strong> · ' + time;
    var skippedHint = '';
    if (o.skipped && o.skipped.length) {
      var ds = o.skipped.map(function (x) { return longDate(x.date, x.date.getFullYear() !== today.getFullYear()); }), reasons = [];
      o.skipped.forEach(function (x) { if (reasons.indexOf(x.grund) < 0) reasons.push(x.grund); });
      skippedHint = '<p class="dlg-hint">' + (ds.length === 1 ? 'Der Termin am ' + esc(ds[0]) + ' fällt aus' : 'Die Termine am ' + esc(ds.slice(0, -1).join(', ') + ' und ' + ds[ds.length - 1]) + ' fallen aus') + ': ' + esc(reasons.join('; ')) + '.</p>';
    }
    var badges = ['<span class="badge">' + repLabel(o.nextOf ? o.nextOf.wiederholung.typ : o.rep) + '</span>'];
    if (!o.angebot || o.angebot.kostenlos !== false) badges.push('<span class="badge">kostenlos</span>');
    if (!o.angebot || o.angebot.anmeldung !== true) badges.push('<span class="badge">ohne Anmeldung</span>');
    var ort = o.ort + (/Kappelrodeck/.test(o.ort) ? '' : ', 77876 Kappelrodeck');
    var series = o.rep === 'woechentlich' || o.rep === 'monatlich';
    /* Fußzeile erklärt die Kalenderdatei in Alltagssprache - „.ics“ steht nur hier, nicht auf den Knöpfen */
    var foot;
    if (o.timed && o.date) foot = series ? 'Kalenderdatei (.ics) für Apple-, Google- oder Outlook-Kalender - mit diesem und allen weiteren Terminen (' + (o.rep === 'woechentlich' ? 'jeden ' + dayName(o.date) : 'jeden ' + ['ersten', 'zweiten', 'dritten', 'vierten', 'fünften'][(o.angebot.wiederholung.nthWochentag || 1) - 1] + ' ' + dayName(o.date) + ' im Monat') + '), geschlossene Tage ausgenommen.' : 'Kalenderdatei (.ics) für Apple-, Google- oder Outlook-Kalender - nur mit diesem Termin.';
    else foot = '„Alle Termine übernehmen“ lädt alle festen Termine als Kalenderdatei (.ics) für Apple-, Google- oder Outlook-Kalender.';
    return '<div class="dlg-head"><span class="dlg-color" style="' + colorStyle(o.farbe) + '"></span><h2 class="dlg-title" id="detail-title" tabindex="-1">' + esc(o.titel) + '</h2><button class="dlg-close" type="button" data-close aria-label="Schließen">' + closeIcon() + '</button></div>' +
      '<p class="dlg-when">' + when + '</p>' +
      '<p class="dlg-badges">' + badges.join('') + '</p>' +
      '<p class="dlg-desc">' + esc(o.beschreibung) + '</p>' +
      '<p class="dlg-place">' + esc(ort) + '</p>' +
      (o.hinweis ? '<p class="dlg-hint">' + esc(o.hinweis) + '</p>' : '') + skippedHint +
      (o.nextOf ? '<p class="dlg-hint">Weitere Termine werden angekündigt - im Aushang und auf der Startseite unter „Aktuelles“.</p>' : '') +
      '<div class="dlg-actions">' + (o.timed && o.date ? '<button class="btn btn-ink" type="button" data-ics="' + esc(o.key) + '">In meinen Kalender</button>' : '') + '<button class="btn btn-soft" type="button" data-ics-all title="Alle festen Termine als Kalenderdatei (.ics)">Alle Termine übernehmen</button></div>' +
      '<p class="dlg-foot">' + foot + '</p>';
  }
  function positionDetail(dlg, trigger) {
    if (!mqDesk.matches) { dlg.classList.add('is-sheet'); dlg.style.left = dlg.style.top = ''; return; }
    dlg.classList.remove('is-sheet');
    var r = trigger ? trigger.getBoundingClientRect() : null, w = dlg.offsetWidth, hgt = dlg.offsetHeight, vw = window.innerWidth, vh = window.innerHeight, left, top;
    if (!r) { left = (vw - w) / 2; top = Math.max(16, (vh - hgt) / 2); }
    else {
      if (r.right + 12 + w <= vw - 16) left = r.right + 12;
      else if (r.left - 12 - w >= 16) left = r.left - 12 - w;
      else left = Math.min(Math.max(16, r.left), vw - w - 16);
      top = r.top;
      if (left !== r.right + 12 && left !== r.left - 12 - w) top = r.bottom + 12;
      top = Math.min(Math.max(16, top), Math.max(16, vh - hgt - 16));
    }
    dlg.style.left = Math.round(left) + 'px'; dlg.style.top = Math.round(top) + 'px';
  }
  function openDetail(o, trigger) {
    if (!o) return;
    lastTrigger = trigger || document.activeElement;
    var dlg = el.detail;
    el['detail-inner'].innerHTML = detailHTML(o);
    if (dlg.open) dlg.close();
    dlg.showModal();
    positionDetail(dlg, trigger);
    syncScrollLock();
    var t = dlg.querySelector('.dlg-title'); if (t) t.focus();
  }
  function openOffer(id, trigger) {
    if (id === '__sonder') {
      var next = null;
      DATA.sondertermine.slice().sort(function (a, b) { return a.datum < b.datum ? -1 : 1; }).forEach(function (s) { if (!next && s.datum >= iso(today)) next = s; });
      if (!next) next = DATA.sondertermine[DATA.sondertermine.length - 1];
      if (next) openDetail(occSonder(next, parseISO(next.datum)), trigger);
      return;
    }
    var a = DATA.angebote.filter(function (x) { return x.id === id; })[0];
    if (a) openDetail(nextOcc(a), trigger);
  }
  function openDaySheet(dt, trigger) {
    lastDayTrigger = trigger || document.activeElement;
    var dlg = el['day-sheet'];
    el['day-sheet-inner'].innerHTML = '<div class="dlg-head">' + dayPanelHTML(dt, 'day-sheet-title', 'h2').replace('class="dp-title"', 'class="dlg-title" tabindex="-1"').replace('</h2>', '</h2><button class="dlg-close" type="button" data-close aria-label="Schließen">' + closeIcon() + '</button></div>');
    if (dlg.open) dlg.close();
    dlg.showModal();
    syncScrollLock();
    var t = dlg.querySelector('.dlg-title'); if (t) t.focus();
  }
  [el.detail, el['day-sheet']].forEach(function (dlg) {
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) { dlg.close(); return; } /* Klick auf den Hintergrund */
      if (e.target.closest('[data-close]')) dlg.close();
    });
  });
  var closedByScroll = false;
  el.detail.addEventListener('close', function () {
    var t = lastTrigger, quiet = closedByScroll; lastTrigger = null; closedByScroll = false;
    syncScrollLock();
    if (t && document.contains(t)) t.focus({ preventScroll: quiet }); else if (el['day-sheet'].open) { var x = el['day-sheet'].querySelector('.dlg-title'); if (x) x.focus(); }
  });
  el['day-sheet'].addEventListener('close', function () { var t = lastDayTrigger; lastDayTrigger = null; syncScrollLock(); if (t && document.contains(t)) t.focus(); });
  window.addEventListener('resize', function () { if (el.detail.open) { positionDetail(el.detail, lastTrigger); syncScrollLock(); } });
  /* Popover folgt beim Scrollen seinem Auslöser; verlässt der Auslöser den Bildschirm, schließt es sich (das Sheet mobil bleibt) */
  window.addEventListener('scroll', function () {
    if (!el.detail.open || !mqDesk.matches) return;
    if (lastTrigger && document.contains(lastTrigger)) {
      var r = lastTrigger.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) { closedByScroll = true; el.detail.close(); return; }
    }
    positionDetail(el.detail, lastTrigger);
  }, { passive: true });

  /* ---------- Interaktion ---------- */
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-occ]'))) { e.preventDefault(); openDetail(findOcc(b.getAttribute('data-occ')), b); return; }
    if ((b = e.target.closest('[data-offer]'))) { openOffer(b.getAttribute('data-offer'), b); return; }
    if ((b = e.target.closest('[data-ics]'))) { downloadICS(buildICS([findOcc(b.getAttribute('data-ics'))], true), 'kamin-' + b.getAttribute('data-ics').replace('@', '-') + '.ics'); return; }
    if ((b = e.target.closest('[data-ics-all]')) || e.target.closest('#btn-ics-all')) { downloadICS(buildAllICS(), 'kamin-programm.ics'); return; }
    if ((b = e.target.closest('.mday'))) {
      var dt = parseISO(b.getAttribute('data-date'));
      state.selDay = dt;
      if (mqWide.matches) {
        document.querySelectorAll('.mday').forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
        var panel = document.querySelector('.day-panel'); if (panel) panel.innerHTML = dayPanelHTML(dt, 'day-panel-title', 'h3');
      } else openDaySheet(dt, b);
      return;
    }
    if ((b = e.target.closest('.strip-day'))) { state.date = parseISO(b.getAttribute('data-date')); writeHash(); render(false); var sel = document.querySelector('.strip-day[aria-pressed="true"]'); if (sel) sel.focus(); return; }
    if (e.target.closest('#btn-more')) { state.listEnd = addDays(state.listEnd, 14); render(false); var mb = document.getElementById('btn-more'); if (mb) mb.focus(); return; }
    if ((b = e.target.closest('.seg[role="tab"]'))) { switchView(b.getAttribute('data-view')); return; }
  });
  /* Tabwechsel: am Sonntag zeigt die Woche den Montag danach - Monat/Jahr/Liste starten dann wieder bei heute */
  function switchView(view) {
    var d = null;
    if (state.view === 'woche' && isoDow(today) === 7 && sameDay(state.date, addDays(today, 1))) d = today;
    setView(view, d, { resetList: true, resetSel: true });
  }
  el['btn-today'].addEventListener('click', function () { today = todayDate(); setView(state.view, today, { resetList: true, resetSel: true }); });
  function step(dir) {
    var d = state.date;
    if (state.view === 'woche') d = mqDesk.matches ? addDays(d, 7 * dir) : addDays(d, dir);
    else if (state.view === 'monat') d = addMonths(mk(d.getFullYear(), d.getMonth(), 1), dir);
    else if (state.view === 'jahr') d = mk(d.getFullYear() + dir, d.getMonth(), 1);
    else d = addDays(d, 14 * dir);
    if (state.view === 'woche' && !mqDesk.matches && isoDow(d) === 7) d = addDays(d, dir); /* Sonntag überspringen */
    setView(state.view, d, { resetList: true, resetSel: true });
  }
  el['btn-prev'].addEventListener('click', function () { step(-1); });
  el['btn-next'].addEventListener('click', function () { step(1); });
  el['btn-print'].addEventListener('click', function () { window.print(); });

  /* Segmented Control: Pfeiltasten, Pos1/Ende */
  document.querySelector('.segmented').addEventListener('keydown', function (e) {
    var idx = tabs.indexOf(document.activeElement); if (idx < 0) return;
    var next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0; else if (e.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    e.preventDefault();
    tabs[next].focus();
    switchView(tabs[next].getAttribute('data-view'));
  });

  window.addEventListener('hashchange', function () {
    var p = parseHash(); if (!p) return;
    if (p.view === state.view && sameDay(p.date, state.date)) return;
    setView(p.view, p.date, { fromHash: true, resetList: true, resetSel: true });
  });
  /* Breitenwechsel rendert neu - aber nicht im Druck: dort legt Chromium kurz auf Papierbreite um, und die
     Bildschirmansicht (z. B. die Sechs-Spalten-Woche) soll so gedruckt werden, wie sie steht. */
  function printing() { return window.matchMedia('print').matches; }
  mqDesk.addEventListener('change', function () { if (state.view && !printing()) render(false); });
  mqWide.addEventListener('change', function () { if (state.view === 'monat' && !printing()) render(false); });
  mqNarrow.addEventListener('change', function () { if (state.view === 'woche' && !printing()) render(false); });
  /* Druck vom Handy/Tablet: die Ansicht „Tag“ wird für den Ausdruck als ganze Woche gerendert (Brief: Woche als A4 quer)
     und nach dem Druck wieder als Tag. */
  var printMode = false;
  function setPrintMode(on) {
    if (printMode === on) return;
    printMode = on;
    if (state.view === 'woche' && !mqDesk.matches) render(false);
  }
  window.addEventListener('beforeprint', function () { setPrintMode(true); el['print-page'].textContent = '@page { size: A4 ' + (state.view === 'woche' ? 'landscape' : 'portrait') + '; margin: 12mm; }'; });
  window.addEventListener('afterprint', function () { setPrintMode(false); });

  /* Minütlich: Jetzt-Linie nachführen, Tageswechsel erkennen */
  setInterval(function () {
    var t = todayDate();
    if (!sameDay(t, today)) {
      /* Stand die Ansicht auf „heute“, wandert sie mit (Liste beginnt dann beim neuen Heute, Hash folgt); sonst bleibt sie, wo sie ist */
      var followed = sameDay(state.date, today);
      today = t;
      if (!state.view) return;
      if (followed) setView(state.view, t, { resetList: true, silent: true }); else render(false);
      return;
    }
    if (state.view === 'woche' && !document.hidden) {
      var line = document.querySelector('.now-line'), n = new Date(), nowH = n.getHours() + n.getMinutes() / 60;
      if (line) line.style.setProperty('--now', (nowH - 14).toFixed(3)); else if (nowH >= 14 && nowH <= 22) render(false);
    }
  }, 60000);

  /* ---------- iCalendar (.ics) - TZID Europe/Berlin, RRULE für Reihen, EXDATE für geschlossene Tage ---------- */
  function berlinOffsetMinutes(dt) {
    /* Sommerzeit: letzter Sonntag im März 01:00 UTC bis letzter Sonntag im Oktober 01:00 UTC */
    var y = dt.getFullYear();
    function lastSunday(m) { var d = new Date(Date.UTC(y, m + 1, 0)); return new Date(Date.UTC(y, m, d.getUTCDate() - d.getUTCDay(), 1)); }
    var t = Date.UTC(y, dt.getMonth(), dt.getDate(), dt.getHours() - 1, dt.getMinutes()); /* lokale Zeit grob als UTC+1 */
    return (t >= lastSunday(2).getTime() && t < lastSunday(9).getTime()) ? 120 : 60;
  }
  function icsLocal(dt, hhmm) { var p = (hhmm || '00:00').split(':'); return iso(dt).replace(/-/g, '') + 'T' + pad(+p[0]) + pad(+p[1]) + '00'; }
  function icsUtcEndOfDay(dt) {
    var local = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), 23, 59, 59);
    var ms = Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate(), 23, 59, 59) - berlinOffsetMinutes(local) * 60000;
    var u = new Date(ms);
    return u.getUTCFullYear() + pad(u.getUTCMonth() + 1) + pad(u.getUTCDate()) + 'T' + pad(u.getUTCHours()) + pad(u.getUTCMinutes()) + pad(u.getUTCSeconds()) + 'Z';
  }
  function icsStamp() { var u = new Date(); return u.getUTCFullYear() + pad(u.getUTCMonth() + 1) + pad(u.getUTCDate()) + 'T' + pad(u.getUTCHours()) + pad(u.getUTCMinutes()) + pad(u.getUTCSeconds()) + 'Z'; }
  function icsEscape(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function utf8Len(ch) { var c = ch.codePointAt(0); return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; }
  function fold(line) {
    /* RFC 5545: max. 75 Oktette je Zeile, Fortsetzung mit CRLF + Leerzeichen; Mehrbyte-Zeichen nie trennen */
    var out = '', cur = '', bytes = 0, limit = 75;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i]; var cp = line.codePointAt(i); if (cp > 0xffff) { ch = line.slice(i, i + 2); i++; }
      var l = utf8Len(ch);
      if (bytes + l > limit) { out += cur + '\r\n'; cur = ' '; bytes = 1; }
      cur += ch; bytes += l;
    }
    return out + cur;
  }
  function vtimezone() {
    return ['BEGIN:VTIMEZONE', 'TZID:Europe/Berlin', 'X-LIC-LOCATION:Europe/Berlin',
      'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
      'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
      'END:VTIMEZONE'];
  }
  /* Ausnahmen (geschlossen) als EXDATE für eine Reihe ab dtstart bis Ende des Gültigkeitszeitraums */
  function exdates(o) {
    var w = o.angebot.wiederholung, until = parseISO(RANGE.bis), list = [];
    if (w.typ === 'woechentlich') {
      for (var dt = o.date; iso(dt) <= iso(until); dt = addDays(dt, 7)) if (closedInfo(dt)) list.push(icsLocal(dt, o.von));
    } else if (w.typ === 'monatlich') {
      for (var m = mk(o.date.getFullYear(), o.date.getMonth(), 1); iso(m) <= iso(until); m = addMonths(m, 1)) {
        var n = nthWeekday(m.getFullYear(), m.getMonth(), w.wochentag, w.nthWochentag || 1);
        if (n && iso(n) >= iso(o.date) && closedInfo(n)) list.push(icsLocal(n, o.von));
      }
    }
    return list;
  }
  function vevent(o, asSeries) {
    var lines = ['BEGIN:VEVENT'];
    var series = asSeries && (o.rep === 'woechentlich' || o.rep === 'monatlich');
    /* UID stabil je Reihe (ohne Startdatum): wer zweimal importiert, bekommt die Reihe aktualisiert, nicht doppelt; Sondertermin-ids tragen ihr Datum schon */
    var uid = series ? o.id + '-reihe' : (o.sonder ? o.id : o.id + '-' + o.dateISO.replace(/-/g, ''));
    lines.push('UID:' + uid + '@kamin.kappelrodeck');
    lines.push('DTSTAMP:' + icsStamp());
    lines.push('DTSTART;TZID=Europe/Berlin:' + icsLocal(o.date, o.von));
    lines.push('DTEND;TZID=Europe/Berlin:' + icsLocal(o.date, o.bis));
    if (series) {
      var w = o.angebot.wiederholung, until = icsUtcEndOfDay(parseISO(RANGE.bis));
      if (w.typ === 'woechentlich') lines.push('RRULE:FREQ=WEEKLY;BYDAY=' + BYDAY[w.wochentag - 1] + ';UNTIL=' + until);
      else lines.push('RRULE:FREQ=MONTHLY;BYDAY=' + (w.nthWochentag || 1) + BYDAY[w.wochentag - 1] + ';UNTIL=' + until);
      var ex = exdates(o); if (ex.length) lines.push('EXDATE;TZID=Europe/Berlin:' + ex.join(','));
    }
    lines.push('SUMMARY:' + icsEscape(o.titel));
    var desc = o.beschreibung + (o.hinweis ? ' ' + o.hinweis : '') + ' Kostenlos, ohne Anmeldung. KaM·in - Bürgertreff von KAPi Kappelrodeck International.';
    lines.push('DESCRIPTION:' + icsEscape(desc));
    lines.push('LOCATION:' + icsEscape(o.ort + (/Kappelrodeck/.test(o.ort) ? '' : ', 77876 Kappelrodeck')));
    lines.push('CATEGORIES:' + icsEscape('KaM·in'));
    lines.push('STATUS:CONFIRMED');
    lines.push('TRANSP:TRANSPARENT');
    lines.push('END:VEVENT');
    return lines;
  }
  function buildICS(occs, asSeries) {
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KAPi Kappelrodeck International//Programm KaM-in//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEscape('Programm KaM·in'), 'X-WR-TIMEZONE:Europe/Berlin'];
    lines = lines.concat(vtimezone());
    occs.forEach(function (o) { if (o && o.timed && o.date) lines = lines.concat(vevent(o, asSeries)); });
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  /* Alle Reihen (ab dem nächsten Vorkommen) und alle kommenden Sondertermine in einer Datei */
  function buildAllICS() {
    var occs = [];
    DATA.angebote.forEach(function (a) {
      var w = a.wiederholung; if (w.typ !== 'woechentlich' && w.typ !== 'monatlich') return;
      var from = iso(today) > RANGE.von ? today : parseISO(RANGE.von);
      for (var i = 0; i < 400; i++) {
        var dt = addDays(from, i); if (iso(dt) > RANGE.bis) break;
        var hit = eventsOn(dt).filter(function (o) { return o.id === a.id; })[0];
        if (hit) { occs.push(hit); break; }
      }
    });
    DATA.sondertermine.forEach(function (s) { if (s.datum >= iso(today) && s.von && s.bis) occs.push(occSonder(s, parseISO(s.datum))); });
    return buildICS(occs, true);
  }
  function downloadICS(text, name) {
    var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---------- Start ---------- */
  loadData(function (data) {
    if (!data || !data.angebote) { html.classList.add('js-failed'); return; }
    DATA = data;
    DATA.sondertermine = DATA.sondertermine || []; DATA.ausnahmen = DATA.ausnahmen || [];
    RANGE = DATA.zeitraum || { von: '0000-01-01', bis: '9999-12-31' };
    renderLegend();
    el.calendar.hidden = false;
    el['static-week'].hidden = true;
    var p = parseHash();
    setView(p ? p.view : (mqDesk.matches ? 'woche' : 'liste'), p ? p.date : today, { fromHash: true, silent: true });
    if (!p) writeHash();
  });

  /* Für Tests und Fehlersuche: reine Funktionen und Zustand */
  window.KAPI_KAL = {
    isoWeek: isoWeek, isoDow: isoDow, startOfWeek: startOfWeek, nthWeekday: nthWeekday, addDays: addDays, parseISO: parseISO, iso: iso,
    eventsOn: function (s) { return eventsOn(parseISO(s)); }, ics: function (key) { return buildICS([findOcc(key)], true); }, icsAll: buildAllICS,
    state: state, get today() { return today; }, setToday: function (s) { today = parseISO(s); render(false); }
  };
})();
