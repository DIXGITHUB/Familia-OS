import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { Rewind2027 } from '../components/Rewind2027'
import { fmtDate, tallyVotes } from '../lib/helpers'
import { useStore } from '../lib/store'

export default function Inicio({ go }: { go: (tab: string) => void }) {
  const { group, me, members, outings, votes, movies, grocery, albums, photos, memberName } = useStore()
  const [copied, setCopied] = useState(false)
  const [rewind, setRewind] = useState(false)

  const latestOuting = outings[0] ?? null
  const pendingGrocery = grocery.filter((g) => !g.checked).length
  const pendingMovies = movies.filter((m) => !m.watched).length

  const copyCode = async () => {
    if (!group?.code) return
    try {
      await navigator.clipboard.writeText(group.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* ignore */ }
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <section className="card card-hero col" style={{ gap: 12 }}>
        <div className="row between">
          <div>
            <div className="small muted" style={{ fontWeight: 700 }}>Hola, {me?.name || 'Familia'} 🌿</div>
            <h1 className="h1" style={{ marginTop: 2 }}>{group?.name || 'Mi Familia'}</h1>
          </div>
          {group?.code && (
            <button className="pill" onClick={() => void copyCode()} title="Copiar código familiar">
              {copied ? '✓ Copiado' : `🔑 ${group.code}`}
            </button>
          )}
        </div>

        <div className="row" style={{ gap: 8 }}>
          {members.map((m) => (
            <div key={m.id} className="row nw" style={{ background: 'rgba(255,255,255,0.85)', padding: '4px 10px 4px 4px', borderRadius: 999, border: '1px solid var(--line)' }}>
              <Avatar member={m} size={26} />
              <span style={{ fontSize: 12.5, fontWeight: 700 }}>{m.name}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid2">
        <button className="stat-box" style={{ textAlign: 'left' }} onClick={() => go('panoramas')}>
          <b>{outings.length}</b>
          <span>🌿 Panoramas</span>
        </button>
        <button className="stat-box" style={{ textAlign: 'left' }} onClick={() => go('super')}>
          <b>{pendingGrocery}</b>
          <span>🛒 Pendientes súper</span>
        </button>
        <button className="stat-box" style={{ textAlign: 'left' }} onClick={() => go('peliculas')}>
          <b>{pendingMovies}</b>
          <span>🎬 Pelis por ver</span>
        </button>
        <button className="stat-box" style={{ textAlign: 'left' }} onClick={() => go('albumes')}>
          <b>{photos.length}</b>
          <span>📸 Fotos en {albums.length} álbumes</span>
        </button>
      </div>

      {latestOuting && (() => {
        const t = tallyVotes(votes, latestOuting.id)
        return (
          <section className="card col" style={{ gap: 8 }}>
            <div className="row between">
              <span className="pill">Último panorama propuesto</span>
              <button className="btn soft sm" onClick={() => go('panoramas')}>Ver todos</button>
            </div>
            <div className="row nw" style={{ gap: 10 }}>
              <span style={{ fontSize: 30 }}>{latestOuting.icon}</span>
              <div className="grow">
                <div className="h2">{latestOuting.title}</div>
                <div className="small muted">
                  Por {memberName(latestOuting.created_by)}
                  {latestOuting.place ? ` · 📍 ${latestOuting.place}` : ''}
                  {latestOuting.date ? ` · ${fmtDate(latestOuting.date)}` : ''}
                </div>
              </div>
            </div>
            <div className="row" style={{ gap: 6 }}>
              <span className="pill">✅ Voy: {t.yes.length}</span>
              <span className="pill warn">🤔 Tal vez: {t.maybe.length}</span>
            </div>
          </section>
        )
      })()}

      <section className="card card-rewind row between nw" style={{ gap: 14 }}>
        <div className="col" style={{ gap: 4 }}>
          <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.9, letterSpacing: '0.04em' }}>RECUERDOS DEL AÑO</div>
          <div style={{ fontSize: 21, fontWeight: 900 }}>✨ Rewind 2027</div>
          <div style={{ fontSize: 13, opacity: 0.92 }}>Mira el resumen animado de sus salidas, películas y fotos juntos.</div>
        </div>
        <button className="btn white sm" onClick={() => setRewind(true)}>Ver ahora</button>
      </section>

      {rewind && <Rewind2027 onClose={() => setRewind(false)} />}
    </div>
  )
}
