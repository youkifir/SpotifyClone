const API = 'http://localhost:5000'

/** Повна адреса обкладинки: зовнішня, base64 або файл з бекенду */
export const resolveImage = (path?: string | null): string => {
  if (!path) return ''
  if (path.startsWith('http') || path.startsWith('data:')) return path
  return `${API}/${path.replace(/^\//, '')}`
}

/** Нейтральна заглушка, якщо обкладинка не завантажилась */
export const COVER_FALLBACK =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#282828"/><path d="M60 26v31.6a10 10 0 1 0 5 8.4V38h9V26z" transform="translate(-14)" fill="#7f7f7f"/></svg>',
  )
