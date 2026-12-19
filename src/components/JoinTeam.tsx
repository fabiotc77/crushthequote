import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { friendlyError, useI18n } from '../lib/i18n'

export function JoinTeam() {
  const { t } = useI18n()
  const [status, setStatus] = useState<'working' | 'login' | 'done' | 'error'>('working')
  const [detail, setDetail] = useState('')

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token') ?? ''
    if (!supabase || !token) { setStatus('error'); return }
    void (async () => {
      const { data } = await supabase.auth.getSession()
      if (!data.session) {
        window.localStorage.setItem('ctq-join-token', token)
        setStatus('login')
        return
      }
      const { error } = await supabase.rpc('accept_team_invite', { invite_token: token })
      if (error) { setDetail(friendlyError(t, error)); setStatus('error'); return }
      setStatus('done')
    })()
  }, [])

  return (
    <main style={{ maxWidth: 520, margin: '10vh auto', padding: 24, fontFamily: 'system-ui' }}>
      <h1>CrushTheQuote</h1>
      {status === 'working' ? <p>{t('Accepting your invite...')}</p> : null}
      {status === 'login' ? (
        <>
          <p>{t('Create your account or sign in with the invited email, then open the invite link again.')}</p>
          <a href="/login">{t('Sign in')}</a>
        </>
      ) : null}
      {status === 'done' ? (
        <>
          <p>{t('You joined the team. Welcome aboard!')}</p>
          <a href="/">{t('Open CrushTheQuote')}</a>
        </>
      ) : null}
      {status === 'error' ? <p>{t('This invite is invalid or expired.')} {detail}</p> : null}
    </main>
  )
}
