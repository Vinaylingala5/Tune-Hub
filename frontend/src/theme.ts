import { useEffect } from 'react'

/** The CSS variables the app theme is built from; set on <html>, so every page follows. */
const VARS = ['--bg', '--side', '--panel', '--player', '--line', '--input', '--text', '--muted', '--accent'] as const

const cache = new Map<string, Palette | null>()
interface Palette { [k: string]: string }

const hsl = (h: number, s: number, l: number) => `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`

function toHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}

/** Dominant "vibrant" hue of an image (weighted by saturation), or null for greyscale/blank art. */
function dominant(img: HTMLImageElement): { h: number; s: number } | null {
  const n = 28
  const c = document.createElement('canvas')
  c.width = c.height = n
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(img, 0, 0, n, n)
  const px = ctx.getImageData(0, 0, n, n).data
  const buckets = Array.from({ length: 12 }, () => ({ w: 0, sx: 0, sy: 0, s: 0 }))
  let total = 0
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 200) continue
    const [h, s, l] = toHsl(px[i], px[i + 1], px[i + 2])
    const w = s * (1 - Math.abs(2 * l - 1)) // vivid mid-tones count most; near-black/white/grey count little
    if (w < 0.02) continue
    const bk = buckets[Math.min(11, Math.floor(h / 30))]
    bk.w += w; bk.s += s * w; total += w
    bk.sx += Math.cos((h * Math.PI) / 180) * w; bk.sy += Math.sin((h * Math.PI) / 180) * w
  }
  if (total < 0.6) return null
  const best = buckets.reduce((a, b) => (b.w > a.w ? b : a))
  const h = ((Math.atan2(best.sy, best.sx) * 180) / Math.PI + 360) % 360
  return { h, s: best.s / best.w }
}

function palette(d: { h: number; s: number } | null): Palette | null {
  if (!d) return null
  const { h } = d
  const s = Math.min(0.55, Math.max(0.28, d.s * 0.65)) // keep backgrounds rich but calm
  return {
    '--bg': hsl(h, s, 0.2),
    '--side': hsl(h, s * 0.95, 0.12),
    '--panel': hsl(h, s * 0.9, 0.27),
    '--player': hsl(h, s, 0.15),
    '--line': hsl(h, s * 0.7, 0.35),
    '--input': hsl(h, s, 0.14),
    '--text': hsl(h, 0.35, 0.96),
    '--muted': hsl(h, 0.22, 0.76),
    '--accent': hsl(h, Math.min(0.85, Math.max(0.55, d.s)), 0.7),
  }
}

function load(src: string): Promise<Palette | null> {
  if (cache.has(src)) return Promise.resolve(cache.get(src)!)
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      let p: Palette | null = null
      try { p = palette(dominant(img)) } catch { p = null }
      cache.set(src, p); resolve(p)
    }
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function apply(p: Palette | null) {
  const root = document.documentElement.style
  for (const v of VARS) { if (p) root.setProperty(v, p[v]); else root.removeProperty(v) }
}

/** While `cover` is set, recolour the whole app from the cover art; otherwise (and on unmount) restore the default. */
export function useCoverTheme(cover: string | null | undefined) {
  useEffect(() => {
    let live = true
    if (!cover) { apply(null); return }
    load(cover).then((p) => { if (live) apply(p) })
    return () => { live = false }
  }, [cover])
  useEffect(() => () => apply(null), [])
}
