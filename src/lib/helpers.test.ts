import { describe, expect, it } from 'vitest'
import { computeRewind, findOtherDishPartner, fmtDate, initials, mapsUrl, safeUrl, tallyVotes, weekDays } from './helpers'
import type { Album, AlbumPhoto, FamilyMember, Movie, Outing, OutingVote } from './types'

describe('helpers', () => {
  it('formatea fechas en español', () => {
    expect(fmtDate('2027-01-15')).toBe('15 ene 2027')
    expect(fmtDate('')).toBe('')
  })

  it('genera links seguros y de Google Maps', () => {
    expect(safeUrl('instagram.com/p/123')).toBe('https://instagram.com/p/123')
    expect(safeUrl('https://tiktok.com/@fam')).toBe('https://tiktok.com/@fam')
    expect(mapsUrl('Parque Bicentenario')).toContain('google.com/maps')
  })

  it('obtiene iniciales limpias', () => {
    expect(initials('Dante Pérez')).toBe('DP')
    expect(initials('Mamá')).toBe('M')
  })

  it('cuenta votos de panoramas correctamente', () => {
    const votes: OutingVote[] = [
      { id: '1', outing_id: 'o1', family_id: 'f1', user_id: 'u1', vote: 'yes', updated_at: '' },
      { id: '2', outing_id: 'o1', family_id: 'f1', user_id: 'u2', vote: 'maybe', updated_at: '' },
      { id: '3', outing_id: 'o1', family_id: 'f1', user_id: 'u3', vote: 'yes', updated_at: '' },
    ]
    const t = tallyVotes(votes, 'o1')
    expect(t.yes.length).toBe(2)
    expect(t.maybe.length).toBe(1)
    expect(t.no.length).toBe(0)
  })

  it('calcula estadísticas del Rewind 2027', () => {
    const members: FamilyMember[] = [
      { id: 'm1', family_id: 'f1', user_id: 'u1', name: 'Dante', avatar_path: null, color: '#22c55e', role: 'admin', can_edit_dishes: true, created_at: '' },
    ]
    const outings: Outing[] = [
      { id: 'o1', family_id: 'f1', created_by: 'u1', title: 'Playa', icon: '🏖️', ig_url: '', tiktok_url: '', place: 'Viña', date: '2027-02-10', time: '11:00', note: '', status: 'done', created_at: '2027-02-01' },
    ]
    const albums: Album[] = [
      { id: 'a1', family_id: 'f1', created_by: 'u1', outing_id: 'o1', title: 'Verano 2027', description: '', date: '2027-02-10', cover_path: null, created_at: '2027-02-10' },
    ]
    const photos: AlbumPhoto[] = [
      { id: 'p1', album_id: 'a1', family_id: 'f1', uploaded_by: 'u1', path: 'f1/p1.jpg', caption: 'Atardecer', size: 100, created_at: '2027-02-10' },
    ]
    const movies: Movie[] = [
      { id: 'mv1', family_id: 'f1', created_by: 'u1', title: 'Interstellar', platform: '', genre: 'Ciencia ficción', duration: '2h 49m', link: '', note: '', watched: true, watched_at: '2027-03-01', rating: 5, votes: ['u1'], created_at: '2027-02-20' },
    ]
    const r = computeRewind(2027, outings, albums, photos, movies, members)
    expect(r.outingsCount).toBe(1)
    expect(r.albumsCount).toBe(1)
    expect(r.photosCount).toBe(1)
    expect(r.moviesWatched).toBe(1)
    expect(r.topMovie?.title).toBe('Interstellar')
    expect(r.topPhotographer?.member.name).toBe('Dante')
  })

  it('genera los 7 días de la semana y empareja Dante con Raphael para Loza', () => {
    const days = weekDays('2026-12-28')
    expect(days).toHaveLength(7)
    expect(days[0].label).toBe('Lunes')
    expect(days[6].label).toBe('Domingo')

    const members: FamilyMember[] = [
      { id: '1', family_id: 'f1', user_id: 'u-mama', name: 'Mamá', avatar_path: null, color: '#ec4899', role: 'member', can_edit_dishes: false, created_at: '' },
      { id: '2', family_id: 'f1', user_id: 'u-dante', name: 'Dante', avatar_path: null, color: '#0ea5e9', role: 'admin', can_edit_dishes: true, created_at: '' },
      { id: '3', family_id: 'f1', user_id: 'u-rapha', name: 'Raphael', avatar_path: null, color: '#22c55e', role: 'member', can_edit_dishes: true, created_at: '' },
    ]
    expect(findOtherDishPartner(members, 'u-dante')?.user_id).toBe('u-rapha')
    expect(findOtherDishPartner(members, 'u-rapha')?.user_id).toBe('u-dante')
  })
})
