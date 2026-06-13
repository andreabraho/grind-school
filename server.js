const express = require('express');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');

const app = express();
app.use(express.json({ limit: '2mb' }));

/* ---------------- Basic Auth for the admin section ---------------- */
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin';
if (!process.env.ADMIN_PASSWORD) {
  console.warn('[auth] ADMIN_PASSWORD not set — using insecure default "admin". Set it before deploying!');
}
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}
function adminAuth(req, res, next) {
  const hdr = req.headers.authorization || '';
  if (hdr.startsWith('Basic ')) {
    const [user, ...pw] = Buffer.from(hdr.slice(6), 'base64').toString().split(':');
    if (safeEqual(user, ADMIN_USER) && safeEqual(pw.join(':'), ADMIN_PASSWORD)) return next();
  }
  res.set('WWW-Authenticate', 'Basic realm="Grind School Admin", charset="UTF-8"');
  res.status(401).send('Authentication required.');
}

/* ---------------- Public API ---------------- */
app.get('/api/site', async (req, res) => {
  try {
    const [site, levels, tricks] = await Promise.all([db.getSite(), db.listLevels(), db.listTricks()]);
    const byLevel = {};
    for (const t of tricks) (byLevel[String(t.levelId)] ||= []).push(t);
    res.json({
      site,
      levels: levels.map(l => ({ ...l, tricks: (byLevel[String(l._id)] || []).sort((a, b) => a.order - b.order) }))
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

/* ---------------- Admin API (Basic Auth) ---------------- */
const admin = express.Router();
admin.use(adminAuth);

admin.get('/full', async (req, res) => {
  const [site, levels, tricks] = await Promise.all([db.getSite(), db.listLevels(), db.listTricks()]);
  res.json({ site, levels, tricks });
});

admin.put('/site', async (req, res) => {
  const { languages, i18n } = req.body || {};
  if (!Array.isArray(languages) || !languages.length || typeof i18n !== 'object')
    return res.status(400).json({ error: 'languages[] and i18n{} required' });
  res.json(await db.saveSite({ languages, i18n }));
});

admin.post('/levels', async (req, res) => res.json(await db.createLevel({ order: Number(req.body.order) || 0, i18n: req.body.i18n || {} })));
admin.put('/levels/:id', async (req, res) => {
  const doc = await db.updateLevel(req.params.id, { order: Number(req.body.order) || 0, i18n: req.body.i18n || {} });
  doc ? res.json(doc) : res.status(404).json({ error: 'not found' });
});
admin.delete('/levels/:id', async (req, res) => { await db.deleteLevel(req.params.id); res.json({ ok: true }); });

function cleanTrick(b = {}) {
  return {
    levelId: b.levelId, order: Number(b.order) || 0, key: String(b.key || '').trim(),
    fam: b.fam || 'basic', diff: Math.min(5, Math.max(1, Number(b.diff) || 1)),
    video: b.video && b.video.id ? { id: String(b.video.id).trim(), label: b.video.label || '' } : null,
    links: Array.isArray(b.links) ? b.links.filter(l => l && l.u) : [],
    search: b.search || '', img: b.img || null, svg: b.svg || null,
    i18n: b.i18n || {}, blocks: Array.isArray(b.blocks) ? b.blocks : []
  };
}
admin.post('/tricks', async (req, res) => {
  if (!req.body.levelId) return res.status(400).json({ error: 'levelId required' });
  res.json(await db.createTrick(cleanTrick(req.body)));
});
admin.put('/tricks/:id', async (req, res) => {
  const doc = await db.updateTrick(req.params.id, cleanTrick(req.body));
  doc ? res.json(doc) : res.status(404).json({ error: 'not found' });
});
admin.delete('/tricks/:id', async (req, res) => { await db.deleteTrick(req.params.id); res.json({ ok: true }); });

app.use('/api/admin', admin);

/* ---------------- Static frontends ---------------- */
app.use('/admin', adminAuth, express.static(path.join(__dirname, 'admin')));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/healthz', (req, res) => res.send('ok'));

/* ---------------- Boot ---------------- */
const PORT = process.env.PORT || 3000;
db.init(db.uri).then(() => {
  app.listen(PORT, () => console.log(`Grind School CMS listening on :${PORT}`));
}).catch(err => { console.error('DB init failed:', err.message); process.exit(1); });
