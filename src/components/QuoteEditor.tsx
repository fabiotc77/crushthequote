import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calculator,
  Check,
  Eye,
  Hammer,
  Home,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react'
import { calculateQuoteTotals, formatCurrency, parseLocalizedNumber } from '../lib/pricing'
import { useI18n } from '../lib/i18n'
import type {
  CompanySettings,
  PriceTemplate,
  LineItem,
  LineItemCategory,
  Quote,
} from '../types'
import {
  contingencyOptions,
  depositOptions,
  Field,
  marginOptions,
  markupOptions,
  NumberSelect,
  quantityOptions,
  taxOptions,
  uid,
  unitOptions,
  type MoneyFormatter,
} from './shared'
import { SendProposalButtons } from './SendProposalButtons'
import { PhoneInput } from './PhoneInput'
import { defaultPhoneCountry, type PhoneCountryCode } from '../lib/phone'
import { ProposalPhotoManager } from './ProposalPhotos'
import { paymentPlanForQuote, paymentPreset } from '../lib/paymentOptions'
import { templateToLineItem } from '../lib/priceBookCsv'
import { planAtLeast } from '../lib/plan'
import { usePlanGate, usePlanLock } from './PlanLock'
import { canSendQuote, canSeeCosts, needsInternalApproval, type Access } from '../lib/permissions'

const steps = ['Client & project', 'Costs', 'Price & terms', 'Review']

const numberValue = parseLocalizedNumber

export function QuoteEditor({
  initialQuote,
  settings,
  templates = [],
  onTemplatesChange,
  photoLibrary = [],
  onPhotoLibraryChange,
  money: workspaceMoney,
  access,
  onCancel,
  onSave,
}: {
  initialQuote: Quote
  settings: CompanySettings
  templates?: PriceTemplate[]
  onTemplatesChange?: (templates: PriceTemplate[]) => void
  photoLibrary?: import('../types').ProposalPhoto[]
  onPhotoLibraryChange?: (photos: import('../types').ProposalPhoto[]) => void
  money: MoneyFormatter
  access: Access
  onCancel: () => void
  onSave: (quote: Quote, destination: 'detail' | 'proposal') => void
}) {
  const { locale, t } = useI18n()
  const [draft, setDraft] = useState<Quote>(() =>
    settings.includeTaxes === false ? { ...initialQuote, taxPercent: 0 } : initialQuote,
  )
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [templateId, setTemplateId] = useState('')
  const [showNewTemplate, setShowNewTemplate] = useState(false)
  const [showProfitInfo, setShowProfitInfo] = useState(false)
  const [discountPercent, setDiscountPercent] = useState(0)
  const [newTemplate, setNewTemplate] = useState({ name: '', category: 'materials' as LineItemCategory, unit: 'lot', unitCost: '', publicDescription: '', internalNotes: '' })
  const totals = useMemo(() => calculateQuoteTotals(draft), [draft])
  const proFeatures = planAtLeast(settings, 'pro')
  const seeCosts = canSeeCosts(access)
  const mustAskApproval = needsInternalApproval(access)
  const maySend = canSendQuote(access, draft)
  const planLock = usePlanLock()
  const priceBookGate = usePlanGate(!proFeatures, t('Price book & templates'))
  const sectionsGate = usePlanGate(!proFeatures, t('Proposal sections'))
  const clientViewGate = usePlanGate(!proFeatures, t('What the client sees'))
  const scheduleGate = usePlanGate(!proFeatures, t('Payment schedule by stage'))
  const money = (value: number) =>
    formatCurrency(value, draft.currency ?? settings.currency, locale)
  void workspaceMoney

  const patch = (changes: Partial<Quote>) => setDraft((current) => ({ ...current, ...changes }))
  const patchItem = (id: string, changes: Partial<LineItem>) =>
    setDraft((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    }))

  const validateStep = (targetStep: number) => {
    if (targetStep > 0 && (!draft.clientName.trim() || !draft.projectTitle.trim())) {
      setError(t('Add the client name and project title before moving on.'))
      setStep(0)
      return false
    }
    if (targetStep > 1) {
      const hasPricedItem = draft.items.some(
        (item) => !item.optional && item.description.trim() && item.quantity > 0 && item.unitCost > 0,
      )
      if (!hasPricedItem) {
        setError(t('Add at least one required cost item with a description, quantity and unit cost.'))
        setStep(1)
        return false
      }
    }
    setError('')
    return true
  }

  const goToStep = (targetStep: number) => {
    if (targetStep <= step || validateStep(targetStep)) setStep(targetStep)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const save = (status: Quote['status'], destination: 'detail' | 'proposal') => {
    if (!validateStep(3)) return
    if (status === 'sent' && !canSendQuote(access, draft)) {
      setError(t('Waiting for approval from a manager or the owner. Sending unlocks after approval.'))
      return
    }
    const now = new Date().toISOString()
    onSave(
      {
        ...draft,
        status,
        sentAt: status === 'sent' ? draft.sentAt ?? now : draft.sentAt,
        followUpAt:
          status === 'sent'
            ? draft.followUpAt ?? new Date(Date.now() + 2 * 86400000).toISOString()
            : draft.followUpAt,
      },
      destination,
    )
  }

  const addItem = (category: LineItemCategory, optional = false) =>
    setDraft((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          id: uid('item'),
          category,
          description: '',
          quantity: 1,
          unit: category === 'labor' ? 'hr' : 'lot',
          unitCost: 0,
          optional,
        },
      ],
    }))

  return (
    <div className="page editor-page">
      <button className="back-button" onClick={onCancel}><ArrowLeft size={17} /> {t('Back')}</button>
      <div className="page-heading compact-heading">
        <div>
          <p className="eyebrow"><Hammer size={15} /> {draft.number}</p>
          <h1>{draft.clientName ? t('Quote for {name}', { name: draft.clientName }) : t('New quote')}</h1>
          {seeCosts ? <p>{t('Four short steps. Your profit stays visible the whole way.')}</p> : <p>{t('Client prices only. Costs, margin and profit are hidden by your team permissions.')}</p>}
        </div>
        <button className="secondary-button" onClick={() => save('draft', 'detail')}>
          <Save size={17} /> {t('Save draft')}
        </button>
      </div>

      <ol className="stepper" aria-label={t('Quote creation steps')}>
        {steps.map((label, index) => (
          <li key={label}>
            <button className={step === index ? 'active' : step > index ? 'done' : ''} onClick={() => goToStep(index)}>
              <span>{step > index ? <Check size={15} /> : index + 1}</span>
              {t(label)}
            </button>
          </li>
        ))}
      </ol>

      {error ? <div className="alert" role="alert">{error}</div> : null}

      <div className="editor-layout">
        <section className="panel editor-panel">
          {step === 0 && (
            <>
              <div className="section-title">
                <UserRound size={21} />
                <div><h2>{t('Who is this for?')}</h2><p>{t('Start with the client and the job they want done.')}</p></div>
              </div>
              <div className="form-grid two">
                <Field label={t('Client name *')}>
                  <input value={draft.clientName} onChange={(e) => patch({ clientName: e.target.value })} placeholder="Sarah Mitchell" autoFocus />
                </Field>
                <Field label={t('Phone')}>
                  <PhoneInput value={draft.clientPhone} onChange={(clientPhone) => patch({ clientPhone })} defaultCountry={defaultPhoneCountry(undefined, settings.country) as PhoneCountryCode} ariaLabel={t('Phone')} />
                </Field>
                <Field label={t('Email')}>
                  <input type="email" value={draft.clientEmail} onChange={(e) => patch({ clientEmail: e.target.value })} placeholder="client@example.com" />
                </Field>
                <Field label={t('Property type')}>
                  <select value={draft.propertyType} onChange={(e) => patch({ propertyType: e.target.value as Quote['propertyType'] })}>
                    <option value="residential">{t('Residential')}</option>
                    <option value="commercial">{t('Commercial')}</option>
                    <option value="industrial">{t('Industrial')}</option>
                  </select>
                </Field>
                <Field label={t('Job address')} className="span-two">
                  <input value={draft.address} onChange={(e) => patch({ address: e.target.value })} placeholder={t('Street, city, state')} />
                </Field>
                <Field label={t('Project title *')} className="span-two">
                  <input value={draft.projectTitle} onChange={(e) => patch({ projectTitle: e.target.value })} placeholder={t('Kitchen remodel — cabinets, counters & lighting')} />
                </Field>
                <Field label={t('Scope of work')} className="span-two" hint={t('Plain English wins. Say what happens, start to finish.')}>
                  <textarea rows={5} value={draft.scope} onChange={(e) => patch({ scope: e.target.value })} placeholder={t('Remove existing cabinets...')} />
                </Field>
                <Field label={t('Included')} hint={t('One item per line')}>
                  <textarea rows={5} value={draft.inclusions} onChange={(e) => patch({ inclusions: e.target.value })} placeholder={t('Demo and disposal\nMaterials\nFinal cleaning')} />
                </Field>
                <Field label={t('Not included')} hint={t('Prevent scope creep before it starts')}>
                  <textarea rows={5} value={draft.exclusions} onChange={(e) => patch({ exclusions: e.target.value })} placeholder={t('Appliances\nPermits\nHidden repairs')} />
                </Field>
                {proFeatures ? <ProposalPhotoManager photos={draft.photos ?? []} onChange={(photos) => patch({ photos })} items={draft.items} library={photoLibrary} onLibraryChange={onPhotoLibraryChange} /> : <button type="button" className="secondary-button" onClick={() => planLock({ feature: t('Proposal photos'), plan: 'Pro' })}>{t('Proposal photos')} · Pro</button>}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="section-title">
                <Calculator size={21} />
                <div><h2>{t('What will it cost you?')}</h2><p>{t('Enter your real costs. The client never sees this screen.')}</p></div>
              </div>
              {seeCosts ? (
              <div className="cost-help">
                <strong>{t('Example: 10 hours × {amount} per hour = {total} in cost.', { amount: money(50), total: money(500) })}</strong>
                <span>{t('Enter quantity, unit and what one unit costs you. We calculate the item total.')}</span>
              </div>
              ) : (
                <p className="approval-notice">{t('Costs and margin are hidden by your team permissions. Enter the values and a manager will review them.')}</p>
              )}
              {seeCosts && (templates.length || !proFeatures) ? (
                <div className="template-picker" {...priceBookGate}>
                  <Field label={t('Price book & templates')} hint={t('Saved costs you use again and again. Pick one and it becomes a cost item below — no retyping prices every quote.')}>
                    <select value={templateId} onChange={(event) => {
                      const template = templates.find((item) => item.id === event.target.value)
                      if (!template) { setTemplateId(''); return }
                      patch({ items: [...draft.items, templateToLineItem(template, () => uid('item'))] })
                      setTemplateId('')
                    }}>
                      <option value="">{t('Choose a template')}</option>
                      {templates.map((template) => (
                        <option key={template.id} value={template.id}>
                          {template.name} — {money(template.unitCost)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <button className="secondary-button" onClick={() => setShowNewTemplate((value) => !value)}>
                    <Plus size={17} /> {t('Create new template')}
                  </button>
                </div>
              ) : null}
              {seeCosts && showNewTemplate && proFeatures ? (
                <div className="new-template-form">
                  <strong>{t('Create your own saved cost')}</strong>
                  <p>{t('Save it once and reuse it in future quotes. It also enters this quote now.')}</p>
                  <div className="form-grid two">
                    <Field label={t('Template name')}><input value={newTemplate.name} onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })} placeholder={t('Example: Cedar fence per linear foot')} /></Field>
                    <Field label={t('Cost type')}><select value={newTemplate.category} onChange={(e) => setNewTemplate({ ...newTemplate, category: e.target.value as LineItemCategory })}><option value="materials">{t('Materials')}</option><option value="labor">{t('Labor')}</option><option value="other">{t('Other')}</option></select></Field>
                    <Field label={t('Unit')}><select value={newTemplate.unit} onChange={(e) => setNewTemplate({ ...newTemplate, unit: e.target.value })}>{unitOptions.map((unit) => <option key={unit.value} value={unit.value}>{t(unit.label)}</option>)}</select></Field>
                    <Field label={t('Cost per unit')}><input inputMode="decimal" value={newTemplate.unitCost} onChange={(e) => setNewTemplate({ ...newTemplate, unitCost: e.target.value })} placeholder="0.00" /></Field>
                    <Field label={t('Description for client')} hint={t('Optional. This is what appears on the proposal.')}><input value={newTemplate.publicDescription} onChange={(e) => setNewTemplate({ ...newTemplate, publicDescription: e.target.value })} placeholder={t('Example: Cedar fence, installed')} /></Field>
                    <Field label={t('Internal notes')} hint={t('Only you see this. Never sent to the client.')}><input value={newTemplate.internalNotes} onChange={(e) => setNewTemplate({ ...newTemplate, internalNotes: e.target.value })} placeholder={t('Example: Supplier and real cost reminder')} /></Field>
                  </div>
                  <button className="primary-button" disabled={!newTemplate.name.trim() || numberValue(newTemplate.unitCost) <= 0} onClick={() => {
                    const template: PriceTemplate = { id: uid('tpl'), name: newTemplate.name.trim(), category: newTemplate.category, unit: newTemplate.unit, unitCost: numberValue(newTemplate.unitCost), publicDescription: newTemplate.publicDescription.trim() || undefined, internalNotes: newTemplate.internalNotes.trim() || undefined, updatedAt: new Date().toISOString() }
                    onTemplatesChange?.([template, ...templates])
                    patch({ items: [...draft.items, templateToLineItem(template, () => uid('item'))] })
                    setNewTemplate({ name: '', category: 'materials', unit: 'lot', unitCost: '', publicDescription: '', internalNotes: '' }); setShowNewTemplate(false)
                  }}>{t('Save template and add to quote')}</button>
                </div>
              ) : null}
              <div className="cost-table" aria-label={t('Quote cost items')}>
                {draft.items.map((item, index) => (
                  <article className={`cost-card ${item.optional ? 'optional-row' : ''}`} key={item.id}>
                    <div className="cost-card-header">
                      <strong>{t('Cost item {number}', { number: index + 1 })}</strong>
                      <button
                        className="icon-button danger"
                        aria-label={t('Remove item')}
                        onClick={() => setDraft((current) => ({ ...current, items: current.items.filter((entry) => entry.id !== item.id) }))}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                    <div className="cost-card-grid">
                      <Field label={t('Cost type')}>
                        <select
                          value={item.category}
                          onChange={(e) => patchItem(item.id, { category: e.target.value as LineItemCategory })}
                        >
                          <option value="materials">{t('Materials')}</option>
                          <option value="labor">{t('Labor')}</option>
                          <option value="other">{t('Other')}</option>
                        </select>
                      </Field>
                      <Field label={t('What is this cost?')} className="cost-description-field">
                        <input
                          value={item.description}
                          onChange={(e) => patchItem(item.id, { description: e.target.value })}
                          placeholder={t(
                            item.category === 'labor'
                              ? 'Example: installation labor'
                              : item.category === 'other'
                                ? 'Example: permit and disposal'
                                : 'Example: cabinets and hardware',
                          )}
                        />
                      </Field>
                      <div {...sectionsGate}>
                      <Field label={t('Proposal section')} hint={t('Optional. Example: Kitchen, Bathroom, Exterior')}>
                        <input value={item.section ?? ''} readOnly={!proFeatures} onChange={(e) => { if (proFeatures) patchItem(item.id, { section: e.target.value }) }} placeholder={t('Example: Kitchen')} />
                      </Field>
                      </div>
                      {seeCosts ? (
                      <Field label={t('Internal note')} hint={t('Only you see this. The client never sees it.')}>
                        <input value={item.internalNotes ?? ''} onChange={(e) => patchItem(item.id, { internalNotes: e.target.value })} placeholder={t('Example: Real supplier cost reminder')} />
                      </Field>
                      ) : null}
                      <Field label={t('How many?')}>
                        <NumberSelect
                          ariaLabel={t('Quantity')}
                          value={item.quantity}
                          options={quantityOptions}
                          onChange={(quantity) => patchItem(item.id, { quantity })}
                        />
                      </Field>
                      <Field label={t('Unit of measure')}>
                        <select
                          value={unitOptions.some((option) => option.value === item.unit) ? item.unit : 'lot'}
                          onChange={(e) => patchItem(item.id, { unit: e.target.value })}
                        >
                          {unitOptions.map((option) => (
                            <option key={option.value} value={option.value}>{t(option.label)}</option>
                          ))}
                        </select>
                      </Field>
                      <Field label={`${t('Cost per unit')} (${draft.currency ?? settings.currency})`}>
                        <input
                          type={seeCosts ? 'number' : 'password'}
                          autoComplete="off"
                          inputMode="decimal"
                          min="0"
                          step="0.01"
                          value={item.unitCost || ''}
                          placeholder="0.00"
                          onChange={(e) => patchItem(item.id, { unitCost: numberValue(e.target.value) })}
                        />
                      </Field>
                      {seeCosts ? (
                      <div className="cost-item-total">
                        <span>{t('Item total')}</span>
                        <strong>{money(item.quantity * item.unitCost)}</strong>
                        <small>{t('{quantity} × {unitCost} = {total}', {
                          quantity: item.quantity,
                          unitCost: money(item.unitCost),
                          total: money(item.quantity * item.unitCost),
                        })}</small>
                      </div>
                      ) : null}
                    </div>
                    <label className="optional-toggle">
                      <input
                        type="checkbox"
                        disabled={!proFeatures}
                        checked={item.optional}
                        onChange={(e) => patchItem(item.id, { optional: e.target.checked })}
                      />
                      {proFeatures ? t('Optional add-on the client can choose') : t('Optional add-ons are included in Pro and Business.')}
                    </label>
                  </article>
                ))}
              </div>
              <div className="add-item-row">
                <button className="secondary-button" onClick={() => addItem('materials')}><Plus size={16} /> {t('Materials')}</button>
                <button className="secondary-button" onClick={() => addItem('labor')}><Plus size={16} /> {t('Labor')}</button>
                <button className="secondary-button" onClick={() => addItem('other')}><Plus size={16} /> {t('Other cost')}</button>
                <button className="secondary-button" onClick={() => proFeatures ? addItem('materials', true) : planLock({ feature: t('Optional add-ons'), plan: 'Pro' })}><Plus size={16} /> {t('Optional add-on')}</button>
              </div>
              {proFeatures ? <div className="upgrade-shortcuts">
                <strong>{t('Standard upgrades')}</strong>
                {seeCosts ? <span>{t('One tap adds an optional upgrade. Edit its cost above.')}</span> : null}
                <div>
                  {[t('Extended warranty'), t('Premium materials'), t('Priority scheduling'), t('Final cleaning')].map((name) => (
                    <button key={name} className="filter-chip" onClick={() => patch({ items: [...draft.items, { id: uid('item'), category: 'other', description: name, quantity: 1, unit: 'lot', unitCost: 0, optional: true }] })}>
                      + {name}
                    </button>
                  ))}
                </div>
              </div> : null}
              {seeCosts ? (
              <div className="cost-breakdown">
                <span>{t('Materials')} <strong>{money(totals.materialsCost)}</strong></span>
                <span>{t('Labor')} <strong>{money(totals.laborCost)}</strong></span>
                <span>{t('Other')} <strong>{money(totals.otherCost)}</strong></span>
                <span>{t('Direct cost')} <strong>{money(totals.directCost)}</strong></span>
              </div>
              ) : null}
            </>
          )}

          {step === 2 && (
            <>
              <div className="section-title">
                <ShieldCheck size={21} />
                <div><h2>{t('Price it like you mean it')}</h2><p>{t('Margin and markup are not the same. We keep them separate.')}</p></div>
              </div>
              {seeCosts ? (
              <div className="pricing-mode" role="group" aria-label={t('Pricing method')}>
                <button className={draft.pricingMode === 'margin' ? 'active' : ''} onClick={() => patch({ pricingMode: 'margin' })}>
                  <strong>{t('Gross margin')}</strong><span>{t('Profit as % of final price')}</span>
                </button>
                <button className={draft.pricingMode === 'markup' ? 'active' : ''} onClick={() => patch({ pricingMode: 'markup' })}>
                  <strong>{t('Markup')}</strong><span>{t('Percentage added to cost')}</span>
                </button>
              </div>
              ) : null}
              <div className="form-grid three">
                {!seeCosts ? null : draft.pricingMode === 'margin' ? (
                  <Field label={t('Target gross margin %')} hint={t('38% margin needs about 61% markup')} info={t('Margin is profit divided by final price. 38% margin means 38 cents of each price dollar is gross profit before overhead.')}>
                    <NumberSelect value={draft.marginPercent} options={marginOptions} suffix="%" onChange={(marginPercent) => patch({ marginPercent })} />
                  </Field>
                ) : (
                  <Field label={t('Markup %')} hint={t('Added on top of total cost')} info={t('Markup is added on top of cost. 61% markup on cost is about 38% margin on final price.')}>
                    <NumberSelect value={draft.markupPercent} options={markupOptions} suffix="%" onChange={(markupPercent) => patch({ markupPercent })} />
                  </Field>
                )}
                {seeCosts ? (
                <Field label={t('Contingency %')} hint={t('Extra buffer for surprises')} info={t('A safety buffer for price changes, waste and small surprises. It protects profit before margin is calculated.')}>
                  <NumberSelect value={draft.contingencyPercent} options={contingencyOptions} suffix="%" onChange={(contingencyPercent) => patch({ contingencyPercent })} />
                </Field>
                ) : null}
                {settings.includeTaxes !== false ? (
                  <Field label={t('Tax %')} hint={t('Added to the client price')}>
                    <NumberSelect value={draft.taxPercent} options={taxOptions} suffix="%" onChange={(taxPercent) => patch({ taxPercent })} />
                  </Field>
                ) : null}
                <Field label={t('Deposit %')} hint={t('Paid upfront to reserve the job')}>
                  <NumberSelect value={draft.depositPercent} options={depositOptions} suffix="%" onChange={(depositPercent) => patch({ depositPercent })} />
                </Field>
                <Field label={t('Valid until')} hint={t('After this date, prices may change')}>
                  <input
                    type="date"
                    value={draft.validUntil.slice(0, 10)}
                    onChange={(e) => patch({ validUntil: new Date(`${e.target.value}T12:00:00`).toISOString() })}
                  />
                </Field>
                <Field label={t('Currency')} hint={t('Used in this quote and proposal')}>
                  <select
                    value={draft.currency ?? settings.currency}
                    onChange={(e) => patch({ currency: e.target.value })}
                  >
                    <option value="USD">{t('USD — US dollar')}</option>
                    <option value="BRL">{t('BRL — Brazilian real')}</option>
                    <option value="EUR">{t('EUR — Euro')}</option>
                    <option value="CAD">{t('CAD — Canadian dollar')}</option>
                  </select>
                </Field>
                <div className="payment-plan span-three">
                  <div className="section-title">
                                  <div className="client-view-settings" {...clientViewGate}>
                <strong>{t('What the client sees')}</strong>
                <label><input type="checkbox" checked={draft.clientView?.showItemPrices !== false} onChange={(e) => patch({ clientView: { ...draft.clientView, showItemPrices: e.target.checked } })} /> {t('Show price per item')}</label>
                <label><input type="checkbox" checked={draft.clientView?.showQuantities !== false} onChange={(e) => patch({ clientView: { ...draft.clientView, showQuantities: e.target.checked } })} /> {t('Show quantities')}</label>
                <label><input type="checkbox" checked={draft.clientView?.groupBySection !== false} onChange={(e) => patch({ clientView: { ...draft.clientView, groupBySection: e.target.checked } })} /> {t('Group items by section')}</label>
              </div>
<div>
                      <h3>{t('Payment options')}</h3>
                      <p>{t('Simple comparison for the client. The second option is optional.')}</p>
                    </div>
                  </div>
                  <div className="form-grid two">
                    <Field label={`${t(paymentPreset(settings.country).cashLabel)} (${draft.currency ?? settings.currency})`} hint={t('Type the exact cash price')}>
                      <input
                        inputMode="decimal"
                        value={draft.paymentPlan?.cashPrice ?? ''}
                        placeholder={String(Math.round(totals.grandTotalWithSelectedOptions))}
                        onChange={(event) => {
                          const cashPrice = numberValue(event.target.value)
                          patch({ paymentPlan: { cashDiscountPercent: 0, installments: 1, interestFree: true, method: paymentPreset(settings.country).method, cashPrice: cashPrice || undefined, secondOptionText: draft.paymentPlan?.secondOptionText } })
                        }}
                      />
                    </Field>
                    <Field label={t('Second payment option (optional)')} hint={t('Write it your way. Leave blank to hide it.')}>
                      <input
                        value={draft.paymentPlan?.secondOptionText ?? ''}
                        placeholder={t(paymentPreset(settings.country).secondExample)}
                        onChange={(event) =>
                          patch({ paymentPlan: { cashDiscountPercent: 0, installments: 1, interestFree: true, method: paymentPreset(settings.country).method, cashPrice: draft.paymentPlan?.cashPrice, secondOptionText: event.target.value } })
                        }
                      />
                    </Field>
                  </div>
                  {(() => {
                    const plan = paymentPlanForQuote(draft, totals.grandTotalWithSelectedOptions, settings.country)
                    return (
                      <div className="payment-preview">
                        <strong>{t('Paid in full')}: {money(plan.cashPrice)}</strong>
                        {plan.secondOptionText ? <span>{t('or')} {plan.secondOptionText}</span> : null}
                      </div>
                    )
                  })()}
                </div>
                <div className="payment-schedule span-three" {...scheduleGate}>
                  <strong>{t('Payment schedule by stage')}</strong>
                  <p>{t('Optional. Example: deposit, materials delivered, completion. Percentages should add up to 100%.')}</p>
                  {(draft.paymentSchedule ?? []).map((stage, index) => (
                    <div className="schedule-row" key={index}>
                      <input value={stage.label} placeholder={t('Stage name')} onChange={(e) => patch({ paymentSchedule: (draft.paymentSchedule ?? []).map((item, i) => i === index ? { ...item, label: e.target.value } : item) })} />
                      <NumberSelect value={stage.percent} options={[0,10,20,25,30,40,50,60,70,80,90,100]} suffix="%" onChange={(percent) => patch({ paymentSchedule: (draft.paymentSchedule ?? []).map((item, i) => i === index ? { ...item, percent } : item) })} />
                      <button className="icon-button danger" aria-label={t('Remove stage')} onClick={() => patch({ paymentSchedule: (draft.paymentSchedule ?? []).filter((_, i) => i !== index) })}><Trash2 size={16} /></button>
                    </div>
                  ))}
                  <button className="secondary-button" onClick={() => patch({ paymentSchedule: [...(draft.paymentSchedule ?? []), { label: '', percent: 0 }] })}><Plus size={16} /> {t('Add stage')}</button>
                  {(draft.paymentSchedule?.length ?? 0) > 0 ? <small>{t('Total: {percent}%', { percent: (draft.paymentSchedule ?? []).reduce((sum, stage) => sum + stage.percent, 0) })}</small> : null}
                </div>
                <Field label={t('Payment terms')} className="span-three" hint={t('When and how the client pays')}>
                  <textarea rows={3} value={draft.paymentTerms} onChange={(e) => patch({ paymentTerms: e.target.value })} />
                </Field>
                {seeCosts ? (
                <Field label={t('Private notes')} className="span-three" hint={t('Only you see this')}>
                  <textarea rows={3} value={draft.notes} onChange={(e) => patch({ notes: e.target.value })} placeholder={t('Decision timeline, competitor, access notes...')} />
                </Field>
                ) : null}
              </div>
              {seeCosts && totals.effectiveMarginPercent < 20 && totals.totalCost > 0 ? (
                <div className="alert warning">{t('Heads up: this price leaves only {percent}% gross margin before overhead.', { percent: totals.effectiveMarginPercent })}</div>
              ) : null}
            </>
          )}

          {step === 3 && (
            <>
              <div className="section-title">
                <Eye size={21} />
                <div><h2>{t('Ready to send?')}</h2><p>{t('Check the essentials, then preview exactly what the client sees.')}</p></div>
              </div>
              <div className="review-grid">
                <article>
                  <span>{draft.propertyType === 'residential' ? <Home size={18} /> : <Building2 size={18} />} {t('Client')}</span>
                  <strong>{draft.clientName || t('No client yet')}</strong>
                  <p>{draft.address || t('No job address')}</p>
                  <small>{draft.clientEmail || draft.clientPhone || t('No contact details')}</small>
                </article>
                <article>
                  <span><Hammer size={18} /> {t('Project')}</span>
                  <strong>{draft.projectTitle || t('No project title')}</strong>
                  <p>{draft.scope || t('No scope written yet.')}</p>
                </article>
                <article>
                  <span><ShieldCheck size={18} /> {seeCosts ? t('Your economics') : t('Client total')}</span>
                  {seeCosts ? (
                    <>
                      <strong>{t('{amount} gross profit', { amount: money(totals.grossProfit) })}</strong>
                      <p>{t('{percent}% effective margin', { percent: totals.effectiveMarginPercent })}</p>
                    </>
                  ) : (
                    <strong>{money(totals.total)}</strong>
                  )}
                  <small>{t('Deposit due: {amount}', { amount: money(totals.depositDue) })}</small>
                </article>
              </div>
              <div className="review-actions">
                <button className="secondary-button" onClick={() => save('draft', 'proposal')}>
                  <Eye size={17} /> {t('Preview proposal')}
                </button>
                {mustAskApproval && !maySend ? (
                  draft.internalApproval?.status === 'pending' ? (
                    <p className="approval-notice">{t('Waiting for approval from a manager or the owner. Sending unlocks after approval.')}</p>
                  ) : (
                    <button className="primary-button" onClick={() => { if (!validateStep(3)) return; onSave({ ...draft, status: 'draft', internalApproval: { status: 'pending', requestedBy: access.userName, requestedById: access.userId ?? undefined, requestedAt: new Date().toISOString() } }, 'detail') }}>
                      <Send size={17} /> {t('Send for approval')}
                    </button>
                  )
                ) : maySend ? (
                <button className="primary-button" onClick={() => save('sent', 'detail')}>
                  <Send size={17} /> {t('Mark as sent')}
                </button>
                ) : (
                  <p className="approval-notice">{t('You do not have permission to send quotes to clients. Ask the owner or an administrator.')}</p>
                )}
              </div>
              <SendProposalButtons
                quote={draft}
                settings={settings}
                money={money}
                access={access}
                onRequestApproval={() => { if (!validateStep(3)) return; onSave({ ...draft, status: 'draft', internalApproval: { status: 'pending', requestedBy: access.userName, requestedById: access.userId ?? undefined, requestedAt: new Date().toISOString() } }, 'detail') }}
                onSent={() => save('sent', 'detail')}
              />
              <p className="fine-print">{t('Alpha note: “Mark as sent” records the send and schedules follow-up. Real email/SMS delivery comes with the backend.')}</p>
            </>
          )}

          <div className="editor-footer">
            <button className="secondary-button" disabled={step === 0} onClick={() => goToStep(step - 1)}>
              <ArrowLeft size={17} /> {t('Back')}
            </button>
            {step < 3 ? (
              <button className="primary-button" onClick={() => goToStep(step + 1)}>
                {t('Continue')} <ArrowRight size={17} />
              </button>
            ) : (
              <button className="secondary-button" onClick={() => save('draft', 'detail')}>
                <Save size={17} /> {t('Save draft')}
              </button>
            )}
          </div>
        </section>

        <aside className="summary-card">
          <p className="eyebrow">{t('Live price')}</p>
          <span className="summary-total">{money(totals.total)}</span>
          <small>{totals.taxAmount ? t('Client total including tax') : t('Client total')}</small>
          <dl>
            {seeCosts ? (
              <>
            <div><dt>{t('Direct cost')}</dt><dd>{money(totals.directCost)}</dd></div>
            <div><dt>{t('Contingency')}</dt><dd>{money(totals.contingencyAmount)}</dd></div>
            <div><dt>{t('Total cost')}</dt><dd>{money(totals.totalCost)}</dd></div>
            {settings.includeTaxes !== false ? <div><dt>{t('Price before tax')}</dt><dd>{money(totals.priceBeforeTax)}</dd></div> : null}
            <div className="profit-row"><dt>{t('Gross profit')} <span className="info-wrap"><button type="button" className="info-icon" aria-label={t('What is gross profit?')} onClick={() => setShowProfitInfo((value) => !value)}>i</button><span className={`info-popover ${showProfitInfo ? 'show' : ''}`}>{t('Price minus total cost. If your own labor is not entered as a cost, your labor pay is inside this amount.')}</span></span></dt><dd>{money(totals.grossProfit)}</dd></div>
            <div><dt>{t('Effective margin')}</dt><dd>{totals.effectiveMarginPercent}%</dd></div>
              </>
            ) : null}
            {settings.includeTaxes !== false ? <div><dt>{t('Tax')}</dt><dd>{money(totals.taxAmount)}</dd></div> : null}
            <div><dt>{t('Deposit due')}</dt><dd>{money(totals.depositDue)}</dd></div>
            <div><dt>{t('Balance')}</dt><dd>{money(totals.balanceDue)}</dd></div>
            {totals.optionalTotal > 0 ? (
              <div><dt>{t('Optional add-ons')}</dt><dd>+{money(totals.optionalTotal)}</dd></div>
            ) : null}
          </dl>
          {seeCosts ? (
          <div className="discount-simulator">
            <label>{t('If client asks for a discount')}
              <NumberSelect value={discountPercent} options={[0, 3, 5, 8, 10, 15, 20]} suffix="%" onChange={setDiscountPercent} />
            </label>
            {discountPercent > 0 ? (() => {
              const discountedPrice = totals.priceBeforeTax * (1 - discountPercent / 100)
              const profitLeft = discountedPrice - totals.totalCost
              const marginLeft = discountedPrice > 0 ? Math.round((profitLeft / discountedPrice) * 1000) / 10 : 0
              return <p>{t('New price {price}. Profit left {profit} ({margin}% margin). Trade scope, schedule or payment terms instead of giving it away.', { price: money(discountedPrice), profit: money(profitLeft), margin: marginLeft })}</p>
            })() : <p>{t('See the profit you keep before saying yes.')}</p>}
          </div>          ) : null}
          <div className="summary-note">
            <ShieldCheck size={17} />
            <span>{seeCosts ? t('Costs and profit are private. Clients only see the proposal price.') : t('Costs and margin are hidden by your team permissions.')}</span>
          </div>
        </aside>
      </div>
    </div>
  )
}
