import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isOnlineConfigured = Boolean(url && anonKey)
export const supabase = isOnlineConfigured ? createClient(url!, anonKey!) : null
export const appUrl = (import.meta.env.VITE_APP_URL as string | undefined) ?? window.location.origin

export function proposalUrl(token: string) {
  return `${appUrl.replace(/\/$/, '')}/p/${token}`
}
