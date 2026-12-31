import { useMemo, useState, type FormEvent } from 'react'
import { fmtDate, MEAL_ICONS, startOfWeekISO, todayISO, weekDays } from '../lib/helpers'
import { useStore } from '../lib/store'
import type { MenuProposal } from '../lib/types'

export default function Menu({ go }: { go: (tab: string) => void }) {
  const {
    uid, menuDays, menuProposals,
    saveMenuDay, clearMenuDay, addMenuProposal, voteMenuProposal, deleteMenuProposal, addGrocery, memberName,
  } = useStore()

  const [view, setView] = useState<'week' | 'proposals'>('week')
  const [weekOffset, setWeekOffset] = useState(0)
  const [editingDate, setEditingDate] = useState<string | null>(null)
  const [meal, setMeal] = useState('')
  const [ingredients, setIngredients] = useState('')
  const [sentDay, setSentDay] = useState<string | null>(null)

  const [openProp, setOpenProp] = useState(false)
  const [propTitle, setPropTitle] = useState('')
  const [propIcon, setPropIcon] = useState(MEAL_ICONS[0])
  const [propNote, setPropNote] = useState('')
  const [assigningProp, setAssigningProp] = useState<MenuProposal | null>(null)
  const [busy, setBusy] = useState(false)

  const monday = startOfWeekISO(weekOffset)
  const days = useMemo(() => weekDays(monday), [monday])
  const today = todayISO()

  const weekLabel = weekOffset === 0
    ? 'Esta semana'
    : weekOffset === 1
      ? 'Próxima semana'
      : weekOffset === -1
        ? 'Semana pasada'
        : `Semana del ${fmtDate(monday)}`

  const openEditDay = (iso: string) => {
    const cur = menuDays.find((d) => d.day_date === iso)
    setMeal(cur?.meal ?? '')
    setIngredients(cur?.ingredients ?? '')
    setEditingDate(iso)
  }

  const submitDay = async (e: FormEvent) => {
    e.preventDefault()
    if (!editingDate || busy) return
    setBusy(true)
    if (!meal.trim()) {
      await clearMenuDay(editingDate)
    } else {
      await saveMenuDay(editingDate, meal, ingredients)
    }
    setBusy(false)
    setEditingDate(null)
  }

  const sendIngredientsToGrocery = async (iso: string, raw: string) => {
    const items = raw.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean)
    if (!items.length) return
    for (const item of items) {
      await addGrocery({ title: item, qty: '', category: 'Abarrotes' })
    }
    setSentDay(iso)
    setTimeout(() => setSentDay((cur) => (cur === iso ? null : cur)), 2500)
  }

  const submitProposal = async (e: FormEvent) => {
    e.preventDefault()
    if (!propTitle.trim() || busy) return
    setBusy(true)
    await addMenuProposal({ title: propTitle, icon: propIcon, note: propNote })
    setPropTitle(''); setPropIcon(MEAL_ICONS[0]); setPropNote('')
    setBusy(false)
    setOpenProp(false)
    setView('proposals')
  }

  const assignProposalToDay = async (iso: string) => {
    if (!assigningProp) return
    await saveMenuDay(iso, `${assigningProp.icon} ${assigningProp.title}`, '')
    setAssigningProp(null)
    setView('week')
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between">
        <div>
          <h1 className="h1">Menú de la semana</h1>
          <div className="small muted">Organicen comidas y voten propuestas</div>
        </div>
        <button className="btn sm" onClick={() => setOpenProp(true)}>+ Proponer</button>
      </div>

      <div className="seg">
        <button className={view === 'week' ? 'active' : ''} onClick={() => setView('week')}>
          📅 Semana
        </button>
        <button className={view === 'proposals' ? 'active' : ''} onClick={() => setView('proposals')}>
          🗳️ Propuestas ({menuProposals.length})
        </button>
      </div>

      {view === 'week' ? (
        <>
          <div className="card row between nw" style={{ padding: '10px 12px' }}>
            <button className="btn ghost sm" onClick={() => setWeekOffset((w) => w - 1)}>←</button>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 800, fontSize: 14.5 }}>{weekLabel}</div>
              <div className="xs muted">{fmtDate(days[0].iso)} – {fmtDate(days[6].iso)}</div>
            </div>
            <button className="btn ghost sm" onClick={() => setWeekOffset((w) => w + 1)}>→</button>
          </div>

          <div className="col" style={{ gap: 10 }}>
            {days.map((d) => {
              const entry = menuDays.find((x) => x.day_date === d.iso) ?? null
              const isToday = d.iso === today
              return (
                <article
                  key={d.iso}
                  className="card col"
                  style={{
                    gap: 8,
                    borderColor: isToday ? 'var(--green)' : undefined,
                    boxShadow: isToday ? '0 0 0 2px var(--green-soft), var(--shadow)' : undefined,
                  }}
                >
                  <div className="row between nw">
                    <div className="row nw" style={{ gap: 8 }}>
                      <div
                        style={{
                          width: 40, height: 40, borderRadius: 12,
                          background: isToday ? 'var(--green)' : 'var(--green-soft)',
                          color: isToday ? '#fff' : 'var(--green-dark)',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                          fontWeight: 800, lineHeight: 1.05, flexShrink: 0,
                        }}
                      >
                        <span style={{ fontSize: 10, textTransform: 'uppercase' }}>{d.short}</span>
                        <span style={{ fontSize: 14 }}>{d.dayNum}</span>
                      </div>
                      <div>
                        <div className="row" style={{ gap: 6 }}>
                          <span className="h3">{d.label}</span>
                          {isToday && <span className="pill" style={{ padding: '2px 7px', fontSize: 10.5 }}>HOY</span>}
                        </div>
                        <div className="small" style={{ fontWeight: entry ? 700 : 400, color: entry ? 'var(--ink)' : 'var(--muted)' }}>
                          {entry?.meal || 'Sin definir todavía'}
                        </div>
                      </div>
                    </div>
                    <button className="btn soft sm" onClick={() => openEditDay(d.iso)}>
                      {entry ? 'Editar' : '+ Poner'}
                    </button>
                  </div>

                  {entry?.ingredients && (
                    <div className="row between" style={{ background: 'var(--bg)', padding: '8px 10px', borderRadius: 12, gap: 8 }}>
                      <span className="xs muted grow"><b>Ingredientes:</b> {entry.ingredients}</span>
                      <button
                        type="button"
                        className="btn ghost sm"
                        onClick={() => void sendIngredientsToGrocery(d.iso, entry.ingredients)}
                      >
                        {sentDay === d.iso ? '✓ En compras' : '🛒 A compras'}
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
          {sentDay && (
            <button className="btn soft sm full" onClick={() => go('super')}>
              Ir a Lista de compras →
            </button>
          )}
        </>
      ) : (
        !menuProposals.length ? (
          <div className="card empty-box">
            <div className="empty-ico">🍝</div>
            <div className="h2">Sin propuestas aún</div>
            <p className="small muted" style={{ margin: 0, maxWidth: 280 }}>
              Propón una comida y toda la familia vota <b>Sí</b> o <b>No</b> en tiempo real.
            </p>
            <button className="btn" onClick={() => setOpenProp(true)}>Proponer comida</button>
          </div>
        ) : (
          <div className="col" style={{ gap: 10 }}>
            {menuProposals.map((p) => {
              const yes = Array.isArray(p.votes_yes) ? p.votes_yes : []
              const no = Array.isArray(p.votes_no) ? p.votes_no : []
              const myYes = yes.includes(uid)
              const myNo = no.includes(uid)
              return (
                <article key={p.id} className="card col" style={{ gap: 10 }}>
                  <div className="row between nw">
                    <div className="row nw" style={{ gap: 10 }}>
                      <span style={{ fontSize: 30 }}>{p.icon}</span>
                      <div>
                        <div className="h2">{p.title}</div>
                        <div className="xs muted">Propuesto por {memberName(p.created_by)}</div>
                      </div>
                    </div>
                    <button className="btn ghost sm" style={{ color: 'var(--danger)' }} onClick={() => void deleteMenuProposal(p.id)}>✕</button>
                  </div>

                  {p.note && <p className="small muted" style={{ margin: 0 }}>{p.note}</p>}

                  <div className="row between">
                    <div className="row" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className={'chip-btn' + (myYes ? ' active' : '')}
                        onClick={() => void voteMenuProposal(p, 'yes')}
                      >
                        👍 Sí ({yes.length})
                      </button>
                      <button
                        type="button"
                        className="chip-btn"
                        style={myNo ? { background: '#ef4444', borderColor: '#ef4444', color: '#fff' } : undefined}
                        onClick={() => void voteMenuProposal(p, 'no')}
                      >
                        👎 No ({no.length})
                      </button>
                    </div>
                    <button type="button" className="btn soft sm" onClick={() => setAssigningProp(p)}>
                      📅 Poner en un día
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )
      )}

      {editingDate && (
        <div className="modal-backdrop" onClick={() => setEditingDate(null)}>
          <form className="modal-card col" onClick={(e) => e.stopPropagation()} onSubmit={(e) => void submitDay(e)}>
            <div className="row between">
              <h2 className="h2">Menú · {fmtDate(editingDate)}</h2>
              <button type="button" className="btn ghost sm" onClick={() => setEditingDate(null)}>Cerrar</button>
            </div>
            <div className="field">
              <label>¿Qué se come este día?</label>
              <input className="input" autoFocus value={meal} onChange={(e) => setMeal(e.target.value)} placeholder="Ej: Tallarines con salsa, Pollo al horno…" />
            </div>
            <div className="field">
              <label>Ingredientes (opcional, separados por coma)</label>
              <input className="input" value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder="Ej: Fideos, carne molida, salsa de tomate" />
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn grow" type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
              {meal && (
                <button type="button" className="btn danger" onClick={() => { void clearMenuDay(editingDate); setEditingDate(null) }}>
                  Borrar
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {openProp && (
        <div className="modal-backdrop" onClick={() => setOpenProp(false)}>
          <form className="modal-card col" onClick={(e) => e.stopPropagation()} onSubmit={(e) => void submitProposal(e)}>
            <div className="row between">
              <h2 className="h2">Proponer comida</h2>
              <button type="button" className="btn ghost sm" onClick={() => setOpenProp(false)}>Cerrar</button>
            </div>
            <div className="field">
              <label>Ícono</label>
              <div className="icon-grid">
                {MEAL_ICONS.map((ic) => (
                  <button key={ic} type="button" className={'icon-cell' + (propIcon === ic ? ' active' : '')} onClick={() => setPropIcon(ic)}>
                    {ic}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label>¿Qué propones?</label>
              <input className="input" required autoFocus value={propTitle} onChange={(e) => setPropTitle(e.target.value)} placeholder="Ej: Lasaña, Hamburguesas caseras, Sushi…" />
            </div>
            <div className="field">
              <label>Nota (opcional)</label>
              <input className="input" value={propNote} onChange={(e) => setPropNote(e.target.value)} placeholder="Para el sábado en la noche…" />
            </div>
            <button className="btn full" type="submit" disabled={busy}>
              {busy ? 'Publicando…' : 'Proponer y avisar 🔔'}
            </button>
          </form>
        </div>
      )}

      {assigningProp && (
        <div className="modal-backdrop" onClick={() => setAssigningProp(null)}>
          <div className="modal-card col" onClick={(e) => e.stopPropagation()}>
            <div className="row between">
              <h2 className="h2">¿Qué día ponemos {assigningProp.icon} {assigningProp.title}?</h2>
              <button type="button" className="btn ghost sm" onClick={() => setAssigningProp(null)}>Cerrar</button>
            </div>
            <div className="col" style={{ gap: 6 }}>
              {days.map((d) => (
                <button key={d.iso} type="button" className="btn ghost full" style={{ justifyContent: 'space-between' }} onClick={() => void assignProposalToDay(d.iso)}>
                  <span>{d.label} {d.dayNum}</span>
                  <span className="xs muted">{menuDays.find((x) => x.day_date === d.iso)?.meal || 'Libre'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
