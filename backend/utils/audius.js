// Audius — відкритий музичний каталог із ПОВНИМИ треками (безкоштовно, без ключа).
// Документація: https://docs.audius.co/api

const HOSTS = (process.env.AUDIUS_HOSTS || 'https://api.audius.co,https://discoveryprovider.audius.co')
  .split(',')
  .map((h) => h.trim().replace(/\/$/, ''))
  .filter(Boolean);
const APP_NAME = 'SpotifyClone';

// Коротші за хвилину — це переважно тизери та фрагменти, їх не беремо
const MIN_SECONDS = 60;

const buildUrl = (host, path, params = {}) => {
  const url = new URL(`${host}/v1${path}`);
  Object.entries({ ...params, app_name: APP_NAME }).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  });
  return url;
};

async function audiusGet(path, params) {
  let lastError;
  for (const host of HOSTS) {
    try {
      const res = await fetch(buildUrl(host, path, params), { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`Audius API: статус ${res.status}`);
      const json = await res.json();
      return json.data || [];
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

function secondsToDuration(total) {
  const seconds = Math.max(0, Math.round(total || 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const isFullTrack = (t) =>
  t &&
  t.id &&
  t.title &&
  t.user?.name &&
  t.duration >= MIN_SECONDS &&
  t.is_streamable !== false &&
  !t.is_stream_gated &&
  t.access?.stream !== false &&
  (t.artwork?.['480x480'] || t.artwork?.['1000x1000']);

// Приводить трек Audius до формату моделі Song
const toSong = (t) => ({
  name: t.title.trim(),
  artist: t.user.name.trim(),
  image: t.artwork['480x480'] || t.artwork['1000x1000'],
  file: `${HOSTS[0]}/v1/tracks/${t.id}/stream`,
  duration: secondsToDuration(t.duration),
  desc: t.genre || '',
  genre: t.genre || 'Other',
  source: 'audius',
  externalId: `audius:${t.id}`,
});

async function searchAudius(query, limit = 20) {
  const tracks = await audiusGet('/tracks/search', { query, limit: Math.max(limit * 2, 20) });
  return tracks.filter(isFullTrack).slice(0, limit).map(toSong);
}

async function trendingAudius({ genre, limit = 20, time = 'month' } = {}) {
  const tracks = await audiusGet('/tracks/trending', { genre, time, limit: 100 });
  return tracks.filter(isFullTrack).slice(0, limit).map(toSong);
}

async function artistTracksAudius(artistName, limit = 30) {
  const wanted = artistName.trim().toLowerCase();
  const users = await audiusGet('/users/search', { query: artistName, limit: 10 });
  const user = users.find((u) => u.name?.trim().toLowerCase() === wanted);
  if (!user) return { songs: [], image: '' };
  const tracks = await audiusGet(`/users/${user.id}/tracks`, { limit: 100, sort: 'plays' });
  return {
    songs: tracks.filter(isFullTrack).slice(0, limit).map(toSong),
    image: user.profile_picture?.['1000x1000'] || user.profile_picture?.['480x480'] || '',
  };
}

// Адреси потоку для треку: якщо перший вузол не відповідає, пробуємо наступний
const streamUrls = (externalId) => {
  const id = String(externalId || '').replace(/^audius:/, '');
  return HOSTS.map((host) => buildUrl(host, `/tracks/${encodeURIComponent(id)}/stream`).toString());
};

module.exports = { searchAudius, trendingAudius, artistTracksAudius, streamUrls };
