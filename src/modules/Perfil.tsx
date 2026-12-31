import { useRef, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { PROFILE_COLORS } from '../lib/helpers'
import { compressImage, uploadFamPhoto } from '../lib/media'
import { askNotificationPermission, getNotifyEnabled, setNotifyEnabled, showInstantNotification } from '../lib/notify'
import { useStore } from '../lib/store'
import { supabase } from '../lib/supabase'

export default function Perfil({ onBack }: { onBack: () => void }) {
  const { group, me, members, email, updateProfile, updateMemberPermissions } = useStore()
  const isAdmin = me?.role === 'admin'
  const [name, setName] = useState(me?.name || '')
  const [color, setColor] = useState(me?.color || PROFILE_COLORS[0])
  const [notifyOn, setNotifyOn] = useState(getNotifyEnabled)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const say = (t: string) => { setMsg(t); setTimeout(() => setMsg(''), 3500) }

  const save = async () => {
    if (!name.trim()) return
    await updateProfile({ name: name.trim(), color })
    say('Perfil actualizado ✓')
  }

  const pickAvatar = async (file?: File) => {
    if (!file || !group || !me || busy) return
    setBusy(true)
    try {
      const blob = await compressImage(file, 480, 0.84)
      const path = `${group.id}/avatars/${me.user_id}-${Date.now()}.jpg`
      await uploadFamPhoto(path, blob)
      await updateProfile({ avatar_path: path })
      say('Foto de perfil actualizada ✓')
    } catch {
      say('No se pudo subir la foto.')
    }
    setBusy(false)
  }

  const toggleNotify = async () => {
    const next = !notifyOn
    if (next) {
      const ok = await askNotificationPermission()
      if (!ok) {
        say('Activa los permisos de notificación en tu celular.')
        return
      }
    }
    setNotifyEnabled(next)
    setNotifyOn(next)
    say(next ? 'Notificaciones activadas 🔔' : 'Notificaciones silenciadas')
  }

  const testNotify = async () => {
    const ok = await askNotificationPermission()
    if (!ok) { say('Sin permiso de notificaciones.'); return }
    await showInstantNotification('🌿 FamilyAPP', 'Así les van a llegar los avisos de panoramas, tareas y encuestas', 'inicio')
    say('Notificación de prueba enviada')
  }

  const copyCode = async () => {
    if (!group?.code) return
    try {
      await navigator.clipboard.writeText(group.code)
      say(`Código ${group.code} copiado ✓`)
    } catch { /* ignore */ }
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between">
        <button className="btn ghost sm" onClick={onBack}>← Volver</button>
        <h1 className="h2">Mi perfil y familia</h1>
        <span style={{ width: 60 }} />
      </div>

      {msg && <div className="card" style={{ background: 'var(--green-soft)', color: 'var(--green-dark)', fontWeight: 700, padding: 12 }}>{msg}</div>}

      <section className="card col" style={{ gap: 12 }}>
        <div className="row nw" style={{ gap: 14 }}>
          <Avatar member={me} size={64} />
          <div className="col" style={{ gap: 6 }}>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => void pickAvatar(e.target.files?.[0])} />
            <button className="btn soft sm" disabled={busy} onClick={() => fileRef.current?.click()}>
              {busy ? 'Subiendo…' : 'Cambiar foto'}
            </button>
            <div className="xs muted">{email}</div>
          </div>
        </div>

        <div className="field">
          <label>Tu nombre</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="field">
          <label>Color de tu perfil</label>
          <div className="row" style={{ gap: 8 }}>
            {PROFILE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{ width: 30, height: 30, borderRadius: 999, border: color === c ? '3px solid var(--ink)' : '2px solid #fff', background: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </div>

        <button className="btn" onClick={() => void save()}>Guardar perfil</button>
      </section>

      <section className="card col" style={{ gap: 10 }}>
        <h2 className="h2">Grupo: {group?.name}</h2>
        <div className="row between" style={{ background: 'var(--bg)', padding: 12, borderRadius: 14 }}>
          <div>
            <div className="xs muted">Código para invitar a la familia</div>
            <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: '0.08em', color: 'var(--green-dark)' }}>{group?.code}</div>
          </div>
          <button className="btn sm" onClick={() => void copyCode()}>Copiar</button>
        </div>
        <div className="col" style={{ gap: 8 }}>
          {members.map((m) => (
            <div key={m.id} className="col" style={{ gap: 6, background: 'var(--bg)', padding: '9px 10px', borderRadius: 14 }}>
              <div className="row nw" style={{ gap: 10 }}>
                <Avatar member={m} size={32} />
                <div className="grow" style={{ fontWeight: 700, fontSize: 14 }}>{m.name}</div>
                {m.role === 'admin' && <span className="pill">Admin</span>}
                {m.can_edit_dishes && <span className="pill neutral">🍽️ Loza</span>}
              </div>
              {isAdmin && (
                <div className="row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className={'btn sm ' + (m.can_edit_dishes ? '' : 'ghost')}
                    onClick={() => void updateMemberPermissions(m.id, { can_edit_dishes: !m.can_edit_dishes })}
                  >
                    {m.can_edit_dishes ? '✓ Edita Loza' : 'Solo ver Loza'}
                  </button>
                  {m.id !== me?.id && (
                    <button
                      type="button"
                      className={'btn sm ' + (m.role === 'admin' ? 'soft' : 'ghost')}
                      onClick={() => void updateMemberPermissions(m.id, { role: m.role === 'admin' ? 'member' : 'admin' })}
                    >
                      {m.role === 'admin' ? 'Quitar Admin' : 'Hacer Admin'}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="card col" style={{ gap: 10 }}>
        <h2 className="h2">Notificaciones</h2>
        <div className="row between">
          <div className="small muted">Avisos al proponer panoramas, pelis o subir fotos</div>
          <button className={'btn sm ' + (notifyOn ? '' : 'ghost')} onClick={() => void toggleNotify()}>
            {notifyOn ? 'Activadas 🔔' : 'Desactivadas'}
          </button>
        </div>
        <button className="btn soft sm" style={{ alignSelf: 'flex-start' }} onClick={() => void testNotify()}>
          Probar notificación ahora
        </button>
      </section>

      <button className="btn danger full" onClick={() => void supabase.auth.signOut()}>Cerrar sesión</button>
    </div>
  )
}
