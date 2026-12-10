/* KaM·in · Team-Seite: Steckbrief-Karten, Detailansicht, Bearbeiten mit Foto-Upload.
   Daten: <script id="team-data"> in team.html.
   Bearbeiten: team.html#bearbeiten - Änderungen bleiben dann in diesem Browser (localStorage).
   In der claude.ai-Vorschau (mit db/assets) werden sie für alle Betrachter gespeichert. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const grid = $('tm-grid');
  if (!grid) return;

  const FARBEN = ['salbei', 'petrol', 'safran', 'terracotta', 'beere'];
  const FRAGEN = [
    ['amTisch', 'Am Tisch findest du mich …'],
    ['mitbringen', 'Das bringe ich mit'],
    ['lieblingsort', 'Mein Lieblingsort in Kappelrodeck'],
    ['warum', 'Warum KaM·in?'],
  ];
  const KEY = 'kamin-team-v1';

  /* ---------- Daten ---------- */
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const safeFoto = (v) => {
    if (typeof v !== 'string') return '';
    if (/^data:image\/(jpeg|png|webp);base64,/.test(v)) return v;
    if (/^fotos\/[\w.-]+$/.test(v)) return v;
    if (/^https:\/\//.test(v)) return v;
    return '';
  };
  const clean = (m, i) => {
    m = m && typeof m === 'object' ? m : {};
    const out = {
      id: str(m.id, 40).replace(/[^\w-]/g, '') || 'p' + i,
      name: str(m.name, 40),
      rolle: str(m.rolle, 40),
      farbe: FARBEN.includes(m.farbe) ? m.farbe : FARBEN[i % FARBEN.length],
      foto: safeFoto(m.foto),
      fotoId: /^[0-9a-f]{32}$/.test(m.fotoId || '') ? m.fotoId : '',
      satz: str(m.satz, 60),
      sprachen: (Array.isArray(m.sprachen) ? m.sprachen : []).map((s) => str(s, 24)).filter(Boolean).slice(0, 6),
      order: Number.isFinite(m.order) ? m.order : i,
    };
    FRAGEN.forEach(([k]) => { out[k] = str(m[k], 160); });
    return out;
  };
  const fotoSrc = (m) => (m.fotoId ? '/_blob/' + m.fotoId : m.foto);

  let base = [];
  try { base = JSON.parse($('team-data').textContent); } catch (e) { base = []; }
  base = Array.isArray(base) ? base.map(clean) : [];

  let team = base.slice();
  let editing = false;

  /* ---------- Speicher: lokal (Browser) ---------- */
  const local = {
    kind: 'local',
    editable: true,
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        const arr = raw && JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) team = arr.map(clean);
      } catch (e) { /* kein Speicher: Standarddaten */ }
    },
    persist() {
      try { localStorage.setItem(KEY, JSON.stringify(team)); }
      catch (e) { throw new Error('Der Browser-Speicher ist voll oder gesperrt. Versuch ein kleineres Foto.'); }
    },
    async save(m) {
      const i = team.findIndex((x) => x.id === m.id);
      if (i >= 0) team[i] = m; else team.push(m);
      this.persist();
      render();
    },
    async remove(id) {
      team = team.filter((x) => x.id !== id);
      this.persist();
      render();
    },
    async photo(blob) {
      const foto = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = () => rej(new Error('Foto konnte nicht gelesen werden.'));
        r.readAsDataURL(blob);
      });
      return { foto, fotoId: '' };
    },
  };
  let store = local;

  /* ---------- Speicher: claude.ai-Vorschau (db + assets), falls vorhanden ---------- */
  const tryCloud = async () => {
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return;
    let db, assets, user;
    try { [db, assets, user] = await Promise.all([c.use('db'), c.use('assets'), c.use('user')]); }
    catch (e) { return; }
    if (!db) return;
    let canEdit = false;
    try { canEdit = !!assets && ((user && (await user.canEdit())) ?? false); } catch (e) { canEdit = false; }
    const col = db.collection('team');
    let seeded = null; // null = noch keine verlässliche Antwort
    const cloud = {
      kind: 'cloud',
      editable: canEdit,
      async seedIfEmpty() {
        if (seeded !== false) return;
        await Promise.all(team.map((m, i) => col.doc(m.id).set({ ...m, order: i })));
        seeded = true;
      },
      async save(m) {
        if (seeded === null) throw new Error('Die Daten laden noch - versuch es gleich noch einmal.');
        await this.seedIfEmpty();
        if (!team.some((x) => x.id === m.id)) m.order = team.reduce((a, x) => Math.max(a, x.order), -1) + 1;
        await col.doc(m.id).set({ ...m });
      },
      async remove(id) {
        if (seeded === null) throw new Error('Die Daten laden noch - versuch es gleich noch einmal.');
        await this.seedIfEmpty();
        await col.doc(id).delete();
      },
      async photo(blob) {
        const r = await assets.upload(blob, { type: 'image/jpeg' });
        return { foto: '', fotoId: r.id };
      },
    };
    store = cloud;
    col.onSnapshot((snap) => {
      if (snap.docs.length) {
        seeded = true;
        team = snap.docs.map((d, i) => clean({ ...d.data(), id: d.id }, i)).sort((a, b) => a.order - b.order);
      } else if (!snap.metadata || !snap.metadata.fromCache) {
        seeded = false;
        team = base.slice();
      }
      render();
    }, () => { /* Fehler: Seite zeigt weiter die Standarddaten */ });
    updateEditUi();
  };

  /* ---------- Darstellung ---------- */
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const colorVars = (node, farbe) => {
    node.style.setProperty('--c', `var(--${farbe})`);
    node.style.setProperty('--c-deep', `var(--${farbe}-deep)`);
    node.style.setProperty('--c-soft', `var(--${farbe}-soft)`);
  };
  const photoBox = (m, cls) => {
    const box = el('div', cls);
    const src = fotoSrc(m);
    if (src) {
      const img = el('img');
      img.src = src; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      img.width = 600; img.height = 750;
      img.addEventListener('error', () => { img.remove(); box.classList.add('is-empty'); }, { once: true });
      box.append(img);
    } else {
      box.classList.add('is-empty');
    }
    return box;
  };
  const langList = (m, id) => {
    const ul = el('ul', 'tm-lang');
    if (id) ul.id = id;
    ul.setAttribute('aria-label', 'Sprachen');
    m.sprachen.forEach((s) => ul.append(el('li', null, s)));
    return ul;
  };

  const card = (m) => {
    const li = el('li', 'tm');
    colorVars(li, m.farbe);
    li.dataset.id = m.id;
    const ph = photoBox(m, 'tm-photo');
    if (m.satz) ph.append(el('span', 'tm-quote', '„' + m.satz + '“'));
    li.append(ph);
    if (m.rolle) li.append(el('p', 'tm-role', m.rolle));
    const h = el('h2', 'tm-name');
    const b = el('button', 'tm-open', m.name || 'Ohne Namen');
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog');
    b.addEventListener('click', () => openDetail(m.id));
    h.append(b);
    li.append(h);
    if (m.sprachen.length) li.append(langList(m));
    li.append(el('p', 'tm-more', 'Steckbrief lesen'));
    if (editing) {
      const tools = el('div', 'tm-tools');
      const up = el('label', 'tm-tool', 'Foto');
      const inp = el('input');
      inp.type = 'file'; inp.accept = 'image/*';
      inp.setAttribute('aria-label', 'Foto für ' + (m.name || 'diese Person') + ' hochladen');
      inp.addEventListener('change', () => inp.files[0] && quickPhoto(m.id, inp.files[0], li));
      up.prepend(inp);
      const ed = el('button', 'tm-tool', 'Bearbeiten');
      ed.type = 'button';
      ed.addEventListener('click', () => openForm(m.id));
      tools.append(up, ed);
      li.append(tools);
      li.addEventListener('dragover', (e) => { e.preventDefault(); li.classList.add('is-drop'); });
      li.addEventListener('dragleave', () => li.classList.remove('is-drop'));
      li.addEventListener('drop', (e) => {
        e.preventDefault(); li.classList.remove('is-drop');
        const f = e.dataTransfer && e.dataTransfer.files[0];
        if (f) quickPhoto(m.id, f, li);
      });
    }
    return li;
  };

  const youCard = () => {
    const li = el('li', 'tm tm-you');
    colorVars(li, 'beere');
    const ph = el('div', 'tm-photo');
    ph.append(el('span', 'tm-you-mark', 'Du?'));
    li.append(ph, el('p', 'tm-role', 'Bald dabei'));
    const h = el('h2', 'tm-name');
    const a = el('a', 'tm-open', 'Und du?');
    a.href = 'index.html#kontakt';
    h.append(a);
    li.append(h, el('p', 'tm-you-text', 'Eine Stunde Zeit reicht schon. Sag uns, was du gern machst - der Rest ergibt sich am Tisch.'), el('p', 'tm-more', 'So machst du mit'));
    return li;
  };

  function render() {
    grid.textContent = '';
    grid.classList.toggle('is-editing', editing);
    team.forEach((m) => grid.append(card(m)));
    grid.append(youCard());
  }

  /* ---------- Detail-Dialog ---------- */
  const dlg = $('tm-dlg');
  function openDetail(id) {
    const m = team.find((x) => x.id === id);
    if (!m || !dlg) return;
    colorVars(dlg, m.farbe);
    const ph = $('tm-dlg-photo');
    ph.replaceWith(Object.assign(photoBox(m, 'tm-dlg-photo'), { id: 'tm-dlg-photo' }));
    $('tm-dlg-role').textContent = m.rolle;
    $('tm-dlg-name').textContent = m.name || 'Ohne Namen';
    $('tm-dlg-quote').textContent = m.satz ? '„' + m.satz + '“' : '';
    $('tm-dlg-quote').hidden = !m.satz;
    $('tm-dlg-lang').replaceWith(langList(m, 'tm-dlg-lang'));
    $('tm-dlg-lang').hidden = !m.sprachen.length;
    const qa = $('tm-dlg-qa');
    qa.textContent = '';
    FRAGEN.forEach(([k, label]) => {
      if (!m[k]) return;
      const d = el('div');
      d.append(el('dt', null, label), el('dd', null, m[k]));
      qa.append(d);
    });
    showDialog(dlg);
  }

  /* ---------- Dialog-Helfer ---------- */
  let lastFocus = null;
  function showDialog(d) {
    lastFocus = document.activeElement;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    document.documentElement.classList.add('tm-lock');
  }
  function closeDialog(d) {
    if (d.open) { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); }
  }
  document.querySelectorAll('.tm-dlg').forEach((d) => {
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.closest('[data-close]')) closeDialog(d);
    });
    d.addEventListener('close', () => {
      document.documentElement.classList.remove('tm-lock');
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    });
  });

  /* ---------- Foto vorbereiten: Hochformat 4:5, max. 600 × 750 ---------- */
  async function prepPhoto(file) {
    if (!file || !/^image\//.test(file.type)) throw new Error('Bitte ein Bild wählen (JPG, PNG oder WebP).');
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => rej(new Error('Dieses Bild kann der Browser nicht öffnen. Versuch JPG oder PNG.'));
        i.src = url;
      });
      const W = 600, H = 750;
      const r = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const sw = W / r, sh = H / r;
      const sx = (img.naturalWidth - sw) / 2;
      const sy = (img.naturalHeight - sh) * 0.3; // Gesichter sitzen meist oben
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      g.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.82));
      if (!blob) throw new Error('Foto konnte nicht verarbeitet werden.');
      return blob;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const flash = (li, text, bad) => {
    let t = li.querySelector('.tm-flash');
    if (!t) { t = el('p', 'tm-flash'); t.setAttribute('role', 'status'); li.append(t); }
    t.textContent = text;
    t.classList.toggle('is-bad', !!bad);
  };

  async function quickPhoto(id, file, li) {
    const m = team.find((x) => x.id === id);
    if (!m) return;
    li.classList.add('is-busy');
    flash(li, 'Foto wird hochgeladen …');
    try {
      const blob = await prepPhoto(file);
      const p = await store.photo(blob);
      await store.save({ ...m, ...p });
    } catch (e) {
      li.classList.remove('is-busy');
      flash(li, errText(e), true);
    }
  }

  const errText = (e) => {
    const code = e && e.code;
    if (code === 'not_granted' || code === 'permission_denied') return 'Dafür fehlt dir die Berechtigung.';
    if (code === 'too_large') return 'Das Foto ist zu groß.';
    return (e && e.message) || 'Das hat nicht geklappt.';
  };

  /* ---------- Bearbeiten-Formular ---------- */
  const fdlg = $('tm-form-dlg');
  const form = $('tm-form');
  const prev = $('tm-drop-prev');
  const err = $('tm-err');
  let current = null;     // Kopie der Person
  let pending = null;     // {blob, url} neues Foto
  let dropFoto = false;   // Foto entfernen

  const setPreview = () => {
    prev.textContent = '';
    colorVars(prev, form.elements.farbe.value || current.farbe);
    let src = '';
    if (pending) src = pending.url;
    else if (!dropFoto) src = fotoSrc(current);
    prev.classList.toggle('is-empty', !src);
    if (src) { const i = el('img'); i.src = src; i.alt = ''; prev.append(i); }
    $('tm-photo-rm').hidden = !src;
  };
  const clearPending = () => { if (pending) URL.revokeObjectURL(pending.url); pending = null; };

  function openForm(id) {
    const m = team.find((x) => x.id === id);
    current = m ? { ...m, sprachen: m.sprachen.slice() } : clean({ id: 'p' + Date.now().toString(36), farbe: FARBEN[team.length % FARBEN.length] }, team.length);
    clearPending(); dropFoto = false;
    $('tm-form-title').textContent = m ? 'Steckbrief bearbeiten' : 'Neue Person';
    const f = form.elements;
    f.name.value = m ? current.name : '';
    f.rolle.value = current.rolle;
    f.farbe.value = current.farbe;
    f.satz.value = current.satz;
    f.sprachen.value = current.sprachen.join(', ');
    FRAGEN.forEach(([k]) => { f[k].value = current[k]; });
    err.hidden = true;
    $('tm-del').hidden = !m;
    $('tm-del').querySelector('.tm-del-confirm').hidden = true;
    $('tm-del-ask').hidden = false;
    $('tm-save').disabled = false;
    $('tm-file').value = '';
    setPreview();
    showDialog(fdlg);
    f.name.focus();
  }

  async function takeFile(file) {
    err.hidden = true;
    try {
      const blob = await prepPhoto(file);
      clearPending();
      pending = { blob, url: URL.createObjectURL(blob) };
      dropFoto = false;
      setPreview();
    } catch (e) { err.textContent = errText(e); err.hidden = false; }
  }

  if (form) {
    $('tm-file').addEventListener('change', (e) => e.target.files[0] && takeFile(e.target.files[0]));
    const drop = $('tm-drop');
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('is-drop'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('is-drop'));
    drop.addEventListener('drop', (e) => {
      e.preventDefault(); drop.classList.remove('is-drop');
      const f = e.dataTransfer && e.dataTransfer.files[0];
      if (f) takeFile(f);
    });
    $('tm-photo-rm').addEventListener('click', () => { clearPending(); dropFoto = true; setPreview(); });
    form.addEventListener('change', (e) => { if (e.target.name === 'farbe') setPreview(); });

    $('tm-del-ask').addEventListener('click', () => {
      $('tm-del-ask').hidden = true;
      $('tm-del').querySelector('.tm-del-confirm').hidden = false;
    });
    $('tm-del-no').addEventListener('click', () => {
      $('tm-del-ask').hidden = false;
      $('tm-del').querySelector('.tm-del-confirm').hidden = true;
    });
    $('tm-del-yes').addEventListener('click', async () => {
      try { await store.remove(current.id); clearPending(); closeDialog(fdlg); }
      catch (e) { err.textContent = errText(e); err.hidden = false; }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = form.elements;
      if (!f.name.value.trim()) { err.textContent = 'Bitte einen Namen eintragen.'; err.hidden = false; f.name.focus(); return; }
      const save = $('tm-save');
      save.disabled = true; save.textContent = 'Speichert …';
      try {
        const m = {
          ...current,
          name: f.name.value, rolle: f.rolle.value, farbe: f.farbe.value || current.farbe,
          satz: f.satz.value.replace(/^[„"“]+|[“"”]+$/g, ''),
          sprachen: f.sprachen.value.split(',').map((s) => s.trim()).filter(Boolean),
        };
        FRAGEN.forEach(([k]) => { m[k] = f[k].value; });
        if (dropFoto) { m.foto = ''; m.fotoId = ''; }
        if (pending) Object.assign(m, await store.photo(pending.blob));
        await store.save(clean(m, team.length));
        clearPending();
        closeDialog(fdlg);
      } catch (x) {
        err.textContent = errText(x); err.hidden = false;
      } finally {
        save.disabled = false; save.textContent = 'Speichern';
      }
    });
  }

  /* ---------- Bearbeiten-Modus ---------- */
  const bar = $('tm-bar');
  function updateEditUi() {
    const canLocal = store.kind === 'local' && location.hash === '#bearbeiten';
    const canCloud = store.kind === 'cloud' && store.editable;
    $('tm-edit').hidden = !(canCloud && !editing);
    if (canLocal && !editing) setEditing(true);
    if (!canLocal && !canCloud && editing) setEditing(false);
  }
  function setEditing(on) {
    editing = on;
    bar.hidden = !on;
    $('tm-store').textContent = store.kind === 'cloud'
      ? 'Änderungen sieht jeder, der diese Vorschau öffnet.'
      : 'Änderungen bleiben nur in diesem Browser. Mit „Daten kopieren“ kannst du sie weitergeben.';
    $('tm-copy').hidden = store.kind === 'cloud';
    $('tm-edit').hidden = on || !(store.kind === 'cloud' && store.editable);
    render();
  }
  $('tm-edit').addEventListener('click', () => setEditing(true));
  $('tm-done').addEventListener('click', () => {
    if (location.hash === '#bearbeiten') {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* egal */ }
    }
    setEditing(false);
    $('tm-edit').hidden = !(store.kind === 'cloud' && store.editable);
  });
  $('tm-add').addEventListener('click', () => openForm(null));
  $('tm-copy').addEventListener('click', async () => {
    const data = team.map(({ order, fotoId, ...m }) => ({ ...m, foto: m.foto.startsWith('data:') ? 'fotos/' + m.id + '.jpg' : m.foto }));
    const text = JSON.stringify(data, null, 2);
    const btn = $('tm-copy');
    try { await navigator.clipboard.writeText(text); btn.textContent = 'Kopiert ✓'; }
    catch (e) { btn.textContent = 'Kopieren ging nicht'; }
    setTimeout(() => { btn.textContent = 'Daten kopieren'; }, 2200);
  });
  window.addEventListener('hashchange', updateEditUi);

  /* ---------- Start ---------- */
  local.load();
  render();
  updateEditUi();
  tryCloud();
})();
