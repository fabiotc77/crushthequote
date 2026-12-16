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
    const cleanEmail = email.trim().toLowerCase()
    try {
      if (mode === 'reset') {
        // Always answer the same way so this form cannot be used to probe
        // which emails have accounts.
        await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: `${window.location.origin}/login` })
        setMessage(t('If an account exists for this email, a password recovery link is on its way.'))
        return
      }
      if (mode === 'forgotEmail') {
        const { data, error } = await supabase.functions.invoke('masked-email-hint', { body: { phone } })
        const masked = (data as { maskedEmail?: string | null } | null)?.maskedEmail
        setMessage(!error && masked
          ? t('Your email looks like {email}', { email: masked })
          : t('If an account matches this phone number, try signing in or recovering your password.'))
        return
      }
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { username: username.trim(), phone: phone.trim() } },
        })
        if (error || !data.user) {
          // Generic on purpose: never confirm whether the email is taken.
          setMessage(t('We could not create the account with these details. Check the email and use a password with at least 10 characters, or sign in if you already have an account.'))
          return
        }
        // Only write the profile at signup, and never overwrite an existing
        // one (sign-in must not blank username/phone).
        if (data.session) {
          await supabase.from('profiles').insert({
            user_id: data.user.id,
            username: username.trim() || null,
            phone: phone.trim() || null,
          })
          window.location.assign('/')
          return
        }
        setMessage(t('Check your email to confirm your account.'))
        return
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
      if (error || !data.session) {
        setMessage(t('Email or password not recognized. Check both and try again.'))
        return
      }
      window.location.assign('/')
    } catch {
      setMessage(t('Something went wrong. Please try again in a moment.'))
    } finally {
      setBusy(false)
    }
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
        <button className="primary-button" disabled={busy || (mode === 'forgotEmail' ? phone.replace(/\D/g, '').length < 8 : !email) || (mode === 'signup' ? password.length < 10 : mode === 'signin' && password.length < 1)} onClick={() => void submit()}>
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
