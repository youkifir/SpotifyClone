const mongoose = require('mongoose');
const dns = require('dns');

const LOCAL_URI = 'mongodb://127.0.0.1:27017/spotifyclone';

const connectDB = async () => {
  const uri = process.env.MONGO_URI || LOCAL_URI;

  // Публічний DNS потрібен лише для адрес Atlas (mongodb+srv://)
  if (uri.startsWith('mongodb+srv://')) dns.setServers(['8.8.8.8', '8.8.4.4']);

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`✅ MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    if (uri === LOCAL_URI) console.error('   Запусти локальну базу: npm run db');
    process.exit(1);
  }
};

module.exports = connectDB;
module.exports.LOCAL_URI = LOCAL_URI;
