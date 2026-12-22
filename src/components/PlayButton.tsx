import { PauseIcon, PlayIcon } from './icons'
import { useLanguage } from '../context/LanguageContext'

interface PlayButtonProps {
  playing: boolean
  onClick: () => void
  size?: number
  variant?: 'green' | 'white'
  disabled?: boolean
  className?: string
}

/** Кругла кнопка відтворення: зелена на сторінках, біла в плеєрі */
function PlayButton({ playing, onClick, size = 48, variant = 'green', disabled, className = '' }: PlayButtonProps) {
  const { t } = useLanguage()
  const Icon = playing ? PauseIcon : PlayIcon
  const colors = variant === 'green' ? 'bg-[#1ed760] hover:bg-[#3be477]' : 'bg-white'
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick() }}
      disabled={disabled}
      aria-label={playing ? t('ctrlPause') : t('playAria')}
      style={{ width: size, height: size }}
      className={`rounded-full text-black flex items-center justify-center shrink-0 cursor-pointer transition hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${colors} ${className}`}
    >
      <Icon size={Math.round(size * 0.46)} />
    </button>
  )
}

export default PlayButton
