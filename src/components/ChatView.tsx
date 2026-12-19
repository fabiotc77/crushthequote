import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CheckCheck, FileText, Paperclip, Pencil, Search, Send, Trash2, Users, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useI18n } from '../lib/i18n'

type Message = {
  id: string
  sender_id: string
  sender_name: string | null
  recipient_id: string | null
  body: string
  created_at: string
  read_at: string | null
  edited_at?: string | null
  deleted_at?: string | null
  attachment_name?: string | null
  attachment_type?: string | null
  attachment_data?: string | null
}
type Member = { user_id: string; email: string; role: string; display_name: string | null; photo_url?: string | null }

export function ChatView({ companyId, userId, userName }: { companyId: string | null; userId: string | null; userName: string }) {
  const { t } = useI18n()
  const [messages, setMessages] = useState<Message[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [active, setActive] = useState<string>('all')
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const messagesRef = useRef<HTMLDivElement>(null)
  const [attachment, setAttachment] = useState<{ name: string; type: string; data: string } | null>(null)

  async function load() {
    if (!supabase || !companyId) return
    const { data: memberRows } = await supabase.rpc('list_team_members')
    setMembers(((memberRows ?? []) as Member[]).filter((member) => member.user_id !== userId))
    const { data, error: loadError } = await supabase
      .from('team_messages')
      .select('id, sender_id, sender_name, recipient_id, body, created_at, read_at, edited_at, deleted_at, attachment_name, attachment_type, attachment_data')
      .eq('company_id', companyId)
      .order('created_at', { ascending: true })
      .limit(300)
    if (loadError) { setError(loadError.message); return }
    setMessages((data ?? []) as Message[])
  }

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => { void load() }, 8000)
    return () => window.clearInterval(timer)
  }, [companyId])

  const conversations = useMemo(() => {
    const list = [
      { id: 'all', name: t('Whole team'), role: '', photo: null as string | null | undefined },
      ...members.map((member) => ({ id: member.user_id, name: member.display_name || member.email, role: member.role, photo: member.photo_url })),
    ]
    return list
      .map((conversation) => {
        const thread = messages.filter((message) =>
          conversation.id === 'all'
            ? message.recipient_id === null
            : (message.sender_id === userId && message.recipient_id === conversation.id) ||
              (message.sender_id === conversation.id && message.recipient_id === userId))
        const last = thread[thread.length - 1]
        const unread = thread.filter((message) => message.sender_id !== userId && !message.read_at).length
        return { ...conversation, last, unread }
      })
      .filter((conversation) => conversation.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => (b.last?.created_at ?? '').localeCompare(a.last?.created_at ?? ''))
  }, [members, messages, search, userId, t])

  async function openConversation(id: string) {
    setActive(id)
    setMobileThreadOpen(true)
    if (!supabase || !userId) return
    const unreadIds = messages
      .filter((message) => message.sender_id !== userId && !message.read_at &&
        (id === 'all' ? message.recipient_id === null : message.sender_id === id && message.recipient_id === userId))
      .map((message) => message.id)
    if (unreadIds.length > 0) {
      await supabase.from('team_messages').update({ read_at: new Date().toISOString() }).in('id', unreadIds)
      window.localStorage.setItem('ctq-chat-seen-' + userId, new Date().toISOString())
      await load()
    }
  }

  function pickAttachment(file?: File) {
    if (!file) return
    if (file.size > 3 * 1024 * 1024) { setError(t('Attachment is too large. Maximum 3 MB.')); return }
    const reader = new FileReader()
    reader.onload = () => {
      if (file.type.startsWith('image/')) {
        const image = new Image()
        image.onload = () => {
          const canvas = document.createElement('canvas')
          const scale = Math.min(1, 1280 / Math.max(image.width, image.height))
          canvas.width = Math.round(image.width * scale)
          canvas.height = Math.round(image.height * scale)
          const context = canvas.getContext('2d')
          if (!context) return
          context.drawImage(image, 0, 0, canvas.width, canvas.height)
          setAttachment({ name: file.name, type: 'image/jpeg', data: canvas.toDataURL('image/jpeg', 0.85) })
        }
        image.src = String(reader.result)
      } else {
        setAttachment({ name: file.name, type: file.type || 'application/octet-stream', data: String(reader.result) })
      }
    }
    reader.readAsDataURL(file)
  }

  async function send() {
    if (!supabase || !companyId || !userId || (!draft.trim() && !attachment)) return
    const body = draft.trim()
    const currentAttachment = attachment
    setDraft('')
    setAttachment(null)
    const { error: sendError } = await supabase.from('team_messages').insert({
      company_id: companyId,
      sender_id: userId,
      sender_name: userName,
      recipient_id: active === 'all' ? null : active,
      body,
      attachment_name: currentAttachment?.name ?? null,
      attachment_type: currentAttachment?.type ?? null,
      attachment_data: currentAttachment?.data ?? null,
    })
    if (sendError) { setError(sendError.message); return }
    await load()
  }


  async function saveEdit(message: Message) {
    if (!supabase || !editDraft.trim()) return
    const { error: editError } = await supabase.from('team_messages')
      .update({ body: editDraft.trim(), edited_at: new Date().toISOString() }).eq('id', message.id)
    if (editError) { setError(editError.message); return }
    setEditing(null)
    await load()
  }

  async function deleteMessage(message: Message) {
    if (!supabase) return
    if (!window.confirm(t('Delete this message for everyone?'))) return
    const { error: deleteError } = await supabase.from('team_messages')
      .update({ deleted_at: new Date().toISOString(), body: '', attachment_name: null, attachment_type: null, attachment_data: null }).eq('id', message.id)
    if (deleteError) { setError(deleteError.message); return }
    await load()
  }

  useEffect(() => {
    const box = messagesRef.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages, active])

  const visible = messages.filter((message) =>
    active === 'all'
      ? message.recipient_id === null
      : (message.sender_id === userId && message.recipient_id === active) ||
        (message.sender_id === active && message.recipient_id === userId))
  const activeName = conversations.find((conversation) => conversation.id === active)?.name ?? t('Whole team')

  return (
    <section className="panel chat-panel">
      <div className={mobileThreadOpen ? 'chat-layout thread-open' : 'chat-layout list-open'}>
        <aside className="chat-list">
          <h2>{t('Team chat')}</h2>
          <label className="chat-search">
            <Search size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('Search people')} />
          </label>
          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              className={active === conversation.id ? 'chat-person active' : 'chat-person'}
              onClick={() => void openConversation(conversation.id)}
            >
              <span className="chat-avatar">{conversation.photo ? <img src={conversation.photo} alt={conversation.name} /> : conversation.id === 'all' ? <Users size={17} /> : conversation.name.slice(0, 2).toUpperCase()}</span>
              <span className="chat-person-main">
                <strong>{conversation.name}</strong>
                <small>{conversation.last ? conversation.last.body : t('No messages yet.')}</small>
              </span>
              {conversation.unread > 0 ? <span className="chat-unread">{conversation.unread}</span> : null}
            </button>
          ))}
        </aside>
        <div className="chat-thread">
          <header className="chat-thread-head">
            <button type="button" className="chat-back" onClick={() => setMobileThreadOpen(false)} aria-label={t('Back')}>
              <ArrowLeft size={20} />
            </button>
            <strong>{activeName}</strong>
          </header>
          {error ? <p className="form-error">{error}</p> : null}
          <div className="chat-messages" ref={messagesRef}>
            {visible.length === 0 ? <p className="chat-empty">{t('No messages yet. Say hello to your team.')}</p> : visible.map((message, index) => {
              const day = new Date(message.created_at).toDateString()
              const previousDay = index > 0 ? new Date(visible[index - 1].created_at).toDateString() : ''
              const today = new Date().toDateString()
              const yesterday = new Date(Date.now() - 86400000).toDateString()
              const dayLabel = day === today ? t('Today') : day === yesterday ? t('Yesterday') : new Date(message.created_at).toLocaleDateString()
              return (
              <>
              {day !== previousDay ? <div key={'day-' + message.id} className="chat-day">{dayLabel}</div> : null}
              <div key={message.id} className={message.sender_id === userId ? 'chat-bubble mine' : 'chat-bubble'}>
                {message.sender_id !== userId ? <strong>{message.sender_name || t('Team member')}</strong> : null}
                {!message.deleted_at && message.attachment_data ? (
                  message.attachment_type?.startsWith('image/') ? (
                    <a href={message.attachment_data} target="_blank" rel="noreferrer">
                      <img className="chat-attachment-image" src={message.attachment_data} alt={message.attachment_name || ''} />
                    </a>
                  ) : (
                    <a className="chat-attachment-file" href={message.attachment_data} download={message.attachment_name || 'arquivo'}>
                      <FileText size={18} /> {message.attachment_name}
                    </a>
                  )
                ) : null}
                {message.deleted_at ? (
                  <span className="chat-deleted">{t('This message was deleted')}</span>
                ) : editing === message.id ? (
                  <span className="chat-edit">
                    <input value={editDraft} onChange={(event) => setEditDraft(event.target.value)} autoFocus />
                    <button type="button" onClick={() => void saveEdit(message)}>{t('Save')}</button>
                    <button type="button" onClick={() => setEditing(null)}>{t('Cancel')}</button>
                  </span>
                ) : (
                  <span>{message.body}{message.edited_at ? <em className="chat-edited"> · {t('edited')}</em> : null}</span>
                )}
                {message.sender_id === userId && !message.deleted_at && editing !== message.id && Date.now() - new Date(message.created_at).getTime() < 5 * 60 * 1000 ? (
                  <span className="chat-actions">
                    {message.body.trim() ? <button type="button" aria-label={t('Edit message')} onClick={() => { setEditing(message.id); setEditDraft(message.body) }}><Pencil size={17} /></button> : null}
                    <button type="button" className="chat-delete" aria-label={t('Delete message')} onClick={() => void deleteMessage(message)}><Trash2 size={17} /></button>
                  </span>
                ) : null}
                <small>
                  {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {message.sender_id === userId ? (
                    message.read_at
                      ? <CheckCheck size={15} className="ticks read" />
                      : <CheckCheck size={15} className="ticks" />
                  ) : null}
                </small>
              </div>
              </>
              )
            })}
          </div>
          {attachment ? (
            <div className="chat-attachment-preview">
              {attachment.type.startsWith('image/') ? <img src={attachment.data} alt={attachment.name} /> : <FileText size={18} />}
              <span>{attachment.name}</span>
              <button type="button" aria-label={t('Remove attachment')} onClick={() => setAttachment(null)}><X size={15} /></button>
            </div>
          ) : null}
          <div className="chat-compose">
            <label className="chat-attach" aria-label={t('Attach photo or document')}>
              <Paperclip size={19} />
              <input type="file" hidden onChange={(event) => pickAttachment(event.target.files?.[0])} />
            </label>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void send() }}
              placeholder={t('Write a message')}
            />
            <button type="button" className="primary-button" onClick={() => void send()} aria-label={t('Send')}>
              <Send size={17} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
