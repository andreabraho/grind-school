/* Grind School — public site renderer (data from /api/site) */
let DATA = null;          // { site, levels:[{...,tricks:[]}] }
let lang = 'en';
let learned = {};
try {
  const sl = localStorage.getItem('gs-lang'); if (sl) lang = sl;
  learned = JSON.parse(localStorage.getItem('gs-learned') || '{}') || {};
} catch (e) {}
function save() { try { localStorage.setItem('gs-lang', lang); localStorage.setItem('gs-learned', JSON.stringify(learned)); } catch (e) {} }

const canEmbed = (location.protocol === 'http:' || location.protocol === 'https:');
const famClass = { basic: 'fam-basic', soul: 'fam-soul', groove: 'fam-groove', air: 'fam-air', street: 'fam-street' };
const FAM_KEYS = { basic: 'famBasic', soul: 'famSoul', groove: 'famGroove', air: 'famAir', street: 'famStreet' };
const GRIND_VIEWS = ['POV', 'Left', 'Right', 'Front', 'Back', 'Top'];

function esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function ui() { return (DATA.site.i18n[lang]) || DATA.site.i18n[DATA.site.languages[0]] || {}; }
function tr(obj) { return obj[lang] || obj[DATA.site.languages[0]] || {}; }
function bogUrl(f, n, i) { return 'https://bookofgrinds.com/' + encodeURIComponent(f) + '/' + n + '_0' + (i + 1) + '.png.jpg'; }
function ytSearchUrl(q) { return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q); }
function ytId(v) { // accept raw id or any youtube url
  const s = String(v || '').trim();
  const m = s.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([\w-]{6,})/);
  return m ? m[1] : s;
}

/* --- custom SVG diagrams (stance / drop-in) --- */
const SVGT = {
  en: { knees: 'Knees bent over the toes', chest: 'Chest up, slight forward lean', hands: 'Hands forward, in sight', scissor: 'Scissor stance — one skate ahead', lean: 'Hips + shoulders forward, over the front skate', noback: 'Never lean back', coping: 'coping', deck: 'deck', flat: 'flat' },
  it: { knees: 'Ginocchia piegate sopra le punte', chest: 'Busto alto, leggera inclinazione avanti', hands: 'Mani avanti, visibili', scissor: 'Posizione scissor — un pattino avanti', lean: 'Fianchi + spalle avanti, sopra il pattino davanti', noback: 'Mai sbilanciarsi indietro', coping: 'coping', deck: 'deck', flat: 'piano' }
};
function svgT() { return SVGT[lang] || SVGT.en; }
function svgStance() { const T = svgT(); return `
<svg viewBox="0 0 620 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${T.scissor}">
 <style>.lbl{font:600 12px 'IBM Plex Mono',monospace;fill:#585C63;text-transform:uppercase;letter-spacing:.04em}.ld{stroke:#8B8F96;stroke-width:1.5;stroke-dasharray:3 3;fill:none}</style>
 <line x1="30" y1="296" x2="590" y2="296" stroke="#17181A" stroke-width="3"/>
 <g><rect x="218" y="262" width="86" height="20" rx="5" fill="#F4F2EC" stroke="#17181A" stroke-width="3"/><rect x="224" y="278" width="74" height="6" rx="3" fill="#FF4A00" stroke="#17181A" stroke-width="2"/><circle cx="238" cy="290" r="6" fill="#fff" stroke="#17181A" stroke-width="2.5"/><circle cx="284" cy="290" r="6" fill="#fff" stroke="#17181A" stroke-width="2.5"/></g>
 <g><rect x="318" y="262" width="86" height="20" rx="5" fill="#F4F2EC" stroke="#17181A" stroke-width="3"/><rect x="324" y="278" width="74" height="6" rx="3" fill="#FF4A00" stroke="#17181A" stroke-width="2"/><circle cx="338" cy="290" r="6" fill="#fff" stroke="#17181A" stroke-width="2.5"/><circle cx="384" cy="290" r="6" fill="#fff" stroke="#17181A" stroke-width="2.5"/></g>
 <path d="M252 262 L274 214 L300 172" stroke="#17181A" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M352 262 L356 212 L300 172" stroke="#17181A" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M300 172 L322 102" stroke="#17181A" stroke-width="9" fill="none" stroke-linecap="round"/>
 <circle cx="330" cy="82" r="16" fill="#F4F2EC" stroke="#17181A" stroke-width="3.5"/>
 <path d="M318 116 L356 134 L392 148" stroke="#17181A" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
 <path class="ld" d="M274 214 L188 188"/><text class="lbl" x="34" y="184">${T.knees}</text>
 <path class="ld" d="M314 130 L208 96"/><text class="lbl" x="34" y="92">${T.chest}</text>
 <path class="ld" d="M392 148 L452 132"/><text class="lbl" x="436" y="120">${T.hands}</text>
 <path class="ld" d="M404 272 L466 248"/><text class="lbl" x="402" y="236">${T.scissor}</text>
</svg>`; }
function svgDropin() { const T = svgT(); return `
<svg viewBox="0 0 620 330" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${T.lean}">
 <style>.lbl{font:600 12px 'IBM Plex Mono',monospace;fill:#585C63;text-transform:uppercase;letter-spacing:.04em}.ok{fill:#1F7A4D}.no{fill:#C0392B}</style>
 <path d="M30 130 L150 130 Q150 296 420 296 L590 296" fill="none" stroke="#17181A" stroke-width="4"/>
 <circle cx="150" cy="130" r="7" fill="#FF4A00" stroke="#17181A" stroke-width="2.5"/>
 <text class="lbl" x="34" y="118">${T.deck}</text><text class="lbl" x="168" y="124">${T.coping}</text><text class="lbl" x="520" y="284">${T.flat}</text>
 <g><rect x="118" y="106" width="56" height="14" rx="4" fill="#F4F2EC" stroke="#17181A" stroke-width="2.5" transform="rotate(18 146 113)"/><path d="M150 104 L166 70 L186 38" stroke="#17181A" stroke-width="6.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="192" cy="24" r="11" fill="#F4F2EC" stroke="#17181A" stroke-width="3"/></g>
 <path d="M196 60 Q258 96 296 168" fill="none" stroke="#1F7A4D" stroke-width="6" stroke-linecap="round"/>
 <path d="M296 168 l-22 -8 M296 168 l-2 -24" stroke="#1F7A4D" stroke-width="6" stroke-linecap="round"/>
 <text class="lbl ok" x="262" y="120">✓ ${T.lean}</text>
 <path d="M168 46 L96 26" fill="none" stroke="#C0392B" stroke-width="5" stroke-linecap="round" stroke-dasharray="8 7"/>
 <path d="M96 26 l22 -4 M96 26 l16 14" stroke="#C0392B" stroke-width="5" stroke-linecap="round"/>
 <text class="lbl no" x="34" y="66">✗ ${T.noback}</text>
</svg>`; }
const SVGS = { stance: svgStance, dropin: svgDropin };

/* ---------------- rendering ---------------- */
function wheels(d) {
  let h = '<span class="wheels" aria-label="difficulty ' + d + ' of 5">';
  for (let i = 1; i <= 5; i++) h += '<span class="wheel' + (i <= d ? ' on' : '') + '"></span>';
  return h + '</span>';
}

function blockHtml(b) {
  const U = ui();
  if (b.type === 'html') return `<div class="block-html">${(b.i18n && (b.i18n[lang] || b.i18n[DATA.site.languages[0]])) || ''}</div>`;
  if (b.type === 'youtube') {
    const id = ytId(b.id);
    return `
    <div class="video-block">
      <div class="video-tag">▶ ${esc(U.showVideo || 'Video')}</div>
      <div class="yt" data-vid="${esc(id)}" role="button" tabindex="0" aria-label="video">
        <img loading="lazy" src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt=""><div class="play">▶</div>
      </div>
      ${b.label ? `<div class="yt-caption">${esc(b.label)}</div>` : ''}
    </div>`;
  }
  if (b.type === 'image') {
    const cap = b.caption && (b.caption[lang] || b.caption[DATA.site.languages[0]]);
    return `<div class="block-img"><img loading="lazy" src="${esc(b.url)}" alt="${esc(cap || '')}">${cap ? `<div class="pos-caption">${esc(cap)}</div>` : ''}</div>`;
  }
  return '';
}

function trickCard(t) {
  const U = ui(), T = tr(t.i18n);
  const isLearned = !!learned[t.key];
  let posHtml = '';
  if (t.img) {
    const vs = t.img.v || GRIND_VIEWS;
    const first = bogUrl(t.img.f, t.img.n, 0);
    posHtml = `
    <div class="pos-block" data-f="${esc(t.img.f)}" data-n="${esc(t.img.n)}">
      <div class="pos-tag">▣ ${esc(U.posLabel || '')}</div>
      <div class="pos-frame"><img loading="lazy" src="${first}" data-first="${first}" alt="${esc(T.n)} — ${esc(U.posLabel || '')}"
        onerror="if(this.dataset.t){this.closest('.pos-block').style.display='none'}else{this.dataset.t=1;this.src=this.dataset.first}"></div>
      <div class="pos-views">${vs.map((v, i) => `<button type="button" class="pos-view${i === 0 ? ' active' : ''}" data-view="${i}">${esc((U.views || {})[v] || v)}</button>`).join('')}</div>
      <div class="pos-caption">${U.posCredit || ''} <a href="https://bookofgrinds.com/${esc(t.img.p)}" target="_blank" rel="noopener">Book of Grinds</a> · ${esc(U.posNote || '')}</div>
    </div>`;
  } else if (t.svg && SVGS[t.svg]) {
    posHtml = `<div class="pos-block"><div class="pos-tag">▣ ${esc(U.posLabel || '')}</div><div class="pos-svg">${SVGS[t.svg]()}</div></div>`;
  }

  let videoHtml = '';
  if (t.video && t.video.id) {
    videoHtml = `
    <div class="video-block">
      <div class="video-tag">▶ ${esc(U.showVideo || 'Video')}</div>
      <div class="yt" data-vid="${esc(ytId(t.video.id))}" role="button" tabindex="0" aria-label="${esc(U.showVideo || 'Video')}: ${esc(T.n)}">
        <img loading="lazy" src="https://i.ytimg.com/vi/${esc(ytId(t.video.id))}/hqdefault.jpg" alt=""><div class="play">▶</div>
      </div>
      <div class="yt-caption">${esc(t.video.label || '')}</div>
    </div>`;
  }
  let linksHtml = '<div class="links">';
  if (t.video && t.video.id) linksHtml += `<a class="btn" href="https://www.youtube.com/watch?v=${esc(ytId(t.video.id))}" target="_blank" rel="noopener">↗ ${esc(U.watchYT || 'YouTube')}</a>`;
  (t.links || []).forEach(l => { linksHtml += `<a class="btn" href="${esc(l.u)}" target="_blank" rel="noopener">↗ ${esc(l.label || l.u)}</a>`; });
  if (t.search) linksHtml += `<a class="btn" href="${ytSearchUrl(t.search)}" target="_blank" rel="noopener">⌕ ${esc(U.moreYT || 'More')}</a>`;
  linksHtml += '</div>';

  const blocksHtml = (t.blocks || []).map(blockHtml).join('');

  return `
  <article class="trick ${isLearned ? 'learned' : ''}" id="trick-${esc(t.key)}">
    <button class="trick-head" aria-expanded="false" data-key="${esc(t.key)}">
      <span class="trick-name">${esc(T.n || t.key)}</span>
      <span class="fam ${famClass[t.fam] || 'fam-basic'}">${esc(U[FAM_KEYS[t.fam]] || t.fam)}</span>
      ${wheels(t.diff)}
      <span class="chev" aria-hidden="true">+</span>
    </button>
    <div class="trick-body">
      <p class="trick-desc">${T.d || ''}</p>
      ${(T.s && T.s.length) ? `<ol class="steps">${T.s.map(s => `<li>${s}</li>`).join('')}</ol>` : ''}
      ${(T.m && T.m.length) ? `<div class="mistakes"><div class="m-title">✗ ${esc(U.mistakesLabel || '')}</div><ul>${T.m.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
      ${T.p ? `<p class="prereq"><b>${esc(U.prereqLabel || '')}</b> ${esc(T.p)}</p>` : ''}
      ${posHtml}
      ${videoHtml}
      ${blocksHtml}
      ${linksHtml}
      <button class="btn learn-toggle ${isLearned ? 'btn-done' : 'btn-primary'}" data-learn="${esc(t.key)}">
        ${isLearned ? esc(U.unlearn || 'Learned ✓') : '✓ ' + esc(U.learned || 'Learned it')}
      </button>
    </div>
  </article>`;
}

function totalTricks() { return DATA.levels.reduce((n, l) => n + l.tricks.length, 0); }

function render() {
  const U = ui();
  document.documentElement.lang = lang;
  // hero title (4 spans like the original design)
  document.getElementById('hero-title').innerHTML =
    `<span>${esc(U.hero1 || '')}</span><br><span class="stroke">${esc(U.hero2 || '')}</span> <span>${esc(U.hero3 || '')}</span><br><span class="accent">${esc(U.hero4 || '')}</span>`;
  document.querySelectorAll('[data-t]').forEach(el => { const k = el.getAttribute('data-t'); if (U[k] !== undefined) el.innerHTML = U[k]; });
  // language toggle from site.languages
  document.getElementById('lang-toggle').innerHTML = DATA.site.languages
    .map(L => `<button type="button" data-lang="${esc(L)}" class="${L === lang ? 'active' : ''}">${esc(L.toUpperCase())}</button>`).join('');
  // legend
  document.getElementById('legend').innerHTML =
    `<span><span class="wheels"><span class="wheel on"></span><span class="wheel"></span><span class="wheel"></span><span class="wheel"></span><span class="wheel"></span></span>${esc(U.legendDiff || '')}</span>` +
    Object.keys(FAM_KEYS).map(f => `<span class="fam ${famClass[f]}">${esc(U[FAM_KEYS[f]] || f)}</span>`).join('');
  // nav + course
  document.getElementById('levels-nav').innerHTML = DATA.levels
    .map((l, i) => `<a href="#level-${i}"><b>L${i}</b>${esc(tr(l.i18n).t || '')}</a>`).join('');
  document.getElementById('course').innerHTML = DATA.levels.map((l, i) => {
    const LT = tr(l.i18n);
    return `
    <section class="level" id="level-${i}">
      <div class="level-head">
        <div class="level-num">L${i}</div>
        <div class="level-title-wrap">
          <div class="level-eyebrow">${esc(U.levelWord || 'LEVEL')} ${i} — ${esc(LT.e || '')}</div>
          <h2>${esc(LT.t || '')}</h2>
        </div>
        <div class="level-count">${l.tricks.length} ${esc(U.tricksWord || 'tricks')}</div>
      </div>
      <p class="level-desc">${esc(LT.d || '')}</p>
      <div class="tricks">${l.tricks.map(trickCard).join('')}</div>
    </section>`;
  }).join('');
  updateProgress();
}

function updateProgress() {
  const U = ui();
  const total = totalTricks();
  const keys = new Set(); DATA.levels.forEach(l => l.tricks.forEach(t => keys.add(t.key)));
  const done = [...keys].filter(k => learned[k]).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  document.getElementById('pfill').style.width = pct + '%';
  document.getElementById('pbar').setAttribute('aria-valuenow', pct);
  document.getElementById('plabel').textContent = String(U.progress || '{done} / {total}').replace('{done}', done).replace('{total}', total);
}

/* ---------------- events ---------------- */
document.addEventListener('click', e => {
  const lb = e.target.closest('#lang-toggle button');
  if (lb) { const L = lb.dataset.lang; if (L !== lang) { lang = L; save(); render(); } return; }
  const head = e.target.closest('.trick-head');
  if (head) { const card = head.closest('.trick'); const open = card.classList.toggle('open'); head.setAttribute('aria-expanded', open); return; }
  const learnBtn = e.target.closest('[data-learn]');
  if (learnBtn) {
    const key = learnBtn.getAttribute('data-learn');
    learned[key] = !learned[key]; if (!learned[key]) delete learned[key];
    save(); render(); // simple full re-render keeps state consistent
    const el = document.getElementById('trick-' + key); if (el) { el.classList.add('open'); el.querySelector('.trick-head').setAttribute('aria-expanded', true); el.scrollIntoView({ block: 'nearest' }); }
    return;
  }
  const pv = e.target.closest('.pos-view');
  if (pv) {
    const blk = pv.closest('.pos-block'); const img = blk.querySelector('img');
    delete img.dataset.t;
    img.src = bogUrl(blk.dataset.f, blk.dataset.n, +pv.dataset.view);
    blk.querySelectorAll('.pos-view').forEach(b => b.classList.remove('active')); pv.classList.add('active');
    return;
  }
  const yt = e.target.closest('.yt');
  if (yt && !yt.querySelector('iframe')) loadVideo(yt);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('yt')) {
    e.preventDefault(); if (!e.target.querySelector('iframe')) loadVideo(e.target);
  }
});
function loadVideo(el) {
  const id = el.getAttribute('data-vid');
  if (!canEmbed) { window.open('https://www.youtube.com/watch?v=' + id, '_blank', 'noopener'); return; }
  el.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="YouTube tutorial" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
  el.style.cursor = 'default';
}

/* ---------------- boot ---------------- */
fetch('/api/site').then(r => r.json()).then(d => {
  DATA = d;
  if (!DATA.site.languages.includes(lang)) lang = DATA.site.languages[0];
  render();
}).catch(err => {
  document.getElementById('loading').textContent = 'Failed to load course data: ' + err.message;
});
