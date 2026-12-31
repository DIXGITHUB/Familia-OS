import { useState, type FormEvent } from 'react'
import { Avatar } from '../components/Avatar'
import { fmtDate, mapsUrl, OUTING_ICONS, safeUrl, tallyVotes } from '../lib/helpers'
import { useStore } from '../lib/store'
import type { Outing, OutingStatus, VoteValue } from '../lib/types'

const STATUS_LABEL: Record<OutingStatus, string> = {
  idea: '💡 Idea',
  confirmed: '✅ Confirmado',
  done: '🎉 Hecho',
}

export default function Panoramas({ go }: { go: (tab: string) => void }) {
  const { uid, outings, votes, members, addOuting, voteOuting, setOutingStatus, deleteOuting, addAlbum, memberName } = useStore()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [icon, setIcon] = useState('🌿')
  const [place, setPlace] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [igUrl, setIgUrl] = useState('')
  const [tiktokUrl, setTiktokUrl] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const reset = () => {
    setTitle(''); setIcon('🌿'); setPlace(''); setDate(''); setTime(''); setIgUrl(''); setTiktokUrl(''); setNote('')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || busy) return
    setBusy(true)
    await addOuting({
      title: title.trim(),
      icon,
      place: place.trim(),
      date,
      time,
      ig_url: igUrl.trim(),
      tiktok_url: tiktokUrl.trim(),
      note: note.trim(),
    })
    reset()
    setBusy(false)
    setOpen(false)
  }

  const createAlbumFor = async (o: Outing) => {
    await addAlbum({
      title: `${o.icon} ${o.title}`,
      description: o.place ? `Recuerdos en ${o.place}` : 'Fotos del panorama',
      date: o.date || new Date().toISOString().slice(0, 10),
      outing_id: o.id,
    })
    go('albumes')
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between">
        <div>
          <h1 className="h1">Panoramas</h1>
          <div className="small muted">Propon salidas y avisa a todos al instante</div>
        </div>
        <button className="btn sm" onClick={() => setOpen(true)}>+ Proponer</button>
      </div>

      {!outings.length ? (
        <div className="card empty-box">
          <div className="empty-ico">🌿</div>
          <div className="h2">Aún no hay panoramas</div>
          <p className="small muted" style={{ margin: 0, maxWidth: 280 }}>
            Propón la primera salida con lugar, fecha y links de Instagram o TikTok. Les llegará un aviso al tiro.
          </p>
          <button className="btn" onClick={() => setOpen(true)}>Proponer panorama</button>
        </div>
      ) : (
        outings.map((o) => {
          const t = tallyVotes(votes, o.id)
          const myVote = votes.find((v) => v.outing_id === o.id && v.user_id === uid)?.vote
          const nextStatus: OutingStatus = o.status === 'idea' ? 'confirmed' : o.status === 'confirmed' ? 'done' : 'idea'
          return (
            <article key={o.id} className="card col" style={{ gap: 10 }}>
              <div className="row between nw">
                <div className="row nw" style={{ gap: 10 }}>
                  <span style={{ fontSize: 30, lineHeight: 1 }}>{o.icon}</span>
                  <div>
                    <div className="h2">{o.title}</div>
                    <div className="xs muted">Propuesto por {memberName(o.created_by)}</div>
                  </div>
                </div>
                <button className="pill" style={{ border: 0 }} onClick={() => void setOutingStatus(o.id, nextStatus)} title="Cambiar estado">
                  {STATUS_LABEL[o.status]}
                </button>
              </div>

              {(o.place || o.date || o.time) && (
                <div className="row" style={{ gap: 6 }}>
                  {o.place && (
                    <a className="pill neutral" href={mapsUrl(o.place)} target="_blank" rel="noreferrer">
                      📍 {o.place}
                    </a>
                  )}
                  {o.date && <span className="pill neutral">📅 {fmtDate(o.date)}</span>}
                  {o.time && <span className="pill neutral">🕒 {o.time}</span>}
                </div>
              )}

              {o.note && <p className="small" style={{ margin: 0 }}>{o.note}</p>}

              {(o.ig_url || o.tiktok_url) && (
                <div className="row" style={{ gap: 8 }}>
                  {o.ig_url && <a className="btn soft sm" href={safeUrl(o.ig_url)} target="_blank" rel="noreferrer">📸 Instagram</a>}
                  {o.tiktok_url && <a className="btn soft sm" href={safeUrl(o.tiktok_url)} target="_blank" rel="noreferrer">🎵 TikTok</a>}
                </div>
              )}

              <div className="grid3">
                {([
                  { id: 'yes', label: `✅ Voy (${t.yes.length})` },
                  { id: 'maybe', label: `🤔 Tal vez (${t.maybe.length})` },
                  { id: 'no', label: `❌ No (${t.no.length})` },
                ] as { id: VoteValue; label: string }[]).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={'chip-btn' + (myVote === b.id ? ' active' : '')}
                    onClick={() => void voteOuting(o.id, b.id)}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              {t.yes.length > 0 && (
                <div className="row" style={{ gap: 6 }}>
                  <span className="xs muted">Van:</span>
                  {t.yes.map((v) => {
                    const m = members.find((x) => x.user_id === v.user_id)
                    return <Avatar key={v.id} member={m} size={24} />
                  })}
                </div>
              )}

              <div className="row between" style={{ borderTop: '1px solid var(--bg-soft)', paddingTop: 8 }}>
                <button className="btn soft sm" onClick={() => void createAlbumFor(o)}>📸 Crear álbum</button>
                <button className="btn ghost sm" style={{ color: 'var(--danger)' }} onClick={() => void deleteOuting(o.id)}>Borrar</button>
              </div>
            </article>
          )
        })
      )}

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <form className="modal-card col" onClick={(e) => e.stopPropagation()} onSubmit={(e) => void submit(e)}>
            <div className="row between">
              <h2 className="h2">Proponer panorama</h2>
              <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Cerrar</button>
            </div>

            <div className="field">
              <label>Título</label>
              <input className="input" required autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Ir al Parque Bicentenario" />
            </div>

            <div className="field">
              <label>Ícono</label>
              <div className="icon-grid">
                {OUTING_ICONS.map((ic) => (
                  <button key={ic} type="button" className={'icon-cell' + (icon === ic ? ' active' : '')} onClick={() => setIcon(ic)}>{ic}</button>
                ))}
              </div>
            </div>

            <div className="field">
              <label>Lugar / dirección</label>
              <input className="input" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Ej: Vitacura, Santiago" />
            </div>

            <div className="grid2">
              <div className="field">
                <label>Día posible</label>
                <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="field">
                <label>Hora</label>
                <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              </div>
            </div>

            <div className="field">
              <label>Link de Instagram (opcional)</label>
              <input className="input" value={igUrl} onChange={(e) => setIgUrl(e.target.value)} placeholder="https://instagram.com/..." />
            </div>

            <div className="field">
              <label>Link de TikTok (opcional)</label>
              <input className="input" value={tiktokUrl} onChange={(e) => setTiktokUrl(e.target.value)} placeholder="https://tiktok.com/..." />
            </div>

            <div className="field">
              <label>Nota (opcional)</label>
              <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Llevar manta, ir temprano, etc." />
            </div>

            <button className="btn full" type="submit" disabled={busy}>
              {busy ? 'Publicando…' : 'Publicar y avisar a la familia 🔔'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
