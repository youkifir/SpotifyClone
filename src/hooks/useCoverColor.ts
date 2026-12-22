import { useEffect, useState } from 'react'

const DEFAULT = 'rgb(83, 83, 83)'
const cache = new Map<string, string>()

// Середній колір обкладинки, де насичені пікселі важать більше за сірі.
// Яскравість обмежуємо, щоб білий текст поверх завжди читався.
function extract(img: HTMLImageElement): string {
  const size = 24
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return DEFAULT
  ctx.drawImage(img, 0, 0, size, size)
  const { data } = ctx.getImageData(0, 0, size, size)

  let r = 0, g = 0, b = 0, total = 0
  for (let i = 0; i < data.length; i += 4) {
    const max = Math.max(data[i], data[i + 1], data[i + 2])
    const min = Math.min(data[i], data[i + 1], data[i + 2])
    const weight = 0.05 + (max === 0 ? 0 : (max - min) / max) * (max / 255)
    r += data[i] * weight
    g += data[i + 1] * weight
    b += data[i + 2] * weight
    total += weight
  }
  r /= total; g /= total; b /= total

  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const scale = luma > 95 ? 95 / luma : luma < 45 ? Math.min(3, 45 / Math.max(luma, 1)) : 1
  const clamp = (v: number) => Math.min(255, Math.round(v * scale))
  return `rgb(${clamp(r)}, ${clamp(g)}, ${clamp(b)})`
}

/** Домінантний колір обкладинки для градієнтів */
export function useCoverColor(src?: string): string {
  const [loaded, setLoaded] = useState<{ src: string; color: string } | null>(null)

  useEffect(() => {
    if (!src || cache.has(src)) return
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      let color = DEFAULT
      try {
        color = extract(img)
      } catch {
        /* сервер картинки не дозволяє читати пікселі, лишаємо сірий */
      }
      cache.set(src, color)
      if (!cancelled) setLoaded({ src, color })
    }
    img.src = src
    return () => { cancelled = true }
  }, [src])

  if (!src) return DEFAULT
  return cache.get(src) ?? (loaded?.src === src ? loaded.color : DEFAULT)
}
