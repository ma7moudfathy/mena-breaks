import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'path'
import { expect } from 'vitest'
import i18next from 'i18next'

const jsonDirectory = join(__dirname, '../app/locales')
const read = lang => JSON.parse(readFileSync(join(jsonDirectory, `${lang}.json`), 'utf8'))
const flatten = (object, prefix = '') => Object.entries(object).flatMap(([key, value]) =>
  typeof value === 'object' ? flatten(value, `${prefix}${key}.`) : [[prefix + key, value]])
const plural = /_(zero|one|two|few|many|other)$/
const baseKeys = lang => [...new Set(flatten(read(lang)).map(([key]) => key.replace(plural, '')))].sort()

describe('Translations files', () => {
  it('are Arabic and English only', () => {
    expect(readdirSync(jsonDirectory).sort()).toEqual(['ar.json', 'en.json'])
  })

  it('have the same keys', () => {
    expect(baseKeys('ar')).toEqual(baseKeys('en'))
  })

  it('give every Arabic counted string six forms', () => {
    const keys = flatten(read('ar')).map(([key]) => key)
    const counted = [...new Set(keys.filter(key => plural.test(key)).map(key => key.replace(plural, '')))]
    counted.forEach(base => ['zero', 'one', 'two', 'few', 'many', 'other'].forEach(form => {
      expect(keys).toContain(`${base}_${form}`)
    }))
  })

  it('have no em dashes, Arabic-Indic digits or unresolved text', () => {
    ['ar', 'en'].forEach(lang => flatten(read(lang)).forEach(([key, value]) => {
      expect(value, key).not.toMatch(/[—–٠-٩]|Stretchly/)
    }))
  })

  it('resolve plurals and nested strings in Arabic', async () => {
    const instance = i18next.createInstance()
    await instance.init({ lng: 'ar', resources: { ar: { translation: read('ar') } } })
    const t = instance.getFixedT('ar')
    expect([1, 2, 3, 11, 100].map(count => t('utils.minutes', { count })))
      .toEqual(['دقيقة واحدة', 'دقيقتان', '3 دقائق', '11 دقيقة', '100 دقيقة'])
    expect(t('utils.inMinutes', { count: 2 })).toBe('بعد دقيقتين')
    expect(t('utils.inHoursMinutes', { hours: 2, minutes: 3 })).toBe('بعد ساعتين و3 دقائق')
    expect(t('utils.inHoursMinutes', { hours: 1, minutes: 2 })).toBe('بعد ساعة واحدة ودقيقتين')
    expect(t('main.miniBreakIn', { seconds: 10 })).toBe('استراحة قصيرة بعد 10 ثوانٍ')
    expect(t('prayer.soon', { name: t('prayer.asr'), seconds: 30 })).toBe('صلاة العصر بعد 30 ثانية')
  })
})
