import { useState, type FormEvent } from 'react'
import { useStore } from '../lib/store'

export default function Encuestas() {
  const { uid, polls, addPoll, votePoll, togglePollClosed, deletePoll, memberName } = useStore()
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [opts, setOpts] = useState(['', ''])
  const [busy, setBusy] = useState(false)

  const setOpt = (idx: number, val: string) => {
    setOpts((cur) => cur.map((x, i) => (i === idx ? val : x)))
  }

  const addOpt = () => {
    if (opts.length < 6) setOpts((cur) => [...cur, ''])
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const valid = opts.map((s) => s.trim()).filter(Boolean)
    if (!question.trim() || valid.length < 2 || busy) return
    setBusy(true)
    await addPoll(question, valid)
    setQuestion('')
    setOpts(['', ''])
    setBusy(false)
    setOpen(false)
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between">
        <div>
          <h1 className="h1">Encuestas</h1>
          <div className="small muted">Votaciones rápidas en vivo con toda la familia</div>
        </div>
        <button className="btn sm" onClick={() => setOpen(true)}>+ Encuesta</button>
      </div>

      {!polls.length ? (
        <div className="card empty-box">
          <div className="empty-ico">📊</div>
          <div className="h2">Sin encuestas aún</div>
          <p className="small muted" style={{ margin: 0, maxWidth: 280 }}>
            Crea una votación rápida como "¿Pizza o sushi?" o "¿A qué hora nos juntamos?" y todos votan en 1 toque.
          </p>
          <button className="btn" onClick={() => setOpen(true)}>Crear encuesta</button>
        </div>
      ) : (
        <div className="col" style={{ gap: 12 }}>
          {polls.map((poll) => {
            const options = Array.isArray(poll.options) ? poll.options : []
            const totalVotes = options.reduce((acc, o) => acc + (Array.isArray(o.votes) ? o.votes.length : 0), 0)
            return (
              <article key={poll.id} className="card col" style={{ gap: 10 }}>
                <div className="row between nw">
                  <div>
                    <div className="h2">{poll.question}</div>
                    <div className="xs muted">
                      Por {memberName(poll.created_by)} · {totalVotes} {totalVotes === 1 ? 'voto' : 'votos'}
                      {poll.closed ? ' · Cerrada' : ''}
                    </div>
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    <button type="button" className="btn ghost sm" onClick={() => void togglePollClosed(poll)}>
                      {poll.closed ? 'Reabrir' : 'Cerrar'}
                    </button>
                    <button type="button" className="btn ghost sm" style={{ color: 'var(--danger)' }} onClick={() => void deletePoll(poll.id)}>
                      ✕
                    </button>
                  </div>
                </div>

                <div className="col" style={{ gap: 7 }}>
                  {options.map((o) => {
                    const votes = Array.isArray(o.votes) ? o.votes : []
                    const mine = votes.includes(uid)
                    const pct = totalVotes > 0 ? Math.round((votes.length / totalVotes) * 100) : 0
                    return (
                      <button
                        key={o.id}
                        type="button"
                        disabled={poll.closed}
                        onClick={() => void votePoll(poll, o.id)}
                        style={{
                          position: 'relative',
                          overflow: 'hidden',
                          textAlign: 'left',
                          border: mine ? '1.5px solid var(--green)' : '1.5px solid var(--line)',
                          borderRadius: 14,
                          padding: '10px 12px',
                          background: '#fff',
                          width: '100%',
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: `${pct}%`,
                            background: mine ? 'var(--green-soft)' : 'var(--bg-soft)',
                            transition: 'width 0.25s ease',
                          }}
                        />
                        <div className="row between nw" style={{ position: 'relative', zIndex: 1 }}>
                          <span style={{ fontWeight: 700, fontSize: 14 }}>
                            {mine ? '✓ ' : ''}{o.label}
                          </span>
                          <span className="xs" style={{ fontWeight: 800, color: 'var(--green-dark)' }}>
                            {pct}% ({votes.length})
                          </span>
                        </div>
                        {votes.length > 0 && (
                          <div className="xs muted" style={{ position: 'relative', zIndex: 1, marginTop: 2 }}>
                            {votes.map(memberName).join(', ')}
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <form className="modal-card col" onClick={(e) => e.stopPropagation()} onSubmit={(e) => void submit(e)}>
            <div className="row between">
              <h2 className="h2">Nueva encuesta</h2>
              <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Cerrar</button>
            </div>
            <div className="field">
              <label>Pregunta</label>
              <input className="input" required autoFocus value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ej: ¿Qué pedimos hoy en la noche?" />
            </div>
            <div className="field">
              <label>Opciones</label>
              <div className="col" style={{ gap: 7 }}>
                {opts.map((v, i) => (
                  <input
                    key={i}
                    className="input"
                    required={i < 2}
                    value={v}
                    onChange={(e) => setOpt(i, e.target.value)}
                    placeholder={`Opción ${i + 1}`}
                  />
                ))}
              </div>
              {opts.length < 6 && (
                <button type="button" className="btn soft sm" style={{ alignSelf: 'flex-start', marginTop: 4 }} onClick={addOpt}>
                  + Agregar opción
                </button>
              )}
            </div>
            <button className="btn full" type="submit" disabled={busy}>
              {busy ? 'Publicando…' : 'Publicar encuesta 🔔'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
