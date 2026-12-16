import type { LineItem, PriceTemplate } from '../types'

export const PRICE_BOOK_CSV_HEADER = [
  'name',
  'category',
  'unit',
  'unitCost',
  'publicDescription',
  'internalNotes',
  'section',
] as const

function escapeCsvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

export function templatesToCsv(templates: PriceTemplate[]): string {
  const rows = templates.map((template) =>
    [
      template.name,
      template.category,
      template.unit,
      String(template.unitCost),
      template.publicDescription ?? '',
      template.internalNotes ?? '',
      template.section ?? '',
    ]
      .map(escapeCsvCell)
      .join(','),
  )
  return [PRICE_BOOK_CSV_HEADER.join(','), ...rows].join('\n')
}

/** Minimal CSV parser: quoted cells, escaped quotes, CRLF tolerant. */
function parseCsvRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  const clean = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i += 1
      row.push(cell)
      cell = ''
      rows.push(row)
      row = []
    } else {
      cell += ch
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

const VALID_CATEGORIES = ['materials', 'labor', 'other'] as const

export function parseTemplatesCsv(text: string, makeId: () => string): PriceTemplate[] {
  const rows = parseCsvRows(text)
  if (rows.length === 0) return []
  const header = rows[0].map((h) => h.trim().toLowerCase())
  const col = (name: string, fallback: number) => {
    const idx = header.indexOf(name.toLowerCase())
    return idx >= 0 ? idx : fallback
  }
  const iName = col('name', 0)
  const iCategory = col('category', 1)
  const iUnit = col('unit', 2)
  const iCost = col('unitCost', 3)
  const iPublic = col('publicDescription', 4)
  const iInternal = col('internalNotes', 5)
  const iSection = col('section', 6)
  const hasHeader = header.some((h) => h === 'name' || h === 'unitcost')

  const out: PriceTemplate[] = []
  for (const row of rows) {
    if (hasHeader && row === rows[0]) continue
    const name = (row[iName] ?? '').trim()
    const rawCostCell = (row[iCost] ?? '').trim()
    const unitCost = Number(
      rawCostCell.includes(',') ? rawCostCell.replace(/\./g, '').replace(',', '.') : rawCostCell,
    )
    if (!name || !Number.isFinite(unitCost) || unitCost <= 0) continue
    const categoryRaw = (row[iCategory] ?? '').trim().toLowerCase()
    const category = (VALID_CATEGORIES as readonly string[]).includes(categoryRaw)
      ? (categoryRaw as PriceTemplate['category'])
      : 'other'
    out.push({
      id: makeId(),
      name,
      category,
      unit: (row[iUnit] ?? '').trim() || 'lot',
      unitCost,
      publicDescription: (row[iPublic] ?? '').trim() || undefined,
      internalNotes: (row[iInternal] ?? '').trim() || undefined,
      section: (row[iSection] ?? '').trim() || undefined,
      updatedAt: new Date().toISOString(),
    })
  }
  return out
}

/**
 * Insert a price-book template as a quote line item.
 * The client sees the public description; internal notes stay internal.
 */
export function templateToLineItem(template: PriceTemplate, makeId: () => string): LineItem {
  return {
    id: makeId(),
    category: template.category,
    description: template.publicDescription?.trim() ? template.publicDescription : template.name,
    quantity: 1,
    unit: template.unit,
    unitCost: template.unitCost,
    optional: false,
    section: template.section || undefined,
    internalNotes: template.internalNotes || undefined,
  }
}
