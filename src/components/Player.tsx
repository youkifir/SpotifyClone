import React, { useRef, useState, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { usePlayer } from '../context/usePlayer'
import { useLanguage } from '../context/LanguageContext'
import { useLike } from '../hooks/Uselike'
import { resolveImage } from '../utils/image'
import ArtistPopup from './ArtistProup'
import AddToPlaylistMenu from './AddToPlaylistMenu'
import DevicesMenu from './DevicesMenu'
import PlayButton from './PlayButton'
import Slider from './Slider'
import type { RightPanelView } from './RightPanel'
import {
  CloseIcon, DeviceIcon, FullscreenIcon, HeartIcon, MicIcon, MiniPlayerIcon, NextIcon,
  NowPlayingIcon, PauseIcon, PlayIcon, PlusCircleIcon, PrevIcon, QueueIcon, RepeatIcon, ShuffleIcon, VolumeIcon,
} from './icons'

const MINI_W = 288
const MINI_H = 400

const formatTime = ({ minute, second }: { minute: number; second: number }) =>
  `${minute}:${second.toString().padStart(2, '0')}`

interface PlayerProps {
  panel: RightPanelView | null
  onTogglePanel: (view: RightPanelView) => void
}

interface ControlProps {
  label: string
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void
  active?: boolean
  children: React.ReactNode
}

// Кнопка-іконка: активний стан зелений із крапкою під іконкою
const Control = ({ label, onClick, active, children }: ControlProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    aria-pressed={active}
    title={label}
    className={`relative w-8 h-8 shrink-0 flex items-center justify-center cursor-pointer transition hover:scale-105 active:scale-95 ${
      active ? 'text-[#1ed760] hover:text-[#3be477]' : 'text-[#b3b3b3] hover:text-white'
    }`}
  >
    {children}
    {active && <span className="absolute bottom-0 w-1 h-1 rounded-full bg-current" />}
  </button>
)

export const Player: React.FC<PlayerProps> = ({ panel, onTogglePanel }) => {
  const {
    track, _hasTrack, playStatus, currentTime, totalTime, progress, volume, shuffle, loop,
    setIsFullScreen, play, pause, previous, next, seekTo, changeVolume, toggleShuffle, toggleLoop,
    audioError, clearAudioError,
  } = usePlayer()
  const { t } = useLanguage()
  const { isLiked, toggleLike } = useLike()

  const artistAnchorRef = useRef<HTMLSpanElement>(null)
  const [showArtistPopup, setShowArtistPopup] = useState(false)
  const [playlistMenuAnchor, setPlaylistMenuAnchor] = useState<HTMLElement | null>(null)
  const [isDevicesOpen, setIsDevicesOpen] = useState(false)
  const [isMiniPlayerOpen, setIsMiniPlayerOpen] = useState(false)
  const prevVolumeRef = useRef(volume || 0.7)
  const closePlaylistMenu = useCallback(() => setPlaylistMenuAnchor(null), [])

  // ── Міні-плеєр можна перетягувати за верхню смугу ──
  const [miniPos, setMiniPos] = useState(() => ({
    x: window.innerWidth - MINI_W - 16,
    y: window.innerHeight - MINI_H - 96,
  }))
  const miniDrag = useRef<{ dx: number; dy: number } | null>(null)
  const onMiniMove = (e: React.PointerEvent) => {
    if (!miniDrag.current) return
    setMiniPos({
      x: Math.max(0, Math.min(window.innerWidth - MINI_W, e.clientX - miniDrag.current.dx)),
      y: Math.max(0, Math.min(window.innerHeight - MINI_H, e.clientY - miniDrag.current.dy)),
    })
  }

  // Повідомлення про помилку зникає саме
  useEffect(() => {
    if (!audioError) return
    const timer = setTimeout(clearAudioError, 5000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioError])

  const toggleMute = () => {
    if (volume > 0) {
      prevVolumeRef.current = volume
      changeVolume(0)
    } else {
      changeVolume(prevVolumeRef.current)
    }
  }

  const togglePlay = () => (playStatus ? pause() : play())
  const cover = resolveImage(track.image)
  const liked = isLiked(track.id)
  const likeLabel = liked ? t('removeFromFavorites') : t('addToFavorites')

  return (
    <>
      {audioError && (
        <div role="alert" className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[80] bg-white text-black text-sm font-medium px-4 py-3 rounded-lg shadow-2xl">
          {audioError}
        </div>
      )}

      {/* ── Мобільний плеєр ── */}
      {_hasTrack && (
        <div onClick={() => setIsFullScreen(true)} className="lg:hidden shrink-0 bg-[#282828] rounded-lg px-2 pt-2 cursor-pointer">
          <div className="flex items-center gap-3">
            <img className="w-10 h-10 rounded object-cover shrink-0" src={cover} alt="" />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-sm truncate">{track.name}</p>
              <p className="text-xs text-[#b3b3b3] truncate">{track.artist || track.desc}</p>
            </div>
            <button type="button" aria-label={likeLabel} onClick={(e) => { e.stopPropagation(); toggleLike(track.id) }}
              className={`w-10 h-10 flex items-center justify-center ${liked ? 'text-[#1ed760]' : 'text-white'}`}>
              <HeartIcon size={20} filled={liked} />
            </button>
            <button type="button" aria-label={playStatus ? t('ctrlPause') : t('playAria')} onClick={(e) => { e.stopPropagation(); togglePlay() }}
              className="w-10 h-10 flex items-center justify-center text-white">
              {playStatus ? <PauseIcon size={24} /> : <PlayIcon size={24} />}
            </button>
          </div>
          <Slider value={progress} onChange={seekTo} label={t('ctrlSeek')} commitOnRelease />
        </div>
      )}

      {/* ── Десктопний плеєр ── */}
      <div className="hidden lg:grid grid-cols-[minmax(0,3fr)_minmax(0,4fr)_minmax(0,3fr)] items-center gap-4 h-[72px] px-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {_hasTrack && (
            <>
              <img className="w-14 h-14 rounded object-cover shrink-0" src={cover} alt="" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate hover:underline cursor-pointer" onClick={() => setIsFullScreen(true)}>{track.name}</p>
                {track.artist ? (
                  <span ref={artistAnchorRef} onClick={() => setShowArtistPopup(true)}
                    className="block text-xs text-[#b3b3b3] hover:text-white hover:underline cursor-pointer truncate mt-0.5">
                    {track.artist}
                  </span>
                ) : (
                  <p className="text-xs text-[#b3b3b3] truncate mt-0.5">{track.desc}</p>
                )}
              </div>
              <Control label={likeLabel} onClick={() => toggleLike(track.id)}>
                <HeartIcon size={17} filled={liked} className={liked ? 'text-[#1ed760]' : ''} />
              </Control>
              <Control label={t('addToPlaylist')} onClick={(e) => setPlaylistMenuAnchor(e.currentTarget)}>
                <PlusCircleIcon size={17} />
              </Control>
            </>
          )}
        </div>

        <div className="flex flex-col items-center gap-1 w-full max-w-[722px] justify-self-center">
          <div className="flex items-center gap-2">
            <Control label={t('ctrlShuffle')} onClick={toggleShuffle} active={shuffle}><ShuffleIcon /></Control>
            <Control label={t('ctrlPrev')} onClick={previous}><PrevIcon /></Control>
            <PlayButton playing={playStatus} onClick={togglePlay} size={32} variant="white" disabled={!_hasTrack} className="mx-2" />
            <Control label={t('ctrlNext')} onClick={next}><NextIcon /></Control>
            <Control label={t('ctrlRepeat')} onClick={toggleLoop} active={loop}><RepeatIcon /></Control>
          </div>
          <div className="flex items-center gap-2 w-full text-xs text-[#b3b3b3] tabular-nums">
            <span className="min-w-10 text-right">{formatTime(currentTime)}</span>
            <Slider value={progress} onChange={seekTo} label={t('ctrlSeek')} commitOnRelease className="flex-1" />
            <span className="min-w-10">{formatTime(totalTime)}</span>
          </div>
        </div>

        <div className="flex items-center justify-end min-w-0">
          <Control label={t('nowPlaying')} onClick={() => onTogglePanel('now')} active={panel === 'now' && _hasTrack}><NowPlayingIcon /></Control>
          <Control label={t('playerLyricsTitle')} onClick={() => setIsFullScreen(true)}><MicIcon /></Control>
          <Control label={t('queue')} onClick={() => onTogglePanel('queue')} active={panel === 'queue'}><QueueIcon /></Control>
          <div className="relative">
            <Control label={t('connectDevice')} onClick={() => setIsDevicesOpen((o) => !o)} active={isDevicesOpen}><DeviceIcon /></Control>
            <DevicesMenu isOpen={isDevicesOpen} onClose={() => setIsDevicesOpen(false)} />
          </div>
          <Control label={t('ctrlVolume')} onClick={toggleMute}><VolumeIcon level={volume} /></Control>
          <Slider value={volume} onChange={changeVolume} label={t('ctrlVolume')} className="w-24 shrink mr-1" />
          <Control label={t('ctrlMini')} onClick={() => setIsMiniPlayerOpen((o) => !o)} active={isMiniPlayerOpen}><MiniPlayerIcon /></Control>
          <Control label={t('ctrlFullscreen')} onClick={() => setIsFullScreen(true)}><FullscreenIcon /></Control>
        </div>
      </div>

      {/* ── Міні-плеєр ── */}
      {isMiniPlayerOpen && _hasTrack && createPortal(
        <div className="fixed bg-[#121212] text-white rounded-xl shadow-2xl ring-1 ring-white/10 overflow-hidden z-[9999] select-none"
          style={{ left: miniPos.x, top: miniPos.y, width: MINI_W }}>
          <div
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return
              e.currentTarget.setPointerCapture(e.pointerId)
              miniDrag.current = { dx: e.clientX - miniPos.x, dy: e.clientY - miniPos.y }
            }}
            onPointerMove={onMiniMove}
            onPointerUp={() => { miniDrag.current = null }}
            className="flex items-center justify-between pl-3 pr-1 py-1 cursor-grab active:cursor-grabbing touch-none"
          >
            <span className="text-xs text-[#b3b3b3]">{t('ctrlMini')}</span>
            <Control label={t('closePanel')} onClick={() => setIsMiniPlayerOpen(false)}><CloseIcon size={14} /></Control>
          </div>
          <img src={cover} alt="" className="w-full aspect-square object-cover" />
          <div className="px-3 pt-3 pb-2">
            <p className="font-bold text-sm truncate">{track.name}</p>
            <p className="text-xs text-[#b3b3b3] truncate">
              {track.artist ? <Link to={`/artist/${encodeURIComponent(track.artist)}`} className="hover:underline">{track.artist}</Link> : track.desc}
            </p>
            <Slider value={progress} onChange={seekTo} label={t('ctrlSeek')} commitOnRelease className="mt-1" />
            <div className="flex items-center justify-center gap-3">
              <Control label={t('ctrlPrev')} onClick={previous}><PrevIcon /></Control>
              <PlayButton playing={playStatus} onClick={togglePlay} size={36} variant="white" />
              <Control label={t('ctrlNext')} onClick={next}><NextIcon /></Control>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {showArtistPopup && track.artist && (
        <ArtistPopup artistName={track.artist} anchorEl={artistAnchorRef.current} onClose={() => setShowArtistPopup(false)} />
      )}
      {playlistMenuAnchor && (
        <AddToPlaylistMenu songId={track.id} anchorEl={playlistMenuAnchor} onClose={closePlaylistMenu} />
      )}
    </>
  )
}

export default Player
