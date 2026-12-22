import { describe, expect, it } from 'vitest'
import i18next from 'i18next'
import { CITIES, getCityById, isValidCityId, defaultCityForTimeZone } from '../app/utils/cities.js'
import {
  getPrayerTimesForDate,
  getEffectiveWorkDays,
  isWithinWorkHours,
  getNextWorkStart,
  isRamadanFastingWindow,
  getPrayerInfo,
  validateSetting
} from '../app/utils/prayerSchedule.js'

function hhmmToMinutes (hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

function expectTimesWithin (actualList, expectedList, toleranceMinutes) {
  expect(actualList).toHaveLength(expectedList.length)
  actualList.forEach((actual, i) => {
    const diff = Math.abs(hhmmToMinutes(actual) - hhmmToMinutes(expectedList[i]))
    expect(diff, `prayer index ${i}: actual ${actual} vs expected ${expectedList[i]}`).toBeLessThanOrEqual(toleranceMinutes)
  })
}

describe('cities catalog', () => {
  it('contains all expected MENA cities with valid metadata and weekend defaults', () => {
    expect(CITIES.length).toBeGreaterThanOrEqual(48)
    const ids = new Set(CITIES.map(c => c.id))
    expect(ids.size).toBe(CITIES.length)

    const satSunCountries = new Set(['AE', 'MA', 'TN', 'LB'])
    for (const city of CITIES) {
      expect(typeof city.ar).toBe('string')
      expect(typeof city.en).toBe('string')
      expect(typeof city.countryAr).toBe('string')
      expect(typeof city.countryEn).toBe('string')
      expect(typeof city.confirmed).toBe('boolean')
      expect(city.lat).toBeGreaterThan(-90)
      expect(city.lat).toBeLessThan(90)
      expect(city.lon).toBeGreaterThan(-180)
      expect(city.lon).toBeLessThan(180)
      if (satSunCountries.has(city.countryCode)) {
        expect(city.defaultWorkDays).toEqual([1, 2, 3, 4, 5])
      } else {
        expect(city.defaultWorkDays).toEqual([0, 1, 2, 3, 4])
      }
      if (city.countryCode === 'MA') {
        expect(city.tz).toBe('UTC')
      }
    }
  })

  it('maps time zones to default cities and falls back to riyadh', () => {
    expect(defaultCityForTimeZone('Africa/Cairo')).toBe('cairo')
    expect(defaultCityForTimeZone('Asia/Dubai')).toBe('dubai')
    expect(defaultCityForTimeZone('Africa/Casablanca')).toBe('casablanca')
    expect(defaultCityForTimeZone('America/Los_Angeles')).toBe('riyadh')
    expect(isValidCityId('cairo')).toBe(true)
    expect(isValidCityId('unknown-city')).toBe(false)
    expect(getCityById('unknown-city').id).toBe('riyadh')
  })
})

describe('prayer times (frozen check 1)', () => {
  it('matches Riyadh 2026-12-22 within 1 minute', () => {
    const day = getPrayerTimesForDate(getCityById('riyadh'), 2026, 12, 22)
    expectTimesWithin(day.prayers.map(p => p.time), ['05:10', '11:52', '14:50', '17:10', '18:40'], 1)
  })

  it('matches Cairo 2026-12-22 within 1 minute', () => {
    const day = getPrayerTimesForDate(getCityById('cairo'), 2026, 12, 22)
    expectTimesWithin(day.prayers.map(p => p.time), ['05:14', '11:55', '14:41', '17:00', '18:23'], 1)
  })

  it('matches Dubai 2026-12-22 within 1 minute', () => {
    const day = getPrayerTimesForDate(getCityById('dubai'), 2026, 12, 22)
    expectTimesWithin(day.prayers.map(p => p.time), ['05:38', '12:20', '15:16', '17:38', '18:57'], 1)
  })

  it('matches Riyadh 2027-02-10 Ramadan Isha 19:44 within 1 minute', () => {
    const normal = getPrayerTimesForDate(getCityById('riyadh'), 2027, 2, 10, { ramadanMode: false })
    const ramadan = getPrayerTimesForDate(getCityById('riyadh'), 2027, 2, 10, { ramadanMode: true })
    const ishaNormal = normal.prayers.find(p => p.key === 'isha').time
    const ishaRamadan = ramadan.prayers.find(p => p.key === 'isha').time
    expect(hhmmToMinutes(ishaRamadan) - hhmmToMinutes(ishaNormal)).toBe(30)
    expectTimesWithin([ishaRamadan], ['19:44'], 1)
  })

  it('does not shift Isha in Ramadan mode for non-Saudi cities', () => {
    const normal = getPrayerTimesForDate(getCityById('cairo'), 2027, 2, 10, { ramadanMode: false })
    const ramadan = getPrayerTimesForDate(getCityById('cairo'), 2027, 2, 10, { ramadanMode: true })
    expect(ramadan.prayers.map(p => p.time)).toEqual(normal.prayers.map(p => p.time))
  })

  it('matches Casablanca 2026-12-22 within 2 minutes (permanent UTC+0)', () => {
    const day = getPrayerTimesForDate(getCityById('casablanca'), 2026, 12, 22)
    expectTimesWithin(day.prayers.map(p => p.time), ['05:57', '12:34', '15:09', '17:32', '18:51'], 2)
  })

  it('matches Tunis 2026-12-22 within 2 minutes', () => {
    const day = getPrayerTimesForDate(getCityById('tunis'), 2026, 12, 22)
    expectTimesWithin(day.prayers.map(p => p.time), ['05:55', '12:25', '14:49', '17:10', '18:41'], 2)
  })

  it('applies prayerOffset to all five prayers and marks Friday dhuhr as Jumuah', () => {
    // 2026-12-25 is a Friday
    const base = getPrayerTimesForDate(getCityById('riyadh'), 2026, 12, 25, { prayerOffset: 0 })
    const shifted = getPrayerTimesForDate(getCityById('riyadh'), 2026, 12, 25, { prayerOffset: 5 })
    expect(base.prayers.find(p => p.key === 'dhuhr').isJumuah).toBe(true)
    expect(base.prayers.find(p => p.key === 'asr').isJumuah).toBe(false)
    base.prayers.forEach((p, idx) => {
      expect(shifted.prayers[idx].timeMs - p.timeMs).toBe(5 * 60 * 1000)
    })
  })
})

describe('prayer info bridge payload', () => {
  it('returns cities, today times with next marked, Friday Jumuah label, and effective workDays', async () => {
    const i18n = i18next.createInstance()
    await i18n.init({
      lng: 'en',
      resources: {
        en: {
          translation: {
            prayer: {
              fajr: 'Fajr',
              dhuhr: 'Dhuhr',
              asr: 'Asr',
              maghrib: 'Maghrib',
              isha: 'Isha',
              jumuah: 'Jumuah'
            }
          }
        }
      }
    })

    // Friday 2026-12-25 10:00 in Dubai (+04:00)
    const now = Date.parse('2026-12-25T10:00:00+04:00')
    const info = getPrayerInfo(now, { city: 'dubai', workDays: null, ramadanMode: false, prayerOffset: 0 }, i18n)
    expect(info.cities.length).toBe(CITIES.length)
    expect(info.cities[0]).toHaveProperty('id')
    expect(info.cities[0]).toHaveProperty('ar')
    expect(info.cities[0]).toHaveProperty('en')
    expect(info.cities[0]).toHaveProperty('countryAr')
    expect(info.cities[0]).toHaveProperty('countryEn')
    expect(info.cities[0]).toHaveProperty('confirmed')
    expect(info.workDays).toEqual([1, 2, 3, 4, 5])
    expect(info.times).toHaveLength(5)
    expect(info.times[1].key).toBe('dhuhr')
    expect(info.times[1].label).toBe('Jumuah')
    expect(info.times[1].next).toBe(true)
    expect(info.times.filter(t => t.next)).toHaveLength(1)
  })
})

describe('work hours and Ramadan fasting window', () => {
  it('handles normal daytime work hours and country default work days in city timezone', () => {
    const settings = {
      city: 'riyadh',
      workHoursOnly: true,
      workDays: null,
      workStart: '09:00',
      workEnd: '17:00'
    }
    expect(getEffectiveWorkDays(settings)).toEqual([0, 1, 2, 3, 4])
    // Tuesday 2026-12-22 10:00 Riyadh (+03:00) -> inside
    expect(isWithinWorkHours(Date.parse('2026-12-22T10:00:00+03:00'), settings)).toBe(true)
    // Tuesday 2026-12-22 17:00 Riyadh -> outside (half-open)
    expect(isWithinWorkHours(Date.parse('2026-12-22T17:00:00+03:00'), settings)).toBe(false)
    // Friday 2026-12-25 11:00 Riyadh -> outside
    expect(isWithinWorkHours(Date.parse('2026-12-25T11:00:00+03:00'), settings)).toBe(false)

    const nextStart = getNextWorkStart(Date.parse('2026-12-25T11:00:00+03:00'), settings)
    // Next work day after Friday is Sunday 2026-12-27 09:00+03:00
    expect(nextStart.weekday).toBe(0)
    expect(nextStart.time).toBe('09:00')
    expect(nextStart.timeMs).toBe(Date.parse('2026-12-27T09:00:00+03:00'))
  })

  it('handles overnight work hours when workEnd is before workStart', () => {
    const settings = {
      city: 'cairo',
      workHoursOnly: true,
      workDays: [0, 1, 2, 3, 4], // Sun-Thu
      workStart: '22:00',
      workEnd: '06:00'
    }
    // Thursday 2026-12-24 23:00 Cairo (+02:00) -> inside
    expect(isWithinWorkHours(Date.parse('2026-12-24T23:00:00+02:00'), settings)).toBe(true)
    // Friday 2026-12-25 02:30 Cairo (+02:00) -> inside (continuation of Thursday night shift)
    expect(isWithinWorkHours(Date.parse('2026-12-25T02:30:00+02:00'), settings)).toBe(true)
    // Friday 2026-12-25 06:00 Cairo -> outside
    expect(isWithinWorkHours(Date.parse('2026-12-25T06:00:00+02:00'), settings)).toBe(false)
    // Friday 2026-12-25 23:00 Cairo -> outside (Friday is not a work day)
    expect(isWithinWorkHours(Date.parse('2026-12-25T23:00:00+02:00'), settings)).toBe(false)
    // Saturday 2026-12-26 02:00 Cairo -> outside (yesterday was Friday)
    expect(isWithinWorkHours(Date.parse('2026-12-26T02:00:00+02:00'), settings)).toBe(false)
  })

  it('detects Ramadan fasting window strictly from Fajr until Maghrib', () => {
    const settings = { city: 'cairo', ramadanMode: true, prayerOffset: 0 }
    // Cairo 2026-12-22: Fajr 05:14, Maghrib 17:00 (+02:00)
    expect(isRamadanFastingWindow(Date.parse('2026-12-22T05:10:00+02:00'), settings)).toBe(false)
    expect(isRamadanFastingWindow(Date.parse('2026-12-22T05:15:00+02:00'), settings)).toBe(true)
    expect(isRamadanFastingWindow(Date.parse('2026-12-22T16:59:00+02:00'), settings)).toBe(true)
    expect(isRamadanFastingWindow(Date.parse('2026-12-22T17:01:00+02:00'), settings)).toBe(false)
    expect(isRamadanFastingWindow(Date.parse('2026-12-22T12:00:00+02:00'), { ...settings, ramadanMode: false })).toBe(false)
  })
})

describe('settings validation', () => {
  it('validates allowed settings and rejects invalid values', () => {
    expect(validateSetting('language', 'ar')).toBe(true)
    expect(validateSetting('language', 'en')).toBe(true)
    expect(validateSetting('language', 'fr')).toBe(false)

    expect(validateSetting('city', 'cairo')).toBe(true)
    expect(validateSetting('city', 'atlantis')).toBe(false)

    expect(validateSetting('prayerBreaks', true)).toBe(true)
    expect(validateSetting('prayerBreaks', 'yes')).toBe(false)

    expect(validateSetting('prayerBreakDuration', 600000)).toBe(true)
    expect(validateSetting('prayerBreakDuration', 1000)).toBe(false)
    expect(validateSetting('prayerBreakDuration', 7200000)).toBe(false)

    expect(validateSetting('prayerOffset', -30)).toBe(true)
    expect(validateSetting('prayerOffset', 30)).toBe(true)
    expect(validateSetting('prayerOffset', 31)).toBe(false)
    expect(validateSetting('prayerOffset', 1.5)).toBe(false)

    expect(validateSetting('workDays', null)).toBe(true)
    expect(validateSetting('workDays', [0, 1, 2, 3, 4])).toBe(true)
    expect(validateSetting('workDays', [])).toBe(false)
    expect(validateSetting('workDays', [7])).toBe(false)

    expect(validateSetting('workStart', '09:00')).toBe(true)
    expect(validateSetting('workStart', '25:00')).toBe(false)
    expect(validateSetting('workEnd', '02:30')).toBe(true)
    expect(validateSetting('workEnd', 'bad')).toBe(false)

    expect(validateSetting('trayIconStyle', 'default')).toBe(true)
    expect(validateSetting('trayIconStyle', 'time')).toBe(true)
    expect(validateSetting('trayIconStyle', 'progress')).toBe(false)
  })
})
