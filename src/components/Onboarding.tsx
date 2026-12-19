import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react'
import { createTranslator, LanguageSwitcher, normalizeLocale, regionForLocale, type SupportedLocale } from '../lib/i18n'
import type { CompanySettings, SelectedPlan } from '../types'
import { Field, Logo } from './shared'

const currencyByCountry: Record<string,string> = { US:'USD', BR:'BRL', CA:'CAD', PT:'EUR', ES:'EUR', FR:'EUR' }
const teamSizes = ['Just me','2–5 people','6–15 people','16+ people']
const goals = ['Close more quotes','Price with better margins','Follow up without forgetting','Save time on proposals']
type Plan = { id:SelectedPlan; name:string; monthly:number; annual:number; blurb:string; features:string[]; featured?:boolean }
const plans: Plan[] = [
  {id:'trial',name:'Free Trial',monthly:0,annual:0,blurb:'Full Business access for 15 days.',features:['Everything in Business, unlocked','Card collected upfront at checkout','Then Pro at US$14.99/month on day 16','Cancel or change plan before day 16']},
  {id:'starter',name:'Starter',monthly:9.99,annual:99,blurb:'For solo contractors getting organized.',features:['1 user','Up to 10 quotes per month','Quotes and proposals','Client approval link','Team chat included (1 user on Starter)']},
  {id:'pro',name:'Pro',monthly:14.99,annual:149,blurb:'For contractors who want to close more.',features:['Everything in Starter','2 users','Unlimited quotes','Templates and price book','Rescue and closing coach','Photos, options and packages'],featured:true},
  {id:'business',name:'Business',monthly:29.99,annual:299,blurb:'For growing teams and tighter control.',features:['Everything in Pro','Up to 5 users with permissions','Team-ready workflows','Reports and margin control']},
]

export function Onboarding({settings,onComplete}:{settings:CompanySettings;onComplete:(settings:CompanySettings)=>void}) {
  const [draft,setDraft]=useState<CompanySettings>(settings)
  const [step,setStep]=useState<'questions'|'plans'>('questions')
  const [billing,setBilling]=useState<'monthly'|'annual'>('monthly')
  const locale=normalizeLocale(draft.locale); const t=createTranslator(locale)
  const patch=(changes:Partial<CompanySettings>)=>setDraft(c=>({...c,...changes}))
  const changeCountry=(country:string)=>patch({country,currency:currencyByCountry[country]??draft.currency})
  const changeLanguage=(nextLocale:SupportedLocale)=>patch({locale:nextLocale,onboardingLocaleChosen:true,...regionForLocale(nextLocale)})
  const choosePlan=(plan:SelectedPlan)=>{
    const now=new Date(); const ends=new Date(now.getTime()+15*86400000)
    onComplete({...draft,onboardingCompleted:true,selectedPlan:plan,billingPeriod:plan==='trial'?'trial':billing,planSelectedAt:now.toISOString(),trialStartedAt:plan==='trial'?now.toISOString():draft.trialStartedAt,trialEndsAt:plan==='trial'?ends.toISOString():draft.trialEndsAt})
  }
  return <main className="onboarding-page"><section className={`onboarding-card ${step==='plans'?'onboarding-card-wide':''}`}>
    <div className="onboarding-topbar"><Logo/><LanguageSwitcher locale={locale} onChange={changeLanguage} compact/></div>
    <div className="onboarding-progress" aria-label={t('Step {step} of 2',{step:step==='questions'?1:2})}><span className="active"/><span className={step==='plans'?'active':''}/></div>
    {step==='questions' ? <>
      <p className="tagline onboarding-tagline">{t('Price it. Send it. Close it.')}</p>
      <h1>{t('A few quick questions')}</h1>
      <p className="onboarding-intro">{t('Thirty seconds, no interrogation. We use this to set up your workspace and first quote.')}</p>
      <div className="form-grid two">
        <Field label={t('Country')}><select value={draft.country} onChange={e=>changeCountry(e.target.value)}>
          <option value="US">{t('United States')}</option><option value="BR">{t('Brazil')}</option><option value="CA">{t('Canada')}</option><option value="PT">{t('Portugal')}</option><option value="ES">{t('Spain')}</option><option value="FR">{t('France')}</option>
        </select></Field>
        <Field label={t('Workspace currency')} hint={t('This currency will be used in new quotes and client proposals.')}><select value={draft.currency} onChange={e=>patch({currency:e.target.value})}>
          <option value="USD">{t('USD — US dollar')}</option><option value="BRL">{t('BRL — Brazilian real')}</option><option value="EUR">{t('EUR — Euro')}</option><option value="CAD">{t('CAD — Canadian dollar')}</option>
        </select></Field>
        <Field label={t('Business name')}><input value={draft.businessName} onChange={e=>patch({businessName:e.target.value})}/></Field>
        <Field label={t('Your trade')} hint={t('We use this to start your first quote with the right items. Skip the interrogation.')}><select value={draft.trade} onChange={e=>patch({trade:e.target.value})}>
          {['Remodeling','Electrical','Plumbing','HVAC','Roofing','Painting','Landscaping','General contractor'].map(x=><option key={x} value={x}>{t(x)}</option>)}
        </select></Field>
        <Field label={t('Owner / contact name')}><input value={draft.ownerName} onChange={e=>patch({ownerName:e.target.value})}/></Field>
      </div>
      <div className="onboarding-choice-group"><strong>{t('Team size')} <small>{t('Optional')}</small></strong><div className="choice-chips">
        {teamSizes.map(size=><button type="button" key={size} className={draft.teamSize===size?'active':''} onClick={()=>patch({teamSize:draft.teamSize===size?undefined:size})}>{t(size)}</button>)}
      </div></div>
      <div className="onboarding-choice-group"><strong>{t('Main goal')} <small>{t('Optional')}</small></strong><div className="choice-chips">
        {goals.map(goal=><button type="button" key={goal} className={draft.mainGoal===goal?'active':''} onClick={()=>patch({mainGoal:draft.mainGoal===goal?undefined:goal})}>{t(goal)}</button>)}
      </div></div>
      <button className="primary-button large onboarding-continue" onClick={()=>setStep('plans')}>{t('Continue to plans')} <ArrowRight size={19}/></button>
      <button className="text-button onboarding-skip" onClick={()=>setStep('plans')}>{t('Skip questions')}</button>
    </> : <>
      <button className="text-button onboarding-back" onClick={()=>setStep('questions')}><ArrowLeft size={17}/> {t('Back')}</button>
      <p className="tagline onboarding-tagline"><Sparkles size={16}/> {t('Start free, upgrade when it pays for itself.')}</p>
      <h1>{t('Choose your plan')}</h1>
      <p className="onboarding-intro">{t('Start with 15 days of full Business free. Your card is collected upfront at checkout and Pro (US$14.99/month) is charged on day 16 unless you cancel or change plan before then. We remind you before the charge.')}</p>
      <div className="billing-toggle" role="group" aria-label={t('Billing period')}>
        <button type="button" className={billing==='monthly'?'active':''} onClick={()=>setBilling('monthly')}>{t('Monthly')}</button>
        <button type="button" className={billing==='annual'?'active':''} onClick={()=>setBilling('annual')}>{t('Annual')}</button>
      </div>
      <div className="onboarding-plans">{plans.map(plan=>{
        const price=plan.id==='trial'?0:billing==='monthly'?plan.monthly:plan.annual
        return <article key={plan.id} className={`onboarding-plan ${plan.featured?'featured':''}`}>
          {plan.featured?<span className="plan-badge">{t('Most popular')}</span>:null}
          <h2>{t(plan.name)}</h2><p>{t(plan.blurb)}</p>
          <div className="plan-price">US${price.toFixed(2)}<small>{plan.id==='trial'?` / ${t('15 days')}`:billing==='monthly'?`/${t('month')}`:`/${t('year')}`}</small></div>
          <ul>{plan.features.map(f=><li key={f}><Check size={16}/> {t(f)}</li>)}</ul>
          <button className={plan.featured||plan.id==='trial'?'primary-button':'secondary-button'} onClick={()=>choosePlan(plan.id)}>{plan.id==='trial'?t('Start free Business trial'):t('Choose {plan}',{plan:t(plan.name)})}</button>
        </article>})}
      </div>
      <p className="onboarding-beta-note">{t('Beta note: card checkout is being connected, so no charge is made yet in the beta. Choosing a plan records your intent; when checkout goes live, the card is collected upfront and Pro is charged on day 16 unless you cancel or change plan.')}</p>
    </>}
  </section></main>
}
