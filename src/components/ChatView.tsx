import { useEffect, useState } from 'react'
import { Send } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useI18n } from '../lib/i18n'

type Message = { id: string; sender_id: string; sender_name: string | null; recipient_id: string | null; body: string; created_at: string }
type Member = { user_id: string; email: string; role: string; display_name: string | null }

export function ChatView({ companyId, userId, userName }: { companyId: string | null; userId: string | null; userName: string }) {
  const { t } = useI18n()
  const [messages, setMessages] = useState<Message[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [recipient, setRecipient] = useState<string>('all')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')

  async function load() {
    if (!supabase || !companyId) return
    const { data: memberRows } = await supabase.rpc('list_team_members')
    setMembers(((memberRows ?? []) as Member[]).filter((member) => member.user_id !== userId))
    const { data, error: loadError } = await supabase
      .from('team_messages')
      .select('id, sender_id, sender_name, recipient_id, body, created_at')
      .eq('company_id', companyId)
      .order('created_at', { ascending: true })
      .limit(200)
    if (loadError) { setError(loadError.message); return }
    setMessages((data ?? []) as Message[])
    window.localStorage.setItem('ctq-chat-seen-' + (userId ?? ''), new Date().toISOString())
  }

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => { void load() }, 10000)
    return () => window.clearInterval(timer)
  }, [companyId])

  async function send() {
    if (!supabase || !companyId || !userId || !draft.trim()) return
    const body = draft.trim()
    setDraft('')
    const { error: sendError } = await supabase.from('team_messages').insert({
      company_id: companyId,
      sender_id: userId,
      sender_name: userName,
      recipient_id: recipient === 'all' ? null : recipient,
      body,
    })
    if (sendError) { setError(sendError.message); return }
    await load()
  }

  const visible = messages.filter((message) =>
    recipient === 'all'
      ? message.recipient_id === null
      : (message.sender_id === userId && message.recipient_id === recipient) ||
        (message.sender_id === recipient && message.recipient_id === userId))

  return (
    <section className="panel">
      <h2>{t('Team chat')}</h2>
      <p>{t('Talk to your team inside CrushTheQuote.')}</p>
      <div className="chat-recipients">
        <button type="button" className={recipient === 'all' ? 'chat-chip active' : 'chat-chip'} onClick={() => setRecipient('all')}>
          {t('Whole team')}
        </button>
        {members.map((member) => (
          <button key={member.user_id} type="button" className={recipient === member.user_id ? 'chat-chip active' : 'chat-chip'} onClick={() => setRecipient(member.user_id)}>
            {member.display_name || member.email}
          </button>
        ))}
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <div className="chat-messages">
        {visible.length === 0 ? <p>{t('No messages yet. Say hello to your team.')}</p> : visible.map((message) => (
          <div key={message.id} className={message.sender_id === userId ? 'chat-bubble mine' : 'chat-bubble'}>
            <strong>{message.sender_name || t('Team member')}</strong>
            <span>{message.body}</span>
            <small>{new Date(message.created_at).toLocaleString()}</small>
          </div>
        ))}
      </div>
      <div className="chat-compose">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') void send() }}
          placeholder={t('Write a message to your team')}
        />
        <button type="button" className="primary-button" onClick={() => void send()}>
          <Send size={17} /> {t('Send')}
        </button>
      </div>
    </section>
  )
}
