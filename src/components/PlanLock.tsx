import { createContext, useContext, useState, type ReactNode, type SyntheticEvent } from 'react'
import { Lock, X } from 'lucide-react'
import { useI18n } from '../lib/i18n'

type LockRequest = { feature: string; plan: 'Pro' | 'Business' }
const PlanLockContext = createContext<(request: LockRequest) => void>(() => undefined)

export function usePlanLock() {
  return useContext(PlanLockContext)
}

export function PlanLockProvider({ children, onSeePlans }: { children: ReactNode; onSeePlans: () => void }) {
  const { t } = useI18n()
  const [request, setRequest] = useState<LockRequest | null>(null)
  return (
    <PlanLockContext.Provider value={setRequest}>
      {children}
      {request ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setRequest(null)}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="icon-button modal-close" onClick={() => setRequest(null)} aria-label={t('Close')}><X size={18} /></button>
            <span className="plan-lock-icon"><Lock size={22} /></span>
            <h2>{request.feature}</h2>
            <p>{request.plan === 'Pro'
              ? t('This is included in the Pro and Business plans.')
              : t('This is included in the Business plan.')}</p>
            <button type="button" className="primary-button" onClick={() => { setRequest(null); onSeePlans() }}>
              {t('See plans')}
            </button>
          </div>
        </div>
      ) : null}
    </PlanLockContext.Provider>
  )
}

/**
 * Gate handlers for a locked (Starter) area that stays visible, per the
 * show-everything rule. Click-only gating was bypassable: keyboard
 * activation, typing into inputs, paste and onBlur saves all slipped
 * through. Spread these on the locked container: every interaction
 * opens the plan popup instead of acting, Tab/Escape still move focus
 * away, and blur/change are swallowed silently so a value typed
 * before the lock can never save on the way out.
 */
export function usePlanGate(locked: boolean, feature: string, plan: 'Pro' | 'Business' = 'Pro') {
  const lock = usePlanLock()
  if (!locked) return {}
  const block = (event: SyntheticEvent) => {
    event.preventDefault()
    event.stopPropagation()
    lock({ feature, plan })
  }
  const swallow = (event: SyntheticEvent) => {
    event.stopPropagation()
  }
  return {
    onClickCapture: block,
    onKeyDownCapture: (event: SyntheticEvent & { key?: string }) => {
      if (event.key === 'Tab' || event.key === 'Escape' || event.key === 'Shift') return
      block(event)
    },
    onInputCapture: block,
    onPasteCapture: block,
    onChangeCapture: swallow,
    onBlurCapture: swallow,
    'aria-disabled': true as const,
  }
}
