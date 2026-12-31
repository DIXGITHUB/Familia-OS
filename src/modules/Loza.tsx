import { useMemo, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { findOtherDishPartner, fmtDate, startOfWeekISO, todayISO, weekDays } from '../lib/helpers'
import { useStore } from '../lib/store'

export default function Loza() {
  const {
    uid, members, dishes, vouchers,
    toggleDishDay, toggleDishDone, salgoDishDay, redeemDishVoucher, memberName,
  } = useStore()
  const [weekOffset, setWeekOffset] = useState(0)
  const [pickSalgoFor, setPickSalgoFor] = useState<string | null>(null)

  const monday = startOfWeekISO(weekOffset)
  const days = useMemo(() => weekDays(monday), [monday])
  const today = todayISO()

  const openVouchers = useMemo(() => vouchers.filter((v) => !v.redeemed_date), [vouchers])

  // Resumen agrupado de vales activos (owner -> owed_by)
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
      </div>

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
            Sin vales pendientes. Cuando alguien toca <b>Salgo</b>, el día pasa al otro y gana <b>+1 vale</b> para cobrar un día completo después.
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
          const autoPartner = entry ? findOtherDishPartner(members, entry.assigned_to) : null
          const myAvailableVoucher = entry
            ? openVouchers.find((v) => v.owner_id === entry.assigned_to) ?? null
            : null
          const otherMembers = entry ? members.filter((m) => m.user_id !== entry.assigned_to) : []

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
                    </div>
                    <div className="xs muted">
                      {!entry
                        ? 'Día libre · toca para seleccionar'
                        : entry.reason === 'salgo' && entry.swapped_from
                          ? `Cubriendo salida de ${memberName(entry.swapped_from)} (+1 vale)`
                          : entry.reason === 'vale' && entry.swapped_from
                            ? `Vale cobrado por ${memberName(entry.swapped_from)}`
                            : 'Día completo de loza'}
                    </div>
                  </div>
                </div>

                {entry ? (
                  <button
                    type="button"
                    className={'grocery-check' + (entry.done ? ' on' : '')}
                    onClick={() => void toggleDishDone(entry)}
                    aria-label={entry.done ? 'Loza hecha' : 'Marcar loza hecha'}
                  >
                    {entry.done ? '✓' : ''}
                  </button>
                ) : (
                  <button className="btn soft sm" onClick={() => void toggleDishDay(d.iso, uid)}>
                    + Me anoto
                  </button>
                )}
              </div>

              {!entry ? (
                <div className="row" style={{ gap: 6 }}>
                  {members.map((m) => (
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
              ) : (
                <div className="col" style={{ gap: 8 }}>
                  <div className="row between">
                    <div className="row nw" style={{ gap: 8 }}>
                      <Avatar member={assignee} size={28} />
                      <span style={{ fontWeight: 800, fontSize: 14, textDecoration: entry.done ? 'line-through' : 'none' }}>
                        {assignee?.name || memberName(entry.assigned_to)}
                      </span>
                    </div>

                    <div className="row" style={{ gap: 6 }}>
                      {autoPartner && (
                        <button
                          type="button"
                          className="btn sm"
                          style={{ background: 'linear-gradient(180deg, #f59e0b 0%, #d97706 100%)', boxShadow: '0 4px 12px -4px rgba(217,119,6,0.45)' }}
                          onClick={() => {
                            if (otherMembers.length <= 1) {
                              void salgoDishDay(entry, autoPartner.user_id)
                            } else {
                              void salgoDishDay(entry, autoPartner.user_id)
                            }
                          }}
                          title={`Pasa el día a ${autoPartner.name} y le da 1 vale`}
                        >
                          🏃 Salgo → {autoPartner.name}
                        </button>
                      )}
                      {otherMembers.length > 1 && (
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => setPickSalgoFor(pickSalgoFor === entry.id ? null : entry.id)}
                          title="Elegir a quién pasar el día"
                        >
                          Otro
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn ghost sm"
                        onClick={() => void toggleDishDay(d.iso, entry.assigned_to)}
                      >
                        Quitar
                      </button>
                    </div>
                  </div>

                  {pickSalgoFor === entry.id && (
                    <div className="row" style={{ gap: 6, background: 'var(--bg)', padding: 8, borderRadius: 12 }}>
                      <span className="xs muted" style={{ fontWeight: 700 }}>Pasar día (+1 vale) a:</span>
                      {otherMembers.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className="chip-btn"
                          onClick={() => {
                            setPickSalgoFor(null)
                            void salgoDishDay(entry, m.user_id)
                          }}
                        >
                          {m.name}
                        </button>
                      ))}
                    </div>
                  )}

                  {myAvailableVoucher && (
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
    </div>
  )
}
