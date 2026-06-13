// Force re-seed: WIPES all content and reloads seed-data.js
// Usage: MONGODB_URI=... npm run seed
const db = require('../db');
db.init(db.uri).then(async () => {
  await db.seed();
  console.log('Re-seed complete.');
  process.exit(0);
}).catch(e => { console.error(e); process.exit(1); });
