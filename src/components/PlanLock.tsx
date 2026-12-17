import { createContext, useContext, useState, type ReactNode } from 'react'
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
