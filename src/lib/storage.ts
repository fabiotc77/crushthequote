import { supabase } from './supabase'

function dataUrlToBlob(dataUrl: string): Blob | null {
  const [header, base64] = dataUrl.split(',')
  if (!header || !base64) return null
  const mime = header.match(/data:(.*?);base64/)?.[1] ?? 'image/jpeg'
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

/** Uploads an image to Supabase Storage and returns its public URL.
 *  Returns null in local alpha / signed out / on error, so callers keep
 *  the data URL fallback and nothing breaks. */
export async function uploadImageDataUrl(dataUrl: string, folder: 'logos' | 'photos'): Promise<string | null> {
  if (!supabase || !dataUrl.startsWith('data:')) return null
  try {
    const { data: sessionData } = await supabase.auth.getSession()
    const userId = sessionData.session?.user.id
    if (!userId) return null
    const blob = dataUrlToBlob(dataUrl)
    if (!blob || blob.size > 2_000_000) return null
    const ext = blob.type.includes('png') ? 'png' : 'jpg'
    const path = `${userId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const { error } = await supabase.storage.from('proposal-assets').upload(path, blob, { contentType: blob.type, upsert: false })
    if (error) return null
    return supabase.storage.from('proposal-assets').getPublicUrl(path).data.publicUrl
  } catch {
    return null
  }
}
