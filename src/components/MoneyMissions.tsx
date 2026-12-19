import { useMemo, useState } from 'react'
import { CheckCircle2, Circle, Flame, Trophy } from 'lucide-react'
import { quoteHeatScore } from '../lib/coach'
import { useI18n } from '../lib/i18n'
import { planAtLeast } from '../lib/plan'
import { usePlanGate } from './PlanLock'
import { calculateQuoteTotals } from '../lib/pricing'
import type { AppState } from '../types'
import { isOpen, type MoneyFormatter } from './shared'

export function MoneyMissions({
  state,
  money,
  onOpen,
}: {
  state: AppState
  money: MoneyFormatter
  onOpen: (id: string) => void
}) {
  const { t } = useI18n()
  const gate = usePlanGate(!planAtLeast(state.settings, 'pro'), t('Closing Coach'))
  const todayKey = `crushthequote-missions-${state.settings.onboardingAccountId ?? 'local'}-${new Date().toISOString().slice(0, 10)}`
  const [done, setDone] = useState<string[]>(() => {
    try {
      return JSON.parse(window.localStorage.getItem(todayKey) ?? '[]') as string[]
    } catch {
      return []
    }
  })

  const missions = useMemo(() => {
    const open = state.quotes.filter(isOpen)
    const hottest = [...open].sort((a, b) => quoteHeatScore(b) - quoteHeatScore(a))[0]
    const viewed = open.find((quote) => quote.status === 'viewed')
    const overdue = open.find(
      (quote) => quote.followUpAt && new Date(quote.followUpAt).getTime() < Date.now(),
    )
    const draft = open.find((quote) => quote.status === 'draft')
    const approved = state.quotes.find((quote) => quote.status === 'approved')
    const list = [
      hottest && {
        id: `hot-${hottest.id}`,
        quoteId: hottest.id,
        title: t('Call your hottest quote'),
        detail: `${hottest.clientName} · ${hottest.projectTitle}`,
        value: calculateQuoteTotals(hottest).total,
        points: 50,
      },
      viewed && viewed.id !== hottest?.id && {
        id: `viewed-${viewed.id}`,
        quoteId: viewed.id,
        title: t('Answer the viewed proposal'),
        detail: `${viewed.clientName} · ${t('Ask what is holding the decision')}`,
        value: calculateQuoteTotals(viewed).total,
        points: 40,
      },
      overdue && overdue.id !== hottest?.id && {
        id: `overdue-${overdue.id}`,
        quoteId: overdue.id,
        title: t('Rescue an overdue follow-up'),
        detail: `${overdue.clientName} · ${overdue.projectTitle}`,
        value: calculateQuoteTotals(overdue).total,
        points: 35,
      },
      draft && {
        id: `draft-${draft.id}`,
        quoteId: draft.id,
        title: t('Send one draft today'),
        detail: `${draft.clientName} · ${draft.projectTitle}`,
        value: calculateQuoteTotals(draft).total,
        points: 30,
      },
      approved && {
        id: `referral-${approved.id}`,
        quoteId: approved.id,
        title: t('Ask for a review and one referral'),
        detail: `${approved.clientName} · ${t('Turn one win into the next job')}`,
        value: calculateQuoteTotals(approved).total,
        points: 25,
      },
    ].filter(Boolean) as Array<{
      id: string
      quoteId: string
      title: string
      detail: string
      value: number
      points: number
    }>
    return list.slice(0, 5)
  }, [state.quotes, t])

  const earned = missions
    .filter((mission) => done.includes(mission.id))
    .reduce((sum, mission) => sum + mission.points, 0)
  const totalPoints = missions.reduce((sum, mission) => sum + mission.points, 0)
  const moneyAtStake = missions.reduce((sum, mission) => sum + mission.value, 0)

  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((item) => item !== id) : [...done, id]
    setDone(next)
    window.localStorage.setItem(todayKey, JSON.stringify(next))
  }

  if (!missions.length) return null

  return (
    <section className="panel missions-panel" {...gate}>
      <div className="panel-heading">
        <div>
          <p className="eyebrow"><Flame size={15} /> {t('Daily money missions')}</p>
          <h2>{money(moneyAtStake)} {t('within reach today')}</h2>
          <p>{t('Five simple moves. No new leads needed.')}</p>
        </div>
        <div className="mission-score">
          <Trophy size={20} />
          <strong>{earned}/{totalPoints}</strong>
          <span>{t('points')}</span>
        </div>
      </div>
      <div className="mission-list">
        {missions.map((mission) => {
          const isDone = done.includes(mission.id)
          return (
            <article className={`mission-card ${isDone ? 'done' : ''}`} key={mission.id}>
              <button
                className="mission-check"
                aria-label={mission.title}
                onClick={() => toggle(mission.id)}
              >
                {isDone ? <CheckCircle2 size={24} /> : <Circle size={24} />}
              </button>
              <button className="mission-main" onClick={() => onOpen(mission.quoteId)}>
                <strong>{mission.title}</strong>
                <span>{mission.detail}</span>
              </button>
              <div className="mission-value">
                <strong>{money(mission.value)}</strong>
                <span>+{mission.points} {t('points')}</span>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
