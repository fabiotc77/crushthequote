import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useI18n } from '../lib/i18n'

export function TwoFactorSettings() {
  const { t } = useI18n()
  const [qr, setQr] = useState('')
  const [secret, setSecret] = useState('')
  const [factorId, setFactorId] = useState('')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')

  async function enroll() {
    if (!supabase) { setMessage(t('Online login is not configured yet.')); return }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'CrushTheQuote' })
    if (error) { setMessage(error.message); return }
    setFactorId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret)
  }

  async function verify() {
    if (!supabase || !factorId) return
    const challenge = await supabase.auth.mfa.challenge({ factorId })
    if (challenge.error) { setMessage(challenge.error.message); return }
    const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.data.id, code })
    setMessage(error ? error.message : t('Two-factor authentication enabled.'))
  }

  return (
    <section className="panel">
      <h2>{t('Two-factor authentication (optional)')}</h2>
      <p>{t('Add an authenticator app code for extra account security.')}</p>
      {!qr ? <button className="secondary-button" onClick={() => void enroll()}>{t('Set up two-factor authentication')}</button> : (
        <div className="two-factor-setup">
          <img src={qr} alt={t('Two-factor QR code')} width={180} height={180} />
          <p>{t('Scan with your authenticator app, then enter the 6-digit code.')}</p>
          <code>{secret}</code>
          <input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
          <button className="primary-button" disabled={code.length < 6} onClick={() => void verify()}>{t('Enable two-factor authentication')}</button>
        </div>
      )}
      {message ? <p className="form-message">{message}</p> : null}
    </section>
  )
}
