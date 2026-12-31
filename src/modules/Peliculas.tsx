import { useState, type FormEvent } from 'react'
import { MOVIE_GENRES, safeUrl } from '../lib/helpers'
import { useStore } from '../lib/store'

export default function Peliculas() {
  const { uid, movies, addMovie, toggleMovieVote, markMovieWatched, deleteMovie, memberName } = useStore()
  const [tab, setTab] = useState<'todo' | 'watched'>('todo')
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState(MOVIE_GENRES[0])
  const [duration, setDuration] = useState('')
  const [link, setLink] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const list = movies
    .filter((m) => (tab === 'todo' ? !m.watched : m.watched))
    .sort((a, b) => (b.votes?.length ?? 0) - (a.votes?.length ?? 0))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || busy) return
    setBusy(true)
    await addMovie({ title: title.trim(), genre, duration: duration.trim(), link: link.trim(), note: note.trim() })
    setTitle(''); setGenre(MOVIE_GENRES[0]); setDuration(''); setLink(''); setNote('')
    setBusy(false)
    setOpen(false)
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between">
        <div>
          <h1 className="h1">Películas</h1>
          <div className="small muted">Voten qué ver juntos en la noche</div>
        </div>
        <button className="btn sm" onClick={() => setOpen(true)}>+ Agregar</button>
      </div>

      <div className="seg">
        <button className={tab === 'todo' ? 'active' : ''} onClick={() => setTab('todo')}>
          Por ver ({movies.filter((m) => !m.watched).length})
        </button>
        <button className={tab === 'watched' ? 'active' : ''} onClick={() => setTab('watched')}>
          Ya vistas ({movies.filter((m) => m.watched).length})
        </button>
      </div>

      {!list.length ? (
        <div className="card empty-box">
          <div className="empty-ico">🎬</div>
          <div className="h2">{tab === 'todo' ? 'Lista vacía' : 'Aún no marcan ninguna'}</div>
          <p className="small muted" style={{ margin: 0 }}>
            {tab === 'todo' ? 'Agrega una película con su género y voten en familia.' : 'Cuando terminen una película, márquenla como vista con estrellas.'}
          </p>
        </div>
      ) : (
        list.map((m) => {
          const votes = Array.isArray(m.votes) ? m.votes : []
          const voted = votes.includes(uid)
          return (
            <article key={m.id} className="card col" style={{ gap: 10 }}>
              <div className="row between nw">
                <div className="grow">
                  <div className="h2">{m.title}</div>
                  <div className="xs muted">Propuesta por {memberName(m.created_by)}</div>
                </div>
                <div className="row" style={{ gap: 5, justifyContent: 'flex-end' }}>
                  {m.genre && <span className="pill">{m.genre}</span>}
                  {m.duration && <span className="pill neutral">⏱ {m.duration}</span>}
                </div>
              </div>

              {m.note && <p className="small" style={{ margin: 0 }}>{m.note}</p>}
              {m.link && <a className="small" href={safeUrl(m.link)} target="_blank" rel="noreferrer">🔗 Ver tráiler / link</a>}

              {!m.watched ? (
                <div className="row between">
                  <button className={'chip-btn' + (voted ? ' active' : '')} onClick={() => void toggleMovieVote(m)}>
                    👍 Quiero verla ({votes.length})
                  </button>
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn soft sm" onClick={() => void markMovieWatched(m, true, 5)}>✓ Ya la vimos</button>
                    <button className="btn ghost sm" style={{ color: 'var(--danger)' }} onClick={() => void deleteMovie(m.id)}>Borrar</button>
                  </div>
                </div>
              ) : (
                <div className="row between">
                  <div className="row" style={{ gap: 4 }}>
                    {[1, 2, 3, 4, 5].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => void markMovieWatched(m, true, st)}
                        style={{ border: 0, background: 'none', fontSize: 20, padding: 2, color: (m.rating ?? 0) >= st ? '#f59e0b' : '#cbd5e1' }}
                        aria-label={`${st} estrellas`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn ghost sm" onClick={() => void markMovieWatched(m, false, null)}>Volver a lista</button>
                    <button className="btn ghost sm" style={{ color: 'var(--danger)' }} onClick={() => void deleteMovie(m.id)}>Borrar</button>
                  </div>
                </div>
              )}
            </article>
          )
        })
      )}

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <form className="modal-card col" onClick={(e) => e.stopPropagation()} onSubmit={(e) => void submit(e)}>
            <div className="row between">
              <h2 className="h2">Agregar película</h2>
              <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Cerrar</button>
            </div>
            <div className="field">
              <label>Nombre</label>
              <input className="input" required autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Intensamente 2" />
            </div>
            <div className="field">
              <label>Género</label>
              <div className="chip-row">
                {MOVIE_GENRES.map((g) => (
                  <button key={g} type="button" className={'chip-btn' + (genre === g ? ' active' : '')} onClick={() => setGenre(g)}>{g}</button>
                ))}
              </div>
            </div>
            <div className="field">
              <label>Duración (opcional)</label>
              <input className="input" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="Ej: 1h 45m o 110 min" />
            </div>
            <div className="field">
              <label>Link / tráiler (opcional)</label>
              <input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://..." />
            </div>
            <div className="field">
              <label>Nota (opcional)</label>
              <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Buenísima para ver el viernes…" />
            </div>
            <button className="btn full" type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Agregar y avisar 🔔'}</button>
          </form>
        </div>
      )}
    </div>
  )
}
