import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { fmtDate, tallyVotes, todayISO } from '../lib/helpers'
import { useStore } from '../lib/store'

export default function Inicio({ go }: { go: (tab: string) => void }) {
  const {
    uid, group, me, members, outings, votes, movies, grocery, albums, photos, tasks, dishes, vouchers, menuDays, menuProposals, memberName,
  } = useStore()
  const [copied, setCopied] = useState(false)

  const latestOuting = outings[0] ?? null
  const pendingGrocery = grocery.filter((g) => !g.checked).length
  const pendingMovies = movies.filter((m) => !m.watched).length
  const pendingTasks = tasks.filter((t) => !t.done).length
  const myTasks = tasks.filter((t) => !t.done && t.assigned_to === uid).length
  const todayDish = dishes.find((d) => d.day_date === todayISO()) ?? null
  const openVouchers = vouchers.filter((v) => !v.redeemed_date).length
  const todayMenu = menuDays.find((d) => d.day_date === todayISO()) ?? null

  const copyCode = async () => {
    if (!group?.code) return
    try {
      await navigator.clipboard.writeText(group.code)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = group.code
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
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
            <button
              type="button"
              className="pill"
              style={{ border: 0 }}
              onClick={() => void copyCode()}
              title="Copiar código familiar"
            >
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
        <button type="button" className="stat-box" style={{ textAlign: 'left' }} onClick={() => go('loza')}>
          <b style={{ fontSize: 18 }}>{todayDish ? memberName(todayDish.assigned_to) : 'Libre'}</b>
          <span>🍽️ Loza hoy{openVouchers ? ` · ${openVouchers} vale${openVouchers > 1 ? 's' : ''}` : ''}</span>
        </button>
        <button type="button" className="stat-box" style={{ textAlign: 'left' }} onClick={() => go('tareas')}>
          <b>{pendingTasks}</b>
          <span>✅ Tareas{myTasks ? ` (${myTasks} tuyas)` : ''}</span>
        </button>
        <button type="button" className="stat-box" style={{ textAlign: 'left' }} onClick={() => go('super')}>
          <b>{pendingGrocery}</b>
          <span>🛒 Lista de compras</span>
        </button>
        <button type="button" className="stat-box" style={{ textAlign: 'left' }} onClick={() => go('panoramas')}>
          <b>{outings.length}</b>
          <span>🌿 Panoramas</span>
        </button>
        <button type="button" className="stat-box" style={{ textAlign: 'left' }} onClick={() => go('peliculas')}>
          <b>{pendingMovies}</b>
          <span>🎬 Películas por ver</span>
        </button>
        <button type="button" className="stat-box" style={{ textAlign: 'left' }} onClick={() => go('albumes')}>
          <b>{photos.length}</b>
          <span>📸 {albums.length} álbumes</span>
        </button>
      </div>

      <button type="button" className="card row between nw" style={{ textAlign: 'left', gap: 12 }} onClick={() => go('menu')}>
        <span style={{ fontSize: 28 }}>🍝</span>
        <div className="grow">
          <div className="xs muted" style={{ fontWeight: 700 }}>MENÚ DE HOY</div>
          <div className="h3">{todayMenu?.meal || 'Sin definir · toca para ver o proponer'}</div>
        </div>
        {menuProposals.length > 0 && <span className="pill">{menuProposals.length} vot.</span>}
      </button>

      {latestOuting && (() => {
        const t = tallyVotes(votes, latestOuting.id)
        return (
          <section className="card col" style={{ gap: 8 }}>
            <div className="row between">
              <span className="pill">Último panorama propuesto</span>
              <button type="button" className="btn soft sm" onClick={() => go('panoramas')}>Ver todos</button>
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
    </div>
  )
}
