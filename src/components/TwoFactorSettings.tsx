import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { friendlyError, useI18n } from '../lib/i18n'

type Factor = { id: string; status: string }

/**
 * Two-factor authentication is personal: it lives in My profile for every
 * user (owner, admin, manager, simple), never in Company settings.
 */
export function TwoFactorSettings() {
  const { t } = useI18n()
  const [qr, setQr] = useState('')
  const [secret, setSecret] = useState('')
  const [factorId, setFactorId] = useState('')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [verifiedFactors, setVerifiedFactors] = useState<Factor[] | null>(null)
  const [busy, setBusy] = useState(false)

  async function refreshFactors() {
    if (!supabase) { setVerifiedFactors([]); return }
    const { data, error } = await supabase.auth.mfa.listFactors()
    if (error) { setVerifiedFactors([]); return }
    setVerifiedFactors((data.totp ?? []).filter((factor) => factor.status === 'verified'))
  }

  useEffect(() => { void refreshFactors() }, [])

  async function enroll() {
    if (!supabase) { setMessage(t('Online login is not configured yet.')); return }
    setBusy(true)
    try {
      // Clear an abandoned half-finished setup first, or Supabase
      // refuses a second factor with the same friendly name.
      const { data: existing } = await supabase.auth.mfa.listFactors()
      for (const factor of existing?.totp ?? []) {
        if (factor.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: factor.id })
      }
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'CrushTheQuote' })
      if (error) { setMessage(friendlyError(t, error)); return }
      setFactorId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret)
    } finally {
      setBusy(false)
    }
  }

  async function verify() {
    if (!supabase || !factorId) return
    setBusy(true)
    try {
      const challenge = await supabase.auth.mfa.challenge({ factorId })
      if (challenge.error) { setMessage(friendlyError(t, challenge.error)); return }
      const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.data.id, code })
      if (error) { setMessage(friendlyError(t, error)); return }
      setQr(''); setSecret(''); setFactorId(''); setCode('')
      setMessage(t('Two-factor authentication enabled.'))
      await refreshFactors()
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    if (!supabase || !verifiedFactors?.length) return
    if (!window.confirm(t('Disable two-factor authentication? Your account will be protected by your password only.'))) return
    setBusy(true)
    try {
      for (const factor of verifiedFactors) {
        const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id })
        if (error) { setMessage(friendlyError(t, error)); return }
      }
      setMessage(t('Two-factor authentication disabled.'))
      await refreshFactors()
    } finally {
      setBusy(false)
    }
  }

  const enabled = (verifiedFactors?.length ?? 0) > 0

  return (
    <section className="panel">
      <h2>{t('Two-factor authentication (optional)')}</h2>
      <p>{t('Add an authenticator app code for extra account security.')}</p>
      {verifiedFactors === null ? (
        <p className="fine-print">{t('Loading...')}</p>
      ) : enabled ? (
        <div className="inline-actions">
          <span className="fine-print" role="status">{t('Two-factor authentication is on.')}</span>
          <button type="button" className="secondary-button danger-outline" disabled={busy} onClick={() => void disable()}>
            {t('Disable two-factor authentication')}
          </button>
        </div>
      ) : !qr ? (
        <button type="button" className="secondary-button" disabled={busy} onClick={() => void enroll()}>
          {t('Set up two-factor authentication')}
        </button>
      ) : (
        <div className="two-factor-setup">
          <img src={qr} alt={t('Two-factor QR code')} width={180} height={180} />
          <p>{t('Scan with your authenticator app, then enter the 6-digit code.')}</p>
          <code>{secret}</code>
          <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
          <button type="button" className="primary-button" disabled={busy || code.length < 6} onClick={() => void verify()}>
            {t('Enable two-factor authentication')}
          </button>
        </div>
      )}
      {message ? <p className="form-message">{message}</p> : null}
    </section>
  )
}
