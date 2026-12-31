import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { hapticTap, showInstantNotification } from './notify'
import { removeFamPhotos } from './media'
import type {
  Album, AlbumPhoto, DishDay, DishVoucher, FamNotification, FamilyGroup, FamilyMember,
  FamPoll, FamTask, GroceryItem, HouseInfo, MenuDay, MenuProposal, Movie, Outing, OutingStatus, OutingVote, VoteValue,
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
  tasks: FamTask[]
  dishes: DishDay[]
  vouchers: DishVoucher[]
  menuDays: MenuDay[]
  menuProposals: MenuProposal[]
  houseInfo: HouseInfo[]
  polls: FamPoll[]
  notifications: FamNotification[]
  banner: LiveBanner | null
  dismissBanner: () => void
  error: string
  clearError: () => void
  reload: () => Promise<void>
  createFamily: (groupName: string, memberName: string, color: string) => Promise<void>
  joinFamily: (code: string, memberName: string, color: string) => Promise<void>
  updateProfile: (patch: { name?: string; color?: string; avatar_path?: string | null }) => Promise<void>
  updateMemberPermissions: (memberId: string, patch: { role?: 'admin' | 'member'; can_edit_dishes?: boolean }) => Promise<void>
  addOuting: (o: Omit<Outing, 'id' | 'family_id' | 'created_by' | 'created_at' | 'status'>) => Promise<void>
  voteOuting: (outingId: string, vote: VoteValue) => Promise<void>
  setOutingStatus: (outingId: string, status: OutingStatus) => Promise<void>
  deleteOuting: (outingId: string) => Promise<void>
  addMovie: (m: { title: string; genre: string; duration: string; link: string; note: string }) => Promise<void>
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
  addTask: (t: { title: string; assigned_to: string; note: string; due_date: string }) => Promise<void>
  toggleTask: (task: FamTask) => Promise<void>
  deleteTask: (taskId: string) => Promise<void>
  toggleDishDay: (dayDate: string, targetUid: string) => Promise<void>
  toggleDishDone: (day: DishDay) => Promise<void>
  setDishNote: (day: DishDay, note: string) => Promise<void>
  salgoDishDay: (day: DishDay, toUid: string, reason?: 'salgo' | 'enfermo') => Promise<void>
  undoDishSwap: (day: DishDay) => Promise<void>
  redeemDishVoucher: (day: DishDay, voucher: DishVoucher) => Promise<void>
  saveMenuDay: (dayDate: string, meal: string, ingredients: string) => Promise<void>
  clearMenuDay: (dayDate: string) => Promise<void>
  addMenuProposal: (p: { title: string; icon: string; note: string }) => Promise<void>
  voteMenuProposal: (proposal: MenuProposal, vote: 'yes' | 'no') => Promise<void>
  deleteMenuProposal: (proposalId: string) => Promise<void>
  addHouseInfo: (h: { icon: string; title: string; value: string; link: string; note: string }) => Promise<void>
  deleteHouseInfo: (infoId: string) => Promise<void>
  addPoll: (question: string, optionLabels: string[]) => Promise<void>
  votePoll: (poll: FamPoll, optionId: string) => Promise<void>
  togglePollClosed: (poll: FamPoll) => Promise<void>
  deletePoll: (pollId: string) => Promise<void>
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
  const [tasks, setTasks] = useState<FamTask[]>([])
  const [dishes, setDishes] = useState<DishDay[]>([])
  const [vouchers, setVouchers] = useState<DishVoucher[]>([])
  const [menuDays, setMenuDays] = useState<MenuDay[]>([])
  const [menuProposals, setMenuProposals] = useState<MenuProposal[]>([])
  const [houseInfo, setHouseInfo] = useState<HouseInfo[]>([])
  const [polls, setPolls] = useState<FamPoll[]>([])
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
    const [gRes, mRes, oRes, vRes, mvRes, grRes, alRes, phRes, tkRes, dsRes, vcRes, mdRes, mpRes, hiRes, plRes, ntRes] = await Promise.all([
      supabase.from('fam_groups').select('*').eq('id', familyId).single(),
      supabase.from('fam_members').select('*').eq('family_id', familyId).order('created_at'),
      supabase.from('fam_outings').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_outing_votes').select('*').eq('family_id', familyId),
      supabase.from('fam_movies').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_grocery').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_albums').select('*').eq('family_id', familyId).order('date', { ascending: false }),
      supabase.from('fam_album_photos').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_tasks').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_dishes').select('*').eq('family_id', familyId).order('day_date'),
      supabase.from('fam_dish_vouchers').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_menu_days').select('*').eq('family_id', familyId).order('day_date'),
      supabase.from('fam_menu_proposals').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_house_info').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('fam_polls').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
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
    if (tkRes.data) setTasks(tkRes.data as FamTask[])
    if (dsRes.data) setDishes(dsRes.data as DishDay[])
    if (vcRes.data) setVouchers(vcRes.data as DishVoucher[])
    if (mdRes.data) setMenuDays(mdRes.data as MenuDay[])
    if (mpRes.data) setMenuProposals(mpRes.data as MenuProposal[])
    if (hiRes.data) setHouseInfo(hiRes.data as HouseInfo[])
    if (plRes.data) setPolls(plRes.data as FamPoll[])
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
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_tasks', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_dishes', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_dish_vouchers', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_menu_days', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_menu_proposals', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_house_info', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fam_polls', filter: `family_id=eq.${fid}` }, () => void loadFamilyData(fid))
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

  const updateMemberPermissions = async (memberId: string, patch: { role?: 'admin' | 'member'; can_edit_dishes?: boolean }) => {
    if (me?.role !== 'admin') return
    const { error: err } = await supabase.from('fam_members').update(patch).eq('id', memberId)
    if (err) { setError(err.message); return }
    setMembers((cur) => cur.map((m) => (m.id === memberId ? { ...m, ...patch } : m)))
    void hapticTap()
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
      .insert({ ...m, platform: '', family_id: group.id, created_by: uid, watched: false, votes: [uid] })
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) setMovies((cur) => [data as Movie, ...cur])
    void hapticTap()
    void sendFamilyAlert(
      '🎬 Nueva película',
      `${me?.name || 'Alguien'} agregó "${m.title}" (${m.genre})`,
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

  const addTask: StoreValue['addTask'] = async (t) => {
    if (!group) return
    const { data, error: err } = await supabase
      .from('fam_tasks')
      .insert({
        family_id: group.id,
        created_by: uid,
        assigned_to: t.assigned_to,
        title: t.title.trim(),
        note: t.note.trim(),
        due_date: t.due_date,
        done: false,
      })
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) setTasks((cur) => [data as FamTask, ...cur])
    void hapticTap()
    const target = memberName(t.assigned_to)
    void sendFamilyAlert(
      `✅ Nueva tarea para ${target}`,
      `${me?.name || 'Alguien'} mandó: ${t.title.trim()}`,
      'tareas',
    )
  }

  const toggleTask = async (task: FamTask) => {
    const done = !task.done
    const done_at = done ? new Date().toISOString() : null
    const { error: err } = await supabase.from('fam_tasks').update({ done, done_at }).eq('id', task.id)
    if (err) { setError(err.message); return }
    setTasks((cur) => cur.map((x) => (x.id === task.id ? { ...x, done, done_at } : x)))
    void hapticTap()
  }

  const deleteTask = async (taskId: string) => {
    const { error: err } = await supabase.from('fam_tasks').delete().eq('id', taskId)
    if (err) { setError(err.message); return }
    setTasks((cur) => cur.filter((x) => x.id !== taskId))
  }

  const toggleDishDay = async (dayDate: string, targetUid: string) => {
    if (!group) return
    const existing = dishes.find((d) => d.day_date === dayDate)
    if (existing && existing.assigned_to === targetUid) {
      const { error: err } = await supabase.from('fam_dishes').delete().eq('id', existing.id)
      if (err) { setError(err.message); return }
      setDishes((cur) => cur.filter((d) => d.id !== existing.id))
      void hapticTap()
      return
    }
    const { data, error: err } = await supabase
      .from('fam_dishes')
      .upsert(
        {
          family_id: group.id,
          day_date: dayDate,
          assigned_to: targetUid,
          assigned_by: uid,
          swapped_from: null,
          reason: '',
          done: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'family_id,day_date' },
      )
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) {
      setDishes((cur) => [...cur.filter((d) => d.day_date !== dayDate), data as DishDay].sort((a, b) => a.day_date.localeCompare(b.day_date)))
      void hapticTap()
    }
  }

  const toggleDishDone = async (day: DishDay) => {
    const done = !day.done
    const { error: err } = await supabase.from('fam_dishes').update({ done, updated_at: new Date().toISOString() }).eq('id', day.id)
    if (err) { setError(err.message); return }
    setDishes((cur) => cur.map((d) => (d.id === day.id ? { ...d, done } : d)))
    void hapticTap()
  }

  const setDishNote = async (day: DishDay, note: string) => {
    const clean = note.trim()
    const { error: err } = await supabase.from('fam_dishes').update({ note: clean, updated_at: new Date().toISOString() }).eq('id', day.id)
    if (err) { setError(err.message); return }
    setDishes((cur) => cur.map((d) => (d.id === day.id ? { ...d, note: clean } : d)))
  }

  const salgoDishDay = async (day: DishDay, toUid: string, reason: 'salgo' | 'enfermo' = 'salgo') => {
    if (!group) return
    const fromUid = day.assigned_to
    if (fromUid === toUid) return

    const { data: newVoucher, error: err2 } = await supabase
      .from('fam_dish_vouchers')
      .insert({
        family_id: group.id,
        owner_id: toUid,
        owed_by: fromUid,
        source_date: day.day_date,
        redeemed_date: null,
      })
      .select()
      .single()
    if (err2) { setError(err2.message); return }

    const voucherId = (newVoucher as DishVoucher).id
    const { data: updatedDay, error: err1 } = await supabase
      .from('fam_dishes')
      .update({
        assigned_to: toUid,
        assigned_by: uid,
        swapped_from: fromUid,
        reason,
        voucher_id: voucherId,
        done: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', day.id)
      .select()
      .single()
    if (err1) { setError(err1.message); return }

    if (updatedDay) setDishes((cur) => cur.map((d) => (d.id === day.id ? (updatedDay as DishDay) : d)))
    if (newVoucher) setVouchers((cur) => [newVoucher as DishVoucher, ...cur])
    void hapticTap()
    const label = reason === 'enfermo' ? '🤒 Enfermo — cambio de loza' : '🏃 Salgo — cambio de loza'
    const verb = reason === 'enfermo' ? 'marcó Enfermo' : 'sale'
    void sendFamilyAlert(
      label,
      `${memberName(fromUid)} ${verb} el ${day.day_date}. Le toca a ${memberName(toUid)} (+1 vale de día completo).`,
      'loza',
    )
  }

  const undoDishSwap = async (day: DishDay) => {
    if (!group || !day.swapped_from) return
    const prevOwner = day.swapped_from
    const coveredBy = day.assigned_to
    const { data: updatedDay, error: err1 } = await supabase
      .from('fam_dishes')
      .update({
        assigned_to: prevOwner,
        assigned_by: uid,
        swapped_from: null,
        reason: '',
        voucher_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', day.id)
      .select()
      .single()
    if (err1) { setError(err1.message); return }

    // Eliminar el vale otorgado al otro por este día
    let removedVoucherId = day.voucher_id
    if (removedVoucherId) {
      await supabase.from('fam_dish_vouchers').delete().eq('id', removedVoucherId)
    } else {
      const match = vouchers.find((v) => !v.redeemed_date && v.owner_id === coveredBy && v.owed_by === prevOwner && v.source_date === day.day_date)
      if (match) {
        removedVoucherId = match.id
        await supabase.from('fam_dish_vouchers').delete().eq('id', match.id)
      }
    }

    if (updatedDay) setDishes((cur) => cur.map((d) => (d.id === day.id ? (updatedDay as DishDay) : d)))
    if (removedVoucherId) setVouchers((cur) => cur.filter((v) => v.id !== removedVoucherId))
    void hapticTap()
    void sendFamilyAlert(
      '↩️ Loza restaurada',
      `${memberName(prevOwner)} volvió a tomar la loza del ${day.day_date} y se quitó el vale a ${memberName(coveredBy)}.`,
      'loza',
    )
  }

  const redeemDishVoucher = async (day: DishDay, voucher: DishVoucher) => {
    if (!group) return
    const { data: updatedDay, error: err1 } = await supabase
      .from('fam_dishes')
      .update({
        assigned_to: voucher.owed_by,
        assigned_by: uid,
        swapped_from: day.assigned_to,
        reason: 'vale',
        done: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', day.id)
      .select()
      .single()
    if (err1) { setError(err1.message); return }

    const { data: updatedVoucher, error: err2 } = await supabase
      .from('fam_dish_vouchers')
      .update({ redeemed_date: day.day_date })
      .eq('id', voucher.id)
      .select()
      .single()
    if (err2) { setError(err2.message); return }

    if (updatedDay) setDishes((cur) => cur.map((d) => (d.id === day.id ? (updatedDay as DishDay) : d)))
    if (updatedVoucher) setVouchers((cur) => cur.map((v) => (v.id === voucher.id ? (updatedVoucher as DishVoucher) : v)))
    void hapticTap()
    void sendFamilyAlert(
      '🎟️ Vale de loza cobrado',
      `${memberName(voucher.owner_id)} cobró un vale: la loza del ${day.day_date} pasa a ${memberName(voucher.owed_by)}.`,
      'loza',
    )
  }

  const saveMenuDay = async (dayDate: string, meal: string, ingredients: string) => {
    if (!group) return
    const { data, error: err } = await supabase
      .from('fam_menu_days')
      .upsert(
        {
          family_id: group.id,
          day_date: dayDate,
          meal: meal.trim(),
          ingredients: ingredients.trim(),
          updated_by: uid,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'family_id,day_date' },
      )
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) {
      setMenuDays((cur) => [...cur.filter((d) => d.day_date !== dayDate), data as MenuDay].sort((a, b) => a.day_date.localeCompare(b.day_date)))
      void hapticTap()
    }
  }

  const clearMenuDay = async (dayDate: string) => {
    if (!group) return
    const { error: err } = await supabase.from('fam_menu_days').delete().eq('family_id', group.id).eq('day_date', dayDate)
    if (err) { setError(err.message); return }
    setMenuDays((cur) => cur.filter((d) => d.day_date !== dayDate))
  }

  const addMenuProposal: StoreValue['addMenuProposal'] = async (p) => {
    if (!group) return
    const { data, error: err } = await supabase
      .from('fam_menu_proposals')
      .insert({
        family_id: group.id,
        created_by: uid,
        title: p.title.trim(),
        icon: p.icon || '🍽️',
        note: p.note.trim(),
        votes_yes: [uid],
        votes_no: [],
      })
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) setMenuProposals((cur) => [data as MenuProposal, ...cur])
    void hapticTap()
    void sendFamilyAlert(
      `${p.icon || '🍽️'} Propuesta de comida`,
      `${me?.name || 'Alguien'} propuso: ${p.title.trim()} — ¡vota Sí o No!`,
      'menu',
    )
  }

  const voteMenuProposal = async (proposal: MenuProposal, vote: 'yes' | 'no') => {
    const yes0 = Array.isArray(proposal.votes_yes) ? proposal.votes_yes : []
    const no0 = Array.isArray(proposal.votes_no) ? proposal.votes_no : []
    let votes_yes = yes0.filter((x) => x !== uid)
    let votes_no = no0.filter((x) => x !== uid)
    if (vote === 'yes' && !yes0.includes(uid)) votes_yes = [...votes_yes, uid]
    if (vote === 'no' && !no0.includes(uid)) votes_no = [...votes_no, uid]
    const { error: err } = await supabase
      .from('fam_menu_proposals')
      .update({ votes_yes, votes_no })
      .eq('id', proposal.id)
    if (err) { setError(err.message); return }
    setMenuProposals((cur) => cur.map((x) => (x.id === proposal.id ? { ...x, votes_yes, votes_no } : x)))
    void hapticTap()
  }

  const deleteMenuProposal = async (proposalId: string) => {
    const { error: err } = await supabase.from('fam_menu_proposals').delete().eq('id', proposalId)
    if (err) { setError(err.message); return }
    setMenuProposals((cur) => cur.filter((x) => x.id !== proposalId))
  }

  const addHouseInfo: StoreValue['addHouseInfo'] = async (h) => {
    if (!group) return
    const { data, error: err } = await supabase
      .from('fam_house_info')
      .insert({
        family_id: group.id,
        created_by: uid,
        icon: h.icon || '📌',
        title: h.title.trim(),
        value: h.value.trim(),
        link: h.link.trim(),
        note: h.note.trim(),
      })
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) setHouseInfo((cur) => [data as HouseInfo, ...cur])
    void hapticTap()
  }

  const deleteHouseInfo = async (infoId: string) => {
    const { error: err } = await supabase.from('fam_house_info').delete().eq('id', infoId)
    if (err) { setError(err.message); return }
    setHouseInfo((cur) => cur.filter((x) => x.id !== infoId))
  }

  const addPoll = async (question: string, optionLabels: string[]) => {
    if (!group) return
    const cleanOpts = optionLabels
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label, idx) => ({ id: `opt-${idx + 1}-${Date.now().toString(36)}`, label, votes: [] as string[] }))
    if (cleanOpts.length < 2) return
    const { data, error: err } = await supabase
      .from('fam_polls')
      .insert({ family_id: group.id, created_by: uid, question: question.trim(), options: cleanOpts, closed: false })
      .select()
      .single()
    if (err) { setError(err.message); return }
    if (data) setPolls((cur) => [data as FamPoll, ...cur])
    void hapticTap()
    void sendFamilyAlert('📊 Nueva encuesta', `${me?.name || 'Alguien'} preguntó: ${question.trim()}`, 'encuestas')
  }

  const votePoll = async (poll: FamPoll, optionId: string) => {
    if (poll.closed) return
    const opts = Array.isArray(poll.options) ? poll.options : []
    const next = opts.map((o) => {
      const curVotes = Array.isArray(o.votes) ? o.votes : []
      const hasMe = curVotes.includes(uid)
      if (o.id === optionId) {
        return { ...o, votes: hasMe ? curVotes.filter((x) => x !== uid) : [...curVotes, uid] }
      }
      return { ...o, votes: curVotes.filter((x) => x !== uid) }
    })
    const { error: err } = await supabase.from('fam_polls').update({ options: next }).eq('id', poll.id)
    if (err) { setError(err.message); return }
    setPolls((cur) => cur.map((p) => (p.id === poll.id ? { ...p, options: next } : p)))
    void hapticTap()
  }

  const togglePollClosed = async (poll: FamPoll) => {
    const closed = !poll.closed
    const { error: err } = await supabase.from('fam_polls').update({ closed }).eq('id', poll.id)
    if (err) { setError(err.message); return }
    setPolls((cur) => cur.map((p) => (p.id === poll.id ? { ...p, closed } : p)))
  }

  const deletePoll = async (pollId: string) => {
    const { error: err } = await supabase.from('fam_polls').delete().eq('id', pollId)
    if (err) { setError(err.message); return }
    setPolls((cur) => cur.filter((p) => p.id !== pollId))
  }

  return (
    <Ctx.Provider
      value={{
        uid, email, loading, online, group, me, members,
        outings, votes, movies, grocery, albums, photos, tasks, dishes, vouchers, menuDays, menuProposals, houseInfo, polls, notifications,
        banner, dismissBanner: () => setBanner(null),
        error, clearError: () => setError(''),
        reload, createFamily, joinFamily, updateProfile, updateMemberPermissions,
        addOuting, voteOuting, setOutingStatus, deleteOuting,
        addMovie, toggleMovieVote, markMovieWatched, deleteMovie,
        addGrocery, toggleGrocery, clearCheckedGrocery, deleteGrocery,
        addAlbum, deleteAlbum, addAlbumPhoto, deleteAlbumPhoto,
        addTask, toggleTask, deleteTask,
        toggleDishDay, toggleDishDone, setDishNote, salgoDishDay, undoDishSwap, redeemDishVoucher,
        saveMenuDay, clearMenuDay, addMenuProposal, voteMenuProposal, deleteMenuProposal,
        addHouseInfo, deleteHouseInfo,
        addPoll, votePoll, togglePollClosed, deletePoll,
        memberName,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
