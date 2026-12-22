// Копіює базу з MongoDB Atlas у локальну: npm run db:import
// Адресу Atlas бере з ATLAS_URI (або з MONGO_URI, якщо там адреса Atlas) у backend/.env.
// Atlas лише читається. Локальні колекції замінюються даними з Atlas.
require('dotenv').config();
const mongoose = require('mongoose');
const dns = require('dns');
const { LOCAL_URI } = require('../config/db');

const isLocal = (uri) => /\/\/(127\.0\.0\.1|localhost)[:/]/.test(uri || '');

const run = async () => {
  const source = process.env.ATLAS_URI || (isLocal(process.env.MONGO_URI) ? '' : process.env.MONGO_URI);
  if (!source) throw new Error('Додай у backend/.env рядок ATLAS_URI=mongodb+srv://...');
  if (source.startsWith('mongodb+srv://')) dns.setServers(['8.8.8.8', '8.8.4.4']);

  const from = await mongoose.createConnection(source).asPromise();
  const to = await mongoose.createConnection(LOCAL_URI).asPromise();

  const collections = await from.db.listCollections({ type: 'collection' }).toArray();
  if (collections.length === 0) throw new Error(`У базі "${from.name}" немає колекцій. Перевір назву бази в адресі.`);

  for (const { name } of collections) {
    if (name.startsWith('system.')) continue;
    const docs = await from.db.collection(name).find().toArray();
    await to.db.collection(name).deleteMany({});
    if (docs.length > 0) await to.db.collection(name).insertMany(docs);
    console.log(`✅ ${name}: ${docs.length}`);
  }

  await from.close();
  await to.close();
  console.log('🎉 Базу скопійовано на цей комп\'ютер');
};

run().catch((err) => {
  console.error('❌ Помилка імпорту:', err.message);
  process.exit(1);
});
