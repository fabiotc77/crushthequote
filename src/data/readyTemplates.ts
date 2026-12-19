import type { CompanySettings, LineItem, Quote, QuoteTemplate } from '../types'
import { planAtLeast } from '../lib/plan'
import { createTranslator, normalizeLocale } from '../lib/i18n'

type ItemSpec = [section: string, category: LineItem['category'], description: string, quantity: number, unit: string, unitCost: number, optional?: boolean]
type TemplateSpec = {
  id: string
  name: string
  scope: string
  inclusions: string
  exclusions: string
  items: ItemSpec[]
}

/** Ready-made proposal templates included in Pro and Business.
 *  Prices are editable starting points — the contractor adjusts every line. */
const SPECS: TemplateSpec[] = [
  {
    id: 'ready-bathroom-remodel',
    name: 'Bathroom remodel',
    scope: 'Full bathroom remodel: demo, plumbing and electrical rough-in, waterproofing, tile, vanity, fixtures and final clean.',
    inclusions: 'Demo and disposal, plumbing/electrical allowances, tile and grout, vanity and fixtures as listed, final cleaning.',
    exclusions: 'Structural changes, permits beyond standard, and hidden damage found after demo (priced by change order).',
    items: [
      ['Demo', 'labor', 'Demo, protection and disposal', 1, 'lot', 850],
      ['Rough-in', 'labor', 'Plumbing and electrical rough-in (allowance)', 1, 'lot', 1800],
      ['Tile', 'materials', 'Tile, waterproofing, mortar and grout', 1, 'lot', 1600],
      ['Tile', 'labor', 'Tile installation — floor and shower walls', 1, 'lot', 2400],
      ['Fixtures', 'materials', 'Vanity, top, toilet, tub/shower and fixtures', 1, 'lot', 2800],
      ['Fixtures', 'labor', 'Fixture install, paint touch-ups and final clean', 1, 'lot', 950],
      ['Upgrades', 'materials', 'Heated bathroom floor', 1, 'lot', 900, true],
      ['Upgrades', 'materials', 'Frameless glass shower door', 1, 'lot', 1400, true],
    ],
  },
  {
    id: 'ready-kitchen-remodel',
    name: 'Kitchen remodel',
    scope: 'Kitchen remodel: demo, cabinets, counters, backsplash, plumbing/electrical hookups and final clean.',
    inclusions: 'Demo and disposal, cabinets as listed, counters and backsplash, sink/faucet hookup, final cleaning.',
    exclusions: 'Appliances (unless listed), structural wall changes, and hidden damage found after demo (priced by change order).',
    items: [
      ['Demo', 'labor', 'Demo, protection and disposal', 1, 'lot', 1200],
      ['Cabinets', 'materials', 'Cabinets and hardware', 1, 'lot', 7500],
      ['Cabinets', 'labor', 'Cabinet installation and trim', 1, 'lot', 2600],
      ['Counters', 'materials', 'Countertops, sink and faucet', 1, 'lot', 3800],
      ['Counters', 'labor', 'Backsplash tile installation', 1, 'lot', 1100],
      ['Hookups', 'labor', 'Plumbing and electrical hookups (allowance)', 1, 'lot', 1500],
      ['Upgrades', 'materials', 'Island with seating overhang', 1, 'lot', 2400, true],
      ['Upgrades', 'materials', 'Soft-close doors and drawers package', 1, 'lot', 650, true],
    ],
  },
  {
    id: 'ready-interior-painting',
    name: 'Interior painting',
    scope: 'Interior painting: prep, patching, primer and two finish coats on walls, with trim and ceilings as listed.',
    inclusions: 'Furniture protection, patching and sanding, primer where needed, two finish coats, cleanup.',
    exclusions: 'Drywall replacement, wallpaper removal, and colors requiring more than two coats (priced by change order).',
    items: [
      ['Prep', 'labor', 'Protection, patching, sanding and primer', 1, 'lot', 650],
      ['Paint', 'materials', 'Paint and supplies', 1, 'lot', 550],
      ['Paint', 'labor', 'Walls — two finish coats', 1, 'lot', 1900],
      ['Trim', 'labor', 'Trim, doors and ceilings', 1, 'lot', 800],
      ['Upgrades', 'labor', 'Kitchen cabinet painting', 1, 'lot', 1600, true],
      ['Upgrades', 'materials', 'Premium washable paint upgrade', 1, 'lot', 300, true],
    ],
  },
  {
    id: 'ready-flooring',
    name: 'Flooring installation',
    scope: 'New flooring installation: removal of old floor, underlayment, installation, transitions and baseboards.',
    inclusions: 'Removal and disposal as listed, underlayment, installation, transitions, baseboards and cleanup.',
    exclusions: 'Subfloor repair beyond minor leveling, and furniture moving beyond standard (priced by change order).',
    items: [
      ['Demo', 'labor', 'Remove and dispose of old flooring', 1, 'lot', 700],
      ['Materials', 'materials', 'Flooring and underlayment', 1, 'lot', 3200],
      ['Install', 'labor', 'Flooring installation', 1, 'lot', 2100],
      ['Finish', 'labor', 'Transitions and baseboards', 1, 'lot', 550],
      ['Upgrades', 'materials', 'Premium plank / tile upgrade', 1, 'lot', 1200, true],
      ['Upgrades', 'labor', 'Stair treads to match', 1, 'lot', 900, true],
    ],
  },
  {
    id: 'ready-deck',
    name: 'Deck build / resurface',
    scope: 'Deck build or resurface: framing as needed, decking, railing, stairs and final clean.',
    inclusions: 'Demo/disposal of old decking as listed, framing repairs as listed, decking, railing, stairs and cleanup.',
    exclusions: 'Footings/permits beyond standard, and rotted framing found after demo (priced by change order).',
    items: [
      ['Demo', 'labor', 'Demo and disposal of old decking', 1, 'lot', 800],
      ['Framing', 'materials', 'Framing lumber and hardware', 1, 'lot', 1800],
      ['Framing', 'labor', 'Framing and repairs', 1, 'lot', 1600],
      ['Decking', 'materials', 'Deck boards and fasteners', 1, 'lot', 2600],
      ['Decking', 'labor', 'Decking, railing and stairs installation', 1, 'lot', 2400],
      ['Upgrades', 'materials', 'Composite decking upgrade', 1, 'lot', 2200, true],
      ['Upgrades', 'materials', 'Deck lighting package', 1, 'lot', 750, true],
    ],
  },
]

export function readyMadeTemplates(settings: CompanySettings): QuoteTemplate[] {
  const now = new Date()
  // Fase 5: templates are born in the company language (titles, scope,
  // sections, items, payment terms) via the same dictionaries as the UI.
  const t = createTranslator(normalizeLocale(settings.locale))
  return SPECS.map((spec) => {
    const quote: Quote = {
      id: spec.id,
      number: '',
      clientName: '',
      clientEmail: '',
      clientPhone: '',
      propertyType: 'residential',
      address: '',
      projectTitle: t(spec.name),
      scope: t(spec.scope),
      inclusions: t(spec.inclusions),
      exclusions: t(spec.exclusions),
      status: 'draft',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      validUntil: now.toISOString(),
      items: spec.items.map(([section, category, description, quantity, unit, unitCost, optional], index) => ({
        id: `${spec.id}-item-${index + 1}`,
        section: t(section),
        category,
        description: t(description),
        quantity,
        unit,
        unitCost,
        optional: Boolean(optional),
      })),
      pricingMode: 'margin',
      marginPercent: settings.defaultMarginPercent,
      markupPercent: 0,
      contingencyPercent: 5,
      taxPercent: settings.defaultTaxPercent,
      depositPercent: settings.defaultDepositPercent,
      currency: settings.currency,
      paymentTerms: t('Deposit to schedule, progress payment at midpoint, balance on completion.'),
      notes: '',
      selectedOptionalIds: [],
      activity: [],
    }
    return { id: spec.id, name: t(spec.name), createdAt: now.toISOString(), quote }
  })
}

/** Starter sees the templates locked; trial, Pro and Business can use them. */
export function canUseReadyTemplates(settings: CompanySettings, now = new Date()): boolean {
  return planAtLeast(settings, 'pro', now)
}
