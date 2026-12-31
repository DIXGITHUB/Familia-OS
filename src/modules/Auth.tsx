import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export default function Auth() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const clean = email.trim().toLowerCase()
    if (!clean || !pass || busy) return
    setBusy(true)
    setErr('')
    setInfo('')

    if (mode === 'signup') {
      if (pass.length < 6) {
        setErr('La contraseña debe tener al menos 6 caracteres.')
        setBusy(false)
        return
      }
      const { data, error } = await supabase.auth.signUp({ email: clean, password: pass })
      if (error) {
        setErr(error.message.includes('already registered') ? 'Ese correo ya tiene cuenta. Cambia a Entrar.' : error.message)
      } else if (!data.session) {
        setInfo('Cuenta creada. Revisa tu correo si pide confirmación, o entra directo en "Entrar".')
        setMode('login')
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: clean, password: pass })
      if (error) setErr('Correo o contraseña incorrectos.')
    }
    setBusy(false)
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card col" onSubmit={(e) => void submit(e)}>
        <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 6 }}>
          <img src="./icon-192.png" alt="FamilyAPP" width={72} height={72} style={{ borderRadius: 22, boxShadow: '0 10px 24px rgba(34,197,94,0.22)', objectFit: 'cover' }} />
          <h1 className="h1">FamilyAPP</h1>
          <p className="muted small" style={{ margin: 0 }}>Panoramas, películas, compras, tareas, loza y recuerdos en tiempo real</p>
        </div>

        <div className="seg">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setErr(''); setInfo('') }}>Entrar</button>
          <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setErr(''); setInfo('') }}>Crear cuenta</button>
        </div>

        <div className="field">
          <label>Correo</label>
          <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" />
        </div>

        <div className="field">
          <label>Contraseña</label>
          <input className="input" type="password" required autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={pass} onChange={(e) => setPass(e.target.value)} placeholder={mode === 'signup' ? 'Mínimo 6 caracteres' : 'Tu contraseña'} />
        </div>

        {err && <div className="small" style={{ color: 'var(--danger)', fontWeight: 600 }}>{err}</div>}
        {info && <div className="small" style={{ color: 'var(--green-dark)', fontWeight: 600 }}>{info}</div>}

        <button className="btn full" type="submit" disabled={busy}>
          {busy ? 'Conectando…' : mode === 'signup' ? 'Crear mi cuenta' : 'Entrar a mi familia'}
        </button>
      </form>
    </div>
  )
}
