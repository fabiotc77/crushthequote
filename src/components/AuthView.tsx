import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, Phone, RotateCw, UserRound } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useI18n } from '../lib/i18n'
import { Logo } from './shared'
import { PhoneInput } from './PhoneInput'

type AuthMode = 'signin' | 'signup' | 'reset' | 'forgotEmail'

const RESEND_WAIT_SECONDS = 60

function confirmationStorageKey(email: string) {
  return `ctq-confirmation-sent-at:${email}`
}

function secondsUntilResend(email: string) {
  try {
    const sentAt = Number(window.localStorage.getItem(confirmationStorageKey(email)))
    if (!Number.isFinite(sentAt) || sentAt <= 0) return RESEND_WAIT_SECONDS
    return Math.max(0, RESEND_WAIT_SECONDS - Math.floor((Date.now() - sentAt) / 1000))
  } catch {
    return RESEND_WAIT_SECONDS
  }
}

function rememberConfirmationSent(email: string) {
  try {
    window.localStorage.setItem(confirmationStorageKey(email), String(Date.now()))
  } catch {
    // The in-memory countdown still protects the button in this session.
  }
}

function AuthField({
  label,
  icon,
  children,
  hint,
  error,
}: {
  label: string
  icon: ReactNode
  children: ReactNode
  hint?: string
  error?: string
}) {
  return (
    <label className="auth-field">
      <span>{label}</span>
      <span className={`auth-input-wrap${error ? ' has-error' : ''}`}>
        <span className="auth-input-icon" aria-hidden="true">{icon}</span>
        {children}
      </span>
      {error ? <small className="auth-field-error" role="alert">{error}</small> : hint ? <small>{hint}</small> : null}
    </label>
  )
}

export function AuthView() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [mode, setMode] = useState<AuthMode>(() => new URLSearchParams(window.location.search).get('mode') === 'signin' ? 'signin' : 'signup')
  const [phone, setPhone] = useState('')
  const [username, setUsername] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [resending, setResending] = useState(false)
  const [confirmationEmail, setConfirmationEmail] = useState('')
  const [resendSeconds, setResendSeconds] = useState(0)

  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) window.location.assign('/')
    })
  }, [])

  useEffect(() => {
    if (!confirmationEmail || resendSeconds <= 0) return
    const timer = window.setInterval(() => {
      setResendSeconds((seconds) => Math.max(0, seconds - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [confirmationEmail, resendSeconds])

  const passwordsDoNotMatch = mode === 'signup' && confirmPassword.length > 0 && password !== confirmPassword
  const submitDisabled = busy
    || (mode === 'forgotEmail' ? phone.replace(/\D/g, '').length < 8 : !email.trim())
    || (mode === 'signup' ? password.length < 10 || password !== confirmPassword : mode === 'signin' && password.length < 1)

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode)
    setMessage('')
    setConfirmPassword('')
    if (nextMode !== 'signup' && nextMode !== 'signin') setConfirmationEmail('')
  }

  function showConfirmationResend(cleanEmail: string, sentJustNow: boolean) {
    if (sentJustNow) rememberConfirmationSent(cleanEmail)
    setConfirmationEmail(cleanEmail)
    setResendSeconds(sentJustNow ? RESEND_WAIT_SECONDS : secondsUntilResend(cleanEmail))
  }

  async function resendConfirmation() {
    if (!supabase || !confirmationEmail || resendSeconds > 0 || resending) return
    setResending(true)
    try {
      await supabase.auth.resend({
        type: 'signup',
        email: confirmationEmail,
        options: { emailRedirectTo: `${window.location.origin}/login` },
      })
    } catch {
      // Keep the response generic so resend cannot reveal account existence.
    } finally {
      rememberConfirmationSent(confirmationEmail)
      setResendSeconds(RESEND_WAIT_SECONDS)
      setMessage(t('If this account still needs confirmation, a new confirmation email is on its way.'))
      setResending(false)
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!supabase) { setMessage(t('Online login is not configured yet.')); return }
    if (passwordsDoNotMatch) { setMessage(t('Passwords do not match.')); return }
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
          options: {
            data: { username: username.trim(), phone: phone.trim() },
            emailRedirectTo: `${window.location.origin}/login`,
          },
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
        showConfirmationResend(cleanEmail, true)
        setMessage(t('Check your email to confirm your account.'))
        return
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
      if (error || !data.session) {
        const errorCode = (error as { code?: string } | null)?.code
        const emailNotConfirmed = errorCode === 'email_not_confirmed'
          || /email not confirmed/i.test(error?.message ?? '')
        if (emailNotConfirmed) {
          showConfirmationResend(cleanEmail, false)
          setMessage(t('If this account still needs confirmation, use the resend button below.'))
        } else {
          setConfirmationEmail('')
          setMessage(t('Email or password not recognized. Check both and try again.'))
        }
        return
      }
      window.location.assign('/')
    } catch {
      setMessage(t('Something went wrong. Please try again in a moment.'))
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signup'
    ? t('Create your account')
    : mode === 'reset'
      ? t('Recover password')
      : mode === 'forgotEmail'
        ? t('Forgot my email')
        : t('Welcome back')
  const subtitle = mode === 'signup'
    ? t('Start closing more of the quotes you already send.')
    : mode === 'signin'
      ? t('Your quotes, margins and follow-ups are waiting.')
      : t('Price it. Send it. Close it.')

  return (
    <main className="auth-page">
      <section className="panel auth-card auth-login-card" aria-labelledby="auth-title">
        <div className="auth-brand">
          <Logo />
          <span>{t('Price it. Send it. Close it.')}</span>
        </div>

        <div className="auth-heading">
          <h1 id="auth-title">{title}</h1>
          <p>{subtitle}</p>
        </div>

        <form className="auth-form" onSubmit={(event) => void submit(event)}>
          {mode === 'forgotEmail' ? (
            <AuthField label={t('Mobile phone')} icon={<Phone size={18} />}>
              <PhoneInput value={phone} onChange={setPhone} ariaLabel={t('Mobile phone')} placeholder="512 555 0148" />
            </AuthField>
          ) : (
            <AuthField label={t('Email')} icon={<Mail size={18} />}>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@company.com" />
            </AuthField>
          )}

          {mode === 'signup' ? (
            <div className="auth-field-grid">
              <AuthField label={t('Username')} icon={<UserRound size={18} />}>
                <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
              </AuthField>
              <AuthField label={t('Mobile phone')} icon={<Phone size={18} />}>
                <PhoneInput value={phone} onChange={setPhone} ariaLabel={t('Mobile phone')} placeholder="512 555 0148" />
              </AuthField>
            </div>
          ) : null}

          {mode === 'signup' || mode === 'signin' ? (
            <AuthField
              label={t('Password')}
              icon={<LockKeyhole size={18} />}
              hint={mode === 'signup' ? t('Use at least 10 characters.') : undefined}
            >
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
              <button
                className="auth-password-toggle"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? t('Hide password') : t('Show password')}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </AuthField>
          ) : null}

          {mode === 'signup' ? (
            <AuthField
              label={t('Confirm password')}
              icon={<LockKeyhole size={18} />}
              error={passwordsDoNotMatch ? t('Passwords do not match.') : undefined}
            >
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={passwordsDoNotMatch}
              />
            </AuthField>
          ) : null}

          {message ? (
            <p className="form-message auth-message" role="status">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>{message}</span>
            </p>
          ) : null}

          {confirmationEmail ? (
            <div className="auth-resend">
              <span>{t('Did not receive the confirmation email?')}</span>
              <button
                className="secondary-button"
                type="button"
                disabled={resending || resendSeconds > 0}
                onClick={() => void resendConfirmation()}
              >
                <RotateCw size={16} aria-hidden="true" />
                {resending
                  ? t('Sending...')
                  : resendSeconds > 0
                    ? t('Resend in {seconds}s', { seconds: resendSeconds })
                    : t('Resend confirmation email')}
              </button>
            </div>
          ) : null}

          <button className="primary-button auth-submit" type="submit" disabled={submitDisabled}>
            {busy
              ? t('Please wait...')
              : mode === 'signup'
                ? t('Create account')
                : mode === 'reset'
                  ? t('Send recovery email')
                  : mode === 'forgotEmail'
                    ? t('Show email hint')
                    : t('Sign in')}
            {!busy ? <ArrowRight size={18} aria-hidden="true" /> : null}
          </button>
        </form>

        <nav className="auth-links" aria-label={t('Account options')}>
          <button className="link-button auth-link-primary" type="button" onClick={() => switchMode(mode === 'signup' ? 'signin' : 'signup')}>
            {mode === 'signup' ? t('I already have an account') : t('Create a new account')}
          </button>
          <span className="auth-link-row">
            <button className="link-button" type="button" onClick={() => switchMode('reset')}>{t('Forgot my password')}</button>
            <span aria-hidden="true">·</span>
            <button className="link-button" type="button" onClick={() => switchMode('forgotEmail')}>{t('Forgot my email')}</button>
          </span>
        </nav>
      </section>
    </main>
  )
}
