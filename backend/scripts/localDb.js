// Локальна MongoDB на цьому комп'ютері: npm run db
// Нічого встановлювати не треба: при першому запуску сервер MongoDB завантажиться
// сам. Дані зберігаються в backend/.mongo-data і не зникають після перезапуску.
const path = require('path');
const fs = require('fs');
const net = require('net');

const PORT = 27017;
const DB_PATH = path.join(__dirname, '..', '.mongo-data');

const isPortOpen = (port) =>
  new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    const done = (result) => { socket.destroy(); resolve(result); };
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
    socket.setTimeout(1500, () => done(false));
  });

async function startLocalDb() {
  if (await isPortOpen(PORT)) {
    console.log(`ℹ️  MongoDB вже працює на порту ${PORT} — використовую її`);
    return null;
  }
  const { MongoMemoryServer } = require('mongodb-memory-server-core');
  fs.mkdirSync(DB_PATH, { recursive: true });
  console.log('⏳ Запускаю локальну MongoDB (перший раз завантажується, це може тривати кілька хвилин)...');
  const server = await MongoMemoryServer.create({
    binary: { version: '7.0.14' },
    instance: {
      ip: '127.0.0.1',
      port: PORT,
      dbPath: DB_PATH,
      storageEngine: 'wiredTiger',
      launchTimeout: 60000,
    },
  });
  console.log(`✅ Локальна MongoDB: mongodb://127.0.0.1:${PORT}/spotifyclone`);
  return server;
}

module.exports = { startLocalDb };

if (require.main === module) {
  startLocalDb()
    .then((server) => {
      if (!server) return;
      const stop = async () => {
        await server.stop({ doCleanup: false }); // дані лишаються на диску
        process.exit(0);
      };
      process.on('SIGINT', stop);
      process.on('SIGTERM', stop);
      // start-all просить зупинити базу коректно через IPC (на Windows немає SIGTERM)
      process.on('message', (msg) => { if (msg === 'stop') stop(); });
      if (process.send) process.send('ready');
    })
    .catch((err) => {
      console.error('❌ Не вдалося запустити локальну MongoDB:', err.message);
      process.exit(1);
    });
}
