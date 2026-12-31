import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { hapticTap, showInstantNotification } from './notify'
import { removeFamPhotos } from './media'
import type {
  Album, AlbumPhoto, FamNotification, FamilyGroup, FamilyMember,
  GroceryItem, Movie, Outing, OutingStatus, OutingVote, VoteValue,
} from './types'

interface LiveBanner {
  id: string
  title: string
  body: string
  section: string
}

interface StoreValue {
  uid: string
  email: string
  loading: boolean
  online: boolean
  group: FamilyGroup | null
  me: FamilyMember | null
  members: FamilyMember[]
  outings: Outing[]
  votes: OutingVote[]
  movies: Movie[]
  grocery: GroceryItem[]
  albums: Album[]
  photos: AlbumPhoto[]
  notifications: FamNotification[]
  banner: LiveBanner | null
  dismissBanner: () => void
  error: string
  clearError: () => void
  reload: () => Promise<void>
  createFamily: (groupName: string, memberName: string, color: string) => Promise<void>
  joinFamily: (code: string, memberName: string, color: string) => Promise<void>
  updateProfile: (patch: { name?: string; color?: string; avatar_path?: string | null }) => Promise<void>
  addOuting: (o: Omit<Outing, 'id' | 'family_id' | 'created_by' | 'created_at' | 'status'>) => Promise<void>
  voteOuting: (outingId: string, vote: VoteValue) => Promise<void>
  setOutingStatus: (outingId: string, status: OutingStatus) => Promise<void>
  deleteOuting: (outingId: string) => Promise<void>
  addMovie: (m: { title: string; platform: string; link: string; note: string }) => Promise<void>
  toggleMovieVote: (movie: Movie) => Promise<void>
  markMovieWatched: (movie: Movie, watched: boolean, rating?: number | null) => Promise<void>
  deleteMovie: (movieId: string) => Promise<void>
  addGrocery: (g: { title: string; category: string; qty: string }) => Promise<void>
  toggleGrocery: (item: GroceryItem) => Promise<void>
  clearCheckedGrocery: () => Promise<void>
  deleteGrocery: (itemId: string) => Promise<void>
  addAlbum: (a: { title: string; description: string; date: string; outing_id?: string | null }) => Promise<Album | null>
  deleteAlbum: (album: Album) => Promise<void>
  addAlbumPhoto: (albumId: string, path: string, caption: string, size: number) => Promise<void>
  deleteAlbumPhoto: (photo: AlbumPhoto) => Promise<void>
  memberName: (userId: string) => string
}

const Ctx = createContext<StoreValue | null>(null)

export function useStore(): StoreValue {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore fuera de StoreProvider')
  return v
}

export function StoreProvider({ uid, email, children }: { uid: string; email: string; children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [error, setError] = useState('')
  const [banner, setBanner] = useState<LiveBanner | null>(null)

  const [group, setGroup] = useState<FamilyGroup | null>(null)
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [outings, setOutings] = useState<Outing[]>([])
  const [votes, setVotes] = useState<OutingVote[]>([])
  const [movies, setMovies] = useState<Movie[]>([])
  const [grocery, setGrocery] = useState<GroceryItem[]>([])
  const [albums, setAlbums] = useState<Album[]>([])
  const [photos, setPhotos] = useState<AlbumPhoto[]>([])
  const [notifications, setNotifications] = useState<FamNotification[]>([])

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  const me = useMemo(() => members.find((m) => m.user_id === uid) ?? null, [members, uid])

  const memberName = useCallback(
    (userId: string) => members.find((m) => m.user_id === userId)?.name ?? 'Familia',
    [members],
  )

  const loadFamilyData = useCallback(async (familyId: string) => {
    const [gRes, mRes, oRes, vRes, mvRes, grRes, alRes, phRes, ntRes] = await Promise.all([
      supabase.from('fam_groups').select('*').eq('id', familyId).single(),
      supabase.from('fam_members').select('*').eq('family_id', familyId).order('created_at'),
      supabase.from('fam_outings').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_outing_votes').select('*').eq('family_id', familyId),
      supabase.from('fam_movies').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_grocery').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_albums').select('*').eq('family_id', familyId).order('date', { ascending: false }),
      supabase.from('fam_album_photos').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_notifications').select('*').eq('family_id', familyId).order('created_at', { ascending: false }).limit(30),
    ])
    if (gRes.data) setGroup(gRes.data as FamilyGroup)
    if (mRes.data) setMembers(mRes.data as FamilyMember[])
    if (oRes.data) setOutings(oRes.data as Outing[])
    if (vRes.data) setVotes(vRes.data as OutingVote[])
    if (mvRes.data) setMovies(mvRes.data as Movie[])
    if (grRes.data) setGrocery(grRes.data as GroceryItem[])
    if (alRes.data) setAlbums(alRes.data as Album[])
    if (phRes.data) setPhotos(phRes.data as AlbumPhoto[])
    if (ntRes.data) setNotifications(ntRes.data as FamNotification[])
  }, [])

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const { data: myMembership } = await supabase
        .from('fam_members')
        .select('family_id')
        .eq('user_id', uid)
        .limit(1)
        .maybeSingle()
      if (!myMembership?.family_id) {
        setGroup(null)
        setMembers([])
        setLoading(false)
        return
      }
      await loadFamilyData(myMembership.family_id as string)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error cargando datos de la familia.')
    } finally {
      setLoading(false)
    }
  }, [uid, loadFamilyData])

  useEffect(() => {
    void reload()
  }, [reload])

  // Suscripción en tiempo real a todas las tablas fam_* de este grupo familiar
  useEffect(() => {
    if (!group?.id) return
    const fid = group.id
    const channel = supabase
      .channel(`familia-${fid}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_members', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_outings', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_outing_votes', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_movies', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_grocery', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_albums', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_album_photos', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'fam_notifications', filter: `family_id=eq.${fid}` }, (payload) => {
        const n = payload.new as FamNotification
        setNotifications((cur) => [n, ...cur.filter((x) => x.id !== n.id)].slice(0, 30))
        if (n.sender_id !== uid) {
          void hapticTap()
          void showInstantNotification(n.title, n.body, n.section)
          setBanner({ id: n.id, title: n.title, body: n.body, section: n.section })
          setTimeout(() => setBanner((cur) => (cur?.id === n.id ? null : cur)), 6000)
        }
      })
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [group?.id, uid, loadFamilyData])

  const sendFamilyAlert = useCallback(
    async (title: string, body: string, section: string) => {
      if (!group) return
      const sender = me?.name || 'Alguien de la familia'
      await supabase.from('fam_notifications').insert({
        family_id: group.id,
        sender_id: uid,
        sender_name: sender,
        title,
        body,
        section,
      })
    },
    [group, me?.name, uid],
  )

  const createFamily = async (groupName: string, memberNameIn: string, color: string) => {
    const { error: err } = await supabase.rpc('create_family_group', {
      group_name: groupName.trim(),
      member_name: memberNameIn.trim(),
      member_color: color,
    })
    if (err) throw new Error(err.message)
    await reload()
  }

  const joinFamily = async (code: string, memberNameIn: string, color: string) => {
    const { error: err } = await supabase.rpc('join_family_by_code', {
      invite_code: code.trim().toUpperCase(),
      member_name: memberNameIn.trim(),
      member_color: color,
    })
    if (err) throw new Error(err.message)
    await reload()
  }

  const updateProfile = async (patch: { name?: string; color?: string; avatar_path?: string | null }) => {
    if (!me) return
    const { error: err } = await supabase.from('fam_members').update(patch).eq('id', me.id)
    if (err) { setError(err.message); return }
    setMembers((cur) => cur.map((m) => (m.id === me.id ? { ...m, ...patch } : m)))
  }

  const addOuting: StoreValue['addOuting'] = async (o) => {
    if (!group) return
    const { data, error: err } = await supabase
      .from('fam_outings')
      .insert({ ...o, family_id: group.id, created_by: uid, status: 'idea' })
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) setOutings((cur) => [data as Outing, ...cur])
    void hapticTap()
    void sendFamilyAlert(
      `${o.icon} Nuevo panorama`,
      `${me?.name || 'Alguien'} propuso: ${o.title}${o.place ? ` en ${o.place}` : ''}`,
      'panoramas',
    )
  }

  const voteOuting = async (outingId: string, vote: VoteValue) => {
    if (!group) return
    const { data, error: err } = await supabase
      .from('fam_outing_votes')
      .upsert(
        { outing_id: outingId, family_id: group.id, user_id: uid, vote, updated_at: new Date().toISOString() },
        { onConflict: 'outing_id,user_id' },
      )
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) {
      setVotes((cur) => [...cur.filter((v) => !(v.outing_id === outingId && v.user_id === uid)), data as OutingVote])
      void hapticTap()
    }
  }

  const setOutingStatus = async (outingId: string, status: OutingStatus) => {
    const { error: err } = await supabase.from('fam_outings').update({ status }).eq('id', outingId)
    if (err) { setError(err.message); return }
    setOutings((cur) => cur.map((o) => (o.id === outingId ? { ...o, status } : o)))
  }

  const deleteOuting = async (outingId: string) => {
    const { error: err } = await supabase.from('fam_outings').delete().eq('id', outingId)
    if (err) { setError(err.message); return }
    setOutings((cur) => cur.filter((o) => o.id !== outingId))
  }

  const addMovie: StoreValue['addMovie'] = async (m) => {
    if (!group) return
    const { data, error: err } = await supabase
      .from('fam_movies')
      .insert({ ...m, family_id: group.id, created_by: uid, watched: false, votes: [uid] })
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) setMovies((cur) => [data as Movie, ...cur])
    void hapticTap()
    void sendFamilyAlert(
      '🎬 Nueva película / serie',
      `${me?.name || 'Alguien'} agregó "${m.title}" (${m.platform})`,
      'peliculas',
    )
  }

  const toggleMovieVote = async (movie: Movie) => {
    const curVotes = Array.isArray(movie.votes) ? movie.votes : []
    const next = curVotes.includes(uid) ? curVotes.filter((x) => x !== uid) : [...curVotes, uid]
    const { error: err } = await supabase.from('fam_movies').update({ votes: next }).eq('id', movie.id)
    if (err) { setError(err.message); return }
    setMovies((cur) => cur.map((m) => (m.id === movie.id ? { ...m, votes: next } : m)))
    void hapticTap()
  }

  const markMovieWatched = async (movie: Movie, watched: boolean, rating?: number | null) => {
    const patch = {
      watched,
      watched_at: watched ? new Date().toISOString() : null,
      rating: rating ?? movie.rating ?? null,
    }
    const { error: err } = await supabase.from('fam_movies').update(patch).eq('id', movie.id)
    if (err) { setError(err.message); return }
    setMovies((cur) => cur.map((m) => (m.id === movie.id ? { ...m, ...patch } : m)))
  }

  const deleteMovie = async (movieId: string) => {
    const { error: err } = await supabase.from('fam_movies').delete().eq('id', movieId)
    if (err) { setError(err.message); return }
    setMovies((cur) => cur.filter((m) => m.id !== movieId))
  }

  const addGrocery: StoreValue['addGrocery'] = async (g) => {
    if (!group) return
    const { data, error: err } = await supabase
      .from('fam_grocery')
      .insert({ ...g, family_id: group.id, created_by: uid, checked: false })
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) setGrocery((cur) => [data as GroceryItem, ...cur])
    void hapticTap()
  }

  const toggleGrocery = async (item: GroceryItem) => {
    const checked = !item.checked
    const checked_by = checked ? uid : null
    const { error: err } = await supabase.from('fam_grocery').update({ checked, checked_by }).eq('id', item.id)
    if (err) { setError(err.message); return }
    setGrocery((cur) => cur.map((x) => (x.id === item.id ? { ...x, checked, checked_by } : x)))
    void hapticTap()
  }

  const clearCheckedGrocery = async () => {
    if (!group) return
    const { error: err } = await supabase.from('fam_grocery').delete().eq('family_id', group.id).eq('checked', true)
    if (err) { setError(err.message); return }
    setGrocery((cur) => cur.filter((x) => !x.checked))
  }

  const deleteGrocery = async (itemId: string) => {
    const { error: err } = await supabase.from('fam_grocery').delete().eq('id', itemId)
    if (err) { setError(err.message); return }
    setGrocery((cur) => cur.filter((x) => x.id !== itemId))
  }

  const addAlbum: StoreValue['addAlbum'] = async (a) => {
    if (!group) return null
    const { data, error: err } = await supabase
      .from('fam_albums')
      .insert({
        family_id: group.id,
        created_by: uid,
        outing_id: a.outing_id ?? null,
        title: a.title.trim(),
        description: a.description.trim(),
        date: a.date || new Date().toISOString().slice(0, 10),
      })
      .select()
      .single()
    if (err) { setError(err.message); return null }
    const created = data as Album
    setAlbums((cur) => [created, ...cur])
    void sendFamilyAlert('📸 Nuevo álbum familiar', `${me?.name || 'Alguien'} creó el álbum "${created.title}"`, 'albumes')
    return created
  }

  const deleteAlbum = async (album: Album) => {
    const albumPhotos = photos.filter((p) => p.album_id === album.id)
    const { error: err } = await supabase.from('fam_albums').delete().eq('id', album.id)
    if (err) { setError(err.message); return }
    setAlbums((cur) => cur.filter((a) => a.id !== album.id))
    setPhotos((cur) => cur.filter((p) => p.album_id !== album.id))
    void removeFamPhotos(albumPhotos.map((p) => p.path))
  }

  const addAlbumPhoto = async (albumId: string, path: string, caption: string, size: number) => {
    if (!group) return
    const { data, error: err } = await supabase
      .from('fam_album_photos')
      .insert({ album_id: albumId, family_id: group.id, uploaded_by: uid, path, caption: caption.trim(), size })
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) setPhotos((cur) => [data as AlbumPhoto, ...cur])
    const album = albums.find((a) => a.id === albumId)
    if (album && !album.cover_path) {
      await supabase.from('fam_albums').update({ cover_path: path }).eq('id', albumId)
      setAlbums((cur) => cur.map((a) => (a.id === albumId ? { ...a, cover_path: path } : a)))
    }
    void sendFamilyAlert(
      '🖼️ Nueva foto en álbum',
      `${me?.name || 'Alguien'} subió una foto a "${album?.title ?? 'Álbum'}"`,
      'albumes',
    )
  }

  const deleteAlbumPhoto = async (photo: AlbumPhoto) => {
    const { error: err } = await supabase.from('fam_album_photos').delete().eq('id', photo.id)
    if (err) { setError(err.message); return }
    setPhotos((cur) => cur.filter((p) => p.id !== photo.id))
    void removeFamPhotos([photo.path])
  }

  return (
    <Ctx.Provider
      value={{
        uid, email, loading, online, group, me, members,
        outings, votes, movies, grocery, albums, photos, notifications,
        banner, dismissBanner: () => setBanner(null),
        error, clearError: () => setError(''),
        reload, createFamily, joinFamily, updateProfile,
        addOuting, voteOuting, setOutingStatus, deleteOuting,
        addMovie, toggleMovieVote, markMovieWatched, deleteMovie,
        addGrocery, toggleGrocery, clearCheckedGrocery, deleteGrocery,
        addAlbum, deleteAlbum, addAlbumPhoto, deleteAlbumPhoto,
        memberName,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
