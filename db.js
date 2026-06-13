/**
 * Data layer with two backends:
 *  - MongoDB (Mongoose) when MONGODB_URI is set  ← production / Render
 *  - In-memory store when it is not              ← quick local preview (no persistence!)
 * Both expose the same async API used by server.js.
 */
const mongoose = require('mongoose');
const seedData = require('./seed-data');

const Mixed = mongoose.Schema.Types.Mixed;

const SiteSchema = new mongoose.Schema({
  languages: { type: [String], default: ['en', 'it'] },
  i18n: { type: Mixed, default: {} }
}, { minimize: false });

const LevelSchema = new mongoose.Schema({
  order: { type: Number, default: 0 },
  i18n: { type: Mixed, default: {} }            // { en:{t,e,d}, it:{...}, ... }
}, { minimize: false });

const TrickSchema = new mongoose.Schema({
  levelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Level', index: true },
  order: { type: Number, default: 0 },
  key: String,
  fam: { type: String, default: 'basic' },      // basic|soul|groove|air|street
  diff: { type: Number, default: 1 },
  video: { type: Mixed, default: null },        // { id, label }
  links: { type: Mixed, default: [] },          // [{ u, label }]
  search: { type: String, default: '' },
  img: { type: Mixed, default: null },          // { f, n, p, v? } Book of Grinds renders
  svg: { type: String, default: null },         // 'stance' | 'dropin'
  i18n: { type: Mixed, default: {} },           // { en:{n,d,s[],m[],p}, ... }
  blocks: { type: Mixed, default: [] }          // [{type:'html',i18n:{}}|{type:'youtube',id,label}|{type:'image',url,caption:{}}]
}, { minimize: false });

const Site = mongoose.model('Site', SiteSchema);
const Level = mongoose.model('Level', LevelSchema);
const Trick = mongoose.model('Trick', TrickSchema);

/* ---------------- Mongo backend ---------------- */
const mongoBackend = {
  async init(uri) {
    await mongoose.connect(uri);
    if (await Level.countDocuments() === 0) {
      console.log('[db] Empty database — seeding initial content…');
      await this.seed();
    }
  },
  async seed() {
    await Promise.all([Site.deleteMany({}), Level.deleteMany({}), Trick.deleteMany({})]);
    await Site.create(seedData.site);
    const byOrder = {};
    for (const l of seedData.levels) byOrder[l.order] = await Level.create(l);
    for (const t of seedData.tricks) {
      const { levelOrder, ...rest } = t;
      await Trick.create({ ...rest, levelId: byOrder[levelOrder]._id });
    }
    console.log('[db] Seeded', seedData.levels.length, 'levels and', seedData.tricks.length, 'tricks');
  },
  getSite: () => Site.findOne().lean(),
  saveSite: (data) => Site.findOneAndUpdate({}, { $set: { languages: data.languages, i18n: data.i18n } }, { new: true, upsert: true }).lean(),
  listLevels: () => Level.find().sort({ order: 1 }).lean(),
  createLevel: (data) => Level.create(data).then(d => d.toObject()),
  updateLevel: (id, data) => Level.findByIdAndUpdate(id, { $set: { order: data.order, i18n: data.i18n } }, { new: true }).lean(),
  async deleteLevel(id) { await Trick.deleteMany({ levelId: id }); await Level.findByIdAndDelete(id); },
  listTricks: () => Trick.find().sort({ order: 1 }).lean(),
  createTrick: (data) => Trick.create(data).then(d => d.toObject()),
  updateTrick: (id, data) => {
    const { _id, ...rest } = data;
    return Trick.findByIdAndUpdate(id, { $set: rest }, { new: true }).lean();
  },
  deleteTrick: (id) => Trick.findByIdAndDelete(id),
};

/* ---------------- In-memory backend (local preview) ---------------- */
function clone(x) { return JSON.parse(JSON.stringify(x)); }
let mem = null, nextId = 1;
const mid = () => String(nextId++).padStart(24, '0');

const memBackend = {
  async init() {
    mem = { site: null, levels: [], tricks: [] };
    await this.seed();
    console.log('[db] In-memory mode (no MONGODB_URI set) — data will NOT persist between restarts.');
  },
  async seed() {
    mem.site = clone(seedData.site);
    mem.levels = []; mem.tricks = [];
    const byOrder = {};
    for (const l of seedData.levels) { const doc = { _id: mid(), ...clone(l) }; mem.levels.push(doc); byOrder[l.order] = doc; }
    for (const t of seedData.tricks) {
      const { levelOrder, ...rest } = clone(t);
      mem.tricks.push({ _id: mid(), ...rest, levelId: byOrder[levelOrder]._id });
    }
  },
  getSite: async () => clone(mem.site),
  saveSite: async (d) => { mem.site = { ...mem.site, languages: d.languages, i18n: d.i18n }; return clone(mem.site); },
  listLevels: async () => clone(mem.levels).sort((a, b) => a.order - b.order),
  createLevel: async (d) => { const doc = { _id: mid(), order: 0, i18n: {}, ...clone(d) }; mem.levels.push(doc); return clone(doc); },
  updateLevel: async (id, d) => { const doc = mem.levels.find(l => l._id === id); if (!doc) return null; doc.order = d.order; doc.i18n = clone(d.i18n); return clone(doc); },
  deleteLevel: async (id) => { mem.tricks = mem.tricks.filter(t => t.levelId !== id); mem.levels = mem.levels.filter(l => l._id !== id); },
  listTricks: async () => clone(mem.tricks).sort((a, b) => a.order - b.order),
  createTrick: async (d) => { const doc = { _id: mid(), order: 0, i18n: {}, blocks: [], links: [], ...clone(d) }; mem.tricks.push(doc); return clone(doc); },
  updateTrick: async (id, d) => { const i = mem.tricks.findIndex(t => t._id === id); if (i < 0) return null; const { _id, ...rest } = clone(d); mem.tricks[i] = { ...mem.tricks[i], ...rest }; return clone(mem.tricks[i]); },
  deleteTrick: async (id) => { mem.tricks = mem.tricks.filter(t => t._id !== id); },
};

module.exports = process.env.MONGODB_URI ? { ...mongoBackend, uri: process.env.MONGODB_URI } : memBackend;
