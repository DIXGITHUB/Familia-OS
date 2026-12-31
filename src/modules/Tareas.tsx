import { useState, type FormEvent } from 'react'
import { Avatar } from '../components/Avatar'
import { fmtDate } from '../lib/helpers'
import { useStore } from '../lib/store'

export default function Tareas() {
  const { uid, members, tasks, addTask, toggleTask, deleteTask, memberName } = useStore()
  const [filter, setFilter] = useState<'mine' | 'all' | 'done'>('all')
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [assignedTo, setAssignedTo] = useState(() => members.find((m) => m.user_id !== uid)?.user_id ?? uid)
  const [dueDate, setDueDate] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const pendingAll = tasks.filter((t) => !t.done)
  const pendingMine = pendingAll.filter((t) => t.assigned_to === uid)
  const doneList = tasks.filter((t) => t.done)

  const list = filter === 'mine' ? pendingMine : filter === 'done' ? doneList : pendingAll

  const openModal = () => {
    setAssignedTo(members.find((m) => m.user_id !== uid)?.user_id ?? uid)
    setOpen(true)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || busy) return
    setBusy(true)
    await addTask({ title: title.trim(), assigned_to: assignedTo || uid, note: note.trim(), due_date: dueDate })
    setTitle(''); setNote(''); setDueDate('')
    setBusy(false)
    setOpen(false)
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between">
        <div>
          <h1 className="h1">Tareas</h1>
          <div className="small muted">Quehaceres de la casa · mándense tareas entre todos</div>
        </div>
        <button className="btn sm" onClick={openModal}>+ Mandar tarea</button>
      </div>

      <div className="seg">
        <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
          Todas ({pendingAll.length})
        </button>
        <button className={filter === 'mine' ? 'active' : ''} onClick={() => setFilter('mine')}>
          Para mí ({pendingMine.length})
        </button>
        <button className={filter === 'done' ? 'active' : ''} onClick={() => setFilter('done')}>
          Listas ({doneList.length})
        </button>
      </div>

      {!list.length ? (
        <div className="card empty-box">
          <div className="empty-ico">✅</div>
          <div className="h2">{filter === 'done' ? 'Ninguna tarea completada aún' : 'Todo al día'}</div>
          <p className="small muted" style={{ margin: 0, maxWidth: 280 }}>
            {filter === 'mine'
              ? 'No tienes tareas pendientes asignadas.'
              : 'Crea un quehacer y asígnaselo a cualquier persona de la familia.'}
          </p>
        </div>
      ) : (
        <div className="col" style={{ gap: 10 }}>
          {list.map((t) => {
            const target = members.find((m) => m.user_id === t.assigned_to) ?? null
            return (
              <article key={t.id} className="card row nw" style={{ gap: 12, opacity: t.done ? 0.72 : 1 }}>
                <button
                  type="button"
                  className={'grocery-check' + (t.done ? ' on' : '')}
                  onClick={() => void toggleTask(t)}
                  aria-label={t.done ? 'Marcar pendiente' : 'Marcar hecha'}
                >
                  {t.done ? '✓' : ''}
                </button>
                <div className="grow col" style={{ gap: 4 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, textDecoration: t.done ? 'line-through' : 'none' }}>
                    {t.title}
                  </div>
                  {t.note && <div className="small muted">{t.note}</div>}
                  <div className="row" style={{ gap: 6, marginTop: 2 }}>
                    <span className="pill" style={{ padding: '3px 8px' }}>
                      <Avatar member={target} size={18} />
                      Para {memberName(t.assigned_to)}
                    </span>
                    {t.created_by !== t.assigned_to && (
                      <span className="xs muted">De {memberName(t.created_by)}</span>
                    )}
                    {t.due_date && <span className="pill neutral">📅 {fmtDate(t.due_date)}</span>}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn ghost sm"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => void deleteTask(t.id)}
                  aria-label="Borrar tarea"
                >
                  ✕
                </button>
              </article>
            )
          })}
        </div>
      )}

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <form className="modal-card col" onClick={(e) => e.stopPropagation()} onSubmit={(e) => void submit(e)}>
            <div className="row between">
              <h2 className="h2">Mandar tarea</h2>
              <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Cerrar</button>
            </div>

            <div className="field">
              <label>¿Qué hay que hacer?</label>
              <input className="input" required autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Sacar la basura, pasear a Harry, ordenar living…" />
            </div>

            <div className="field">
              <label>¿Para quién es?</label>
              <div className="chip-row">
                {members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={'chip-btn' + (assignedTo === m.user_id ? ' active' : '')}
                    onClick={() => setAssignedTo(m.user_id)}
                  >
                    {m.name}{m.user_id === uid ? ' (yo)' : ''}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label>Para cuándo (opcional)</label>
              <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>

            <div className="field">
              <label>Detalle (opcional)</label>
              <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Antes de las 7pm…" />
            </div>

            <button className="btn full" type="submit" disabled={busy}>
              {busy ? 'Enviando…' : 'Mandar tarea y avisar 🔔'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
