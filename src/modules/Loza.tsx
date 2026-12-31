import { useMemo, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { findOtherDishPartner, fmtDate, startOfWeekISO, todayISO, weekDays } from '../lib/helpers'
import { useStore } from '../lib/store'
import type { DishDay } from '../lib/types'

export default function Loza() {
  const {
    uid, me, members, dishes, vouchers,
    toggleDishDay, toggleDishDone, setDishNote, salgoDishDay, undoDishSwap, redeemDishVoucher,
    updateMemberPermissions, memberName,
  } = useStore()

  const [weekOffset, setWeekOffset] = useState(0)
  const [confirmSwap, setConfirmSwap] = useState<{ day: DishDay; toUid: string; reason: 'salgo' | 'enfermo' } | null>(null)
  const [noteDay, setNoteDay] = useState<DishDay | null>(null)
  const [noteText, setNoteText] = useState('')
  const [showAdminCfg, setShowAdminCfg] = useState(false)

  const isAdmin = me?.role === 'admin'
  const canEdit = !!me?.can_edit_dishes

  const dishPlayers = useMemo(() => {
    const enabled = members.filter((m) => m.can_edit_dishes)
    return enabled.length ? enabled : members
  }, [members])

  const monday = startOfWeekISO(weekOffset)
  const days = useMemo(() => weekDays(monday), [monday])
  const today = todayISO()
  const openVouchers = useMemo(() => vouchers.filter((v) => !v.redeemed_date), [vouchers])

  const voucherSummary = useMemo(() => {
    const map = new Map<string, { ownerId: string; owedBy: string; count: number }>()
    for (const v of openVouchers) {
      const k = `${v.owner_id}:${v.owed_by}`
      const cur = map.get(k)
      if (cur) cur.count += 1
      else map.set(k, { ownerId: v.owner_id, owedBy: v.owed_by, count: 1 })
    }
    return Array.from(map.values())
  }, [openVouchers])

  const weekLabel = weekOffset === 0
    ? 'Esta semana'
    : weekOffset === 1
      ? 'Próxima semana'
      : weekOffset === -1
        ? 'Semana pasada'
        : `Semana del ${fmtDate(monday)}`

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between">
        <div>
          <h1 className="h1">Loza semanal</h1>
          <div className="small muted">Días completos · visible para toda la familia</div>
        </div>
        {isAdmin && (
          <button type="button" className="btn soft sm" onClick={() => setShowAdminCfg(true)}>
            ⚙️ Permisos
          </button>
        )}
      </div>

      {!canEdit && (
        <div className="card" style={{ background: 'var(--bg-soft)', padding: '10px 14px' }}>
          <div className="small muted" style={{ fontWeight: 600 }}>
            👀 Modo lectura — puedes ver a quién le toca cada día y los vales activos.
          </div>
        </div>
      )}

      <div className="card row between nw" style={{ padding: '10px 12px' }}>
        <button className="btn ghost sm" onClick={() => setWeekOffset((w) => w - 1)}>←</button>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 800, fontSize: 14.5 }}>{weekLabel}</div>
          <div className="xs muted">{fmtDate(days[0].iso)} – {fmtDate(days[6].iso)}</div>
        </div>
        <button className="btn ghost sm" onClick={() => setWeekOffset((w) => w + 1)}>→</button>
      </div>

      <section className="card card-hero col" style={{ gap: 8, padding: 14 }}>
        <div className="row between">
          <span style={{ fontWeight: 800, fontSize: 14 }}>🎟️ Vales de día completo</span>
          <span className="pill">{openVouchers.length} activos</span>
        </div>
        {!voucherSummary.length ? (
          <div className="small muted">
            Sin vales pendientes. Al tocar <b>Salgo</b> o <b>Enfermo</b>, el día pasa al otro y gana <b>+1 vale</b>.
          </div>
        ) : (
          <div className="col" style={{ gap: 6 }}>
            {voucherSummary.map((vs) => (
              <div key={`${vs.ownerId}:${vs.owedBy}`} className="row between" style={{ background: 'rgba(255,255,255,0.85)', padding: '8px 10px', borderRadius: 12, border: '1px solid var(--line)' }}>
                <span className="small" style={{ fontWeight: 700 }}>
                  🎟️ {memberName(vs.ownerId)} tiene {vs.count} {vs.count === 1 ? 'vale' : 'vales'}
                </span>
                <span className="xs muted">Se lo debe {memberName(vs.owedBy)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="col" style={{ gap: 10 }}>
        {days.map((d) => {
          const entry = dishes.find((x) => x.day_date === d.iso) ?? null
          const assignee = entry ? members.find((m) => m.user_id === entry.assigned_to) ?? null : null
          const isToday = d.iso === today
          const autoPartner = entry ? findOtherDishPartner(dishPlayers, entry.assigned_to) : null
          const myAvailableVoucher = entry
            ? openVouchers.find((v) => v.owner_id === entry.assigned_to) ?? null
            : null
          const isSwapped = !!(entry?.swapped_from && (entry.reason === 'salgo' || entry.reason === 'enfermo'))

          return (
            <article
              key={d.iso}
              className="card col"
              style={{
                gap: 10,
                borderColor: isToday ? 'var(--green)' : undefined,
                boxShadow: isToday ? '0 0 0 2px var(--green-soft), var(--shadow)' : undefined,
              }}
            >
              <div className="row between nw">
                <div className="row nw" style={{ gap: 8 }}>
                  <div
                    style={{
                      width: 42, height: 42, borderRadius: 13,
                      background: isToday ? 'var(--green)' : 'var(--green-soft)',
                      color: isToday ? '#fff' : 'var(--green-dark)',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 800, lineHeight: 1.05, flexShrink: 0,
                    }}
                  >
                    <span style={{ fontSize: 10, textTransform: 'uppercase' }}>{d.short}</span>
                    <span style={{ fontSize: 15 }}>{d.dayNum}</span>
                  </div>
                  <div>
                    <div className="row" style={{ gap: 6 }}>
                      <span className="h3">{d.label}</span>
                      {isToday && <span className="pill" style={{ padding: '2px 7px', fontSize: 10.5 }}>HOY</span>}
                      {entry?.reason === 'enfermo' && <span className="pill warn" style={{ padding: '2px 7px', fontSize: 10.5 }}>🤒 Enfermo</span>}
                      {entry?.reason === 'salgo' && <span className="pill warn" style={{ padding: '2px 7px', fontSize: 10.5 }}>🏃 Salgo</span>}
                    </div>
                    <div className="xs muted">
                      {!entry
                        ? (canEdit ? 'Día libre · toca para seleccionar' : 'Sin asignar todavía')
                        : entry.reason === 'enfermo' && entry.swapped_from
                          ? `Cubriendo por enfermedad de ${memberName(entry.swapped_from)} (+1 vale)`
                          : entry.reason === 'salgo' && entry.swapped_from
                            ? `Cubriendo salida de ${memberName(entry.swapped_from)} (+1 vale)`
                            : entry.reason === 'vale' && entry.swapped_from
                              ? `Vale cobrado por ${memberName(entry.swapped_from)}`
                              : 'Día completo de loza'}
                    </div>
                  </div>
                </div>

                {entry ? (
                  canEdit ? (
                    <button
                      type="button"
                      className={'grocery-check' + (entry.done ? ' on' : '')}
                      onClick={() => void toggleDishDone(entry)}
                      aria-label={entry.done ? 'Loza hecha' : 'Marcar loza hecha'}
                    >
                      {entry.done ? '✓' : ''}
                    </button>
                  ) : (
                    entry.done && <span className="pill">✓ Lista</span>
                  )
                ) : (
                  canEdit && (
                    <button type="button" className="btn soft sm" onClick={() => void toggleDishDay(d.iso, uid)}>
                      + Me anoto
                    </button>
                  )
                )}
              </div>

              {!entry ? (
                canEdit && (
                  <div className="row" style={{ gap: 6 }}>
                    {dishPlayers.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className="chip-btn"
                        onClick={() => void toggleDishDay(d.iso, m.user_id)}
                        style={{ padding: '4px 10px', fontSize: 12 }}
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                )
              ) : (
                <div className="col" style={{ gap: 8 }}>
                  <div className="row between">
                    <div className="row nw" style={{ gap: 8 }}>
                      <Avatar member={assignee} size={28} />
                      <span style={{ fontWeight: 800, fontSize: 14, textDecoration: entry.done ? 'line-through' : 'none' }}>
                        {assignee?.name || memberName(entry.assigned_to)}
                      </span>
                    </div>

                    {canEdit && (
                      <div className="row" style={{ gap: 5 }}>
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => { setNoteDay(entry); setNoteText(entry.note || '') }}
                          title="Nota opcional del día"
                        >
                          📝
                        </button>
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => void toggleDishDay(d.iso, entry.assigned_to)}
                        >
                          Quitar
                        </button>
                      </div>
                    )}
                  </div>

                  {entry.note && (
                    <div className="xs muted" style={{ background: 'var(--bg)', padding: '6px 10px', borderRadius: 10 }}>
                      📝 {entry.note}
                    </div>
                  )}

                  {canEdit && (
                    <div className="row" style={{ gap: 6 }}>
                      {autoPartner && !isSwapped && (
                        <>
                          <button
                            type="button"
                            className="btn sm"
                            style={{ background: 'linear-gradient(180deg, #f59e0b 0%, #d97706 100%)', boxShadow: 'none' }}
                            onClick={() => setConfirmSwap({ day: entry, toUid: autoPartner.user_id, reason: 'salgo' })}
                          >
                            🏃 Salgo
                          </button>
                          <button
                            type="button"
                            className="btn sm"
                            style={{ background: 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)', boxShadow: 'none' }}
                            onClick={() => setConfirmSwap({ day: entry, toUid: autoPartner.user_id, reason: 'enfermo' })}
                          >
                            🤒 Enfermo
                          </button>
                        </>
                      )}

                      {isSwapped && (
                        <button
                          type="button"
                          className="btn soft sm"
                          onClick={() => void undoDishSwap(entry)}
                        >
                          ↩️ Volver a este día (quitar vale a {memberName(entry.assigned_to)})
                        </button>
                      )}
                    </div>
                  )}

                  {canEdit && myAvailableVoucher && (
                    <button
                      type="button"
                      className="btn soft sm full"
                      onClick={() => void redeemDishVoucher(entry, myAvailableVoucher)}
                    >
                      🎟️ Usar vale → pasar este día a {memberName(myAvailableVoucher.owed_by)}
                    </button>
                  )}
                </div>
              )}
            </article>
          )
        })}
      </div>

      {confirmSwap && (
        <div className="modal-backdrop" onClick={() => setConfirmSwap(null)}>
          <div className="modal-card col" onClick={(e) => e.stopPropagation()}>
            <h2 className="h2">
              {confirmSwap.reason === 'enfermo' ? '🤒 Confirmar Enfermo' : '🏃 Confirmar Salgo'}
            </h2>
            <p className="small muted" style={{ margin: 0 }}>
              El día completo del <b>{fmtDate(confirmSwap.day.day_date)}</b> pasará automáticamente a <b>{memberName(confirmSwap.toUid)}</b> y le dará <b>+1 vale de día completo</b>.
              {' '}Si después te arrepientes o te mejoras, puedes volver a este día y se le quita el vale.
            </p>
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn ghost grow" onClick={() => setConfirmSwap(null)}>Cancelar</button>
              <button
                type="button"
                className="btn grow"
                onClick={() => {
                  const s = confirmSwap
                  setConfirmSwap(null)
                  void salgoDishDay(s.day, s.toUid, s.reason)
                }}
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {noteDay && (
        <div className="modal-backdrop" onClick={() => setNoteDay(null)}>
          <form
            className="modal-card col"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault()
              const target = noteDay
              setNoteDay(null)
              void setDishNote(target, noteText)
            }}
          >
            <div className="row between">
              <h2 className="h2">Nota · {fmtDate(noteDay.day_date)}</h2>
              <button type="button" className="btn ghost sm" onClick={() => setNoteDay(null)}>Cerrar</button>
            </div>
            <input className="input" autoFocus value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Ej: Queda olla remojando, lavé todo temprano…" />
            <button className="btn full" type="submit">Guardar nota</button>
          </form>
        </div>
      )}

      {showAdminCfg && isAdmin && (
        <div className="modal-backdrop" onClick={() => setShowAdminCfg(false)}>
          <div className="modal-card col" onClick={(e) => e.stopPropagation()}>
            <div className="row between">
              <h2 className="h2">¿Quiénes editan Loza?</h2>
              <button type="button" className="btn ghost sm" onClick={() => setShowAdminCfg(false)}>Listo</button>
            </div>
            <p className="small muted" style={{ margin: 0 }}>
              Activa los 2 miembros que seleccionan y cambian días de loza. Los demás solo verán el calendario y los vales.
            </p>
            <div className="col" style={{ gap: 8 }}>
              {members.map((m) => (
                <div key={m.id} className="row between" style={{ background: 'var(--bg)', padding: '8px 10px', borderRadius: 12 }}>
                  <div className="row nw" style={{ gap: 8 }}>
                    <Avatar member={m} size={30} />
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{m.name}</span>
                  </div>
                  <button
                    type="button"
                    className={'btn sm ' + (m.can_edit_dishes ? '' : 'ghost')}
                    onClick={() => void updateMemberPermissions(m.id, { can_edit_dishes: !m.can_edit_dishes })}
                  >
                    {m.can_edit_dishes ? '✓ Puede editar' : 'Solo ver'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
