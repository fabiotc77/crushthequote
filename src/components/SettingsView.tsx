import { useEffect, useState } from 'react'
import { Building2, Download, Globe2, ImagePlus, RotateCcw, Save, Settings, Trash2 } from 'lucide-react'
import type { AppState, CompanySettings } from '../types'
import { normalizeLocale, useI18n, type SupportedLocale } from '../lib/i18n'
import { depositOptions, Field, marginOptions, NumberSelect, taxOptions, validityOptions } from './shared'
import { IntegrationsSettings } from './IntegrationsSettings'
import { CurrencyPicker } from './CurrencyPicker'
import { AddressInput } from './AddressInput'
import { LogoCrop } from './LogoCrop'
import { PhoneInput } from './PhoneInput'
import { defaultPhoneCountry, type PhoneCountryCode } from '../lib/phone'
import { uploadImageDataUrl } from '../lib/storage'
import { isOnlineConfigured } from '../lib/supabase'
import { effectivePlan, PLAN_LABELS, trialDaysLeft, trialState } from '../lib/plan'
import type { SelectedPlan } from '../types'
import { canExportData, canManageSettings, type Access } from '../lib/permissions'

export function SettingsView({
  state,
  access,
  onSave,
  onReset,
  onLanguageChange,
  planPreview,
  onPlanPreview,
}: {
  state: AppState
  access: Access
  onSave: (settings: CompanySettings) => void
  onReset: () => void
  onLanguageChange: (locale: SupportedLocale) => void
  /** Session-only preview; never saved or synced as the real plan. */
  planPreview: SelectedPlan | null
  onPlanPreview: (preview: SelectedPlan | null) => void
}) {
  const { t } = useI18n()
  const [settings, setSettings] = useState(state.settings)
  const [cropSrc, setCropSrc] = useState<string | null>(null)
  useEffect(() => {
    setSettings((current) => ({ ...current, locale: state.settings.locale }))
  }, [state.settings.locale])
  const patch = (changes: Partial<CompanySettings>) =>
    setSettings((current) => ({ ...current, ...changes }))

  if (!canManageSettings(access)) {
    return (
      <div className="page">
        <section className="panel">
          <h2>{t('Company settings')}</h2>
          <p>{t('Ask the owner or an administrator to change company settings.')}</p>
        </section>
      </div>
    )
  }
  const exportData = () => {
    if (!canExportData(access)) return
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'crushthequote-alpha-export.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow"><Settings size={15} /> {t('Workspace')}</p>
          <h1>{t('Settings')}</h1>
          <p>{t('Your business details and pricing defaults.')}</p>
        </div>
        <button className="primary-button" onClick={() => onSave(settings)}>
          <Save size={17} /> {t('Save settings')}
        </button>
      </div>

      <section className="panel">
        <div className="section-title">
          <Globe2 size={21} />
          <div><h2>{t('Language')}</h2><p>{t('Choose the language the app appears in.')}</p></div>
        </div>
        <div className="language-options">
          {([
            { locale: 'en-US', flag: 'us', label: 'English (US)' },
            { locale: 'pt-BR', flag: 'br', label: 'Português (BR)' },
            { locale: 'es-ES', flag: 'es', label: 'Español' },
            { locale: 'fr-FR', flag: 'fr', label: 'Français' },
          ] as const).map((option) => (
            <button
              key={option.locale}
              type="button"
              className={normalizeLocale(settings.locale) === option.locale ? 'language-option active' : 'language-option'}
              onClick={() => { patch({ locale: option.locale }); onLanguageChange(option.locale) }}
            >
              <img className="language-flag" src={`https://flagcdn.com/w40/${option.flag}.png`} alt="" /> {option.label}
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="section-title">
          <Building2 size={21} />
          <div><h2>{t('Business profile')}</h2><p>{t('This appears on client proposals.')}</p></div>
        </div>
        <div className="logo-settings">
          <div className="logo-preview">
            {settings.logoDataUrl ? <img src={settings.logoDataUrl} alt={t('Company logo')} /> : <span>{settings.businessName.slice(0, 2).toUpperCase()}</span>}
          </div>
          <div>
            <strong>{t('Company logo')}</strong>
            <p>{t('Appears on the client proposal and PDF.')}</p>
            <div className="inline-actions">
              <label className="secondary-button logo-upload-button">
                <ImagePlus size={16} /> {settings.logoDataUrl ? t('Change logo') : t('Add logo')}
                <input type="file" accept="image/*" onChange={async (event) => {
                  const file = event.target.files?.[0]
                  if (!file) return
                  const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file) })
                  const resized = await new Promise<string>((resolve) => {
                    const image = new Image()
                    image.onload = () => {
                      const scale = Math.min(1, 700 / Math.max(image.width, image.height))
                      if (scale === 1 && file.size < 700000) return resolve(dataUrl)
                      const canvas = document.createElement('canvas'); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale)
                      const context = canvas.getContext('2d'); if (!context) return resolve(dataUrl)
                      context.drawImage(image, 0, 0, canvas.width, canvas.height); resolve(canvas.toDataURL('image/png'))
                    }
                    image.onerror = () => resolve(dataUrl); image.src = dataUrl
                  })
                  setCropSrc(resized); event.target.value = ''
                }} />
              </label>
              {settings.logoDataUrl ? <button className="secondary-button danger-outline" onClick={() => patch({ logoDataUrl: undefined })}><Trash2 size={16} /> {t('Remove logo')}</button> : null}
            </div>
          </div>
        </div>
        {cropSrc ? <LogoCrop src={cropSrc} onCancel={() => setCropSrc(null)} labels={{ title: t('Crop image'), hint: t('Drag to move, drag the corner to resize.'), cancel: t('Cancel'), crop: t('Crop') }} onCrop={async (dataUrl) => { patch({ logoDataUrl: (await uploadImageDataUrl(dataUrl, 'logos')) ?? dataUrl }); setCropSrc(null) }} /> : null}
        <div className="form-grid two">
          <Field label={t('Business name')}>
            <input value={settings.businessName} onChange={(e) => patch({ businessName: e.target.value })} />
          </Field>
          <Field label={t('Owner / contact name')}>
            <input value={settings.ownerName} onChange={(e) => patch({ ownerName: e.target.value })} />
          </Field>
          <Field label={t('Email')}>
            <input type="email" value={settings.email} onChange={(e) => patch({ email: e.target.value })} />
          </Field>
          <Field label={t('Phone')}>
            <PhoneInput value={settings.phone} onChange={(phone) => patch({ phone })} defaultCountry={defaultPhoneCountry(settings.locale, settings.country) as PhoneCountryCode} ariaLabel={t('Phone')} />
          </Field>
          <Field label={t('City / state')}>
            <input value={settings.cityState} onChange={(e) => patch({ cityState: e.target.value })} />
          </Field>
          <Field label={t('Trade')}>
            <input value={settings.trade} onChange={(e) => patch({ trade: e.target.value })} />
          </Field>
          <Field label={t('License / registration')} hint={t('Shown as trust proof on proposals')}>
            <input value={settings.licenseNumber ?? ''} onChange={(e) => patch({ licenseNumber: e.target.value })} placeholder={t('Example: Licensed & insured')} />
          </Field>
          <Field label={t('Warranty')} hint={t('Shown as trust proof on proposals')}>
            <input value={settings.warrantyText ?? ''} onChange={(e) => patch({ warrantyText: e.target.value })} placeholder={t('Example: Workmanship warranty included')} />
          </Field>
          <Field label={t('Reviews')} hint={t('Shown as trust proof on proposals')}>
            <input value={settings.reviewRating ?? ''} onChange={(e) => patch({ reviewRating: e.target.value })} placeholder={t('Example: 4.9 from happy clients')} />
          </Field>
          <Field label={t('Years in business')} hint={t('Shown as trust proof on proposals')}>
            <input value={settings.yearsInBusiness ?? ''} onChange={(e) => patch({ yearsInBusiness: e.target.value })} placeholder={t('Example: 10+ years in business')} />
          </Field>
          <Field label={t('Reusable contract clause')} hint={t('Shown on every proposal. Leave blank to hide it.')} className="span-two">
            <textarea rows={3} value={settings.contractClause ?? ''} onChange={(e) => patch({ contractClause: e.target.value })} placeholder={t('Example: Changes to scope must be approved in writing before extra work begins.')} />
          </Field>
          <Field label={t('Proposal footer phrase')} hint={t('Shown at the end of the client proposal and PDF. Leave blank to hide it.')}>
            <input value={settings.proposalFooterText ?? t('Clear scope. Clear price. No pressure.')} onChange={(e) => patch({ proposalFooterText: e.target.value })} />
          </Field>
        </div>
      </section>

      <section className="panel">
        <div className="section-title">
          <Settings size={21} />
          <div><h2>{t('Pricing defaults')}</h2><p>{t('New quotes start here. You can override every quote.')}</p></div>
        </div>
        <div className="form-grid four">
          <Field label={t('Default gross margin %')}>
            <NumberSelect value={settings.defaultMarginPercent} options={marginOptions} suffix="%" onChange={(defaultMarginPercent) => patch({ defaultMarginPercent })} />
          </Field>
          <Field
            label={t('Taxes in proposals')}
            hint={t('When off, tax fields and tax lines disappear from quote creation and client proposals.')}
          >
            <select
              value={settings.includeTaxes === false ? 'no' : 'yes'}
              onChange={(e) =>
                patch({
                  includeTaxes: e.target.value === 'yes',
                  defaultTaxPercent: e.target.value === 'yes' ? settings.defaultTaxPercent : 0,
                })
              }
            >
              <option value="yes">{t('Include taxes')}</option>
              <option value="no">{t('Do not include taxes')}</option>
            </select>
          </Field>
          <Field label={t('Default tax %')}>
            <NumberSelect
              value={settings.defaultTaxPercent}
              options={taxOptions}
              suffix="%"
              disabled={settings.includeTaxes === false}
              onChange={(defaultTaxPercent) => patch({ defaultTaxPercent })}
            />
          </Field>
          <Field label={t('Default deposit %')}>
            <NumberSelect value={settings.defaultDepositPercent} options={depositOptions} suffix="%" onChange={(defaultDepositPercent) => patch({ defaultDepositPercent })} />
          </Field>
          <Field label={t('Proposal valid for (days)')}>
            <NumberSelect value={settings.proposalValidityDays} options={validityOptions} onChange={(proposalValidityDays) => patch({ proposalValidityDays })} />
          </Field>
          <Field label={t('Country')}>
            <select value={settings.country} onChange={(e) => patch({ country: e.target.value, currency: ({ US: 'USD', BR: 'BRL', CA: 'CAD', PT: 'EUR', ES: 'EUR', FR: 'EUR' } as Record<string, string>)[e.target.value] ?? settings.currency })}>
              <option value="US">{t('United States')}</option>
              <option value="BR">{t('Brazil')}</option>
              <option value="CA">{t('Canada')}</option>
              <option value="PT">{t('Portugal')}</option>
              <option value="ES">{t('Spain')}</option>
              <option value="FR">{t('France')}</option>
            </select>
          </Field>
          <Field label={t('Language')}>
            <select value={normalizeLocale(settings.locale)} onChange={(e) => { patch({ locale: e.target.value }); onLanguageChange(e.target.value as SupportedLocale) }}>
              <option value="en-US">{t('English (US)')}</option>
              <option value="pt-BR">Português (BR)</option>
              <option value="es-ES">Español</option>
              <option value="fr-FR">Français</option>
            </select>
          </Field>
          <Field label={t('Currency')}>
            <CurrencyPicker value={settings.currency} onChange={(currency) => patch({ currency })} label={t('Currency')} />
          </Field>
          <Field label={t('Website')}>
            <input value={settings.website ?? ''} onChange={(e) => patch({ website: e.target.value })} placeholder="yourcompany.com" />
          </Field>
          <Field label={t('Address')}>
            <AddressInput value={settings.address ?? ''} onChange={(address) => patch({ address })} ariaLabel={t('Address')} />
          </Field>
        </div>
        <p className="fine-print">{t('Alpha is available in English and Português (BR). Country and currency fields are already prepared for Canada and Europe.')}</p>
      </section>

      {isOnlineConfigured ? <IntegrationsSettings state={state} access={access} /> : null}
      {canExportData(access) ? (
      <section className="panel danger-zone">
        <div>
          <h2>{t('Your data')}</h2>
          <p>{t('Export everything or reset the demo workspace.')}</p>
        </div>
        <div className="inline-actions">
          <button className="secondary-button" onClick={exportData}><Download size={16} /> {t('Export JSON')}</button>
          <button
            className="secondary-button danger-outline"
            onClick={() => {
              if (window.confirm(t('Reset all alpha demo data?'))) onReset()
            }}
          >
            <RotateCcw size={16} /> {t('Reset demo')}
          </button>
        </div>
      </section>
      ) : null}

      {access.isOwner ? (
      <section className="panel">
        <h2>{t('Your plan')}</h2>
        <p>{t('Current plan')}: <strong>{PLAN_LABELS[state.settings.selectedPlan ?? 'starter']}</strong>
          {trialState(state.settings) === 'active'
            ? <> · {trialDaysLeft(state.settings)} {t('days left')}</>
            : trialState(state.settings) === 'expired'
              ? <> · {t('trial ended, Starter limits apply')}</>
              : null}
          {' '}({t('effective')}: {PLAN_LABELS[effectivePlan(state.settings)]})</p>
        <p className="fine-print">{t('Preview another plan for this session only. The preview is marked on screen, is not saved, does not sync, and does not change your real plan or charges.')}</p>
        <div className="inline-actions">
          {(['starter', 'pro', 'business'] as SelectedPlan[]).map((plan) => (
            <button key={plan} type="button" aria-pressed={planPreview === plan}
              className={planPreview === plan ? 'primary-button' : 'secondary-button'}
              onClick={() => onPlanPreview(planPreview === plan ? null : plan)}>
              {t('Preview {plan}', { plan: PLAN_LABELS[plan] })}
            </button>
          ))}
          {planPreview ? (
            <button type="button" className="secondary-button" onClick={() => onPlanPreview(null)}>
              {t('Exit preview')}
            </button>
          ) : null}
        </div>
      </section>
      ) : null}

    </div>
  )
}
