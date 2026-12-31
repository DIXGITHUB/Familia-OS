import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export const FAM_BUCKET = 'fam-photos'
const cache = new Map<string, { url: string; exp: number }>()

export async function compressImage(file: File, maxDim = 1400, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height))
  const w = Math.max(1, Math.round(bmp.width * scale))
  const h = Math.max(1, Math.round(bmp.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return file
  ctx.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  return await new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => resolve(b ?? file), 'image/jpeg', quality)
  })
}

export async function uploadFamPhoto(path: string, blob: Blob): Promise<void> {
  const { error } = await supabase.storage.from(FAM_BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: true,
  })
  if (error) throw new Error(error.message)
}

export async function removeFamPhotos(paths: string[]): Promise<void> {
  const clean = paths.filter(Boolean)
  if (!clean.length) return
  await supabase.storage.from(FAM_BUCKET).remove(clean)
}

export function useSignedUrl(path?: string | null): string | null {
  const [url, setUrl] = useState<string | null>(() => {
    if (!path) return null
    const hit = cache.get(path)
    return hit && hit.exp > Date.now() ? hit.url : null
  })

  useEffect(() => {
    let alive = true
    if (!path) {
      setUrl(null)
      return
    }
    const hit = cache.get(path)
    if (hit && hit.exp > Date.now()) {
      setUrl(hit.url)
      return
    }
    void supabase.storage
      .from(FAM_BUCKET)
      .createSignedUrl(path, 3600)
      .then(({ data }) => {
        if (!alive || !data?.signedUrl) return
        cache.set(path, { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 })
        setUrl(data.signedUrl)
      })
    return () => { alive = false }
  }, [path])

  return url
}
