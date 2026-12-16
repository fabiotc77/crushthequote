import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useI18n } from '../lib/i18n'

export function AuthView() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset' | 'forgotEmail'>(() => new URLSearchParams(window.location.search).get('mode') === 'signin' ? 'signin' : 'signup')
  const [phone, setPhone] = useState('')
  const [username, setUsername] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) window.location.assign('/')
    })
  }, [])

  async function submit() {
    if (!supabase) { setMessage(t('Online login is not configured yet.')); return }
    setBusy(true); setMessage('')
    if (mode === 'reset') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/login` })
      setBusy(false); setMessage(error ? error.message : t('Password recovery email sent.')); return
    }
    if (mode === 'forgotEmail') {
      const { data, error } = await supabase.functions.invoke('masked-email-hint', { body: { phone } })
      setBusy(false)
      const masked = (data as { maskedEmail?: string | null } | null)?.maskedEmail
      setMessage(error || !masked ? t('No account found for this phone number.') : t('Your email looks like {email}', { email: masked })); return
    }
    const result = mode === 'signup'
      ? await supabase.auth.signUp({ email, password, options: { data: { username, phone } } })
      : await supabase.auth.signInWithPassword({ email, password })
    if (!result.error && result.data.user) {
      await supabase.from('profiles').upsert({ user_id: result.data.user.id, username: username || null, phone: phone || null })
    }
    setBusy(false)
    if (result.error) setMessage(result.error.message)
    else if (result.data.session) window.location.assign('/')
    else setMessage(t('Check your email to confirm your account.'))
  }

  return (
    <main className="auth-page">
      <section className="panel auth-card">
        <h1>{mode === 'signup' ? t('Create your account') : mode === 'reset' ? t('Recover password') : mode === 'forgotEmail' ? t('Forgot my email') : t('Welcome back')}</h1>
        <p>{t('Price it. Send it. Close it.')}</p>
        {mode === 'forgotEmail' ? (
          <label>{t('Mobile phone')}<input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></label>
        ) : (
          <label>{t('Email')}<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
        )}
        {mode === 'signup' ? (
          <>
            <label>{t('Username')}<input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" /></label>
            <label>{t('Mobile phone')}<input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></label>
          </>
        ) : null}
        {mode === 'signup' || mode === 'signin' ? (
          <label>{t('Password')}<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>
        ) : null}
        {message ? <p className="form-message">{message}</p> : null}
        <button className="primary-button" disabled={busy || (mode === 'forgotEmail' ? phone.replace(/\D/g, '').length < 8 : !email) || ((mode === 'signup' || mode === 'signin') && password.length < 6)} onClick={() => void submit()}>
          {mode === 'signup' ? t('Create account') : mode === 'reset' ? t('Send recovery email') : mode === 'forgotEmail' ? t('Show email hint') : t('Sign in')}
        </button>
        <button className="link-button" onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}>
          {mode === 'signup' ? t('I already have an account') : t('Create a new account')}
        </button>
        <button className="link-button" onClick={() => setMode('reset')}>{t('Forgot my password')}</button>
        <button className="link-button" onClick={() => setMode('forgotEmail')}>{t('Forgot my email')}</button>
      </section>
    </main>
  )
}
