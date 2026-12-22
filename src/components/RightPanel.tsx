import { Link } from 'react-router-dom'
import { usePlayer } from '../context/usePlayer'
import { useLanguage } from '../context/LanguageContext'
import { useLike } from '../hooks/Uselike'
import { useCoverColor } from '../hooks/useCoverColor'
import { resolveImage } from '../utils/image'
import type { Song } from '../context/PlayerContext'
import { CloseIcon, HeartIcon, MicIcon, PauseIcon, PlayIcon } from './icons'

export type RightPanelView = 'now' | 'queue'

interface RightPanelProps {
  view: RightPanelView
  onViewChange: (view: RightPanelView) => void
  onClose: () => void
}

const QUEUE_LIMIT = 50

/** Права колонка: «Зараз грає» та черга. На вузьких екранах відкривається поверх сторінки. */
function RightPanel({ view, onViewChange, onClose }: RightPanelProps) {
  const { track, _hasTrack, playStatus, activeQueue, play, pause, playWithId, setIsFullScreen } = usePlayer()
  const { t } = useLanguage()
  const { isLiked, toggleLike } = useLike()
  const cover = resolveImage(track.image)
  const color = useCoverColor(cover)

  const currentIndex = activeQueue.findIndex((s) => s.id === track.id)
  const upNext = activeQueue.slice(currentIndex + 1, currentIndex + 1 + QUEUE_LIMIT)
  const liked = isLiked(track.id)

  const renderRow = (song: Song, active = false) => (
    <button
      key={song.id}
      type="button"
      onClick={() => { if (!active) playWithId(song.id); else if (playStatus) pause(); else play() }}
      className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-white/10 text-left cursor-pointer group"
    >
      <span className="relative w-12 h-12 shrink-0">
        <img src={resolveImage(song.image)} alt="" className="w-full h-full rounded object-cover" />
        <span className="absolute inset-0 rounded bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          {active && playStatus ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] truncate ${active ? 'text-[#1ed760]' : 'text-white'}`}>{song.name}</span>
        <span className="block text-sm text-[#b3b3b3] truncate">{song.artist || song.desc}</span>
      </span>
    </button>
  )

  // Поки нічого не грає, не займаємо місце порожньою панеллю
  if (view === 'now' && !_hasTrack) return null

  return (
    <>
      <div onClick={onClose} className="xl:hidden fixed inset-0 bg-black/60 z-50" />
      <aside
        className="fixed xl:static inset-y-2 right-2 z-50 xl:z-auto w-[min(92vw,360px)] xl:w-[340px] shrink-0 bg-[#121212] rounded-lg overflow-hidden flex flex-col"
        aria-label={view === 'now' ? t('nowPlaying') : t('queue')}
      >
        <div className="flex items-center justify-between gap-2 px-4 h-14 shrink-0">
          <div className="flex gap-4 min-w-0">
            {(['now', 'queue'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onViewChange(v)}
                className={`font-bold truncate cursor-pointer transition-colors ${view === v ? 'text-white' : 'text-[#b3b3b3] hover:text-white'}`}
              >
                {v === 'now' ? t('nowPlaying') : t('nextUp')}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} aria-label={t('closePanel')}
            className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-[#b3b3b3] hover:text-white hover:bg-white/10 cursor-pointer">
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar px-4 pb-4">
          {view === 'now' && (
            <div className="flex flex-col gap-4">
              <img src={cover} alt={track.name} className="w-full aspect-square object-cover rounded-lg" />

              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-2xl font-bold truncate" title={track.name}>{track.name}</p>
                  {track.artist && (
                    <Link to={`/artist/${encodeURIComponent(track.artist)}`} className="block text-[#b3b3b3] hover:text-white hover:underline truncate">
                      {track.artist}
                    </Link>
                  )}
                </div>
                <button type="button" onClick={() => toggleLike(track.id)}
                  aria-label={liked ? t('removeFromFavorites') : t('addToFavorites')}
                  className={`shrink-0 cursor-pointer hover:scale-110 transition ${liked ? 'text-[#1ed760]' : 'text-[#b3b3b3] hover:text-white'}`}>
                  <HeartIcon size={22} filled={liked} />
                </button>
              </div>

              <button type="button" onClick={() => setIsFullScreen(true)}
                className="flex items-center justify-between rounded-lg p-4 font-bold text-left cursor-pointer transition hover:brightness-110"
                style={{ background: color }}>
                {t('playerLyricsTitle')}
                <MicIcon size={20} />
              </button>

              {track.artist && (
                <Link to={`/artist/${encodeURIComponent(track.artist)}`} className="block rounded-lg bg-[#1f1f1f] p-4 hover:bg-[#2a2a2a] transition-colors">
                  <p className="font-bold">{t('aboutArtist')}</p>
                  <p className="mt-3 font-bold truncate">{track.artist}</p>
                  <p className="text-sm text-[#b3b3b3]">{track.genre || t('openArtist')}</p>
                </Link>
              )}

              {upNext.length > 0 && (
                <div className="rounded-lg bg-[#1f1f1f] p-2">
                  <div className="flex items-center justify-between p-2">
                    <p className="font-bold">{t('nextUp')}</p>
                    <button type="button" onClick={() => onViewChange('queue')} className="text-sm font-bold text-[#b3b3b3] hover:text-white hover:underline cursor-pointer">
                      {t('openQueue')}
                    </button>
                  </div>
                  {renderRow(upNext[0])}
                </div>
              )}
            </div>
          )}

          {view === 'queue' && (
            <div className="-mx-2">
              {_hasTrack && (
                <>
                  <p className="font-bold px-2 pb-1">{t('nowPlaying')}</p>
                  {renderRow(track, true)}
                </>
              )}
              <p className="font-bold px-2 pt-4 pb-1">{t('nextUp')}</p>
              {upNext.length > 0
                ? upNext.map((song) => renderRow(song))
                : <p className="text-[#b3b3b3] text-sm px-2 py-4">{t('emptyQueue')}</p>}
            </div>
          )}
        </div>
      </aside>
    </>
  )
}

export default RightPanel
