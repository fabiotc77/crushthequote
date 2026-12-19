/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { errorKeyForMessage, ptBR } from './i18n'
import { esES, frFR } from './translations'

/**
 * Trava automática de idiomas (Fase 5, regra de Fábio): texto novo nasce
 * nos 4 idiomas na mesma entrega. Este teste falha se:
 *  1. os dicionários PT/ES/FR tiverem conjuntos de chaves diferentes
 *     (chave adicionada em um idioma e esquecida nos outros);
 *  2. alguma chave literal t('...') usada no código não existir nos três;
 *  3. alguma chave dinâmica conhecida (label/title/message/... , arrays
 *     teamSizes/goals/features/moves, arrays .map, lostReasonLabels,
 *     greeting, strings dos templates prontos) não existir nos três.
 *
 * Exceções documentadas (mínimas):
 *  - marketingContent.ts / MarketingSite.tsx / seoContent.ts /
 *    guideContent.ts: copy própria tipada (MarketingCopy/PricingPageCopy/
 *    Record<SiteLocale, ...>) — o TypeScript exige os 4 idiomas.
 *  - seed.ts / localizeDemo.ts: dados de demonstração, localização própria.
 *  - 'CrushTheQuote test event' (integrations.ts): título de payload de
 *    webhook, não é texto de tela.
 *  - 'Français' (SettingsView): nome do idioma, igual em qualquer idioma.
 *  - readyTemplates: ids (ready-*), categorias (materials/labor) e
 *    unidade interna 'lot' não são texto traduzível.
 * Chaves dinâmicas vindas de dados do usuário/servidor (ex.: label de
 * atividade já gravado, nome de plano Starter/Pro/Business) caem no
 * fallback do tradutor; os nomes de plano têm entrada idêntica nos três
 * dicionários para passarem nesta trava.
 */

const dictionaries = { 'pt-BR': ptBR, 'es-ES': esES, 'fr-FR': frFR }
const EXCLUDED_FILES = new Set([
  'i18n.tsx',
  'translations.ts',
  'marketingContent.ts',
  'MarketingSite.tsx',
  'seoContent.ts',
  'guideContent.ts',
  'seed.ts',
  'localizeDemo.ts',
])
const EXCEPTIONS = new Set(['CrushTheQuote test event', 'Français'])

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    if (!/\.(ts|tsx)$/.test(entry.name) || /\.test\.(ts|tsx)$/.test(entry.name)) return []
    if (EXCLUDED_FILES.has(entry.name)) return []
    return [path]
  })
}

function unescapeLiteral(value: string): string {
  return value.replace(/\\(.)/g, (_, char: string) =>
    char === 'n' ? '\n' : char === 't' ? '\t' : char,
  )
}

function literals(text: string): string[] {
  return [...text.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g)].map((match) =>
    unescapeLiteral(match[1] ?? match[2]),
  )
}

function usedKeys(): Map<string, string> {
  const keys = new Map<string, string>()
  const add = (key: string, file: string) => {
    if (key && !EXCEPTIONS.has(key) && !keys.has(key)) keys.set(key, file)
  }
  for (const file of sourceFiles(join(process.cwd(), 'src'))) {
    const text = readFileSync(file, 'utf8')
    // 2. chaves literais t('...') / t("...")
    for (const match of text.matchAll(
      /(?<![\w$.])t\(\s*'((?:[^'\\]|\\.)*)'|(?<![\w$.])t\(\s*"((?:[^"\\]|\\.)*)"/g,
    )) {
      add(unescapeLiteral(match[1] ?? match[2]), file)
    }
    // 3a. propriedades que alimentam t(variável)
    for (const match of text.matchAll(
      /(?:label|title|message|hint|nameKey|cashLabel|installmentLabel|disclaimer|secondExample|blurb|scope|inclusions|exclusions|paymentTerms):\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g,
    )) {
      add(unescapeLiteral(match[1] ?? match[2]), file)
    }
    // 3b. arrays nomeados e arrays literais com .map
    for (const match of text.matchAll(/(?:teamSizes|goals|features|moves)\s*[:=]\s*\[([^\]]*)\]/g)) {
      for (const key of literals(match[1])) add(key, file)
    }
    for (const match of text.matchAll(/\[((?:'[^']+',?\s*)+)\]\.map/g)) {
      for (const key of literals(match[1])) add(key, file)
    }
    // 3c. lostReasonLabels e greeting
    const lost = text.match(/lostReasonLabels[^=]*=\s*\{([^}]*)\}/)
    if (lost) {
      for (const match of lost[1].matchAll(/:\s*'([^']+)'/g)) add(match[1], file)
    }
    const greeting = text.match(/const greeting = ([^\n]+)/)
    if (greeting) {
      for (const key of literals(greeting[1])) add(key, file)
    }
    // 3d. templates prontos: toda string do SPECS é título/item/descrição
    if (file.endsWith('readyTemplates.ts')) {
      const specs = text.match(/const SPECS[^=]*=\s*\[([\s\S]*?)\n\]\n/)
      if (specs) {
        for (const key of literals(specs[1])) {
          if (key.startsWith('ready-') || key === 'materials' || key === 'labor' || key === 'lot') continue
          add(key, file)
        }
      }
    }
  }
  return keys
}

describe('i18n parity (4 idiomas)', () => {
  it('PT/ES/FR dictionaries have exactly the same keys', () => {
    const [pt, es, fr] = [ptBR, esES, frFR].map((dict) => new Set(Object.keys(dict)))
    const diff = (a: Set<string>, b: Set<string>) => [...a].filter((key) => !b.has(key)).sort()
    expect({ 'pt sem es': diff(pt, es), 'es sem pt': diff(es, pt) }).toEqual({ 'pt sem es': [], 'es sem pt': [] })
    expect({ 'pt sem fr': diff(pt, fr), 'fr sem pt': diff(fr, pt) }).toEqual({ 'pt sem fr': [], 'fr sem pt': [] })
    expect(pt.size).toBeGreaterThan(1000)
  })

  it('every used t() key exists in PT, ES and FR', () => {
    const missing: Record<string, string[]> = { 'pt-BR': [], 'es-ES': [], 'fr-FR': [] }
    for (const [key, file] of usedKeys()) {
      for (const [locale, dict] of Object.entries(dictionaries)) {
        if (!(key in dict)) missing[locale].push(`${JSON.stringify(key)} (${file.split('/src/')[1]})`)
      }
    }
    expect(missing).toEqual({ 'pt-BR': [], 'es-ES': [], 'fr-FR': [] })
  })

  it('raw server errors map to translated keys, never raw text', () => {
    expect(errorKeyForMessage('Invalid login credentials')).toContain('Email or password')
    expect(errorKeyForMessage('Email not confirmed')).toContain('confirm your email')
    expect(errorKeyForMessage('new row violates row-level security policy')).toContain('permission')
    expect(errorKeyForMessage('Failed to fetch')).toContain('Connection problem')
    expect(errorKeyForMessage('team limit reached for your plan')).toContain('member limit')
    expect(errorKeyForMessage('some totally unknown postgres detail')).toBe(
      'Something went wrong. Please try again in a moment.',
    )
    // Sync dispatch already sends a key: it passes through untouched.
    expect(errorKeyForMessage('Sync could not find your company.')).toBe('Sync could not find your company.')
    for (const raw of ['Invalid login credentials', 'duplicate key value violates unique constraint']) {
      const key = errorKeyForMessage(raw)
      for (const dict of Object.values(dictionaries)) expect(key in dict).toBe(true)
    }
  })
})
