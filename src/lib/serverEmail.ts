import { supabase } from './supabase'

export async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

export async function sendProposalEmailFromServer(input: {
  quoteLocalId: string
  to: string
  replyTo?: string
  subject: string
  text: string
  proposalLink?: string | null
  pdfFile: File
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'online-not-configured' }
  const { data: sessionData } = await supabase.auth.getSession()
  if (!sessionData.session) return { ok: false, error: 'not-signed-in' }
  const pdfBase64 = await fileToBase64(input.pdfFile)
  const { error } = await supabase.functions.invoke('send-proposal-email', {
    body: {
      quoteLocalId: input.quoteLocalId,
      to: input.to,
      replyTo: input.replyTo,
      subject: input.subject,
      text: input.text,
      proposalLink: input.proposalLink,
      pdfFilename: input.pdfFile.name,
      pdfBase64,
    },
  })
  return error ? { ok: false, error: error.message } : { ok: true }
}
