import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { FASTING_EXCLUDED_IDEA_IDS, filterIdeasForFasting } from '../app/utils/fastingIdeas.js'

const ENGLISH_FORBIDDEN = /\b(water|drink|drinking|drinks|beverage|coffee|tea|food|eat|eating|snack|snacks|meal|fruit|lunch|breakfast|hydrate|hydration|sip)\b/i
const ARABIC_FORBIDDEN = /(ماء|مياه|اشرب|تشرب|شرب|مشروب|قهوة|شاي|طعام|أكل|اكل|تأكل|وجبة|فاكهة|فواكه|غداء|إفطار|فطور|سناك)/

describe('fastingIdeas', () => {
  it('filters out excluded drink/food idea ids and keeps all others', () => {
    const sample = [
      { id: 'lookFar', data: 'Look far', enabled: true },
      { id: 'drinkWater', data: 'Drink water', enabled: true },
      { id: 'drinkWaterLong', data: ['Water', 'Drink water'], enabled: true },
      { id: 'makeDrink', data: ['Drink', 'Make a drink'], enabled: true },
      { id: 'walk', data: ['Walk', 'Take a walk'], enabled: true }
    ]
    const filtered = filterIdeasForFasting(sample)
    expect(filtered.map(i => i.id)).toEqual(['lookFar', 'walk'])
  })

  it('has no water, drinking, coffee, tea, food, eating or snack wording outside FASTING_EXCLUDED_IDEA_IDS in ar and en locales', () => {
    const localesDir = join(__dirname, '../app/locales')
    const checks = [
      { file: 'en.json', regex: ENGLISH_FORBIDDEN },
      { file: 'ar.json', regex: ARABIC_FORBIDDEN }
    ]

    for (const { file, regex } of checks) {
      const filePath = join(localesDir, file)
      if (!existsSync(filePath)) continue
      const data = JSON.parse(readFileSync(filePath, 'utf8'))

      for (const [id, entry] of Object.entries(data.miniBreakIdeas || {})) {
        if (FASTING_EXCLUDED_IDEA_IDS.has(id)) continue
        expect(regex.test(entry.text || ''), `${file} miniBreakIdeas.${id} mentions food/drink: "${entry.text}"`).toBe(false)
      }

      for (const [id, entry] of Object.entries(data.longBreakIdeas || {})) {
        if (FASTING_EXCLUDED_IDEA_IDS.has(id)) continue
        const combined = `${entry.title || ''} ${entry.text || ''}`
        expect(regex.test(combined), `${file} longBreakIdeas.${id} mentions food/drink: "${combined}"`).toBe(false)
      }
    }
  })
})
