import { jsPDF } from 'jspdf'
import type { CompanySettings, Quote } from '../types'
import type { Translator } from './i18n'
import { calculateQuoteTotals, formatDate, lineItemSellPrice } from './pricing'
import { paymentPlanForQuote } from './paymentOptions'

type MoneyFormatter = (value: number) => string

function clean(value: string) {
  return value
    .replace(/[—–]/g, '-')
    .replace(/×/g, 'x')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/•/g, '-')
}

export function createProposalPdfFile({
  quote,
  settings,
  money,
  t,
  locale,
}: {
  quote: Quote
  settings: CompanySettings
  money: MoneyFormatter
  t: Translator
  locale: string
}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const totals = calculateQuoteTotals(quote)
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 18
  const contentWidth = pageWidth - margin * 2
  let y = 18

  const ensureSpace = (height: number) => {
    if (y + height > pageHeight - 18) {
      doc.addPage()
      y = 18
    }
  }

  const text = (
    value: string,
    options: {
      size?: number
      bold?: boolean
      color?: [number, number, number]
      gap?: number
      align?: 'left' | 'right'
      x?: number
      width?: number
    } = {},
  ) => {
    const size = options.size ?? 10.5
    doc.setFont('helvetica', options.bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...(options.color ?? [31, 41, 55]))
    const lines = doc.splitTextToSize(clean(value), options.width ?? contentWidth)
    ensureSpace(lines.length * (size * 0.48) + (options.gap ?? 2))
    doc.text(lines, options.x ?? margin, y, { align: options.align ?? 'left' })
    y += lines.length * (size * 0.48) + (options.gap ?? 2)
  }

  const rule = () => {
    ensureSpace(5)
    doc.setDrawColor(209, 213, 219)
    doc.line(margin, y, pageWidth - margin, y)
    y += 6
  }

  const row = (label: string, value: string, bold = false) => {
    const size = bold ? 12 : 10.5
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(31, 41, 55)
    const cleanValue = clean(value)
    const valueWidth = doc.getTextWidth(cleanValue) + 8
    const labelLines = doc.splitTextToSize(clean(label), Math.max(70, contentWidth - valueWidth))
    const lineHeight = size * 0.52
    ensureSpace(labelLines.length * lineHeight + 3)
    doc.text(labelLines, margin, y)
    doc.text(cleanValue, pageWidth - margin, y, { align: 'right' })
    y += labelLines.length * lineHeight + (bold ? 3 : 2)
  }

  let headerTextX = margin + 17
  if (settings.logoDataUrl) {
    try {
      const props = doc.getImageProperties(settings.logoDataUrl)
      const maxW = 34
      const maxH = 15
      const scale = Math.min(maxW / props.width, maxH / props.height)
      const w = props.width * scale
      const h = props.height * scale
      doc.addImage(settings.logoDataUrl, margin, y - 7, w, h)
      headerTextX = margin + w + 4
    } catch {
      // Fall back to the initials mark below if the logo cannot be embedded.
    }
  }
  if (headerTextX === margin + 17) {
    doc.setFillColor(183, 240, 74)
    doc.roundedRect(margin, y - 6, 13, 13, 3, 3, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(16)
    doc.setTextColor(16, 24, 40)
    doc.text('C', margin + 4.2, y + 3.2)
  }
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(16, 24, 40)
  doc.text(clean(settings.businessName), headerTextX, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(100, 116, 139)
  doc.text(clean(`${settings.trade} - ${settings.cityState}`), headerTextX, y + 5)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(31, 41, 55)
  doc.text(clean(`${t('Proposal')} ${quote.number}`), pageWidth - margin, y, {
    align: 'right',
  })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(100, 116, 139)
  doc.text(
    clean(`${t('Valid until')} ${formatDate(quote.validUntil, locale)}`),
    pageWidth - margin,
    y + 5,
    { align: 'right' },
  )
  y += 18
  rule()

  text(t('Prepared for {name}', { name: quote.clientName }), {
    size: 10,
    bold: true,
    color: [77, 124, 15],
    gap: 3,
  })
  text(quote.projectTitle, { size: 22, bold: true, gap: 5 })
  const firstName = quote.clientName.split(' ')[0] || quote.clientName
  text(
    t(
      'Hi {name} — here is a clear price for the work we discussed{address}. No vague allowances, no surprise line items.',
      {
        name: firstName,
        address: quote.address ? t(' at {address}', { address: quote.address }) : '',
      },
    ),
    { size: 11, color: [71, 85, 105], gap: 7 },
  )

  text(t('What we will do'), { size: 14, bold: true, gap: 3 })
  text(quote.scope || t('Scope to be confirmed.'), { gap: 5 })

  const list = (title: string, value: string) => {
    if (!value.trim()) return
    text(title, { size: 11, bold: true, gap: 2 })
    value
      .split('\n')
      .filter(Boolean)
      .forEach((item) => text(`- ${item}`, { gap: 1.5 }))
    y += 3
  }
  list(t('Included'), quote.inclusions)
  list(t('Not included'), quote.exclusions)

  if (quote.photos?.length) {
    const kindLabel = {
      reference: t('Previous work'),
      inspiration: t('How it could look'),
      before: t('Before'),
      after: t('After'),
    }
    text(t('See the result'), { size: 14, bold: true, gap: 2 })
    text(t('Real references so you can picture the finished work.'), {
      color: [71, 85, 105],
      gap: 5,
    })
    quote.photos.slice(0, 8).forEach((photo) => {
      const imageWidth = contentWidth
      const imageHeight = 82
      ensureSpace(imageHeight + 16)
      try {
        const format = photo.dataUrl.includes('image/png') ? 'PNG' : 'JPEG'
        doc.addImage(photo.dataUrl, format, margin, y, imageWidth, imageHeight, undefined, 'FAST')
      } catch {
        doc.setFillColor(241, 245, 249)
        doc.roundedRect(margin, y, imageWidth, imageHeight, 4, 4, 'F')
      }
      y += imageHeight + 4
      text(
        photo.caption
          ? `${kindLabel[photo.kind]} - ${photo.caption}`
          : kindLabel[photo.kind],
        { size: 9.5, color: [71, 85, 105], gap: 7 },
      )
    })
  }

  rule()
  text(t('Investment'), { size: 14, bold: true, gap: 4 })
  quote.items
    .filter((item) => !item.optional && item.description.trim())
    .forEach((item) => {
      row(
        `${item.description} (${item.quantity} ${item.unit})`,
        money(lineItemSellPrice(item, quote)),
      )
    })
  row(t('Subtotal'), money(totals.priceBeforeTax))
  if (totals.taxAmount > 0) row(t('Tax'), money(totals.taxAmount))
  row(t('Total'), money(totals.total), true)

  const selectedOptionals = quote.items.filter(
    (item) => item.optional && quote.selectedOptionalIds.includes(item.id),
  )
  if (selectedOptionals.length) {
    y += 2
    text(t('Optional upgrades'), { size: 12, bold: true, gap: 3 })
    selectedOptionals.forEach((item) => {
      const withTax = lineItemSellPrice(item, quote) * (1 + quote.taxPercent / 100)
      row(item.description, `+${money(withTax)}`)
    })
  }

  rule()
  row(t('Deposit to reserve your start date'), money(totals.depositDue))
  row(t('Balance'), money(totals.balanceDue + totals.selectedOptionalTotal))
  row(
    t('Total with selected options'),
    money(totals.grandTotalWithSelectedOptions),
    true,
  )
  const plan = paymentPlanForQuote(quote, totals.grandTotalWithSelectedOptions, settings.country)
  text(t('Payment options'), { size: 13, bold: true, gap: 3 })
  row(t(plan.preset.cashLabel), money(plan.cashPrice), true)
  if (plan.secondOptionText) {
    text(`${t(plan.preset.installmentLabel)}: ${plan.secondOptionText}`, { gap: 2 })
    text(t(plan.preset.disclaimer), { size: 8.5, color: [100, 116, 139], gap: 3 })
  }
  text(quote.paymentTerms, { color: [71, 85, 105], gap: 8 })
  const footerPhrase = settings.proposalFooterText ?? t('Clear scope. Clear price. No pressure.')
  if (footerPhrase.trim()) text(footerPhrase, { bold: true, gap: 2 })
  text(`${settings.ownerName} - ${settings.phone} - ${settings.email}`, {
    color: [100, 116, 139],
  })

  const blob = doc.output('blob')
  const safeNumber = quote.number.replace(/[^a-z0-9-]/gi, '-')
  return new File([blob], `CrushTheQuote-${safeNumber}.pdf`, {
    type: 'application/pdf',
  })
}

export function downloadFile(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
