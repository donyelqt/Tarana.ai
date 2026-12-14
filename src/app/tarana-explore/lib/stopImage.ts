export function toSafeStopImageSrc(image: unknown): string | null {
  let raw: string | null = null
  if (typeof image === 'string') raw = image.trim()
  else if (
    image &&
    typeof image === 'object' &&
    'src' in image &&
    typeof (image as { src: unknown }).src === 'string'
  ) {
    raw = (image as { src: string }).src.trim()
  }
  if (!raw) return null
  if (raw.startsWith('images/')) raw = `/${raw}`
  return raw.startsWith('/') || raw.startsWith('https://') ? raw : null
}