import { useEffect, useMemo, useState, useCallback, useRef } from 'react'
import { useParams, useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePlayer } from '../context/usePlayer'
import PlayButton from '../components/PlayButton'
import { ClockIcon, HeartIcon, PauseIcon, PlayIcon } from '../components/icons'
import { useCoverColor } from '../hooks/useCoverColor'
import { COVER_FALLBACK } from '../utils/image'
import EditPlaylistModal from '../components/EditPlaylistModal'
import AddSongsModal, { type ApiSong } from '../components/AddSongsModal'
import { durationToSeconds } from '../utils/parseDuration'
import type { Playlist } from '../components/CreatePlaylistModal'
import { apiFetch, isOfflineError } from '../utils/apiError'
import { ErrorScreen, LoadingScreen } from '../components/StateScreen'
import { useLanguage } from '../context/LanguageContext'
import { addRecentlyPlayed } from '../hooks/useRecentlyPlayed'
import { onLikeChanged } from '../hooks/Uselike'
import { onPlaylistSongAdded } from '../components/AddToPlaylistMenu'

interface PlaylistDetail extends Omit<Playlist, 'songs'> {
  songs: ApiSong[]
  isLikedSongs?: boolean
}

type SortKey = 'dateAdded' | 'name' | 'artist' | 'album' | 'duration'
type SortDirection = 'asc' | 'desc'

const API_BASE = 'http://localhost:5000/api'

const resolveUrl = (path: string) => {
  if (!path) return ''
  return path.startsWith('http') || path.startsWith('data:') ? path : `http://localhost:5000/${path}`
}

function PlaylistPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { token, user } = useAuth()
  const { t } = useLanguage()
  const { track, playStatus, playWithId, play, pause, refreshSongs, setQueue, clearQueue, addSongs } = usePlayer()

  // Исправлено: Удалено дублирующееся объявление const { t } = useLanguage()
  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [albumNames, setAlbumNames] = useState<Record<string, string>>({})

  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('dateAdded')
  const [sortDir, setSortDir] = useState<SortDirection>('desc')

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)
  
  // Исправлено: Добавлен недостающий стейт для копирования ссылки
  const [copied, setCopied] = useState(false)

  // Исправлено: Заглушка для previewData (если данные передаются, например, из роутера, можно брать их оттуда)
  const previewData: any = null

  // Редагувати плейліст (перейменування, обкладинка, приватність, додавання/видалення треків,
  // зміна порядку, видалення плейліста) може тільки власник плейліста або адмін.
  const canEdit = !!user && !!playlist && (
    user.role === 'admin' ||
    String(
      typeof playlist.owner === 'string'
        ? playlist.owner
        : (playlist.owner as any)?._id ?? playlist.owner
    ) === String(user.id)
  )

  // ── Drag & Drop ────────────────────────────────────────────
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const dragSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleDragStart = (e: React.DragEvent, songId: string) => {
    if (!canEdit) { e.preventDefault(); return }
    setDraggedId(songId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent, songId: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (songId !== dragOverId) setDragOverId(songId)
  }

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault()
    if (!canEdit || !draggedId || draggedId === targetId || !playlist) return

    const songs = [...playlist.songs]
    const fromIdx = songs.findIndex(s => s._id === draggedId)
    const toIdx   = songs.findIndex(s => s._id === targetId)
    if (fromIdx === -1 || toIdx === -1) return

    // Переставляем
    const [moved] = songs.splice(fromIdx, 1)
    songs.splice(toIdx, 0, moved)
    setPlaylist(prev => prev ? { ...prev, songs } : prev)

    setDraggedId(null)
    setDragOverId(null)

    // Сохраняем на сервере с дебаунсом 600ms
    if (dragSaveTimer.current) clearTimeout(dragSaveTimer.current)
    dragSaveTimer.current = setTimeout(async () => {
      try {
        await fetch(`${API_BASE}/playlists/${playlist._id}/reorder`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ songIds: songs.map(s => s._id) }),
        })
      } catch { /* игнорируем — порядок уже обновлен локально */ }
    }, 600)
  }

  const handleDragEnd = () => { setDraggedId(null); setDragOverId(null) }
  const [wasDeleted, setWasDeleted] = useState(false)

  // Если это preview — строим playlist из state
  useEffect(() => {
    if (!previewData) return
    const songs: ApiSong[] = (previewData.songs || []).map((s: any) => ({
      _id: s._id,
      name: s.name,
      artist: s.artist || '',
      image: s.image || '',
      file: s.file || '',
      desc: s.desc || '',
      duration: s.duration || '0:00',
      album: s.album || null,
    }))
    setPlaylist({
      _id: 'preview',
      name: previewData.name,
      description: previewData.description || '',
      image: songs[0]?.image || '',
      owner: '',
      songs,
      isPublic: false,
      isLikedSongs: false,
    } as any)
    setLoading(false)
  }, [previewData])

  // загрузка плейлиста
  const fetchPlaylist = useCallback(async (silent = false) => {
    if (!token || !id) return
    if (!silent) setLoading(true)
    setNotFound(false)
    setFetchError(null)
    setOffline(false)
    try {
      const response = await apiFetch(`${API_BASE}/playlists/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const resData = await response.json()
      const loadedPlaylist = resData.data || resData
      setPlaylist(loadedPlaylist)

      // Помечаем плейлист как "недавно прослушанный"
      if (loadedPlaylist?._id) {
        addRecentlyPlayed(user?.id, {
          id: loadedPlaylist._id,
          type: 'playlist',
          name: loadedPlaylist.name,
          desc: loadedPlaylist.isLikedSongs
            ? ''
            : `${t('playlistLabel2')} • ${loadedPlaylist.songs?.length ?? 0} ${loadedPlaylist.songs?.length === 1 ? t('playlistTrackCount1' as any) : t('playlistTracksCount' as any)}`,
          image: loadedPlaylist.image ? resolveUrl(loadedPlaylist.image) : '',
          isLikedSongs: !!loadedPlaylist.isLikedSongs,
        })
      }
    } catch (error) {
      console.error('Помилка завантаження плейлиста:', error)
      if (isOfflineError(error)) {
        setOffline(true)
      } else {
        setFetchError(t('errorLoadPlaylist' as any))
      }
    } finally {
      setLoading(false)
    }
  }, [id, token, user?.id, t])

  useEffect(() => {
    fetchPlaylist()
  }, [fetchPlaylist])

  // Обновляем список после лайка или добавления
  useEffect(() => {
    const unsubLike = onLikeChanged(() => fetchPlaylist(true))
    const unsubAdd = onPlaylistSongAdded((playlistId) => {
      if (!playlistId || playlistId === id) fetchPlaylist(true)
    })
    return () => { unsubLike(); unsubAdd() }
  }, [fetchPlaylist, id])

  // резолвим названия альбомов
  useEffect(() => {
    apiFetch(`${API_BASE}/albums`)
      .then(r => r.json())
      .then(resData => {
        const list = Array.isArray(resData) ? resData : resData.data || []
        const map: Record<string, string> = {}
        for (const album of list) {
          map[album._id || album.id] = album.name
        }
        setAlbumNames(map)
      })
      .catch(() => {/* non-critical */})
  }, [])

  const existingSongIds = useMemo(
    () => new Set((playlist?.songs || []).map((s) => s._id)),
    [playlist]
  )

  const visibleSongs = useMemo(() => {
    if (!playlist) return []

    const withIndex = playlist.songs.map((song, index) => ({ song, index }))

    const query = search.trim().toLowerCase()
    const filtered = query
      ? withIndex.filter(({ song }) => song.name.toLowerCase().includes(query))
      : withIndex

    const dir = sortDir === 'asc' ? 1 : -1

    const sorted = [...filtered].sort((a, b) => {
      switch (sortKey) {
        case 'name':
          return a.song.name.localeCompare(b.song.name) * dir
        case 'artist':
          return (a.song.artist || '').localeCompare(b.song.artist || '') * dir
        case 'album': {
          const albumA = albumNames[a.song.album || ''] || ''
          const albumB = albumNames[b.song.album || ''] || ''
          return albumA.localeCompare(albumB) * dir
        }
        case 'duration':
          return (durationToSeconds(a.song.duration) - durationToSeconds(b.song.duration)) * dir
        case 'dateAdded':
        default:
          return (a.index - b.index) * dir
      }
    })

    return sorted.map((item) => item.song)
  }, [playlist, search, sortKey, sortDir, albumNames])

  // Конвертируем ApiSong в структуру для плеера
  const toPlayerSong = useCallback((s: ApiSong) => ({
    id: s._id,
    name: s.name,
    image: resolveUrl(s.image),
    file: s.file || '',
    desc: s.desc || '',
    duration: s.duration || '0:00',
    artist: s.artist,
    lyrics: (s as any).lyrics,
  }), [])

  // Установка очереди плеера
  useEffect(() => {
    if (!playlist || visibleSongs.length === 0) return
    const playerSongs = visibleSongs.map(toPlayerSong)
    addSongs(playerSongs)
    setQueue(playerSongs)
    return () => { clearQueue() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playlist?._id, visibleSongs])

  const handleRemoveSong = async (songId: string) => {
    if (!token || !id || !canEdit) return
    setRemovingId(songId)
    try {
      const response = await fetch(`${API_BASE}/playlists/${id}/songs/${songId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        setPlaylist((prev) => (prev ? { ...prev, songs: prev.songs.filter((s) => s._id !== songId) } : prev))
      }
    } catch (error) {
      console.error('Помилка видалення треку:', error)
    } finally {
      setRemovingId(null)
    }
  }

  const handleSharePlaylist = async () => {
    if (!playlist) return
    const shareUrl = `${window.location.origin}/playlist/${playlist._id}`
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Не вдалося скопіювати посилання:', error)
    }
  }

  const handleSongAdded = (song: ApiSong) => {
    setPlaylist((prev) => (prev ? { ...prev, songs: [...prev.songs, song] } : prev))
    refreshSongs()
  }

  const handlePlaylistUpdated = (updated: Playlist) => {
    setPlaylist((prev) => (prev ? { ...prev, name: updated.name, image: updated.image } : prev))
  }

  const handlePlaylistDeleted = () => {
    setIsEditOpen(false)
    setWasDeleted(true)
  }

  const handlePlayAll = () => {
    if (visibleSongs.length === 0) return
    const playerSongs = visibleSongs.map(toPlayerSong)
    setQueue(playerSongs)
    // Исправлено: Добавлена безопасная проверка на существование track через ?.id
    const isCurrentInPlaylist = visibleSongs.some((s) => s._id === track?.id)
    if (isCurrentInPlaylist) {
      playStatus ? pause() : play()
    } else {
      playWithId(visibleSongs[0]._id)
    }
  }

  // Без власної обкладинки беремо обкладинку першого треку
  const coverUrl = resolveUrl(playlist?.image || playlist?.songs[0]?.image || '')
  const coverColor = useCoverColor(coverUrl)

  if (wasDeleted) return <Navigate to="/" replace />
  if (loading) return <LoadingScreen message={t('loadingPlaylist' as any)} />
  if (offline) return <ErrorScreen message={t('offlineError' as any)} onRetry={() => fetchPlaylist()} />
  if (fetchError) return <ErrorScreen message={fetchError} onRetry={() => fetchPlaylist()} />
  if (notFound || !playlist) return <Navigate to="/" replace />

  // Исправлено: Безопасный вызов track?.id
  const isPlaylistPlaying = playStatus && visibleSongs.some((s) => s._id === track?.id)

  return (
    <div style={{ '--hero': playlist.isLikedSongs ? '#5038a0' : coverColor } as React.CSSProperties}>
      {/* Шапка плейлиста */}
      <div className="page-hero -mx-3 sm:-mx-5 -mt-3 sm:-mt-5 flex flex-col sm:flex-row items-center sm:items-end gap-4 sm:gap-6 p-4 sm:p-6 pt-12 sm:pt-20">
        <button
          onClick={() => !previewData && canEdit && setIsEditOpen(true)}
          disabled={!canEdit}
          className={`w-40 h-40 sm:w-56 sm:h-56 shrink-0 rounded shadow-[0_4px_60px_rgba(0,0,0,0.5)] overflow-hidden relative ${previewData || !canEdit ? 'cursor-default' : 'group'}`}
          title={previewData || !canEdit ? '' : t('playlistEditTitle' as any)}
        >
          {playlist.isLikedSongs ? (
            <span className="w-full h-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #450af5, #c4efd9)' }}>
              <HeartIcon size={88} filled />
            </span>
          ) : (
            <img src={coverUrl || COVER_FALLBACK} alt="" className="w-full h-full object-cover" />
          )}
          {!previewData && canEdit && (
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-sm font-semibold">
              {t('playlistEditHover' as any)}
            </div>
          )}
        </button>
        <div className="text-center sm:text-left min-w-0">
          <p className="text-sm font-medium">{t('playlistLabel2')}</p>
          <h1 className="text-3xl sm:text-5xl 2xl:text-7xl font-extrabold tracking-tight text-white leading-tight my-2 line-clamp-2 [overflow-wrap:anywhere]">{playlist.isLikedSongs ? t('likedSongsTitle') : playlist.name}</h1>
          <p className="text-white/80 text-sm">{playlist.songs.length} {playlist.songs.length === 1 ? t('playlistTrackCount1' as any) : t('playlistTracksCount' as any)}</p>
        </div>
      </div>

      {/* Кнопки управления */}
      <div className="page-actions -mx-3 sm:-mx-5 flex flex-wrap items-center gap-3 sm:gap-4 px-4 sm:px-6 py-6">
        <PlayButton playing={isPlaylistPlaying} onClick={handlePlayAll} size={56} disabled={visibleSongs.length === 0} />

        <button
          onClick={() => setIsAddOpen(true)}
          className={`bg-transparent border border-zinc-600 text-white text-sm font-semibold px-4 py-2 rounded-full hover:border-white transition-colors ${previewData || !canEdit ? 'hidden' : ''}`}
        >
          + {t('playlistAddTracksBtn' as any)}
        </button>

        <button
          onClick={() => setIsEditOpen(true)}
          className={`text-zinc-400 hover:text-white text-sm font-semibold transition-colors ${previewData || !canEdit ? 'hidden' : ''}`}
        >
          {t('playlistEditBtn' as any)}
        </button>

        <button
          onClick={handleSharePlaylist}
          className={`text-sm font-semibold px-4 py-2 rounded-full border transition-colors ${copied
              ? 'bg-[#1ed760] border-[#1ed760] text-black'
              : 'bg-transparent border-zinc-600 text-white hover:border-white'
            }`}
        >
          {copied ? t('playlistCopied' as any) : t('playlistShareBtn' as any)}
        </button>

        <div className="flex-1 min-w-2" />

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('playlistSearchPlaceholder' as any)}
          className="bg-[#242424] border border-zinc-700 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:border-white transition-colors w-full sm:w-56"
        />

        <div className="flex items-center gap-2">
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="bg-[#242424] border border-zinc-700 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:border-white transition-colors"
          >
            <option value="dateAdded">{t('playlistSortDateAdded' as any)}</option>
            <option value="name">{t('playlistSortName' as any)}</option>
            <option value="artist">{t('playlistSortArtist' as any)}</option>
            <option value="album">{t('playlistSortAlbum' as any)}</option>
            <option value="duration">{t('playlistSortDuration' as any)}</option>
          </select>
          <button
            onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
            title={sortDir === 'asc' ? t('playlistSortAsc' as any) : t('playlistSortDesc' as any)}
            className="w-9 h-9 shrink-0 flex items-center justify-center rounded-md bg-[#242424] border border-zinc-700 text-white hover:border-zinc-500 transition-colors"
          >
            {sortDir === 'asc' ? '↑' : '↓'}
          </button>
        </div>
      </div>

      {/* Треклист */}
      <div className="px-1 sm:px-2">
        {playlist.songs.length === 0 ? (
          <div className="text-center py-12 text-zinc-400">
            <p className="mb-4">{t('playlistEmptyText' as any)}</p>
            {canEdit && (
              <button
                onClick={() => setIsAddOpen(true)}
                className="bg-white text-black text-sm font-bold px-5 py-2 rounded-full hover:scale-105 transition"
              >
                {t('playlistAddTracksBtn' as any)}
              </button>
            )}
          </div>
        ) : visibleSongs.length === 0 ? (
          <p className="text-zinc-400 text-sm px-4 py-8 text-center">{t('playlistSearchEmpty' as any)} «{search}»</p>
        ) : (
          <>
            <div className="grid grid-cols-[16px_minmax(0,1fr)_24px_40px] sm:grid-cols-[16px_minmax(0,4fr)_minmax(0,2fr)_24px_56px] md:grid-cols-[16px_minmax(0,4fr)_minmax(0,2fr)_minmax(0,2fr)_24px_56px] gap-2 sm:gap-4 px-2 sm:px-4 py-2 text-neutral-400 text-sm border-b border-[#2a2a2a]">
              <span>#</span>
              <span>{t('playlistColName' as any)}</span>
              <span className="hidden sm:block">{t('playlistColArtist' as any)}</span>
              <span className="hidden md:block">{t('playlistColAlbum' as any)}</span>
              <span></span>
              <ClockIcon size={16} aria-label={t('durationAria' as any)} className="justify-self-end" />
            </div>
            <div className="mt-2">
              {visibleSongs.map((song, index) => {
                // Исправлено: Безопасное сравнение с id активного трека
                const isActive = track?.id === song._id
                const isActivePlaying = isActive && playStatus

                return (
                  <div
                    key={song._id}
                    draggable={!search && canEdit}
                    onDragStart={e => handleDragStart(e, song._id)}
                    onDragOver={e => handleDragOver(e, song._id)}
                    onDrop={e => handleDrop(e, song._id)}
                    onDragEnd={handleDragEnd}
                    onClick={() => {
                      if (isActive) {
                        if (playStatus) pause()
                        else play()
                      } else {
                        playWithId(song._id)
                      }
                    }}
                    className={`grid grid-cols-[16px_minmax(0,1fr)_24px_40px] sm:grid-cols-[16px_minmax(0,4fr)_minmax(0,2fr)_24px_56px] md:grid-cols-[16px_minmax(0,4fr)_minmax(0,2fr)_minmax(0,2fr)_24px_56px] gap-2 sm:gap-4 px-2 sm:px-4 py-2 rounded-md hover:bg-white/10 cursor-pointer group transition-all ${
                      draggedId === song._id ? 'opacity-40 scale-[0.98]' :
                      dragOverId === song._id ? 'border-t-2 border-[#1ed760]' : ''
                    } ${isActive ? 'text-[#1ed760]' : 'text-neutral-300'}`}
                  >
                    <span className="self-center text-sm relative w-4 h-4">
                      <span className={`${isActivePlaying ? 'hidden' : 'group-hover:hidden'}`}>{index + 1}</span>
                      <span className={`absolute inset-0 items-center justify-center text-white ${isActivePlaying ? 'flex' : 'hidden group-hover:flex'}`}>
                        {isActivePlaying ? <PauseIcon size={14} className="text-[#1ed760]" /> : <PlayIcon size={14} />}
                      </span>
                    </span>
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={resolveUrl(song.image)} alt={song.name} className="w-10 h-10 rounded object-cover shrink-0" />
                      <span className={`text-base truncate ${isActive ? 'text-[#1ed760]' : 'text-white'}`}>
                        {song.name}
                      </span>
                    </div>
                    <span
                      className="hidden sm:block self-center text-sm truncate hover:underline hover:text-white"
                      onClick={(e) => {
                        e.stopPropagation()
                        if (song.artist) navigate(`/artist/${encodeURIComponent(song.artist)}`)
                      }}
                    >
                      {song.artist || '—'}
                    </span>
                    <span className="hidden md:block self-center text-sm truncate">
                      {(song.album && albumNames[song.album]) || '—'}
                    </span>
                    {!previewData && canEdit ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRemoveSong(song._id)
                        }}
                        disabled={removingId === song._id}
                        title={t('removeFromPlaylist' as any)}
                        aria-label={t('removeFromPlaylist' as any)}
                        className="w-6 h-6 self-center flex items-center justify-center rounded-full text-zinc-500 hover:text-red-400 hover:bg-white/10 opacity-0 group-hover:opacity-100 transition disabled:opacity-50"
                      >
                        <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5" stroke="currentColor" strokeWidth="2">
                          <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6h16Z" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    ) : <span />}
                    <span className="self-center text-sm justify-self-end">{song.duration}</span>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>

      <EditPlaylistModal
        isOpen={isEditOpen}
        playlist={playlist}
        onClose={() => setIsEditOpen(false)}
        onSaved={handlePlaylistUpdated}
        onDeleted={handlePlaylistDeleted}
      />

      <AddSongsModal
        isOpen={isAddOpen}
        playlistId={playlist._id}
        existingSongIds={existingSongIds}
        onClose={() => setIsAddOpen(false)}
        onAdded={handleSongAdded}
      />
    </div>
  )
}

export default PlaylistPage