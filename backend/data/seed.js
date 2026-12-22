// Наповнення бази: npm run seed (з папки backend)
// Бере повні треки з Audius. Без інтернету додає демо-треки з папки src/assets.
// Повторний запуск безпечний: наявні треки, плейлисти й користувачі не чіпаються.

require('dotenv').config();
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const Album = require('../models/Album');
const Song = require('../models/Song');
const connectDB = require('../config/db');
const { trendingAudius } = require('../utils/audius');

const COLLECTIONS = [
  { name: 'Топ тижня', desc: 'Найпопулярніше за тиждень', bgColor: '#7d4b32', time: 'week' },
  { name: 'Електроніка', desc: 'Електронна музика без пауз', genre: 'Electronic', bgColor: '#1e3264' },
  { name: 'Хіп-хоп', desc: 'Біти, флоу та нові імена', genre: 'Hip-Hop/Rap', bgColor: '#ba5d07' },
  { name: 'House', desc: 'Прямий біт для руху', genre: 'House', bgColor: '#8d67ab' },
  { name: 'Lo-Fi', desc: 'Спокійне тло для навчання', genre: 'Lo-Fi', bgColor: '#477d95' },
  { name: 'Поп', desc: 'Мелодії, що лишаються в голові', genre: 'Pop', bgColor: '#e13300' },
  { name: 'Рок', desc: 'Гітари на повну', genre: 'Rock', bgColor: '#a0244c' },
  { name: 'R&B / Soul', desc: 'М\'який вокал і глибокий грув', genre: 'R&B/Soul', bgColor: '#27856a' },
];

async function seedFromAudius() {
  let added = 0;
  for (const { genre, time, ...albumData } of COLLECTIONS) {
    let tracks = [];
    try {
      tracks = await trendingAudius({ genre, time, limit: 15 });
    } catch (err) {
      console.error(`⚠️  ${albumData.name}: ${err.message}`);
      continue;
    }
    const known = await Song.find({ externalId: { $in: tracks.map((t) => t.externalId) } }).distinct('externalId');
    const fresh = tracks.filter((t) => !known.includes(t.externalId));
    if (fresh.length === 0) continue;

    const album =
      (await Album.findOne({ name: albumData.name })) ||
      (await Album.create({ ...albumData, image: fresh[0].image }));
    await Song.insertMany(fresh.map((t) => ({ ...t, album: album._id })));
    added += fresh.length;
    console.log(`✅ ${albumData.name}: ${fresh.length}`);
  }
  return added;
}

async function seedDemo() {
  const assets = path.join(__dirname, '..', '..', 'src', 'assets');
  const uploads = path.join(__dirname, '..', 'uploads');
  const album =
    (await Album.findOne({ name: 'Демо' })) ||
    (await Album.create({ name: 'Демо', desc: 'Локальні треки', bgColor: '#1e3264', image: 'uploads/images/demo-1.jpg' }));

  const durations = ['3:00', '2:20', '2:32'];
  for (let i = 1; i <= 3; i++) {
    fs.mkdirSync(path.join(uploads, 'songs'), { recursive: true });
    fs.mkdirSync(path.join(uploads, 'images'), { recursive: true });
    fs.copyFileSync(path.join(assets, `song${i}.mp3`), path.join(uploads, 'songs', `demo-${i}.mp3`));
    fs.copyFileSync(path.join(assets, `img${i}.jpg`), path.join(uploads, 'images', `demo-${i}.jpg`));
    await Song.updateOne(
      { externalId: `demo:${i}` },
      {
        $setOnInsert: {
          name: `Демо-трек ${i}`,
          artist: 'SpotifyClone',
          image: `uploads/images/demo-${i}.jpg`,
          file: `uploads/songs/demo-${i}.mp3`,
          duration: durations[i - 1],
          genre: 'Demo',
          album: album._id,
          source: 'local',
        },
      },
      { upsert: true }
    );
  }
}

const run = async () => {
  await connectDB();

  // start-all запускає seed щоразу; наповнюємо лише порожню базу
  if (process.argv.includes('--if-empty') && (await Song.estimatedDocumentCount()) > 0) {
    console.log('ℹ️  У базі вже є треки');
  } else {
    const added = await seedFromAudius();
    if (added > 0) {
      console.log(`🎉 Додано повних треків: ${added}`);
    } else if ((await Song.estimatedDocumentCount()) === 0) {
      await seedDemo();
      console.log('⚠️  Audius недоступний, додано 3 демо-треки. Пізніше виконай: npm run seed');
    }
  }
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('❌ Seeding error:', err.message);
  process.exit(1);
});
