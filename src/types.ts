export type QuoteStatus =
  | 'draft'
  | 'sent'
  | 'viewed'
  | 'follow_up'
  | 'approved'
  | 'lost'

export type PropertyType = 'residential' | 'commercial' | 'industrial'
export type PricingMode = 'margin' | 'markup'
export type LineItemCategory = 'materials' | 'labor' | 'other'
export type LostReason =
  | 'price'
  | 'timing'
  | 'competitor'
  | 'no_response'
  | 'scope'
  | 'other'

export type SelectedPlan = 'trial' | 'starter' | 'pro' | 'business'

export interface CompanySettings {
  businessName: string
  ownerName: string
  email: string
  phone: string
  cityState: string
  trade: string
  country: string
  locale: string
  currency: string
  defaultMarginPercent: number
  defaultTaxPercent: number
  includeTaxes?: boolean
  defaultDepositPercent: number
  proposalValidityDays: number
  monthlyRevenueGoal?: number
  annualRevenueGoal?: number
  onboardingCompleted?: boolean
  onboardingLocaleChosen?: boolean
  onboardingAccountId?: string
  teamSize?: string
  mainGoal?: string
  selectedPlan?: SelectedPlan
  billingPeriod?: 'trial' | 'monthly' | 'annual'
  planSelectedAt?: string
  trialStartedAt?: string
  trialEndsAt?: string
  licenseNumber?: string
  insured?: boolean
  warrantyText?: string
  reviewRating?: string
  yearsInBusiness?: string
  logoDataUrl?: string
  website?: string
  address?: string
  referralSource?: string
  proposalFooterText?: string
  contractClause?: string
}

export interface LineItem {
  id: string
  category: LineItemCategory
  description: string
  quantity: number
  unit: string
  unitCost: number
  optional: boolean
  section?: string
  /** Internal only — never shown in the client proposal or PDF. */
  internalNotes?: string
}

export interface QuoteActivity {
  id: string
  type: 'created' | 'updated' | 'sent' | 'viewed' | 'follow_up' | 'approved' | 'lost' | 'note'
  label: string
  createdAt: string
}

export interface Quote {
  id: string
  number: string
  clientName: string
  clientEmail: string
  clientPhone: string
  propertyType: PropertyType
  address: string
  projectTitle: string
  scope: string
  inclusions: string
  exclusions: string
  status: QuoteStatus
  createdAt: string
  updatedAt: string
  sentAt?: string
  viewedAt?: string
  followUpAt?: string
  validUntil: string
  items: LineItem[]
  pricingMode: PricingMode
  marginPercent: number
  markupPercent: number
  contingencyPercent: number
  taxPercent: number
  depositPercent: number
  currency?: string
  paymentTerms: string
  notes: string
  lostReason?: LostReason
  selectedOptionalIds: string[]
  photos?: ProposalPhoto[]
  paymentPlan?: {
    cashDiscountPercent: number
    installments: number
    interestFree: boolean
    method: 'card' | 'bank_transfer' | 'financing' | 'check'
    cashPrice?: number
    installmentTotal?: number
    secondOptionText?: string
  }
  selectedPackage?: 'essential' | 'recommended' | 'premium'
  signatureName?: string
  signedAt?: string
  actualCost?: number
  archived?: boolean
  visitChecklist?: string[]
  paymentSchedule?: { label: string; percent: number }[]
  clientView?: { showItemPrices?: boolean; showQuantities?: boolean; groupBySection?: boolean }
  activity: QuoteActivity[]
  /** Authorship for team permissions (legacy quotes may not have it). */
  createdById?: string
  createdByName?: string
  internalApproval?: {
    status: 'pending' | 'approved' | 'changes_requested'
    requestedBy: string
    requestedById?: string
    requestedAt: string
    decidedBy?: string
    decidedById?: string
    decidedAt?: string
    note?: string
  }
  invoice?: {
    number: string
    total: number
    dueDate: string
    status: 'open' | 'paid'
    createdAt: string
    paidAt?: string
    paymentMethod?: 'cash' | 'check' | 'zelle' | 'card' | 'ach' | 'other'
  }
}

export interface PriceTemplate {
  id: string
  name: string
  category: LineItemCategory
  unit: string
  unitCost: number
  updatedAt?: string
  /** What the client sees when this template is inserted (defaults to name). */
  publicDescription?: string
  /** Internal only — never sent to the client. */
  internalNotes?: string
  /** Default proposal section when inserted. */
  section?: string
}

export interface ProposalPhoto {
  id: string
  dataUrl: string
  caption: string
  kind: 'reference' | 'inspiration' | 'before' | 'after'
  itemId?: string
}

export interface AppState {
  version: 1
  settings: CompanySettings
  quotes: Quote[]
  templates?: PriceTemplate[]
  quoteTemplates?: QuoteTemplate[]
  photoLibrary?: ProposalPhoto[]
  teamInvites?: TeamInvite[]
  profile?: { name: string; phone: string; photo?: string }
}

export interface QuoteTemplate { id: string; name: string; createdAt: string; quote: Quote }

export type TeamRole = 'admin' | 'manager' | 'member'
export interface TeamPermissions {
  createQuotes: boolean
  editOthersQuotes: boolean
  approveQuotes: boolean
  sendQuotes: boolean
  deleteQuotes: boolean
  seeCosts: boolean
  seeMetrics: boolean
  inviteMembers: boolean
  removeMembers: boolean
  manageSettings: boolean
}
export interface TeamInvite {
  id: string
  email: string
  role: TeamRole
  permissions: TeamPermissions
  status: 'pending' | 'accepted'
  createdAt: string
}
