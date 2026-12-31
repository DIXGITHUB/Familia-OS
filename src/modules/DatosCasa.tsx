import { useState, type FormEvent } from 'react'
import { HOUSE_ICONS, looksLikePhone, safeUrl } from '../lib/helpers'
import { useStore } from '../lib/store'

export default function DatosCasa() {
  const { houseInfo, addHouseInfo, deleteHouseInfo } = useStore()
  const [open, setOpen] = useState(false)
  const [icon, setIcon] = useState(HOUSE_ICONS[0])
  const [title, setTitle] = useState('')
  const [value, setValue] = useState('')
  const [link, setLink] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const copyVal = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopiedId(id)
    setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || busy) return
    setBusy(true)
    await addHouseInfo({ icon, title, value, link, note })
    setIcon(HOUSE_ICONS[0]); setTitle(''); setValue(''); setLink(''); setNote('')
    setBusy(false)
    setOpen(false)
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between">
        <div>
          <h1 className="h1">Datos de la casa</h1>
          <div className="small muted">Wi-Fi, teléfonos, links y datos útiles guardados aquí</div>
        </div>
        <button className="btn sm" onClick={() => setOpen(true)}>+ Agregar</button>
      </div>

      {!houseInfo.length ? (
        <div className="card empty-box">
          <div className="empty-ico">🏠</div>
          <div className="h2">Aún no guardan datos</div>
          <p className="small muted" style={{ margin: 0, maxWidth: 280 }}>
            Guarda aquí la clave del Wi-Fi, teléfono del veterinario de Harry, cuentas o links importantes de la casa.
          </p>
          <button className="btn" onClick={() => setOpen(true)}>Agregar primer dato</button>
        </div>
      ) : (
        <div className="col" style={{ gap: 10 }}>
          {houseInfo.map((h) => (
            <article key={h.id} className="card col" style={{ gap: 8 }}>
              <div className="row between nw">
                <div className="row nw" style={{ gap: 10 }}>
                  <span style={{ fontSize: 28 }}>{h.icon}</span>
                  <div>
                    <div className="h3">{h.title}</div>
                    {h.value && <div className="small" style={{ fontWeight: 700, color: 'var(--green-dark)', wordBreak: 'break-word' }}>{h.value}</div>}
                  </div>
                </div>
                <button className="btn ghost sm" style={{ color: 'var(--danger)' }} onClick={() => void deleteHouseInfo(h.id)} aria-label="Borrar">✕</button>
              </div>

              {h.note && <div className="xs muted">{h.note}</div>}

              <div className="row" style={{ gap: 6 }}>
                {h.value && (
                  <button type="button" className="btn soft sm" onClick={() => void copyVal(h.id, h.value)}>
                    {copiedId === h.id ? '✓ Copiado' : '📋 Copiar'}
                  </button>
                )}
                {h.value && looksLikePhone(h.value) && (
                  <a className="btn ghost sm" href={`tel:${h.value.replace(/\s+/g, '')}`}>📞 Llamar</a>
                )}
                {h.link && (
                  <a className="btn ghost sm" href={safeUrl(h.link)} target="_blank" rel="noreferrer">🔗 Abrir link</a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {open && (
        <div className="modal-backdrop" onClick={() => setOpen(false)}>
          <form className="modal-card col" onClick={(e) => e.stopPropagation()} onSubmit={(e) => void submit(e)}>
            <div className="row between">
              <h2 className="h2">Agregar dato de la casa</h2>
              <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Cerrar</button>
            </div>
            <div className="field">
              <label>Ícono</label>
              <div className="icon-grid">
                {HOUSE_ICONS.map((ic) => (
                  <button key={ic} type="button" className={'icon-cell' + (icon === ic ? ' active' : '')} onClick={() => setIcon(ic)}>
                    {ic}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label>Título</label>
              <input className="input" required autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Clave Wi-Fi, Veterinario Harry, Cuenta luz…" />
            </div>
            <div className="field">
              <label>Número / clave / dato (opcional)</label>
              <input className="input" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Ej: +56 9 1234 5678 o clave123" />
            </div>
            <div className="field">
              <label>Link (opcional)</label>
              <input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://..." />
            </div>
            <div className="field">
              <label>Nota (opcional)</label>
              <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Horario, piso, detalle…" />
            </div>
            <button className="btn full" type="submit" disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar dato'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
