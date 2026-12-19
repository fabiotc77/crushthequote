import { useState } from 'react'
import { Bell, CheckCircle2, CircleAlert, Clock3, Trash2 } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import type { Quote } from '../types'

export function NoticesView({ quotes, userId, seen, onOpen }: {
  quotes: Quote[]
  userId: string | null
  seen: Set<string>
  onOpen: (quoteId: string) => void
}) {
  const { t } = useI18n()
  const storageKey = 'ctq-notices-deleted-' + (userId ?? '')
  const [deleted, setDeleted] = useState<string[]>(() => JSON.parse(window.localStorage.getItem(storageKey) || '[]') as string[])
  const [selected, setSelected] = useState<string[]>([])

  const notices = quotes.filter((quote) => quote.internalApproval && !deleted.includes(quote.id))
  const allSelected = notices.length > 0 && selected.length === notices.length

  function toggle(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  function removeSelected() {
    const next = [...deleted, ...selected]
    setDeleted(next)
    window.localStorage.setItem(storageKey, JSON.stringify(next))
    setSelected([])
  }

  return (
    <section className="panel notices-panel">
      <div className="notices-head">
        <div>
          <h2><Bell size={20} /> {t('Notifications')}</h2>
          <p>{t('Your approval history. Unread notices stay bold.')}</p>
        </div>
        {selected.length > 0 ? (
          <button type="button" className="danger-button" onClick={removeSelected}>
            <Trash2 size={16} /> {t('Delete selected')} ({selected.length})
          </button>
        ) : null}
      </div>
      {notices.length > 0 ? (
        <label className="notice-select-all">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() => setSelected(allSelected ? [] : notices.map((quote) => quote.id))}
          />
          {t('Select all')}
        </label>
      ) : (
        <p className="notices-empty">{t('No notices yet.')}</p>
      )}
      <div className="notice-list">
        {notices.map((quote) => {
          const status = quote.internalApproval?.status
          const pending = status === 'pending'
          const changesRequested = status === 'changes_requested'
          const unread = pending || !(seen.has(quote.id) || seen.has(`${quote.id}:${status}:${quote.internalApproval?.decidedAt ?? ''}`))
          return (
            <div key={quote.id} className={unread ? 'notice-row unread' : 'notice-row'}>
              <input
                type="checkbox"
                checked={selected.includes(quote.id)}
                onChange={() => toggle(quote.id)}
                aria-label={t('Select notice')}
              />
              <span className={pending ? 'notice-icon pending' : changesRequested ? 'notice-icon changes' : 'notice-icon approved'}>
                {pending ? <Clock3 size={18} /> : changesRequested ? <CircleAlert size={18} /> : <CheckCircle2 size={18} />}
              </span>
              <button type="button" className="notice-main" onClick={() => onOpen(quote.id)}>
                <strong>{quote.number} · {quote.projectTitle}</strong>
                <small>{quote.clientName} · {pending ? t('Pending approvals') : changesRequested ? t('Changes requested') : t('Approved')}</small>
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
