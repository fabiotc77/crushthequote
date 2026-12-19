import { useEffect, useState } from 'react'
import { KeyRound, Send, Trash2, Webhook } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import {
  addWebhook,
  createApiKey,
  dispatchWebhook,
  listApiKeys,
  listWebhooks,
  removeWebhook,
  revokeApiKey,
  type ApiKeyRow,
  type WebhookRow,
} from '../lib/integrations'
import type { AppState } from '../types'
import { canManageSettings, canUseIntegrations, type Access } from '../lib/permissions'

export function IntegrationsSettings({ state, access }: { state: AppState; access: Access }) {
  const { t } = useI18n()
  const [keys, setKeys] = useState<ApiKeyRow[]>([])
  const [hooks, setHooks] = useState<WebhookRow[]>([])
  const [newKey, setNewKey] = useState('')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const allowed = canUseIntegrations(access, state.settings)

  const refresh = () => {
    void listApiKeys(state, access).then(setKeys).catch(() => undefined)
    void listWebhooks(state, access).then(setHooks).catch(() => undefined)
  }
  useEffect(refresh, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!allowed) {
    return (
      <section className="panel">
        <h2>{t('API & Zapier')}</h2>
        <p>{canManageSettings(access)
          ? t('Connect CrushTheQuote to your other tools. Included in the Business plan.')
          : t('API & Zapier is available to the owner or an administrator with settings permission on the Business plan.')}</p>
      </section>
    )
  }

  return (
    <section className="panel">
      <h2>{t('API & Zapier')}</h2>
      <p>{t('Use an API key to read your quotes from other tools, and a webhook (for example a Zapier Catch Hook) to receive an event when a quote is created, sent or approved.')}</p>

      <h3 style={{ marginTop: 20 }}>{t('API keys')}</h3>
      <p className="fine-print">{t('A key lets another program read your quotes. Create one, copy it into that program, and revoke it here anytime.')}</p>
      <div className="inline-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => {
            void createApiKey(state, access)
              .then((key) => { setNewKey(key); setMessage(t('Copy your API key now. It will not be shown again.')); refresh() })
              .catch((error: unknown) => setMessage(`${t('Could not create the key.')} ${(error as { message?: string })?.message ?? ''}`))
          }}
        >
          <KeyRound size={16} /> {t('Create API key')}
        </button>
      </div>
      {newKey ? <p className="fine-print"><code>{newKey}</code></p> : null}
      {keys.map((key) => (
        <p key={key.id} className="fine-print">
          <code>{key.key_prefix}…</code>{' '}
          <button type="button" className="secondary-button" onClick={() => { setKeys((current) => current.filter((row) => row.id !== key.id)); if (newKey.startsWith(key.key_prefix)) setNewKey(''); void revokeApiKey(key.id).then(() => setMessage(t('Key revoked.'))).catch(() => refresh()) }}>
            <Trash2 size={14} /> {t('Revoke')}
          </button>
        </p>
      ))}

      <h3 style={{ marginTop: 28 }}>{t('Webhooks (Zapier)')}</h3>
      <p className="fine-print">{t('Paste a Zapier Catch Hook URL and CrushTheQuote will notify it when a quote is created, sent or approved.')}</p>
      <div className="inline-actions">
        <input
          value={webhookUrl}
          onChange={(event) => setWebhookUrl(event.target.value)}
          placeholder="https://hooks.zapier.com/hooks/catch/…"
          style={{ flex: 1, minWidth: 240 }}
        />
        <button
          className="secondary-button"
          onClick={() => {
            const url = webhookUrl.trim()
            if (!url.startsWith('https://')) { setMessage(t('Paste a valid https webhook URL.')); return }
            void addWebhook(state, url, access)
              .then(() => { setWebhookUrl(''); setMessage(t('Webhook saved.')); refresh() })
              .catch((error: unknown) => setMessage(`${t('Could not save the webhook.')} ${(error as { message?: string })?.message ?? ''}`))
          }}
        >
          <Webhook size={16} /> {t('Add webhook')}
        </button>
        <button
          type="button"
          className="secondary-button"
          disabled={sending}
          onClick={() => {
            setSending(true); setMessage(t('Sending test event…'))
            void Promise.race([dispatchWebhook('test'), new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('timeout after 15s')), 15000))])
              .then(({ sent, debug }) => setMessage(sent > 0 ? `${t('Test event sent.')} (${sent})` : `${t('No webhook saved yet for this company.')} ${debug ? JSON.stringify(debug) : ''}`))
              .catch((error: unknown) => setMessage(`${t('Test failed.')} ${(error as { message?: string })?.message ?? ''}`))
              .finally(() => setSending(false))
          }}
        >
          <Send size={16} /> {sending ? t('Sending…') : t('Send test event')}
        </button>
      </div>
      {hooks.map((hook) => (
        <p key={hook.id} className="fine-print">
          <code>{hook.url}</code>{' '}
          <button type="button" className="secondary-button" onClick={() => { setHooks((current) => current.filter((row) => row.id !== hook.id)); void removeWebhook(hook.id).then(() => setMessage(t('Webhook removed.'))).catch(() => refresh()) }}>
            <Trash2 size={14} /> {t('Remove')}
          </button>
        </p>
      ))}
      {message ? <p className="fine-print" role="status">{message}</p> : null}
    </section>
  )
}
