import { useState, type FormEvent } from 'react'
import { PROFILE_COLORS } from '../lib/helpers'
import { useStore } from '../lib/store'
import { supabase } from '../lib/supabase'

export default function Onboarding() {
  const { createFamily, joinFamily } = useStore()
  const [tab, setTab] = useState<'create' | 'join'>('create')
  const [name, setName] = useState('')
  const [familyName, setFamilyName] = useState('')
  const [code, setCode] = useState('')
  const [color, setColor] = useState(PROFILE_COLORS[0])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || busy) return
    setBusy(true)
    setErr('')
    try {
      if (tab === 'create') {
        if (!familyName.trim()) { setErr('Ponle un nombre a tu familia.'); setBusy(false); return }
        await createFamily(familyName, name, color)
      } else {
        if (!code.trim()) { setErr('Ingresa el código de invitación.'); setBusy(false); return }
        await joinFamily(code, name, color)
      }
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'No se pudo completar.')
    }
    setBusy(false)
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card col" onSubmit={(e) => void submit(e)}>
        <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 6 }}>
          <div style={{ fontSize: 40 }}>🏡</div>
          <h1 className="h1">Arma tu grupo familiar</h1>
          <p className="muted small" style={{ margin: 0 }}>Uno crea la familia y los demás se unen con el código en 5 segundos.</p>
        </div>

        <div className="seg">
          <button type="button" className={tab === 'create' ? 'active' : ''} onClick={() => { setTab('create'); setErr('') }}>Crear familia</button>
          <button type="button" className={tab === 'join' ? 'active' : ''} onClick={() => { setTab('join'); setErr('') }}>Tengo código</button>
        </div>

        <div className="field">
          <label>Tu nombre en la app</label>
          <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Dante, Mamá, Papá…" />
        </div>

        {tab === 'create' ? (
          <div className="field">
            <label>Nombre de la familia</label>
            <input className="input" required value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="Ej: Familia Pérez" />
          </div>
        ) : (
          <div className="field">
            <label>Código de invitación</label>
            <input className="input" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Ej: FAM-4829" style={{ letterSpacing: '0.1em', fontWeight: 700 }} />
          </div>
        )}

        <div className="field">
          <label>Tu color de perfil</label>
          <div className="row" style={{ gap: 8 }}>
            {PROFILE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color ${c}`}
                onClick={() => setColor(c)}
                style={{
                  width: 30, height: 30, borderRadius: 999, border: color === c ? '3px solid var(--ink)' : '2px solid #fff',
                  background: c, boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
                }}
              />
            ))}
          </div>
        </div>

        {err && <div className="small" style={{ color: 'var(--danger)', fontWeight: 600 }}>{err}</div>}

        <button className="btn full" type="submit" disabled={busy}>
          {busy ? 'Entrando…' : tab === 'create' ? 'Crear grupo y empezar' : 'Unirme a mi familia'}
        </button>

        <button type="button" className="btn ghost sm full" onClick={() => void supabase.auth.signOut()}>
          Cambiar de cuenta
        </button>
      </form>
    </div>
  )
}
