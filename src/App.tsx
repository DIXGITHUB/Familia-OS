import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Avatar } from './components/Avatar'
import { supabase } from './lib/supabase'
import { StoreProvider, useStore } from './lib/store'
import { askNotificationPermission, isNative } from './lib/notify'
import Auth from './modules/Auth'
import Onboarding from './modules/Onboarding'
import Inicio from './modules/Inicio'
import Panoramas from './modules/Panoramas'
import Peliculas from './modules/Peliculas'
import Super from './modules/Super'
import Tareas from './modules/Tareas'
import Loza from './modules/Loza'
import Menu from './modules/Menu'
import DatosCasa from './modules/DatosCasa'
import Encuestas from './modules/Encuestas'
import Albumes from './modules/Albumes'
import Perfil from './modules/Perfil'

const MAIN_TABS = [
  { id: 'inicio', label: 'Inicio', icon: '🏡' },
  { id: 'panoramas', label: 'Panoramas', icon: '🌿' },
  { id: 'tareas', label: 'Tareas', icon: '✅' },
  { id: 'super', label: 'Comprar', icon: '🛒' },
]

const MORE_TABS = [
  { id: 'loza', label: 'Loza', desc: 'Turnos semanales, Salgo, Enfermo y vales', icon: '🍽️' },
  { id: 'menu', label: 'Menú de la semana', desc: 'Comidas por día y votación Sí / No', icon: '🍝' },
  { id: 'peliculas', label: 'Películas', desc: 'Lista compartida con género y duración', icon: '🎬' },
  { id: 'encuestas', label: 'Encuestas', desc: 'Votaciones rápidas en vivo', icon: '📊' },
  { id: 'albumes', label: 'Álbumes', desc: 'Fotos compartidas de sus salidas', icon: '📸' },
]

function Shell() {
  const { loading, online, group, me, banner, dismissBanner, error, clearError } = useStore()
  const [tab, setTab] = useState('inicio')
  const [showProfile, setShowProfile] = useState(false)
  const [showMore, setShowMore] = useState(false)

  useEffect(() => {
    if (isNative) void askNotificationPermission()
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'NAVIGATE' && typeof e.data.section === 'string') {
        setShowProfile(false)
        setShowMore(false)
        setTab(e.data.section)
      }
    }
    navigator.serviceWorker?.addEventListener('message', onMsg)
    return () => navigator.serviceWorker?.removeEventListener('message', onMsg)
  }, [])

  if (loading) {
    return (
      <div className="auth-wrap">
        <div className="col" style={{ alignItems: 'center', gap: 10 }}>
          <img src="./icon-192.png" alt="FamilyAPP" width={68} height={68} style={{ borderRadius: 20, objectFit: 'cover' }} />
          <div className="small muted" style={{ fontWeight: 700 }}>Cargando FamilyAPP…</div>
        </div>
      </div>
    )
  }

  if (!group) return <Onboarding />

  const go = (next: string) => {
    setShowProfile(false)
    setShowMore(false)
    setTab(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const isMoreActive = !showProfile && (MORE_TABS.some((m) => m.id === tab) || tab === 'datos')

  return (
    <div className="app-shell">
      {banner && (
        <div className="live-banner" onClick={() => { go(banner.section); dismissBanner() }}>
          <div style={{ fontSize: 22 }}>🔔</div>
          <div className="grow">
            <div style={{ fontWeight: 800, fontSize: 13.5 }}>{banner.title}</div>
            <div style={{ fontSize: 12.5, opacity: 0.9 }}>{banner.body}</div>
          </div>
          <button className="btn sm white" onClick={(e) => { e.stopPropagation(); dismissBanner() }}>OK</button>
        </div>
      )}

      <header className="topbar">
        <div className="brand-pill" onClick={() => go('inicio')} style={{ cursor: 'pointer' }}>
          <img src="./icon-192.png" alt="FamilyAPP" className="brand-logo" style={{ objectFit: 'cover' }} />
          <div>
            <div className="brand-title">{group.name}</div>
            <div className="brand-sub">
              <span className="live-dot" style={{ background: online ? 'var(--green)' : '#f59e0b' }} />
              {online ? 'FamilyAPP · En vivo' : 'Sin conexión'}
            </div>
          </div>
        </div>
        <button
          style={{ border: 0, background: 'none', padding: 0 }}
          onClick={() => { setShowMore(false); setShowProfile((v) => !v) }}
          aria-label="Abrir perfil"
        >
          <Avatar member={me} size={38} />
        </button>
      </header>

      <main className="main-content" key={showProfile ? 'perfil' : tab}>
        {error && (
          <div className="card row between" style={{ background: '#fee2e2', borderColor: '#fecaca', color: 'var(--danger)', padding: 12 }}>
            <span className="small" style={{ fontWeight: 600 }}>{error}</span>
            <button className="btn ghost sm" onClick={clearError}>✕</button>
          </div>
        )}

        {showProfile ? <Perfil onBack={() => setShowProfile(false)} />
          : tab === 'inicio' ? <Inicio go={go} />
          : tab === 'panoramas' ? <Panoramas go={go} />
          : tab === 'tareas' ? <Tareas />
          : tab === 'super' ? <Super />
          : tab === 'loza' ? <Loza />
          : tab === 'menu' ? <Menu go={go} />
          : tab === 'peliculas' ? <Peliculas />
          : tab === 'encuestas' ? <Encuestas />
          : tab === 'datos' ? <DatosCasa />
          : <Albumes />}
      </main>

      {showMore && (
        <div className="modal-backdrop" onClick={() => setShowMore(false)}>
          <div className="modal-card col" onClick={(e) => e.stopPropagation()} style={{ gap: 10 }}>
            <div className="row between">
              <h2 className="h2">Más módulos</h2>
              <button type="button" className="btn ghost sm" onClick={() => setShowMore(false)}>Cerrar</button>
            </div>
            {MORE_TABS.map((m) => (
              <button
                key={m.id}
                type="button"
                className="card row nw"
                style={{
                  gap: 12, padding: 13, textAlign: 'left',
                  borderColor: tab === m.id ? 'var(--green)' : undefined,
                  background: tab === m.id ? 'var(--green-soft)' : '#fff',
                }}
                onClick={() => go(m.id)}
              >
                <span style={{ fontSize: 26 }}>{m.icon}</span>
                <div className="grow">
                  <div className="h3">{m.label}</div>
                  <div className="xs muted">{m.desc}</div>
                </div>
                <span className="muted">→</span>
              </button>
            ))}

            <div style={{ borderTop: '1px solid var(--line)', paddingTop: 8, marginTop: 2 }}>
              <button
                type="button"
                className="btn ghost full sm"
                style={{ justifyContent: 'space-between', padding: '10px 12px' }}
                onClick={() => go('datos')}
              >
                <span>🏠 Datos de la casa</span>
                <span className="xs muted">Wi-Fi, números, links →</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="tabbar" aria-label="Navegación principal">
        {MAIN_TABS.map((t) => (
          <button
            key={t.id}
            className={'tab-btn' + (!showProfile && !showMore && tab === t.id ? ' active' : '')}
            onClick={() => go(t.id)}
          >
            <span className="tab-ico">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
        <button
          className={'tab-btn' + (showMore || isMoreActive ? ' active' : '')}
          onClick={() => setShowMore((v) => !v)}
        >
          <span className="tab-ico">⋯</span>
          <span>Más</span>
        </button>
      </nav>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) {
    return (
      <div className="auth-wrap">
        <img src="./icon-192.png" alt="FamilyAPP" width={72} height={72} style={{ borderRadius: 22, objectFit: 'cover' }} />
      </div>
    )
  }

  if (!session) return <Auth />

  return (
    <StoreProvider key={session.user.id} uid={session.user.id} email={session.user.email ?? ''}>
      <Shell />
    </StoreProvider>
  )
}
