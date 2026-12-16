import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import {
  createTranslator,
  LanguageSwitcher,
  normalizeLocale,
  regionForLocale,
  type SupportedLocale,
} from '../lib/i18n'
import type { CompanySettings } from '../types'
import { Field, Logo } from './shared'

const currencyByCountry: Record<string, string> = {
  US: 'USD',
  BR: 'BRL',
  CA: 'CAD',
  PT: 'EUR',
  ES: 'EUR',
  FR: 'EUR',
}

export function Onboarding({
  settings,
  onComplete,
}: {
  settings: CompanySettings
  onComplete: (settings: CompanySettings) => void
}) {
  const [draft, setDraft] = useState<CompanySettings>(settings)
  const locale = normalizeLocale(draft.locale)
  const t = createTranslator(locale)

  const patch = (changes: Partial<CompanySettings>) =>
    setDraft((current) => ({ ...current, ...changes }))

  const changeCountry = (country: string) =>
    patch({ country, currency: currencyByCountry[country] ?? draft.currency })

  const changeLanguage = (nextLocale: SupportedLocale) =>
    patch({
      locale: nextLocale,
      onboardingLocaleChosen: true,
      ...regionForLocale(nextLocale),
    })

  return (
    <main className="onboarding-page">
      <section className="onboarding-card">
        <div className="onboarding-topbar">
          <Logo />
          <LanguageSwitcher locale={locale} onChange={changeLanguage} compact />
        </div>
        <p className="tagline onboarding-tagline">{t('Price it. Send it. Close it.')}</p>
        <h1>{t('Set up your workspace')}</h1>
        <p className="onboarding-intro">
          {t(
            'Choose your language, country and currency before creating quotes. You can change them later in Settings.',
          )}
        </p>

        <div className="form-grid two">
          <Field label={t('Country')}>
            <select value={draft.country} onChange={(event) => changeCountry(event.target.value)}>
              <option value="US">{t('United States')}</option>
              <option value="BR">{t('Brazil')}</option>
              <option value="CA">{t('Canada')}</option>
              <option value="PT">{t('Portugal')}</option>
              <option value="ES">{t('Spain')}</option>
              <option value="FR">{t('France')}</option>
            </select>
          </Field>
          <Field label={t('Workspace currency')} hint={t('This currency will be used in new quotes and client proposals.')}>
            <select value={draft.currency} onChange={(event) => patch({ currency: event.target.value })}>
              <option value="USD">{t('USD — US dollar')}</option>
              <option value="BRL">{t('BRL — Brazilian real')}</option>
              <option value="EUR">{t('EUR — Euro')}</option>
              <option value="CAD">{t('CAD — Canadian dollar')}</option>
            </select>
          </Field>
          <Field label={t('Business name')}>
            <input
              value={draft.businessName}
              onChange={(event) => patch({ businessName: event.target.value })}
            />
          </Field>
          <Field label={t('Your trade')} hint={t('We use this to start your first quote with the right items. Skip the interrogation.')}>
            <select value={draft.trade} onChange={(event) => patch({ trade: event.target.value })}>
              <option value="Remodeling">{t('Remodeling')}</option>
              <option value="Electrical">{t('Electrical')}</option>
              <option value="Plumbing">{t('Plumbing')}</option>
              <option value="HVAC">{t('HVAC')}</option>
              <option value="Roofing">{t('Roofing')}</option>
              <option value="Painting">{t('Painting')}</option>
              <option value="Landscaping">{t('Landscaping')}</option>
              <option value="General contractor">{t('General contractor')}</option>
            </select>
          </Field>
          <Field label={t('Owner / contact name')}>
            <input
              value={draft.ownerName}
              onChange={(event) => patch({ ownerName: event.target.value })}
            />
          </Field>
        </div>

        <button
          className="primary-button large onboarding-continue"
          onClick={() => onComplete({ ...draft, onboardingCompleted: true })}
        >
          {t('Create my first quote')} <ArrowRight size={19} />
        </button>
      </section>
    </main>
  )
}
