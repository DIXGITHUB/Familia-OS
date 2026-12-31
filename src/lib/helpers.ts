import type { Album, AlbumPhoto, FamilyMember, Movie, Outing, OutingVote } from './types'

export const PROFILE_COLORS = [
  '#22c55e', '#10b981', '#14b8a6', '#0ea5e9', '#6366f1', '#ec4899', '#f59e0b', '#84cc16',
]

export const OUTING_ICONS = [
  '🌿', '🏖️', '⛰️', '🎬', '🍕', '☕', '🎡', '🚗', '🏕️', '🎳', '🎤', '🛍️', '🚲', '🌅', '🎉', '🍰',
]

export const MOVIE_GENRES = [
  'Comedia', 'Acción', 'Drama', 'Animación', 'Ciencia ficción', 'Terror',
  'Suspenso', 'Fantasía', 'Romance', 'Documental', 'Familiar', 'Otro',
]

export const GROCERY_CATEGORIES = ['Frutas y verduras', 'Lácteos', 'Abarrotes', 'Carnes y pan', 'Aseo', 'Otros']

export const MEAL_ICONS = [
  '🍝', '🍕', '🍔', '🍣', '🍗', '🥩', '🥗', '🍲', '🌮', '🥟', '🍛', '🐟', '🥪', '🍳', '🥘', '🍰',
]

export const HOUSE_ICONS = [
  '📶', '🔑', '📞', '🐶', '🏥', '💡', '💧', '🔥', '🏦', '🏠', '🚗', '📦', '🛡️', '📋', '🔗', '📌',
]

export function looksLikePhone(v: string): boolean {
  const clean = v.trim()
  return /^\+?[\d\s\-()]{7,18}$/.test(clean)
}

export function todayISO(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function startOfWeekISO(offsetWeeks = 0): string {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  const dow = (d.getDay() + 6) % 7 // 0 = Lunes .. 6 = Domingo
  d.setDate(d.getDate() - dow + offsetWeeks * 7)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function weekDays(mondayIso: string): { iso: string; short: string; label: string; dayNum: number }[] {
  const [y, m, d] = mondayIso.split('-').map(Number)
  const shorts = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
  const labels = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
  return shorts.map((short, idx) => {
    const dt = new Date(y, m - 1, d + idx, 12, 0, 0)
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    return { iso, short, label: labels[idx], dayNum: dt.getDate() }
  })
}

export function findOtherDishPartner(members: FamilyMember[], currentUid: string): FamilyMember | null {
  const others = members.filter((m) => m.user_id !== currentUid)
  if (!others.length) return null
  const current = members.find((m) => m.user_id === currentUid)
  const curName = (current?.name || '').toLowerCase()
  if (curName.includes('dante')) {
    const raph = others.find((m) => m.name.toLowerCase().includes('raph'))
    if (raph) return raph
  }
  if (curName.includes('raph')) {
    const dante = others.find((m) => m.name.toLowerCase().includes('dante'))
    if (dante) return dante
  }
  return others[0]
}

export function fmtDate(iso?: string | null): string {
  if (!iso) return ''
  const clean = iso.slice(0, 10)
  const [y, m, d] = clean.split('-').map(Number)
  if (!y || !m || !d) return iso
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  return `${d} ${months[m - 1]} ${y}`
}

export function mapsUrl(place: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.trim())}`
}

export function safeUrl(url: string): string {
  const u = url.trim()
  if (!u) return ''
  return /^https?:\/\//i.test(u) ? u : `https://${u}`
}

export function tallyVotes(votes: OutingVote[], outingId: string) {
  const list = votes.filter((v) => v.outing_id === outingId)
  return {
    yes: list.filter((v) => v.vote === 'yes'),
    maybe: list.filter((v) => v.vote === 'maybe'),
    no: list.filter((v) => v.vote === 'no'),
  }
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase()
}

export interface RewindStats {
  year: number
  outingsCount: number
  albumsCount: number
  photosCount: number
  moviesWatched: number
  topMovie: Movie | null
  topPhotographer: { member: FamilyMember; count: number } | null
  featuredPhotos: AlbumPhoto[]
}

export function computeRewind(
  year: number,
  outings: Outing[],
  albums: Album[],
  photos: AlbumPhoto[],
  movies: Movie[],
  members: FamilyMember[],
): RewindStats {
  const inYear = (d?: string | null) => !!d && d.startsWith(String(year))
  const yearOutings = outings.filter((o) => inYear(o.date) || inYear(o.created_at))
  const yearAlbums = albums.filter((a) => inYear(a.date) || inYear(a.created_at))
  const yearAlbumIds = new Set(yearAlbums.map((a) => a.id))
  const yearPhotos = photos.filter((p) => yearAlbumIds.has(p.album_id) || inYear(p.created_at))
  const fallbackPhotos = yearPhotos.length ? yearPhotos : photos

  const watched = movies.filter((m) => m.watched)
  const topMovie = watched.slice().sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0] ?? null

  const byUser = new Map<string, number>()
  for (const p of fallbackPhotos) byUser.set(p.uploaded_by, (byUser.get(p.uploaded_by) ?? 0) + 1)
  let topPhotographer: { member: FamilyMember; count: number } | null = null
  for (const [uid, count] of byUser.entries()) {
    const member = members.find((m) => m.user_id === uid)
    if (member && (!topPhotographer || count > topPhotographer.count)) {
      topPhotographer = { member, count }
    }
  }

  return {
    year,
    outingsCount: yearOutings.length || outings.length,
    albumsCount: yearAlbums.length || albums.length,
    photosCount: fallbackPhotos.length,
    moviesWatched: watched.length,
    topMovie,
    topPhotographer,
    featuredPhotos: fallbackPhotos.slice(0, 12),
  }
}
