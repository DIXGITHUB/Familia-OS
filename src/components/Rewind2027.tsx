import { useEffect, useMemo, useState } from 'react'
import { computeRewind } from '../lib/helpers'
import { useSignedUrl } from '../lib/media'
import { useStore } from '../lib/store'
import type { AlbumPhoto } from '../lib/types'

function RewindPhotoSlide({ photo, uploaderName }: { photo: AlbumPhoto; uploaderName: string }) {
  const url = useSignedUrl(photo.path)
  return (
    <>
      <div className="pill" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>Recuerdo 2027</div>
      <div className="rewind-photo-frame">
        {url ? <img src={url} alt={photo.caption || 'Recuerdo'} /> : <div style={{ padding: 60 }}>Cargando foto…</div>}
      </div>
      {photo.caption && <div style={{ fontSize: 18, fontWeight: 700 }}>“{photo.caption}”</div>}
      <div style={{ fontSize: 13, opacity: 0.85 }}>Subida por {uploaderName}</div>
    </>
  )
}

export function Rewind2027({ onClose }: { onClose: () => void }) {
  const { group, outings, albums, photos, movies, members, memberName } = useStore()
  const stats = useMemo(
    () => computeRewind(2027, outings, albums, photos, movies, members),
    [outings, albums, photos, movies, members],
  )

  const slides = useMemo(() => {
    const list: { kind: 'intro' | 'stats' | 'movie' | 'photo' | 'outro'; photo?: AlbumPhoto }[] = [
      { kind: 'intro' },
      { kind: 'stats' },
    ]
    if (stats.topMovie) list.push({ kind: 'movie' })
    for (const p of stats.featuredPhotos.slice(0, 6)) list.push({ kind: 'photo', photo: p })
    list.push({ kind: 'outro' })
    return list
  }, [stats])

  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const t = setInterval(() => {
      setIdx((cur) => (cur + 1 < slides.length ? cur + 1 : cur))
    }, 5200)
    return () => clearInterval(t)
  }, [slides.length])

  const slide = slides[idx] ?? slides[0]
  const prev = () => setIdx((i) => Math.max(0, i - 1))
  const next = () => {
    if (idx + 1 < slides.length) setIdx(idx + 1)
    else onClose()
  }

  return (
    <div className="rewind-overlay" role="dialog" aria-label="Rewind 2027">
      <div className="rewind-bars" style={{ gridTemplateColumns: `repeat(${slides.length}, 1fr)` }}>
        {slides.map((_, i) => (
          <div key={i} className="rewind-bar">
            <i style={{ width: i <= idx ? '100%' : '0%' }} />
          </div>
        ))}
      </div>

      <div className="row between" style={{ marginBottom: 8 }}>
        <div className="row" style={{ gap: 8 }}>
          <span style={{ fontWeight: 800, fontSize: 15 }}>✨ Rewind 2027</span>
          <span style={{ opacity: 0.8, fontSize: 13 }}>· {group?.name}</span>
        </div>
        <button className="btn sm white" onClick={onClose}>Cerrar</button>
      </div>

      <div className="rewind-stage" onClick={next}>
        {slide.kind === 'intro' && (
          <>
            <div style={{ fontSize: 56 }}>🌿</div>
            <div className="rewind-big">2027</div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>El año de {group?.name || 'nuestra familia'}</div>
            <div style={{ maxWidth: 300, opacity: 0.9, fontSize: 15 }}>
              Cada panorama, película y foto que guardaron juntos en un solo resumen.
            </div>
          </>
        )}

        {slide.kind === 'stats' && (
          <>
            <div style={{ fontSize: 15, opacity: 0.85, fontWeight: 700 }}>NUESTROS NÚMEROS</div>
            <div className="grid2" style={{ width: '100%', maxWidth: 340, gap: 12 }}>
              <div className="card" style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.22)', color: '#fff' }}>
                <div style={{ fontSize: 34, fontWeight: 900 }}>{stats.outingsCount}</div>
                <div style={{ fontSize: 13, opacity: 0.9 }}>Panoramas</div>
              </div>
              <div className="card" style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.22)', color: '#fff' }}>
                <div style={{ fontSize: 34, fontWeight: 900 }}>{stats.photosCount}</div>
                <div style={{ fontSize: 13, opacity: 0.9 }}>Fotos guardadas</div>
              </div>
              <div className="card" style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.22)', color: '#fff' }}>
                <div style={{ fontSize: 34, fontWeight: 900 }}>{stats.albumsCount}</div>
                <div style={{ fontSize: 13, opacity: 0.9 }}>Álbumes</div>
              </div>
              <div className="card" style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.22)', color: '#fff' }}>
                <div style={{ fontSize: 34, fontWeight: 900 }}>{stats.moviesWatched}</div>
                <div style={{ fontSize: 13, opacity: 0.9 }}>Pelis vistas</div>
              </div>
            </div>
            {stats.topPhotographer && (
              <div style={{ fontSize: 14, opacity: 0.92 }}>
                📸 Fotógrafo del año: <b>{stats.topPhotographer.member.name}</b> ({stats.topPhotographer.count} fotos)
              </div>
            )}
          </>
        )}

        {slide.kind === 'movie' && stats.topMovie && (
          <>
            <div style={{ fontSize: 52 }}>🎬</div>
            <div style={{ fontSize: 14, opacity: 0.85, fontWeight: 700 }}>PELÍCULA FAVORITA DEL AÑO</div>
            <div style={{ fontSize: 30, fontWeight: 900 }}>{stats.topMovie.title}</div>
            <div style={{ fontSize: 22 }}>{'★'.repeat(stats.topMovie.rating ?? 5)}</div>
            <div style={{ opacity: 0.85 }}>{stats.topMovie.platform}</div>
          </>
        )}

        {slide.kind === 'photo' && slide.photo && (
          <RewindPhotoSlide photo={slide.photo} uploaderName={memberName(slide.photo.uploaded_by)} />
        )}

        {slide.kind === 'outro' && (
          <>
            <div style={{ fontSize: 54 }}>💚</div>
            <div style={{ fontSize: 28, fontWeight: 900 }}>¡Por más recuerdos juntos!</div>
            <div style={{ maxWidth: 300, opacity: 0.9, fontSize: 15 }}>
              Sigan subiendo fotos a sus álbumes para hacer crecer el Rewind 2027.
            </div>
            <button className="btn white" onClick={(e) => { e.stopPropagation(); onClose() }}>Volver a la app</button>
          </>
        )}
      </div>

      <div className="row between" style={{ marginTop: 10 }}>
        <button className="btn sm" style={{ background: 'rgba(255,255,255,0.18)', boxShadow: 'none' }} onClick={prev} disabled={idx === 0}>← Anterior</button>
        <span style={{ fontSize: 12, opacity: 0.8 }}>{idx + 1} / {slides.length}</span>
        <button className="btn sm white" onClick={next}>{idx + 1 === slides.length ? 'Terminar' : 'Siguiente →'}</button>
      </div>
    </div>
  )
}
