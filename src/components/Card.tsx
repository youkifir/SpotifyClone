import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import AddToPlaylistMenu from './AddToPlaylistMenu'
import PlayButton from './PlayButton'

interface CardProps {
  to?: string
  image: string
  name: string
  desc: string
  onClick?: () => void
  isActive?: boolean
  songId?: string | number   // якщо передано — показуємо кнопку ⋮
  fluid?: boolean            // розтягується на всю ширину колонки grid
}

function Card({ to, image, name, desc, onClick, isActive, songId, fluid }: CardProps) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)

  const handleClick = () => {
    if (menuOpen) return
    if (onClick) { onClick(); return }
    if (to) navigate(to)
  }

  const handleMenuClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    setMenuAnchor(e.currentTarget)
    setMenuOpen(true)
  }

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    setMenuAnchor(null)
  }, [])

  return (
    <div
      onClick={handleClick}
      className={`${fluid ? 'w-full min-w-0' : 'w-36 sm:w-46 shrink-0 snap-start'} rounded-md p-3 cursor-pointer group relative card-hover`}
    >
      <div className="relative overflow-hidden rounded-md">
        <img
          src={image}
          alt={name}
          className="w-full aspect-square object-cover shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
        />

        {/* Кнопка Play */}
        {onClick && (
          <PlayButton
            playing={!!isActive}
            onClick={onClick}
            className={`absolute bottom-2 right-2 shadow-[0_8px_8px_rgba(0,0,0,0.3)] ${isActive ? '' : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0'}`}
          />
        )}

        {/* Кнопка ⋮ — тільки для треків */}
        {songId !== undefined && (
          <button
            onClick={handleMenuClick}
            className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-black/80 transition-all z-10"
            aria-label="Додати до плейліста"
            title="Додати до плейліста"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
              <circle cx="12" cy="5" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="12" cy="19" r="1.5" />
            </svg>
          </button>
        )}
      </div>

      <p className={`text-base mt-2 truncate ${isActive ? 'text-[#1ed760]' : 'text-white'}`}>{name}</p>
      <p className="text-[#b3b3b3] text-sm mt-0.5 line-clamp-2">{desc}</p>

      {/* Меню додавання до плейліста */}
      {menuOpen && songId !== undefined && (
        <AddToPlaylistMenu
          songId={songId}
          anchorEl={menuAnchor}
          onClose={closeMenu}
        />
      )}
    </div>
  )
}

export default Card