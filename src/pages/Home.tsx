import { useEffect, useState, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getRecentlyPlayed, removeRecentlyPlayedItem, type RecentlyPlayedItem } from '../hooks/useRecentlyPlayed'
import { useAuth } from '../context/AuthContext'
import Card from '../components/Card'
import CollageCard from '../components/CollageCard'
import { usePlayer } from '../context/usePlayer'
import { useLanguage } from '../context/LanguageContext'
import { useNavigate } from 'react-router-dom'
import { COVER_FALLBACK, resolveImage } from '../utils/image'
import { useCoverColor } from '../hooks/useCoverColor'
import { ChevronLeftIcon, ChevronRightIcon, HeartIcon } from '../components/icons'

const API = 'http://localhost:5000'

type HomeFilter = 'all' | 'playlists' | 'tracks' | 'artists'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Исправлено: Описаны все пропсы, которые передаются в ScrollSection в JSX ниже
interface ScrollSectionProps {
  title: string
  children: React.ReactNode
  isEmpty: boolean
  emptyText: string
  isLoading?: boolean
  error?: string | null
  onRetry?: () => void
}

function ScrollSection({
  title,
  children,
  isEmpty,
  emptyText,
  isLoading,
  error,
  onRetry
}: ScrollSectionProps) {
  const { t } = useLanguage()
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(false)

  const checkScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    setCanLeft(el.scrollLeft > 4)
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    checkScroll()
    el.addEventListener('scroll', checkScroll, { passive: true })
    const ro = new ResizeObserver(checkScroll)
    ro.observe(el)
    return () => { el.removeEventListener('scroll', checkScroll); ro.disconnect() }
  }, [checkScroll, children])

  const scroll = (dir: 'left' | 'right') => {
    const el = scrollRef.current
    if (!el) return
    el.scrollBy({ left: dir === 'left' ? -el.clientWidth * 0.75 : el.clientWidth * 0.75, behavior: 'smooth' })
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-xl md:text-2xl font-bold text-white">{title}</h2>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => scroll('left')}
            disabled={!canLeft}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200
              ${canLeft ? 'bg-black/50 hover:bg-[#2a2a2a] text-white cursor-pointer' : 'text-white/25 cursor-default'}`}
          >
            <ChevronLeftIcon size={16} />
          </button>
          <button
            onClick={() => scroll('right')}
            disabled={!canRight}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200
              ${canRight ? 'bg-black/50 hover:bg-[#2a2a2a] text-white cursor-pointer' : 'text-white/25 cursor-default'}`}
          >
            <ChevronRightIcon size={16} />
          </button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-zinc-400 text-sm pl-1">{t ? t('loading' as any) : 'Loading...'}</p>
      ) : error ? (
        <div className="flex items-center gap-3 pl-1">
          <p className="text-red-500 text-sm">{error}</p>
          {onRetry && (
            <button onClick={onRetry} className="text-xs text-[#1ed760] hover:underline cursor-pointer">
              Retry
            </button>
          )}
        </div>
      ) : isEmpty ? (
        <p className="text-zinc-400 text-sm pl-1">{emptyText}</p>
      ) : (
        <div
          ref={scrollRef}
          className="flex overflow-x-auto no-scrollbar -mx-3"
        >
          {children}
        </div>
      )}
    </section>
  )
}

interface Artist {
  name: string
  songCount: number
  totalPlays: number
  image: string
}

function ArtistCard({ artist }: { artist: Artist }) {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const imgSrc = resolveImage(artist.image)

  return (
    <div
      onClick={() => navigate(`/artist/${encodeURIComponent(artist.name)}`)}
      className="w-36 sm:w-46 shrink-0 rounded-md p-3 cursor-pointer group card-hover"
    >
      <div className="relative mx-auto w-full aspect-square rounded-full overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.5)] mb-2">
        <img
          src={imgSrc}
          alt={artist.name}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(artist.name)}&background=1db954&color=000&size=200&bold=true`
          }}
        />
      </div>

      <p className="text-base text-white truncate">{artist.name}</p>
      <p className="text-sm text-[#b3b3b3]">{t('artistLabel2' as any)}</p>
    </div>
  )
}

function Home() {
  const { track, playStatus, playWithId, songsData } = usePlayer()
  const { t } = useLanguage()
  const { user, token } = useAuth()

  // Исправлено: Добавлены недостающие стейты
  const [albumsData, setAlbumsData] = useState<any[]>([])
  const [albumsLoading, setAlbumsLoading] = useState(false)
  const [albumsError, setAlbumsError] = useState<string | null>(null)

  const [artists, setArtists] = useState<Artist[]>([])
  const [artistsLoading, setArtistsLoading] = useState(false)
  const [artistsError, setArtistsError] = useState<string | null>(null)

  const [shuffledSongs, setShuffledSongs] = useState<any[]>([])
  const [songsLoading, setSongsLoading] = useState(false)

  const [recentItems, setRecentItems] = useState<RecentlyPlayedItem[]>([])
  const [filter, setFilter] = useState<HomeFilter>('all')
  const [hovered, setHovered] = useState<string | null>(null)

  const shortcuts = [
    ...recentItems,
    ...albumsData
      .filter((a) => !recentItems.some((r) => r.id === a.id))
      .map((a) => ({ id: a.id, type: 'album', name: a.name, image: a.image, isLikedSongs: false })),
  ].slice(0, 8)
  // Фон угорі підхоплює колір обкладинки під курсором
  const heroColor = useCoverColor(hovered ?? resolveImage(shortcuts.find((i) => i.image)?.image))

  // Исправлено: Вместо неопределенного apiFetch используем встроенный fetch
  const [recPlaylists, setRecPlaylists] = useState<any[]>([])

  const fetchAlbums = useCallback(async () => {
    setAlbumsLoading(true)
    setAlbumsError(null)
    try {
      const albumsRes = await fetch(`${API}/api/albums/daily`)
      if (!albumsRes.ok) throw new Error('Failed to load')
      const albumsJson = await albumsRes.json()
      const albums: any[] = (albumsJson.data || albumsJson || []).map((a: any) => ({ ...a, id: String(a._id || a.id) }))
      setAlbumsData(albums)
    } catch (err) {
      const isOffline = !navigator.onLine
      setAlbumsError(isOffline ? t('errorNetwork' as any) : t('errorLoadAlbums' as any))
    } finally {
      setAlbumsLoading(false)
    }
  }, [t])

  const fetchRecommended = useCallback(async () => {
    if (!token) return
    try {
      const r = await fetch(`${API}/api/playlists/recommended`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!r.ok) return
      const res = await r.json()
      setRecPlaylists(res.data || [])
    } catch { /* тихо */ }
  }, [token])

  const fetchArtists = useCallback(async () => {
    setArtistsLoading(true)
    setArtistsError(null)
    try {
      const r = await fetch(`${API}/api/songs/top-artists?limit=20`)
      if (!r.ok) throw new Error('Failed to load')
      const res = await r.json()
      setArtists(res.data || [])
    } catch (err) {
      const isOffline = !navigator.onLine
      setArtistsError(isOffline ? t('errorNetwork' as any) : t('errorGeneric' as any))
    } finally {
      setArtistsLoading(false)
    }
  }, [t])

  useEffect(() => { fetchAlbums() }, [fetchAlbums])
  useEffect(() => { fetchArtists() }, [fetchArtists])
  useEffect(() => { fetchRecommended() }, [fetchRecommended])

  // Логика загрузки песен з фіксацією порядку в localStorage
  useEffect(() => {
    if (songsData && songsData.length > 0) {
      setSongsLoading(false)
      const CACHE_KEY = 'home_shuffled_songs'
      try {
        const cached = localStorage.getItem(CACHE_KEY)
        if (cached) {
          const cachedIds: string[] = JSON.parse(cached)
          // Відновлюємо порядок з кешу
          const songMap = new Map(songsData.map((s: any) => [String(s.id || s._id), s]))
          const ordered = cachedIds
            .map(id => songMap.get(id))
            .filter(Boolean) as any[]
          // Додаємо нові пісні яких ще не було в кеші
          const cachedSet = new Set(cachedIds)
          const newSongs = songsData.filter((s: any) => !cachedSet.has(String(s.id || s._id)))
          setShuffledSongs([...ordered, ...shuffle(newSongs)])
        } else {
          const shuffled = shuffle(songsData)
          const ids = shuffled.map((s: any) => String(s.id || s._id))
          localStorage.setItem(CACHE_KEY, JSON.stringify(ids))
          setShuffledSongs(shuffled)
        }
      } catch {
        setShuffledSongs(shuffle(songsData))
      }
    } else {
      setSongsLoading(true)
    }
  }, [songsData])

  // Обновляем список недавно прослушанных + чистим удалённые плейлисты/альбомы
  useEffect(() => {
    let cancelled = false

    async function loadAndValidate() {
      const items = getRecentlyPlayed(user?.id)
      if (items.length === 0) {
        if (!cancelled) setRecentItems([])
        return
      }

      const checks = await Promise.all(
        items.map(async (item) => {
          // Liked Songs и артисты не удаляются как отдельные сущности — считаем валидными
          if (item.isLikedSongs || item.type === 'artist') {
            return { item, valid: true }
          }
          try {
            const endpoint = item.type === 'playlist' ? 'playlists' : 'albums'
            const res = await fetch(`${API}/api/${endpoint}/${item.id}`, {
              headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            })
            // 404 / 410 — плейлист удалён
            if (res.status === 404 || res.status === 410) {
              return { item, valid: false }
            }
            return { item, valid: true }
          } catch {
            // сетевая ошибка / офлайн — не удаляем, чтобы не потерять валидные записи
            return { item, valid: true }
          }
        })
      )

      if (cancelled) return

      const valid = checks.filter((c) => c.valid).map((c) => c.item)
      const removedIds = checks.filter((c) => !c.valid).map((c) => c.item.id)

      // persist: убираем протухшие записи из localStorage
      removedIds.forEach((id) => removeRecentlyPlayedItem(user?.id, id))

      setRecentItems(valid.slice(0, 8))
    }

    loadAndValidate()
    return () => {
      cancelled = true
    }
  }, [user?.id, token])

  return (
    <div
      className="home-hero -m-3 sm:-m-5 p-3 sm:p-5 flex flex-col gap-6 sm:gap-8"
      style={{ '--hero': heroColor } as React.CSSProperties}
    >

      {/* ── Фільтри ── */}
      <div className="flex gap-2">
        {([
          ['all', t('chipAll')],
          ['playlists', t('sidebarTabPlaylists')],
          ['tracks', t('chipTracks')],
          ['artists', t('sidebarTabArtists')],
        ] as [HomeFilter, string][]).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            aria-pressed={filter === key}
            className={`h-8 px-3 rounded-full text-sm cursor-pointer transition-colors ${filter === key ? 'bg-white text-black' : 'bg-white/10 text-white hover:bg-white/15'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Швидкий доступ: недавнє, а якщо його мало, то добірки ── */}
      {filter === 'all' && shortcuts.length > 0 && (
        <section aria-label={t('recentlyPlayed' as any)} className="grid grid-cols-2 2xl:grid-cols-4 gap-2" onMouseLeave={() => setHovered(null)}>
          {shortcuts.map((item) => (
            <Link
              key={`${item.type}-${item.id}`}
              to={item.type === 'playlist' ? `/playlist/${item.id}` : item.type === 'album' ? `/album/${item.id}` : `/artist/${encodeURIComponent(item.name)}`}
              onMouseEnter={() => setHovered(resolveImage(item.image) || null)}
              className="flex items-center bg-white/10 hover:bg-white/20 rounded overflow-hidden transition-colors h-12 sm:h-16"
            >
              {item.isLikedSongs ? (
                <span className="h-full aspect-square shrink-0 flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #450af5, #c4efd9)' }}>
                  <HeartIcon size={22} filled />
                </span>
              ) : (
                <img src={resolveImage(item.image) || COVER_FALLBACK} alt="" className="h-full aspect-square object-cover shrink-0" />
              )}
              <span className="text-white text-sm sm:text-base font-bold line-clamp-2 leading-tight px-3">
                {item.isLikedSongs ? t('likedSongsTitle') : item.name}
              </span>
            </Link>
          ))}
        </section>
      )}

      {/* Playlists for you — рекомендовані плейлисти + альбоми */}
      {(filter === 'all' || filter === 'playlists') && <ScrollSection
        title={t('playlists' as any)}
        isEmpty={recPlaylists.length === 0 && albumsData.length === 0}
        emptyText={t('noAvailablePlaylists' as any)}
        isLoading={albumsLoading}
        error={albumsError}
        onRetry={fetchAlbums}
      >
        {/* Спочатку рекомендовані плейлисти (з БД, справжні) */}
        {recPlaylists.map((pl: any) => (
          <CollageCard
            key={pl._id}
            to={`/playlist/${pl._id}`}
            id={pl._id}
            type="playlist"
            songs={pl.songs || []}
            fallbackImage={pl.image}
            name={pl.name}
            desc={pl.description || ''}
          />
        ))}
        {/* Потім альбоми */}
        {albumsData.map((album) => (
          <CollageCard
            key={album.id}
            to={`/album/${album.id}`}
            id={album.id}
            type="album"
            fallbackImage={album.image}
            name={album.name}
            desc={album.desc}
          />
        ))}
      </ScrollSection>}

      {/* Раздел треков */}
      {(filter === 'all' || filter === 'tracks') && <ScrollSection
        title={t('popularTracks' as any)}
        isEmpty={shuffledSongs.length === 0}
        emptyText={t('noAvailableTracks' as any)}
        isLoading={songsLoading}
      >
        {shuffledSongs.map((song, i) => (
          <Card
            key={`${song.id}-${i}`}
            image={resolveImage(song.image)}
            name={song.name}
            desc={song.artist || song.desc}
            onClick={() => playWithId(song.id)}
            isActive={track && track.id === song.id && playStatus}
            songId={song.id}
          />
        ))}
      </ScrollSection>}

      {/* Раздел исполнителей */}
      {(filter === 'all' || filter === 'artists') && <ScrollSection
        title={t('popularArtists' as any)}
        isEmpty={artists.length === 0}
        emptyText={t('noArtists' as any)}
        isLoading={artistsLoading}
        error={artistsError}
        onRetry={fetchArtists}
      >
        {artists.map((artist) => (
          <ArtistCard key={artist.name} artist={artist} />
        ))}
      </ScrollSection>}

    </div>
  )
}

export default Home