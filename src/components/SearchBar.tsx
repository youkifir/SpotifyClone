import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePlayer } from '../context/usePlayer'
import { useLike } from '../hooks/Uselike'
import { useLanguage } from '../context/LanguageContext'
import type { Song } from '../context/PlayerContext'

const API = 'http://localhost:5000'

interface ApiSong {
  _id: string
  name: string
  artist?: string
  image: string
  file: string
  desc?: string
  duration: string
}

function apiSongToSong(s: ApiSong): Song {
  return {
    id: s._id,
    name: s.name,
    artist: s.artist || '',
    image: s.image?.startsWith('http') ? s.image : `${API}/${s.image}`,
    file: s.file?.startsWith('http') ? s.file : `${API}/${s.file}`,
    desc: s.desc || '',
    duration: s.duration || '0:00',
  }
}

interface SearchBarProps {
  onClose?: () => void
  isMobileMode?: boolean // Проп для переключения поведения на мобилках
}

export default function SearchBar({ onClose, isMobileMode = false }: SearchBarProps) {
  const navigate = useNavigate()
  const { playWithId, addSongs, track, playStatus } = usePlayer()
  const { isLiked, toggleLike } = useLike()
  const { t, language } = useLanguage()

  const getTrackCountLabel = (count: number): string => {
    if (language === 'en') return `${count} ${count === 1 ? t('searchTrack') : t('searchTracks5plus')}`
    if (language === 'ru') {
      if (count === 1) return `${count} ${t('searchTrack')}`
      if (count >= 2 && count <= 4) return `${count} ${t('searchTracks2to4')}`
      return `${count} ${t('searchTracks5plus')}`
    }
    if (count === 1) return `${count} ${t('searchTrack')}`
    if (count >= 2 && count <= 4) return `${count} ${t('searchTracks2to4')}`
    return `${count} ${t('searchTracks5plus')}`
  }

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Song[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [animatingId, setAnimatingId] = useState<string | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Блокировка скролла body на мобилках при открытом поиске во весь экран
  useEffect(() => {
    if (isMobileMode) {
      document.body.style.overflow = 'hidden'
      inputRef.current?.focus() // Сразу даем фокус на мобильных
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobileMode])

  const search = useCallback(async (q: string) => {
    const trimmed = q.trim()
    if (!trimmed) {
      setResults([])
      setIsOpen(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`${API}/api/songs/search?q=${encodeURIComponent(trimmed)}`)
      if (!res.ok) throw new Error(`Статус ${res.status}`)
      const data = await res.json()

      const raw: ApiSong[] = (data.data?.songs || data.data || [])
      const songs: Song[] = raw.slice(0, 8).map(apiSongToSong)

      setResults(songs)
      setIsOpen(true)

      if (songs.length > 0) addSongs(songs)
    } catch (e) {
      setError(t('searchError'))
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [addSongs, t])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => search(query), 400)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [query, search])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      // Игнорируем закрытие по клику вне области, если мы в полноэкранном мобильном режиме
      if (isMobileMode) return;
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [isMobileMode])

  const handlePlay = (song: Song) => {
    playWithId(song.id)
    setIsOpen(false)
    if (onClose) onClose()
  }

  const handleClear = () => {
    setQuery('')
    setResults([])
    setIsOpen(false)
    inputRef.current?.focus()
  }

  const goToSearchPage = () => {
    const trimmed = query.trim()
    if (trimmed) {
      setIsOpen(false)
      navigate(`/search?q=${encodeURIComponent(trimmed)}`)
      if (onClose) onClose()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
      if (onClose) onClose()
    }
    if (e.key === 'Enter') {
      goToSearchPage()
    }
  }

  const handleLike = (e: React.MouseEvent, songId: string) => {
    e.stopPropagation()
    toggleLike(songId)
    setAnimatingId(songId)
    setTimeout(() => setAnimatingId(null), 400)
  }

  return (
    <div ref={containerRef} className={`relative flex-1 min-w-0 ${isMobileMode ? 'h-full flex flex-col' : ''}`}>
      {/* Поле ввода */}
      <div className={`flex items-center gap-2 bg-[#1f1f1f] h-12 rounded-full px-4 border transition shrink-0 ${isOpen && !isMobileMode ? 'border-white' : 'border-transparent'
        } hover:bg-[#2a2a2a] focus-within:border-white`}>

        <button
          onClick={goToSearchPage}
          className="shrink-0 w-6 h-6 flex items-center justify-center text-[#b3b3b3] hover:text-white"
          aria-label={t('searchGoToResults')}
          tabIndex={-1}
        >
          {loading ? (
            <svg className="animate-spin text-[#b3b3b3]" width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          )}
        </button>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={t('searchPlaceholder')}
          className="flex-1 bg-transparent text-sm text-white placeholder-[#b3b3b3] outline-none min-w-0 h-full text-base"
        />

        {query && (
          <button
            onClick={handleClear}
            className="shrink-0 w-8 h-8 flex items-center justify-center text-[#b3b3b3] hover:text-white transition rounded-full hover:bg-white/5 active:scale-95"
            aria-label={t('searchClear')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>

      {/* Выпадающий список */}
      {isOpen && (
        <div className={`bg-[#282828] border border-[#3e3e3e] shadow-2xl overflow-hidden flex flex-col ${isMobileMode
            ? 'flex-1 mt-4 rounded-2xl min-h-0'
            : 'absolute top-[calc(100%+8px)] left-0 right-0 z-50 rounded-xl'
          }`}>

          {error ? (
            <div className="px-4 py-4 text-sm text-red-400">{error}</div>
          ) : results.length === 0 && !loading ? (
            <div className="px-4 py-4 text-sm text-neutral-400">{t('searchNotFound')}</div>
          ) : (
            <>
              {/* Заголовок */}
              <div className="px-4 pt-3 pb-1 flex items-center justify-between shrink-0">
                <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                  {t('searchResults')}
                </span>
                <span className="text-xs text-neutral-500">
                  {getTrackCountLabel(results.length)}
                </span>
              </div>

              {/* Список треков с тач-зонами для мобилок */}
              <ul className={`divide-y divide-[#333333]/30 ${isMobileMode ? 'flex-1 overflow-y-auto' : 'max-h-[380px] overflow-y-auto'
                }`}>
                {results.map((song) => {
                  const isActive = track.id === song.id
                  const isPlaying = isActive && playStatus
                  const liked = isLiked(song.id)
                  const isAnimating = animatingId === String(song.id)

                  return (
                    <li
                      key={song.id}
                      onClick={() => handlePlay(song)}
                      className={`flex items-center gap-3 px-3 py-3 sm:py-2.5 cursor-pointer group transition-colors ${isActive ? 'bg-[#1ed760]/10' : 'hover:bg-[#333333] active:bg-[#3e3e3e]'
                        }`}
                    >
                      {/* Обложка */}
                      <div className="relative shrink-0 w-11 h-11 sm:w-10 sm:h-10">
                        <img
                          src={song.image}
                          alt={song.name}
                          className="w-full h-full rounded object-cover"
                          onError={(e) => {
                            ; (e.target as HTMLImageElement).src =
                              'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="%23333"/></svg>'
                          }}
                        />
                        <div className={`absolute inset-0 rounded flex items-center justify-center bg-black/50 transition-opacity ${isPlaying ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}>
                          {isPlaying ? (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                              <rect x="3" y="4" width="4" height="16" rx="1" />
                              <rect x="10" y="4" width="4" height="16" rx="1" />
                              <rect x="17" y="4" width="4" height="16" rx="1" />
                            </svg>
                          ) : (
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
                              <polygon points="5,3 19,12 5,21" />
                            </svg>
                          )}
                        </div>
                      </div>

                      {/* Текст */}
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold sm:font-medium truncate ${isActive ? 'text-[#1ed760]' : 'text-white'}`}>
                          {song.name}
                        </p>
                        <p className="text-xs text-neutral-400 truncate">
                          {song.artist}
                          {song.desc && (
                            <span className="text-neutral-500"> · {song.desc}</span>
                          )}
                        </p>
                      </div>

                      {/* Длительность */}
                      <span className="text-xs text-neutral-500 shrink-0 tabular-nums">
                        {song.duration}
                      </span>

                      {/* Кнопка лайка (увеличен размер тач-области) */}
                      <button
                        onClick={(e) => handleLike(e, String(song.id))}
                        className={`shrink-0 w-9 h-9 sm:w-7 sm:h-7 flex items-center justify-center rounded-full transition-all ${liked
                            ? 'opacity-100'
                            : 'opacity-60 sm:opacity-0 sm:group-hover:opacity-60 hover:opacity-100!'
                          } ${isAnimating ? 'scale-125' : 'hover:scale-110 active:scale-90'}`}
                        aria-label={liked ? t('removeFromFavorites') : t('addToFavorites')}
                      >
                        <svg
                          width="16" height="16" viewBox="0 0 24 24"
                          fill={liked ? '#1ed760' : 'none'}
                          stroke={liked ? '#1ed760' : '#b3b3b3'}
                          strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                          className="transition-all duration-200"
                        >
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                      </button>
                    </li>
                  )
                })}
              </ul>

              {/* Ссылка на полную страницу результатов */}
              <div
                onClick={goToSearchPage}
                className="px-4 py-3 sm:py-2.5 border-t border-[#3e3e3e] flex items-center justify-between cursor-pointer hover:bg-[#333] active:bg-[#3e3e3e] transition-colors group shrink-0"
              >
                <p className="text-xs text-neutral-400 group-hover:text-white transition-colors truncate pr-2">
                  {t('searchShowAll').replace('{query}', query.trim())}
                </p>
                <svg className="shrink-0" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#b3b3b3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}