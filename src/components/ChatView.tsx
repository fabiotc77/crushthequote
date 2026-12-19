import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, CheckCheck, FileText, Paperclip, Pencil, Search, Send, Trash2, Users, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { friendlyError, useI18n } from '../lib/i18n'
import {
  chatReadsByMessage, isChatMessageReadBy, isOwnChatMessageRead,
  mergeEarlierChatPage, mergeLatestChatPage, sortChatMessages, type ChatRead,
} from '../lib/chat'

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
}

// The poll never downloads attachment_data (a data URL of up to 3 MB):
// attachments are fetched once, on demand, and cached by message id.
const MESSAGE_COLUMNS =
  'id, sender_id, sender_name, recipient_id, body, created_at, read_at, edited_at, deleted_at, attachment_name, attachment_type'
const PAGE_SIZE = 300

type Member = { user_id: string; email: string; role: string; display_name: string | null; photo_url?: string | null }

export function ChatView({ companyId, userId, userName }: { companyId: string | null; userId: string | null; userName: string }) {
  const { t } = useI18n()
  const [messages, setMessages] = useState<Message[]>([])
  // null = legacy mode (chat_reads table not created yet): the global
  // read_at column is the read signal, exactly as before the SQL runs.
  const [chatReads, setChatReads] = useState<ChatRead[] | null>([])
  const [members, setMembers] = useState<Member[]>([])
  const [active, setActive] = useState<string>('all')
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [hasMore, setHasMore] = useState(false)
  const [loadingEarlier, setLoadingEarlier] = useState(false)
  const [sending, setSending] = useState(false)
  const [attachmentCache, setAttachmentCache] = useState<Record<string, string>>({})
  const messagesRef = useRef<HTMLDivElement>(null)
  const [attachment, setAttachment] = useState<{ name: string; type: string; data: string } | null>(null)
  const legacyReadsRef = useRef(false)
  const requestedAttachmentsRef = useRef<Set<string>>(new Set())
  const openedThreadsRef = useRef<Set<string>>(new Set())
  const markingReadRef = useRef<Set<string>>(new Set())
  const nearBottomRef = useRef(true)
  const lastActiveRef = useRef(active)
  const scrollRestoreRef = useRef<number | null>(null)

  const readsByMessage = useMemo(
    () => (chatReads === null ? null : chatReadsByMessage(chatReads)),
    [chatReads],
  )

  async function loadReads(messageIds: string[]) {
    if (!supabase || !companyId || legacyReadsRef.current || messageIds.length === 0) return
    const { data, error: readsError } = await supabase
      .from('chat_reads')
      .select('message_id, user_id, read_at')
      .eq('company_id', companyId)
      .in('message_id', messageIds)
    if (readsError) {
      // chat_reads does not exist yet (SQL block 20 pending): fall back
      // to the legacy global read_at and stop asking.
      legacyReadsRef.current = true
      setChatReads(null)
      return
    }
    const pageIds = new Set(messageIds)
    setChatReads((current) => [
      ...(current ?? []).filter((read) => !pageIds.has(read.message_id)),
      ...((data ?? []) as ChatRead[]),
    ])
  }

  async function load() {
    if (!supabase || !companyId) return
    const { data: memberRows } = await supabase.rpc('list_team_members')
    setMembers(((memberRows ?? []) as Member[]).filter((member) => member.user_id !== userId))
    // Newest page first: with more than PAGE_SIZE messages the recent
    // ones are what matter; older ones come via "Load earlier messages".
    const { data, error: loadError } = await supabase
      .from('team_messages')
      .select(MESSAGE_COLUMNS)
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(PAGE_SIZE)
    if (loadError) { setError(friendlyError(t, loadError)); return }
    const page = (data ?? []) as Message[]
    setHasMore((current) => current || page.length === PAGE_SIZE)
    setMessages((current) => mergeLatestChatPage(current, page, PAGE_SIZE))
    await loadReads(page.map((message) => message.id))
  }

  async function loadEarlier() {
    if (!supabase || !companyId || loadingEarlier || messages.length === 0) return
    const oldest = messages[0]
    setLoadingEarlier(true)
    try {
      const { data, error: loadError } = await supabase
        .from('team_messages')
        .select(MESSAGE_COLUMNS)
        .eq('company_id', companyId)
        .or(`created_at.lt.${oldest.created_at},and(created_at.eq.${oldest.created_at},id.lt.${oldest.id})`)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(PAGE_SIZE)
      if (loadError) { setError(friendlyError(t, loadError)); return }
      const page = (data ?? []) as Message[]
      setHasMore(page.length === PAGE_SIZE)
      const box = messagesRef.current
      scrollRestoreRef.current = box ? box.scrollHeight - box.scrollTop : null
      setMessages((current) => mergeEarlierChatPage(current, sortChatMessages(page)))
      await loadReads(page.map((message) => message.id))
    } finally {
      setLoadingEarlier(false)
    }
  }

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => { void load() }, 8000)
    return () => window.clearInterval(timer)
    // load reads the current company/user through closures set before mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        const unread = thread.filter((message) =>
          !message.deleted_at && !isChatMessageReadBy(message, userId, readsByMessage)).length
        return { ...conversation, last, unread }
      })
      .filter((conversation) => conversation.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => (b.last?.created_at ?? '').localeCompare(a.last?.created_at ?? ''))
  }, [members, messages, search, userId, t, readsByMessage])

  async function markRead(ids: string[]) {
    if (!supabase || !companyId || !userId) return
    const fresh = ids.filter((id) => !markingReadRef.current.has(id))
    if (fresh.length === 0) return
    fresh.forEach((id) => markingReadRef.current.add(id))
    const now = new Date().toISOString()
    try {
      if (!legacyReadsRef.current) {
        const { error: upsertError } = await supabase.from('chat_reads').upsert(
          fresh.map((messageId) => ({
            company_id: companyId, message_id: messageId, user_id: userId, read_at: now,
          })),
          { onConflict: 'message_id,user_id', ignoreDuplicates: true },
        )
        if (!upsertError) {
          setChatReads((current) => [
            ...(current ?? []),
            ...fresh
              .filter((id) => !(current ?? []).some((read) => read.message_id === id && read.user_id === userId))
              .map((messageId) => ({ message_id: messageId, user_id: userId, read_at: now })),
          ])
          return
        }
        // Table missing (SQL pending) or refused: legacy global read_at.
        legacyReadsRef.current = true
        setChatReads(null)
      }
      await supabase.from('team_messages').update({ read_at: now }).in('id', fresh)
      setMessages((current) => current.map((message) =>
        fresh.includes(message.id) && !message.read_at ? { ...message, read_at: now } : message))
      window.localStorage.setItem('ctq-chat-seen-' + userId, now)
    } finally {
      fresh.forEach((id) => markingReadRef.current.delete(id))
    }
  }

  function threadUnreadIds(id: string) {
    return messages
      .filter((message) => !message.deleted_at && !isChatMessageReadBy(message, userId, readsByMessage) &&
        (id === 'all' ? message.recipient_id === null : message.sender_id === id && message.recipient_id === userId))
      .map((message) => message.id)
  }

  async function openConversation(id: string) {
    setActive(id)
    setMobileThreadOpen(true)
    openedThreadsRef.current.add(id)
    await markRead(threadUnreadIds(id))
  }

  // New messages arriving in a thread the user already opened are read
  // on sight; threads never opened keep their unread badge.
  useEffect(() => {
    if (!openedThreadsRef.current.has(active)) return
    const ids = threadUnreadIds(active)
    if (ids.length > 0) void markRead(ids)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, active, readsByMessage])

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

  async function fetchAttachments(ids: string[]) {
    if (!supabase || ids.length === 0) return
    const { data, error: fetchError } = await supabase
      .from('team_messages')
      .select('id, attachment_data')
      .in('id', ids)
    if (fetchError || !data) {
      ids.forEach((id) => requestedAttachmentsRef.current.delete(id))
      return
    }
    setAttachmentCache((current) => {
      const next = { ...current }
      for (const row of data as Array<{ id: string; attachment_data: string | null }>) {
        if (row.attachment_data) next[row.id] = row.attachment_data
      }
      return next
    })
  }

  async function downloadAttachment(message: Message) {
    let data: string | undefined = attachmentCache[message.id]
    if (!data) {
      if (!supabase) return
      const { data: row } = await supabase
        .from('team_messages').select('attachment_data').eq('id', message.id).maybeSingle()
      data = (row as { attachment_data: string | null } | null)?.attachment_data ?? undefined
      if (data) setAttachmentCache((current) => ({ ...current, [message.id]: data as string }))
    }
    if (!data) { setError(t('Something went wrong. Please try again in a moment.')); return }
    const finalData: string = data
    const link = document.createElement('a')
    link.href = finalData
    link.download = message.attachment_name || 'arquivo'
    link.click()
  }

  async function send() {
    if (!supabase || !companyId || !userId || sending || (!draft.trim() && !attachment)) return
    const body = draft.trim()
    const currentAttachment = attachment
    setDraft('')
    setAttachment(null)
    setError('')
    setSending(true)
    try {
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
      if (sendError) throw sendError
      nearBottomRef.current = true
      await load()
    } catch (sendFailure) {
      // Never lose what the user typed: put the text and the attachment
      // back in the composer (keeping anything typed in the meantime).
      setDraft((current) => (current.trim() ? `${body}\n${current}` : body))
      setAttachment((current) => current ?? currentAttachment)
      setError(`${friendlyError(t, sendFailure)} ${t('Your message was not sent. The text is back in the box below.')}`)
    } finally {
      setSending(false)
    }
  }

  async function saveEdit(message: Message) {
    if (!supabase || !editDraft.trim()) return
    const { error: editError } = await supabase.from('team_messages')
      .update({ body: editDraft.trim(), edited_at: new Date().toISOString() }).eq('id', message.id)
    if (editError) { setError(friendlyError(t, editError)); return }
    setEditing(null)
    await load()
  }

  async function deleteMessage(message: Message) {
    if (!supabase) return
    if (!window.confirm(t('Delete this message for everyone?'))) return
    const { error: deleteError } = await supabase.from('team_messages')
      .update({ deleted_at: new Date().toISOString(), body: '', attachment_name: null, attachment_type: null, attachment_data: null }).eq('id', message.id)
    if (deleteError) { setError(friendlyError(t, deleteError)); return }
    setAttachmentCache((current) => {
      const next = { ...current }
      delete next[message.id]
      return next
    })
    await load()
  }

  const visible = messages.filter((message) =>
    active === 'all'
      ? message.recipient_id === null
      : (message.sender_id === userId && message.recipient_id === active) ||
        (message.sender_id === active && message.recipient_id === userId))
  const activeName = conversations.find((conversation) => conversation.id === active)?.name ?? t('Whole team')

  // Image attachments in the open thread load once and stay cached;
  // documents only download when clicked.
  useEffect(() => {
    const wanted = visible
      .filter((message) => !message.deleted_at && message.attachment_name &&
        message.attachment_type?.startsWith('image/') &&
        !attachmentCache[message.id] && !requestedAttachmentsRef.current.has(message.id))
      .map((message) => message.id)
    if (wanted.length === 0) return
    wanted.forEach((id) => requestedAttachmentsRef.current.add(id))
    void fetchAttachments(wanted)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, attachmentCache])

  useEffect(() => {
    const box = messagesRef.current
    if (!box) return
    if (scrollRestoreRef.current !== null) {
      box.scrollTop = box.scrollHeight - scrollRestoreRef.current
      scrollRestoreRef.current = null
      return
    }
    const switchedThread = lastActiveRef.current !== active
    lastActiveRef.current = active
    if (switchedThread || nearBottomRef.current) box.scrollTop = box.scrollHeight
  }, [messages, active])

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
                <small>{conversation.last
                  ? conversation.last.deleted_at
                    ? t('This message was deleted')
                    : conversation.last.body || conversation.last.attachment_name || ''
                  : t('No messages yet.')}</small>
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
          <div
            className="chat-messages"
            ref={messagesRef}
            onScroll={(event) => {
              const box = event.currentTarget
              nearBottomRef.current = box.scrollHeight - box.scrollTop - box.clientHeight < 120
            }}
          >
            {hasMore ? (
              <button
                type="button"
                className="secondary-button chat-load-earlier"
                disabled={loadingEarlier}
                onClick={() => void loadEarlier()}
              >
                {loadingEarlier ? t('Loading...') : t('Load earlier messages')}
              </button>
            ) : null}
            {visible.length === 0 ? <p className="chat-empty">{t('No messages yet. Say hello to your team.')}</p> : visible.map((message, index) => {
              const day = new Date(message.created_at).toDateString()
              const previousDay = index > 0 ? new Date(visible[index - 1].created_at).toDateString() : ''
              const today = new Date().toDateString()
              const yesterday = new Date(Date.now() - 86400000).toDateString()
              const dayLabel = day === today ? t('Today') : day === yesterday ? t('Yesterday') : new Date(message.created_at).toLocaleDateString()
              const cachedAttachment = attachmentCache[message.id]
              return (
              <Fragment key={message.id}>
              {day !== previousDay ? <div className="chat-day">{dayLabel}</div> : null}
              <div className={message.sender_id === userId ? 'chat-bubble mine' : 'chat-bubble'}>
                {message.sender_id !== userId ? <strong>{message.sender_name || t('Team member')}</strong> : null}
                {!message.deleted_at && message.attachment_name ? (
                  message.attachment_type?.startsWith('image/') ? (
                    cachedAttachment ? (
                      <a href={cachedAttachment} target="_blank" rel="noreferrer">
                        <img className="chat-attachment-image" src={cachedAttachment} alt={message.attachment_name || ''} />
                      </a>
                    ) : (
                      <span className="chat-attachment-file">
                        <FileText size={18} /> {t('Loading attachment...')}
                      </span>
                    )
                  ) : (
                    <button type="button" className="chat-attachment-file" onClick={() => void downloadAttachment(message)}>
                      <FileText size={18} /> {message.attachment_name}
                    </button>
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
                    isOwnChatMessageRead(message, readsByMessage)
                      ? <CheckCheck size={15} className="ticks read" />
                      : <CheckCheck size={15} className="ticks" />
                  ) : null}
                </small>
              </div>
              </Fragment>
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
            <button type="button" className="primary-button" disabled={sending} onClick={() => void send()} aria-label={t('Send')}>
              <Send size={17} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
