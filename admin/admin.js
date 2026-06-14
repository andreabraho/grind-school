/* Grind School — admin editor */
let S = null;                 // { site, levels[], tricks[] }
let sel = { type: null, id: null };   // 'site' | 'level' | 'trick'
let curLang = 'en';

const $ = sel => document.querySelector(sel);
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.style.borderColor = bad ? '#C0392B' : '#FF4A00'; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 2600); }

async function api(method, url, body) {
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.statusText);
  return r.json();
}
const load = () => api('GET', '/api/admin/full').then(d => { S = d; if (!S.site.languages.includes(curLang)) curLang = S.site.languages[0]; });

function levelTricks(levelId) { return S.tricks.filter(t => String(t.levelId) === String(levelId)).sort((a, b) => a.order - b.order); }
function sortedLevels() { return [...S.levels].sort((a, b) => a.order - b.order); }
function li18n(obj, L) { return (obj.i18n ||= {})[L] ||= {}; }

/* ---------------- sidebar ---------------- */
function renderSidebar() {
  const sb = $('#sidebar');
  let h = `<button class="side-item ${sel.type === 'site' ? 'active' : ''}" data-sel="site">⚙ Site settings & texts</button>`;
  sortedLevels().forEach((l, i) => {
    h += `<div class="side-level">
      <button class="side-item ${sel.type === 'level' && sel.id === l._id ? 'active' : ''}" data-sel="level" data-id="${l._id}">
        <span>L${i}</span><span class="grow">${esc((l.i18n.en && l.i18n.en.t) || 'Untitled level')}</span>
      </button>`;
    levelTricks(l._id).forEach(t => {
      h += `<button class="side-item side-trick ${sel.type === 'trick' && sel.id === t._id ? 'active' : ''}" data-sel="trick" data-id="${t._id}">
        <span class="grow">${esc((t.i18n.en && t.i18n.en.n) || t.key || 'untitled')}</span><span class="mini">${esc(t.fam)} · ${t.diff}</span>
      </button>`;
    });
    h += `<button class="side-item side-trick" data-addtrick="${l._id}" style="border-style:dashed;background:transparent">+ add trick</button></div>`;
  });
  sb.innerHTML = h;
}

/* ---------------- language tabs ---------------- */
function langTabs() {
  return `<div class="lang-tabs">${S.site.languages.map(L =>
    `<button type="button" data-tab="${esc(L)}" class="${L === curLang ? 'active' : ''}">${esc(L.toUpperCase())}</button>`).join('')}</div>`;
}

/* ---------------- editors ---------------- */
const SITE_FIELDS = [
  ['hero1', 'Hero line 1'], ['hero2', 'Hero line 2 (outlined)'], ['hero3', 'Hero line 3'], ['hero4', 'Hero line 4 (orange)'],
  ['heroSub', 'Hero subtitle'], ['metaTricks', 'Meta badge: tricks'], ['metaLevels', 'Meta badge: levels'], ['metaVideos', 'Meta badge: videos'],
  ['howTitle', 'How-to title'], ['howP1', 'How-to paragraph 1 (HTML)'], ['howP2', 'How-to paragraph 2 (HTML)'], ['legendDiff', 'Legend: difficulty'],
  ['famBasic', 'Family: basics'], ['famSoul', 'Family: soul'], ['famGroove', 'Family: groove'], ['famAir', 'Family: air'], ['famStreet', 'Family: street'],
  ['levelWord', 'Word: LEVEL'], ['tricksWord', 'Word: tricks'], ['showVideo', 'Label: video tutorial'], ['watchYT', 'Label: watch on YouTube'], ['moreYT', 'Label: more tutorials'],
  ['posLabel', 'Label: position reference'], ['posCredit', 'Label: renders credit'], ['posNote', 'Label: license note'],
  ['prereqLabel', 'Label: prerequisites'], ['mistakesLabel', 'Label: common mistakes'], ['learned', 'Button: learned'], ['unlearn', 'Button: unlearn'],
  ['progress', 'Progress template ({done}/{total})'],
  ['footTitle', 'Footer title'], ['footP1', 'Footer paragraph 1'], ['footP2', 'Footer paragraph 2'], ['footSafety', 'Footer safety note']
];
function renderSiteEditor() {
  const u = S.site.i18n[curLang] || {};
  const long = new Set(['heroSub', 'howP1', 'howP2', 'footP1', 'footSafety']);
  $('#editor').innerHTML = `
  <div class="panel">
    <h2>Site settings</h2>
    <label>Languages (comma separated codes — first one is the fallback)</label>
    <input type="text" id="site-langs" value="${esc(S.site.languages.join(', '))}">
    <div class="hint">Add e.g. <b>es</b> here, save, and Spanish tabs appear everywhere (fields start empty).</div>
    ${langTabs()}
    ${SITE_FIELDS.map(([k, lbl]) => `
      <label>${esc(lbl)} <span class="muted">· ${esc(k)}</span></label>
      ${long.has(k) ? `<textarea data-sf="${k}">${esc(u[k] || '')}</textarea>` : `<input type="text" data-sf="${k}" value="${esc(u[k] || '')}">`}
    `).join('')}
    <div class="btnbar"><button class="btn btn-primary" id="save-site">💾 Save site</button></div>
  </div>`;
}

function renderLevelEditor(l) {
  const i = sortedLevels().findIndex(x => x._id === l._id);
  const v = li18n(l, curLang);
  $('#editor').innerHTML = `
  <div class="panel">
    <h2>Level L${i}</h2>
    <label>Order</label><input type="number" id="lvl-order" value="${l.order}">
    ${langTabs()}
    <label>Title</label><input type="text" data-lf="t" value="${esc(v.t || '')}">
    <label>Eyebrow (small line above the title)</label><input type="text" data-lf="e" value="${esc(v.e || '')}">
    <label>Description</label><textarea data-lf="d">${esc(v.d || '')}</textarea>
    <div class="btnbar">
      <button class="btn btn-primary" id="save-level">💾 Save level</button>
      <button class="btn" id="lvl-up">↑ Move up</button>
      <button class="btn" id="lvl-down">↓ Move down</button>
      <button class="btn btn-danger" id="del-level">🗑 Delete level + its tricks</button>
    </div>
  </div>`;
}

function blockEditorHtml(b, i) {
  const first = S.site.languages[0];
  let body = '';
  if (b.type === 'html') {
    const val = (b.i18n || {})[curLang] || '';
    body = `<label>HTML content (${esc(curLang.toUpperCase())})</label><textarea class="tall" data-bf="html" data-bi="${i}">${esc(val)}</textarea>`;
  } else if (b.type === 'youtube') {
    body = `<div class="row">
      <div><label>YouTube ID or URL</label><input type="text" data-bf="id" data-bi="${i}" value="${esc(b.id || '')}"></div>
      <div><label>Label / caption</label><input type="text" data-bf="label" data-bi="${i}" value="${esc(b.label || '')}"></div></div>`;
  } else if (b.type === 'image') {
    const cap = (b.caption || {})[curLang] || '';
    body = `<label>Image URL</label><input type="text" data-bf="url" data-bi="${i}" value="${esc(b.url || '')}">
      <label>Caption (${esc(curLang.toUpperCase())})</label><input type="text" data-bf="caption" data-bi="${i}" value="${esc(cap)}">`;
  }
  return `<div class="block-item">
    <div class="bhead"><span>▦ ${esc(b.type)}</span><span class="grow"></span>
      <button class="btn btn-sm" data-bmove="-1" data-bi="${i}">↑</button>
      <button class="btn btn-sm" data-bmove="1" data-bi="${i}">↓</button>
      <button class="btn btn-sm btn-danger" data-bdel="${i}">✗</button></div>
    ${body}</div>`;
}

function renderTrickEditor(t) {
  const v = li18n(t, curLang);
  const lvls = sortedLevels();
  $('#editor').innerHTML = `
  <div class="panel">
    <h2>${esc((t.i18n.en && t.i18n.en.n) || t.key || 'Trick')}</h2>
    <div class="row3">
      <div><label>Key (unique, no spaces)</label><input type="text" id="tk-key" value="${esc(t.key || '')}"></div>
      <div><label>Family</label><select id="tk-fam">${['basic', 'soul', 'groove', 'air', 'street'].map(f => `<option ${t.fam === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
      <div><label>Difficulty (1–5)</label><input type="number" id="tk-diff" min="1" max="5" value="${t.diff}"></div>
    </div>
    <div class="row3">
      <div><label>Level</label><select id="tk-level">${lvls.map((l, i) => `<option value="${l._id}" ${String(t.levelId) === String(l._id) ? 'selected' : ''}>L${i} — ${esc((l.i18n.en && l.i18n.en.t) || '')}</option>`).join('')}</select></div>
      <div><label>Order inside level</label><input type="number" id="tk-order" value="${t.order}"></div>
      <div><label>Built-in diagram</label><select id="tk-svg">${['', 'stance', 'dropin'].map(s => `<option value="${s}" ${String(t.svg || '') === s ? 'selected' : ''}>${s || '(none)'}</option>`).join('')}</select></div>
    </div>
    <div class="row">
      <div><label>Main video — YouTube ID or URL</label><input type="text" id="tk-vid" value="${esc((t.video && t.video.id) || '')}"></div>
      <div><label>Main video — label</label><input type="text" id="tk-vlabel" value="${esc((t.video && t.video.label) || '')}"></div>
    </div>
    <label>YouTube search query ("More tutorials" button — empty hides it)</label>
    <input type="text" id="tk-search" value="${esc(t.search || '')}">

    <label>Position render (Book of Grinds) — folder | file | page <span class="muted">leave empty for none</span></label>
    <div class="row3">
      <input type="text" id="tk-imgf" placeholder="01 Soul Grinds" value="${esc((t.img && t.img.f) || '')}">
      <input type="text" id="tk-imgn" placeholder="01.0_Makio" value="${esc((t.img && t.img.n) || '')}">
      <input type="text" id="tk-imgp" placeholder="01.0_Makio.html" value="${esc((t.img && t.img.p) || '')}">
    </div>

    <hr>
    <label>Extra links (label + URL)</label>
    <div id="links-list">${(t.links || []).map((l, i) => `
      <div class="link-item">
        <input type="text" data-lkf="label" data-li="${i}" placeholder="Label" value="${esc(l.label || '')}">
        <input type="text" data-lkf="u" data-li="${i}" placeholder="https://…" value="${esc(l.u || '')}">
        <button class="btn btn-sm btn-danger" data-ldel="${i}">✗</button>
      </div>`).join('')}</div>
    <div class="btnbar"><button class="btn btn-sm" id="add-link">+ Add link</button></div>

    <hr>
    ${langTabs()}
    <label>Name (${esc(curLang.toUpperCase())})</label><input type="text" data-tf="n" value="${esc(v.n || '')}">
    <label>Description — HTML allowed</label><textarea data-tf="d">${esc(v.d || '')}</textarea>
    <label>Steps — one per line, HTML allowed</label><textarea class="tall" data-tf="s">${esc((v.s || []).join('\n'))}</textarea>
    <label>Common mistakes — one per line, HTML allowed</label><textarea class="tall" data-tf="m">${esc((v.m || []).join('\n'))}</textarea>
    <label>Prerequisites</label><input type="text" data-tf="p" value="${esc(v.p || '')}">

    <hr>
    <label>Content blocks (rendered after the video, in order)</label>
    <div id="blocks-list">${(t.blocks || []).map(blockEditorHtml).join('') || '<div class="hint">No extra blocks yet.</div>'}</div>
    <div class="btnbar">
      <button class="btn btn-sm" data-baddtype="html">+ HTML block</button>
      <button class="btn btn-sm" data-baddtype="youtube">+ YouTube block</button>
      <button class="btn btn-sm" data-baddtype="image">+ Image (URL) block</button>
    </div>

    <div class="btnbar">
      <button class="btn btn-primary" id="save-trick">💾 Save trick</button>
      <button class="btn" id="tk-up">↑ Move up</button>
      <button class="btn" id="tk-down">↓ Move down</button>
      <button class="btn btn-danger" id="del-trick">🗑 Delete trick</button>
    </div>
  </div>`;
}

function renderEditor() {
  if (sel.type === 'site') return renderSiteEditor();
  if (sel.type === 'level') { const l = S.levels.find(x => x._id === sel.id); return l ? renderLevelEditor(l) : null; }
  if (sel.type === 'trick') { const t = S.tricks.find(x => x._id === sel.id); return t ? renderTrickEditor(t) : null; }
  $('#editor').innerHTML = '<div class="empty">Select an item on the left to edit it.</div>';
}
function renderAll() { renderSidebar(); renderEditor(); }

/* ------- collect form values into the in-memory objects (per current lang) ------- */
function collectSite() {
  document.querySelectorAll('[data-sf]').forEach(el => { (S.site.i18n[curLang] ||= {})[el.dataset.sf] = el.value; });
}
function collectLevel(l) {
  l.order = Number($('#lvl-order').value) || 0;
  const v = li18n(l, curLang);
  document.querySelectorAll('[data-lf]').forEach(el => v[el.dataset.lf] = el.value);
}
function collectTrick(t) {
  t.key = $('#tk-key').value.trim(); t.fam = $('#tk-fam').value; t.diff = Number($('#tk-diff').value) || 1;
  t.levelId = $('#tk-level').value; t.order = Number($('#tk-order').value) || 0;
  t.svg = $('#tk-svg').value || null;
  const vid = $('#tk-vid').value.trim();
  t.video = vid ? { id: vid, label: $('#tk-vlabel').value } : null;
  t.search = $('#tk-search').value;
  const f = $('#tk-imgf').value.trim(), n = $('#tk-imgn').value.trim(), p = $('#tk-imgp').value.trim();
  const keepV = t.img && t.img.v;
  t.img = (f && n) ? { f, n, p, ...(keepV ? { v: keepV } : {}) } : null;
  document.querySelectorAll('[data-lkf]').forEach(el => { (t.links[+el.dataset.li] ||= {})[el.dataset.lkf] = el.value; });
  const v = li18n(t, curLang);
  document.querySelectorAll('[data-tf]').forEach(el => {
    const k = el.dataset.tf;
    if (k === 's' || k === 'm') v[k] = el.value.split('\n').map(x => x.trim()).filter(Boolean);
    else v[k] = el.value;
  });
  document.querySelectorAll('[data-bf]').forEach(el => {
    const b = t.blocks[+el.dataset.bi]; if (!b) return;
    const k = el.dataset.bf;
    if (k === 'html') (b.i18n ||= {})[curLang] = el.value;
    else if (k === 'caption') (b.caption ||= {})[curLang] = el.value;
    else b[k] = el.value;
  });
}
function collectCurrent() {
  if (sel.type === 'site') collectSite();
  if (sel.type === 'level') { const l = S.levels.find(x => x._id === sel.id); if (l) collectLevel(l); }
  if (sel.type === 'trick') { const t = S.tricks.find(x => x._id === sel.id); if (t) collectTrick(t); }
}

/* ---------------- saving ---------------- */
async function saveSite() {
  collectSite();
  const langs = $('#site-langs').value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!langs.length) return toast('At least one language is required', true);
  S.site.languages = langs;
  for (const L of langs) S.site.i18n[L] ||= {};
  try { S.site = await api('PUT', '/api/admin/site', S.site); toast('Site saved'); renderAll(); }
  catch (e) { toast('Save failed: ' + e.message, true); }
}
async function saveLevel(l) {
  collectLevel(l);
  try { await api('PUT', '/api/admin/levels/' + l._id, l); toast('Level saved'); renderAll(); }
  catch (e) { toast('Save failed: ' + e.message, true); }
}
async function saveTrick(t) {
  collectTrick(t);
  if (!t.key) return toast('Key is required', true);
  try { Object.assign(t, await api('PUT', '/api/admin/tricks/' + t._id, t)); toast('Trick saved'); renderAll(); }
  catch (e) { toast('Save failed: ' + e.message, true); }
}
async function swapOrder(list, item, dir, save) {
  const sorted = [...list].sort((a, b) => a.order - b.order);
  const i = sorted.indexOf(item), j = i + dir;
  if (j < 0 || j >= sorted.length) return;
  sorted.forEach((x, k) => x.order = k);            // normalize
  [sorted[i].order, sorted[j].order] = [sorted[j].order, sorted[i].order];
  await save(sorted[i]); await save(sorted[j]);
  renderAll();
}

/* ---------------- import trick (JSON) ---------------- */
function openImportModal() {
  $('#import-level').innerHTML = sortedLevels().map((l, i) =>
    `<option value="${l._id}">L${i} — ${esc((l.i18n.en && l.i18n.en.t) || 'Untitled')}</option>`).join('');
  $('#import-json').value = '';
  $('#import-modal').style.display = 'flex';
}
function closeImportModal() { $('#import-modal').style.display = 'none'; }

// Resolve target level: explicit levelId → levelOrder mapping → fallback selector
function resolveLevelId(obj, fallbackId) {
  if (obj.levelId && S.levels.some(l => String(l._id) === String(obj.levelId))) return String(obj.levelId);
  if (obj.levelOrder != null) {
    const l = S.levels.find(x => Number(x.order) === Number(obj.levelOrder));
    if (l) return String(l._id);
  }
  return fallbackId;
}

async function doImport() {
  const raw = $('#import-json').value.trim();
  if (!raw) return toast('Incolla prima un JSON del trick', true);
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch (err) { return toast('JSON non valido: ' + err.message, true); }
  const items = Array.isArray(parsed) ? parsed : [parsed];
  const fallbackId = $('#import-level').value;
  let lastId = null, ok = 0;
  for (const obj of items) {
    if (!obj || typeof obj !== 'object') { toast('Voce ignorata: non è un oggetto', true); continue; }
    const levelId = resolveLevelId(obj, fallbackId);
    if (!levelId) { toast('Nessun livello di destinazione per "' + (obj.key || '?') + '"', true); continue; }
    const body = {
      levelId,
      order: obj.order != null ? Number(obj.order) : levelTricks(levelId).length,
      key: obj.key || 'trick-' + Date.now(),
      fam: obj.fam || 'basic',
      diff: obj.diff || 1,
      video: obj.video || null,
      links: Array.isArray(obj.links) ? obj.links : [],
      search: obj.search || '',
      img: obj.img || null,
      svg: obj.svg || null,
      i18n: obj.i18n || {},
      blocks: Array.isArray(obj.blocks) ? obj.blocks : []
    };
    try { const t = await api('POST', '/api/admin/tricks', body); S.tricks.push(t); lastId = t._id; ok++; }
    catch (err) { toast('Import fallito per "' + body.key + '": ' + err.message, true); }
  }
  if (ok) {
    closeImportModal();
    if (lastId) sel = { type: 'trick', id: lastId };
    renderAll();
    toast(ok === 1 ? 'Trick importato' : ok + ' trick importati');
  }
}

/* ---------------- events ---------------- */
document.addEventListener('click', async e => {
  if (e.target.id === 'btn-import-trick') return openImportModal();
  if (e.target.id === 'import-cancel' || e.target.id === 'import-modal') return closeImportModal();
  if (e.target.id === 'import-go') return doImport();

  const sb = e.target.closest('[data-sel]');
  if (sb) { collectCurrent(); sel = { type: sb.dataset.sel, id: sb.dataset.id || null }; renderAll(); return; }

  const at = e.target.closest('[data-addtrick]');
  if (at) {
    const levelId = at.dataset.addtrick;
    const order = levelTricks(levelId).length;
    const i18n = {}; for (const L of S.site.languages) i18n[L] = { n: 'New trick', d: '', s: [], m: [], p: '' };
    try {
      const t = await api('POST', '/api/admin/tricks', { levelId, order, key: 'trick-' + Date.now(), fam: 'basic', diff: 1, i18n, links: [], blocks: [] });
      S.tricks.push(t); sel = { type: 'trick', id: t._id }; renderAll();
    } catch (err) { toast(err.message, true); }
    return;
  }

  if (e.target.id === 'btn-add-level') {
    const i18n = {}; for (const L of S.site.languages) i18n[L] = { t: 'New level', e: '', d: '' };
    try {
      const l = await api('POST', '/api/admin/levels', { order: S.levels.length, i18n });
      S.levels.push(l); sel = { type: 'level', id: l._id }; renderAll();
    } catch (err) { toast(err.message, true); }
    return;
  }

  const tab = e.target.closest('[data-tab]');
  if (tab) { collectCurrent(); curLang = tab.dataset.tab; renderEditor(); return; }

  if (e.target.id === 'save-site') return saveSite();
  if (sel.type === 'level') {
    const l = S.levels.find(x => x._id === sel.id);
    if (e.target.id === 'save-level') return saveLevel(l);
    if (e.target.id === 'lvl-up') { collectLevel(l); return swapOrder(S.levels, l, -1, x => api('PUT', '/api/admin/levels/' + x._id, x)); }
    if (e.target.id === 'lvl-down') { collectLevel(l); return swapOrder(S.levels, l, 1, x => api('PUT', '/api/admin/levels/' + x._id, x)); }
    if (e.target.id === 'del-level') {
      if (!confirm('Delete this level AND all its tricks? This cannot be undone.')) return;
      await api('DELETE', '/api/admin/levels/' + l._id);
      S.tricks = S.tricks.filter(t => String(t.levelId) !== String(l._id));
      S.levels = S.levels.filter(x => x._id !== l._id);
      sel = { type: null }; renderAll(); toast('Level deleted'); return;
    }
  }
  if (sel.type === 'trick') {
    const t = S.tricks.find(x => x._id === sel.id);
    if (!t) return;
    if (e.target.id === 'save-trick') return saveTrick(t);
    if (e.target.id === 'tk-up') { collectTrick(t); return swapOrder(levelTricks(t.levelId), t, -1, x => api('PUT', '/api/admin/tricks/' + x._id, x)); }
    if (e.target.id === 'tk-down') { collectTrick(t); return swapOrder(levelTricks(t.levelId), t, 1, x => api('PUT', '/api/admin/tricks/' + x._id, x)); }
    if (e.target.id === 'del-trick') {
      if (!confirm('Delete this trick?')) return;
      await api('DELETE', '/api/admin/tricks/' + t._id);
      S.tricks = S.tricks.filter(x => x._id !== t._id);
      sel = { type: null }; renderAll(); toast('Trick deleted'); return;
    }
    if (e.target.id === 'add-link') { collectTrick(t); t.links.push({ label: '', u: '' }); renderEditor(); return; }
    const ld = e.target.closest('[data-ldel]');
    if (ld) { collectTrick(t); t.links.splice(+ld.dataset.ldel, 1); renderEditor(); return; }
    const ba = e.target.closest('[data-baddtype]');
    if (ba) {
      collectTrick(t);
      const type = ba.dataset.baddtype;
      t.blocks.push(type === 'html' ? { type, i18n: {} } : type === 'youtube' ? { type, id: '', label: '' } : { type, url: '', caption: {} });
      renderEditor(); return;
    }
    const bd = e.target.closest('[data-bdel]');
    if (bd) { collectTrick(t); t.blocks.splice(+bd.dataset.bdel, 1); renderEditor(); return; }
    const bm = e.target.closest('[data-bmove]');
    if (bm) {
      collectTrick(t);
      const i = +bm.dataset.bi, j = i + (+bm.dataset.bmove);
      if (j >= 0 && j < t.blocks.length) { [t.blocks[i], t.blocks[j]] = [t.blocks[j], t.blocks[i]]; renderEditor(); }
      return;
    }
  }
});

/* ---------------- boot ---------------- */
load().then(() => { sel = { type: 'site' }; renderAll(); })
  .catch(e => { $('#sidebar').innerHTML = ''; $('#editor').innerHTML = `<div class="empty">Failed to load: ${esc(e.message)}</div>`; });
