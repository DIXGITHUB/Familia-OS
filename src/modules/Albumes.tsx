import { useRef, useState, type FormEvent } from 'react'
import { Rewind2027 } from '../components/Rewind2027'
import { fmtDate } from '../lib/helpers'
import { compressImage, uploadFamPhoto, useSignedUrl } from '../lib/media'
import { useStore } from '../lib/store'
import type { Album, AlbumPhoto } from '../lib/types'

function AlbumCover({ path }: { path?: string | null }) {
  const url = useSignedUrl(path)
  if (!url) {
    return (
      <div style={{ height: 120, borderRadius: 14, background: 'linear-gradient(135deg, #dcfce7, #bbf7d0)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34 }}>
        📸
      </div>
    )
  }
  return <img src={url} alt="" style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 14, display: 'block' }} />
}

function PhotoTile({ photo, onOpen }: { photo: AlbumPhoto; onOpen: () => void }) {
  const url = useSignedUrl(photo.path)
  return (
    <button className="photo-tile" onClick={onOpen} aria-label={photo.caption || 'Ver foto'}>
      {url ? <img src={url} alt={photo.caption || ''} loading="lazy" /> : null}
    </button>
  )
}

function Lightbox({ photo, uploader, onClose, onDelete }: { photo: AlbumPhoto; uploader: string; onClose: () => void; onDelete: () => void }) {
  const url = useSignedUrl(photo.path)
  return (
    <div className="modal-backdrop" onClick={onClose} style={{ alignItems: 'center' }}>
      <div className="modal-card col" onClick={(e) => e.stopPropagation()}>
        {url && <img src={url} alt={photo.caption || ''} style={{ width: '100%', maxHeight: '62dvh', objectFit: 'contain', borderRadius: 14, background: '#111' }} />}
        {photo.caption && <div style={{ fontWeight: 700 }}>{photo.caption}</div>}
        <div className="row between">
          <span className="small muted">Subida por {uploader}</span>
          <div className="row" style={{ gap: 6 }}>
            <button className="btn danger sm" onClick={onDelete}>Borrar</button>
            <button className="btn sm" onClick={onClose}>Cerrar</button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Albumes() {
  const { group, albums, photos, outings, addAlbum, deleteAlbum, addAlbumPhoto, deleteAlbumPhoto, memberName } = useStore()
  const [selected, setSelected] = useState<Album | null>(null)
  const [openNew, setOpenNew] = useState(false)
  const [rewind, setRewind] = useState(false)
  const [viewPhoto, setViewPhoto] = useState<AlbumPhoto | null>(null)

  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [outingId, setOutingId] = useState('')

  const [caption, setCaption] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const createAlbum = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const created = await addAlbum({ title, description: desc, date, outing_id: outingId || null })
    setTitle(''); setDesc(''); setOutingId('')
    setOpenNew(false)
    if (created) setSelected(created)
  }

  const uploadFiles = async (files: FileList | null) => {
    if (!files?.length || !selected || !group || uploading) return
    setUploading(true)
    try {
      for (const file of Array.from(files)) {
        const blob = await compressImage(file)
        const path = `${group.id}/${selected.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`
        await uploadFamPhoto(path, blob)
        await addAlbumPhoto(selected.id, path, caption, blob.size)
      }
      setCaption('')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const currentAlbum = selected ? albums.find((a) => a.id === selected.id) ?? selected : null
  const albumPhotos = currentAlbum ? photos.filter((p) => p.album_id === currentAlbum.id) : []

  if (currentAlbum) {
    return (
      <div className="col" style={{ gap: 14 }}>
        <div className="row between">
          <button className="btn ghost sm" onClick={() => setSelected(null)}>← Álbumes</button>
          <button className="btn danger sm" onClick={() => { void deleteAlbum(currentAlbum); setSelected(null) }}>Borrar álbum</button>
        </div>

        <div className="card col" style={{ gap: 8 }}>
          <h1 className="h1">{currentAlbum.title}</h1>
          <div className="small muted">{fmtDate(currentAlbum.date)} · {albumPhotos.length} fotos</div>
          {currentAlbum.description && <p className="small" style={{ margin: 0 }}>{currentAlbum.description}</p>}

          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => void uploadFiles(e.target.files)} />
          <div className="row" style={{ gap: 8, marginTop: 4 }}>
            <input className="input grow" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Pie de foto opcional…" />
            <button className="btn" disabled={uploading} onClick={() => fileRef.current?.click()}>
              {uploading ? 'Subiendo…' : '+ Subir fotos'}
            </button>
          </div>
        </div>

        {!albumPhotos.length ? (
          <div className="card empty-box">
            <div className="empty-ico">🖼️</div>
            <div className="h2">Aún no hay fotos aquí</div>
            <p className="small muted" style={{ margin: 0 }}>Sube fotos desde tu galería y las ven los 4 al tiro.</p>
          </div>
        ) : (
          <div className="photo-grid">
            {albumPhotos.map((p) => <PhotoTile key={p.id} photo={p} onOpen={() => setViewPhoto(p)} />)}
          </div>
        )}

        {viewPhoto && (
          <Lightbox
            photo={viewPhoto}
            uploader={memberName(viewPhoto.uploaded_by)}
            onClose={() => setViewPhoto(null)}
            onDelete={() => { void deleteAlbumPhoto(viewPhoto); setViewPhoto(null) }}
          />
        )}
      </div>
    )
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="row between">
        <div>
          <h1 className="h1">Álbumes</h1>
          <div className="small muted">Recuerdos compartidos de cada salida</div>
        </div>
        <button className="btn sm" onClick={() => setOpenNew(true)}>+ Álbum</button>
      </div>

      <section className="card card-rewind row between nw" style={{ gap: 12 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 900 }}>✨ Rewind 2027</div>
          <div style={{ fontSize: 12.5, opacity: 0.92 }}>Resumen animado con sus fotos, salidas y pelis</div>
        </div>
        <button className="btn white sm" onClick={() => setRewind(true)}>Reproducir</button>
      </section>

      {!albums.length ? (
        <div className="card empty-box">
          <div className="empty-ico">📸</div>
          <div className="h2">Crea su primer álbum</div>
          <p className="small muted" style={{ margin: 0, maxWidth: 280 }}>
            Guarden fotos de cada panorama familiar y al final del año se arma el Rewind 2027.
          </p>
          <button className="btn" onClick={() => setOpenNew(true)}>Crear álbum</button>
        </div>
      ) : (
        <div className="grid2">
          {albums.map((a) => {
            const count = photos.filter((p) => p.album_id === a.id).length
            return (
              <button key={a.id} className="card col" style={{ padding: 10, textAlign: 'left', gap: 8 }} onClick={() => setSelected(a)}>
                <AlbumCover path={a.cover_path} />
                <div>
                  <div className="h3">{a.title}</div>
                  <div className="xs muted">{fmtDate(a.date)} · {count} fotos</div>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {openNew && (
        <div className="modal-backdrop" onClick={() => setOpenNew(false)}>
          <form className="modal-card col" onClick={(e) => e.stopPropagation()} onSubmit={(e) => void createAlbum(e)}>
            <div className="row between">
              <h2 className="h2">Nuevo álbum</h2>
              <button type="button" className="btn ghost sm" onClick={() => setOpenNew(false)}>Cerrar</button>
            </div>
            <div className="field">
              <label>Nombre del álbum</label>
              <input className="input" required autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Paseo a la playa" />
            </div>
            <div className="field">
              <label>Fecha</label>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            {outings.length > 0 && (
              <div className="field">
                <label>Asociar a un panorama (opcional)</label>
                <select className="select" value={outingId} onChange={(e) => setOutingId(e.target.value)}>
                  <option value="">Ninguno</option>
                  {outings.map((o) => <option key={o.id} value={o.id}>{o.icon} {o.title}</option>)}
                </select>
              </div>
            )}
            <div className="field">
              <label>Descripción (opcional)</label>
              <input className="input" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Un día increíble en familia" />
            </div>
            <button className="btn full" type="submit">Crear álbum</button>
          </form>
        </div>
      )}

      {rewind && <Rewind2027 onClose={() => setRewind(false)} />}
    </div>
  )
}
