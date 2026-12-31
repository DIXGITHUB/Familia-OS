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
import Albumes from './modules/Albumes'
import Perfil from './modules/Perfil'

const TABS = [
  { id: 'inicio', label: 'Inicio', icon: '🏡' },
  { id: 'panoramas', label: 'Panoramas', icon: '🌿' },
  { id: 'peliculas', label: 'Pelis', icon: '🎬' },
  { id: 'super', label: 'Súper', icon: '🛒' },
  { id: 'albumes', label: 'Álbumes', icon: '📸' },
]

function Shell() {
  const { loading, online, group, me, banner, dismissBanner, error, clearError } = useStore()
  const [tab, setTab] = useState('inicio')
  const [showProfile, setShowProfile] = useState(false)

  useEffect(() => {
    if (isNative) void askNotificationPermission()
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'NAVIGATE' && typeof e.data.section === 'string') {
        setShowProfile(false)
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
          <img src="./icon-192.png" alt="" width={64} height={64} style={{ borderRadius: 18 }} />
          <div className="small muted" style={{ fontWeight: 700 }}>Cargando tu familia…</div>
        </div>
      </div>
    )
  }

  if (!group) return <Onboarding />

  const go = (next: string) => {
    setShowProfile(false)
    setTab(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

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
          <img src="./icon-192.png" alt="" className="brand-logo" />
          <div>
            <div className="brand-title">{group.name}</div>
            <div className="brand-sub">
              <span className="live-dot" style={{ background: online ? 'var(--green)' : '#f59e0b' }} />
              {online ? 'En vivo' : 'Sin conexión'}
            </div>
          </div>
        </div>
        <button
          style={{ border: 0, background: 'none', padding: 0 }}
          onClick={() => setShowProfile((v) => !v)}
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
          : tab === 'peliculas' ? <Peliculas />
          : tab === 'super' ? <Super />
          : <Albumes />}
      </main>

      <nav className="tabbar" aria-label="Navegación principal">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={'tab-btn' + (!showProfile && tab === t.id ? ' active' : '')}
            onClick={() => go(t.id)}
          >
            <span className="tab-ico">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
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
        <img src="./icon-192.png" alt="Familia OS" width={68} height={68} style={{ borderRadius: 20 }} />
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
