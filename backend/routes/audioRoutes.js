const express = require('express');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const Song = require('../models/Song');
const { protect } = require('../middleware/auth');
const { streamUrls } = require('../utils/audius');

const router = express.Router();
const uploadsDir = path.join(__dirname, '..', 'uploads');

const MIME = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.aac': 'audio/aac',
};

// POST /api/audio/ticket/:songId
// Тег <audio> не вміє надсилати заголовок Authorization, тому видаємо тимчасовий
// квиток на один конкретний трек. Основний JWT в URL не потрапляє.
router.post('/ticket/:songId', protect, (req, res) => {
  const ticket = jwt.sign({ song: req.params.songId, use: 'stream' }, process.env.JWT_SECRET, {
    expiresIn: '6h',
  });
  res.json({
    success: true,
    data: { url: `/api/audio/stream/${req.params.songId}?ticket=${ticket}` },
  });
});

const checkTicket = (req, res, next) => {
  if (!req.query.ticket) return protect(req, res, next);
  try {
    const decoded = jwt.verify(String(req.query.ticket), process.env.JWT_SECRET);
    if (decoded.use !== 'stream' || decoded.song !== req.params.songId) throw new Error();
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired ticket' });
  }
};

// Проксіює віддалений трек. Range передаємо далі, тому перемотка працює
// без завантаження всього файлу.
async function proxyRemote(urls, req, res) {
  const abort = new AbortController();
  res.on('close', () => abort.abort());

  const headers = { 'User-Agent': 'SpotifyClone/1.0' };
  if (req.headers.range) headers.Range = req.headers.range;

  let upstream = null;
  for (const url of urls) {
    try {
      const response = await fetch(url, { headers, redirect: 'follow', signal: abort.signal });
      if (response.ok && response.body) {
        upstream = response;
        break;
      }
      await response.body?.cancel();
    } catch {
      if (abort.signal.aborted) return;
    }
  }
  if (!upstream) {
    return res.status(502).json({ success: false, message: 'Audio source is unavailable' });
  }

  res.status(upstream.status);
  ['content-type', 'content-length', 'content-range', 'accept-ranges'].forEach((h) => {
    const value = upstream.headers.get(h);
    if (value) res.setHeader(h, value);
  });
  await pipeline(Readable.fromWeb(upstream.body), res);
}

function resolveLocalFile(file) {
  const relative = String(file || '').replace(/^https?:\/\/[^/]+\//, '').replace(/^\//, '');
  const absolute = path.resolve(__dirname, '..', relative);
  // Віддаємо файли тільки з папки uploads
  return absolute.startsWith(uploadsDir + path.sep) ? absolute : null;
}

// GET /api/audio/stream/:songId
router.get('/stream/:songId', checkTicket, async (req, res, next) => {
  try {
    const song = await Song.findById(req.params.songId);
    if (!song) return res.status(404).json({ success: false, message: 'Song not found' });

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (song.source === 'audius') return await proxyRemote(streamUrls(song.externalId), req, res);

    if (song.source === 'itunes') {
      if (!/^https?:\/\//.test(song.file)) {
        return res.status(400).json({ success: false, message: 'Invalid audio source' });
      }
      return await proxyRemote([song.file], req, res);
    }

    const file = resolveLocalFile(song.file);
    if (!file || !fs.existsSync(file)) {
      return res.status(404).json({ success: false, message: 'Audio file not found on disk' });
    }
    res.type(MIME[path.extname(file).toLowerCase()] || 'audio/mpeg');
    // sendFile сам обробляє Range-запити
    res.sendFile(file, { cacheControl: false }, (err) => {
      if (err && !res.headersSent) next(err);
    });
  } catch (err) {
    // Користувач перемкнув трек — з'єднання закрито, це не помилка
    if (res.headersSent || res.destroyed) return;
    next(err);
  }
});

module.exports = router;
