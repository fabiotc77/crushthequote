import { useState } from 'react'
import { Copy, Download, ExternalLink, Mail, MessageCircle, MessageSquareText, X } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import { calculateQuoteTotals } from '../lib/pricing'
import { createProposalPdfFile, downloadFile } from '../lib/proposalPdf'
import { createProposalLink } from '../lib/proposalLinks'
import { sendProposalEmailFromServer } from '../lib/serverEmail'
import type { CompanySettings, Quote } from '../types'
import { copyText, type MoneyFormatter } from './shared'
import { canSendQuote, type Access } from '../lib/permissions'

type Channel = 'whatsapp' | 'email' | 'sms' | 'serverEmail'

export function SendProposalButtons({
  quote,
  settings,
  money,
  access,
  onSent,
  onRequestApproval,
}: {
  quote: Quote
  settings: CompanySettings
  money: MoneyFormatter
  access: Access
  onSent?: () => void
  onRequestApproval?: () => void
}) {
  const { locale, t } = useI18n()
  // Approval state comes from the quote (synced from the server), never
  // from a localStorage flag. Every client channel stays locked until a
  // superior approves — including the PDF download.
  const needsApproval = !canSendQuote(access, quote)
  const [busy, setBusy] = useState<Channel | 'download' | ''>('')
  const [status, setStatus] = useState('')
  const [preview, setPreview] = useState<{ url: string; name: string; channel?: Channel } | null>(null)
  // Secure public link (/p/<token>), created on first send when the app is
  // online and signed in. Null in the local alpha — messages stay as before.
  const [proposalLink, setProposalLink] = useState<string | null>(null)

  const makeFile = () =>
    createProposalPdfFile({ quote, settings, money, t, locale })

  const getLink = async (): Promise<string | null> => {
    if (proposalLink) return proposalLink
    const link = await createProposalLink({ version: 1, settings, quotes: [quote] }, quote)
    if (link) setProposalLink(link)
    return link
  }

  const message = (attached: boolean, linkOverride?: string | null) => {
    const base = t(
      attached
        ? 'Hi {name}, here is your proposal for {project}: {total}. Attached is the PDF for your review. Please let me know if you have any questions. — {owner}, {business}'
        : 'Hi {name}, here is your proposal for {project}: {total}. Attached is the PDF for your review. Please let me know if you have any questions. — {owner}, {business}',
      {
        name: quote.clientName.split(' ')[0] || quote.clientName,
        project: quote.projectTitle,
        total: money(calculateQuoteTotals(quote).grandTotalWithSelectedOptions),
        owner: settings.ownerName,
        business: settings.businessName,
      },
    )
    const link = linkOverride !== undefined ? linkOverride : proposalLink
    return link ? `${base}\n\n${link}` : base
  }

  const showPreview = (file: File, channel?: Channel) => {
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current.url)
      return { url: URL.createObjectURL(file), name: file.name, channel }
    })
  }

  const openFallback = (channel: Channel, file: File, link?: string | null) => {
    downloadFile(file)
    showPreview(file, channel)
    const body = encodeURIComponent(message(false, link))
    const phone = quote.clientPhone.replace(/[^\d+]/g, '')
    let digits = phone.replace(/\D/g, '')
    if (!phone.startsWith('+')) {
      if (settings.country === 'BR' && digits.length <= 11) digits = `55${digits}`
      if ((settings.country === 'US' || settings.country === 'CA') && digits.length === 10) digits = `1${digits}`
    }

    window.setTimeout(() => {
    if (channel === 'whatsapp') {
      window.open(
        digits ? `https://wa.me/${digits}?text=${body}` : `https://wa.me/?text=${body}`,
        '_blank',
        'noopener,noreferrer',
      )
    } else if (channel === 'email') {
      const subject = encodeURIComponent(
        t('Proposal {number} — {project}', {
          number: quote.number,
          project: quote.projectTitle,
        }),
      )
      window.open(`mailto:${quote.clientEmail}?subject=${subject}&body=${body}`, '_blank')
    } else {
      window.open(`sms:${phone}?&body=${body}`, '_blank')
    }
    }, 700)

    setStatus(
      `${t('PDF downloaded. Attach it in {channel} before sending.', {
        channel: channel === 'whatsapp' ? 'WhatsApp' : channel === 'email' ? t('Email') : 'SMS',
      })} ${t('If WhatsApp, email or SMS did not open, copy the message and attach the PDF shown here.')}`,
    )
    onSent?.()
  }

  const send = async (channel: Channel) => {
    if (needsApproval) return
    setBusy(channel)
    setStatus('')
    const link = await getLink()
    try {
      const file = makeFile()
      const shareData: ShareData = {
        title: t('Proposal {number} — {project}', {
          number: quote.number,
          project: quote.projectTitle,
        }),
        text: message(true, link),
        files: [file],
      }

      const isMobileShare = window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 900
      if (channel === 'whatsapp' && !isMobileShare) {
        openFallback(channel, file, link)
      } else if (navigator.canShare?.(shareData)) {
        await navigator.share(shareData)
        setStatus(t('Proposal PDF shared.'))
        onSent?.()
      } else {
        openFallback(channel, file, link)
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setStatus(t('Sharing was cancelled.'))
      } else {
        openFallback(channel, makeFile(), link)
      }
    } finally {
      setBusy('')
    }
  }

  const sendServerEmail = async () => {
    if (needsApproval) return
    setBusy('serverEmail')
    setStatus('')
    const link = await getLink()
    const result = await sendProposalEmailFromServer({
      quoteLocalId: quote.id,
      to: quote.clientEmail,
      replyTo: settings.email,
      subject: t('Proposal {number} — {project}', { number: quote.number, project: quote.projectTitle }),
      text: message(true, link),
      proposalLink: link,
      pdfFile: makeFile(),
    })
    setBusy('')
    if (result.ok) {
      setStatus(t('Proposal emailed with PDF attached.'))
      onSent?.()
    } else {
      setStatus(result.error === 'not-signed-in' ? t('Sign in to send email from the server.') : t('Server email is not active yet. Check the email service setup.'))
    }
  }


  const download = () => {
    if (needsApproval) return
    setBusy('download')
    const file = makeFile()
    showPreview(file)
    downloadFile(file)
    setBusy('')
  }

  const copyMessage = async () => {
    if (needsApproval) return
    const link = await getLink()
    await copyText(message(false, link))
    setStatus(t('Message copied.'))
  }

  return (
    <section className="send-proposal-panel no-print">
      <div>
        <h3>{t('Send this proposal')}</h3>
        {needsApproval ? <><p className="approval-notice">{t('Waiting for approval from a manager or the owner. Sending unlocks after approval. Use “Send for approval” on the quote page.')}</p>{onRequestApproval && quote.internalApproval?.status !== 'pending' ? <button type="button" className="primary-button" onClick={onRequestApproval}>{t('Send for approval')}</button> : null}</> : null}
        <p>
          {t('Email is sent by our server with the PDF attached and a secure proposal link. WhatsApp and SMS open your app with the message ready.')}
        </p>
      </div>
      <div className={`send-proposal-actions country-${settings.country}`}>
        <button className="primary-button channel-server-email" disabled={Boolean(busy) || !quote.clientEmail || needsApproval} onClick={() => void sendServerEmail()}>
          <Mail size={18} /> {busy === 'serverEmail' ? t('Sending...') : t('Send by email')}
        </button>
        <button
          className="success-button channel-whatsapp"
          disabled={Boolean(busy) || needsApproval}
          onClick={() => void send('whatsapp')}
        >
          <MessageCircle size={18} /> {busy === 'whatsapp' ? t('Preparing PDF...') : t('WhatsApp + PDF')}
        </button>
        <button
          className="secondary-button channel-sms"
          disabled={Boolean(busy) || needsApproval}
          onClick={() => void send('sms')}
        >
          <MessageSquareText size={18} /> {busy === 'sms' ? t('Preparing PDF...') : 'SMS'}
        </button>
        <button className="text-button" disabled={Boolean(busy) || needsApproval} onClick={download}>
          <Download size={17} /> {t('Download PDF')}
        </button>
      </div>
      {status ? <p className="send-proposal-status" role="status">{status}</p> : null}
      {preview ? (
        <div className="pdf-preview-backdrop" role="dialog" aria-modal="true" aria-label={t('Proposal PDF')}>
          <div className="pdf-preview-card">
            <div className="pdf-preview-header">
              <strong>{t('Proposal PDF')}</strong>
              <button className="icon-button" onClick={() => setPreview(null)} aria-label={t('Close')}>
                <X size={20} />
              </button>
            </div>
            <div className="pdf-preview-file"><strong>{preview.name}</strong><p>{t('The PDF download started automatically. If your browser blocked it, use Download PDF below, then attach the file in WhatsApp.')}</p></div>
            <div className="pdf-preview-actions">
              <a className="primary-button" href={preview.url} target="_blank" rel="noreferrer">
                <ExternalLink size={17} /> {t('Open PDF')}
              </a>
              <a className="secondary-button" href={preview.url} download={preview.name}>
                <Download size={17} /> {t('Download PDF')}
              </a>
              {preview.channel === 'whatsapp' ? (
                <a className="secondary-button" target="_blank" rel="noreferrer" href={`https://wa.me/${(() => { let digits = quote.clientPhone.replace(/\D/g, ''); if (!quote.clientPhone.trim().startsWith('+')) { if (settings.country === 'BR' && digits.length <= 11) digits = `55${digits}`; if ((settings.country === 'US' || settings.country === 'CA') && digits.length === 10) digits = `1${digits}` } return digits })()}?text=${encodeURIComponent(message(false))}`}>
                  {t('Open WhatsApp')}
                </a>
              ) : null}
              <button className="secondary-button" onClick={() => void copyMessage()}>
                <Copy size={17} /> {t('Copy message')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
