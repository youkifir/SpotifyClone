import { useState } from 'react'

interface SliderProps {
  value: number // 0..1
  onChange: (value: number) => void
  label: string
  step?: number
  /** true: нове значення застосовується після відпускання (для перемотки) */
  commitOnRelease?: boolean
  className?: string
}

const clamp = (v: number) => Math.min(1, Math.max(0, v))

/** Повзунок для перемотки та гучності: миша, дотик і клавіатура */
function Slider({ value, onChange, label, step = 0.05, commitOnRelease = false, className = '' }: SliderProps) {
  const [drag, setDrag] = useState<number | null>(null)
  const shown = clamp(drag ?? value) * 100

  const ratioAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return clamp((e.clientX - rect.left) / rect.width)
  }

  const move = (ratio: number) => {
    setDrag(ratio)
    if (!commitOnRelease) onChange(ratio)
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(shown)}
      onPointerDown={(e) => {
        e.stopPropagation()
        e.currentTarget.setPointerCapture(e.pointerId)
        move(ratioAt(e))
      }}
      onPointerMove={(e) => { if (drag !== null) move(ratioAt(e)) }}
      onPointerUp={(e) => {
        if (drag !== null && commitOnRelease) onChange(ratioAt(e))
        setDrag(null)
      }}
      onPointerCancel={() => setDrag(null)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        const delta = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0
        if (!delta) return
        e.preventDefault()
        e.stopPropagation()
        onChange(clamp(value + delta))
      }}
      className={`group/slider relative h-4 flex items-center cursor-pointer touch-none ${className}`}
    >
      <div className="w-full h-1 rounded-full bg-white/30 overflow-hidden">
        <div
          className={`h-full rounded-full group-hover/slider:bg-[#1ed760] ${drag !== null ? 'bg-[#1ed760]' : 'bg-white'}`}
          style={{ width: `${shown}%` }}
        />
      </div>
      <div
        className={`absolute w-3 h-3 -ml-1.5 rounded-full bg-white shadow-md transition-opacity group-hover/slider:opacity-100 ${drag !== null ? 'opacity-100' : 'opacity-0'}`}
        style={{ left: `${shown}%` }}
      />
    </div>
  )
}

export default Slider
