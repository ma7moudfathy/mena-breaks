import { Coordinates, CalculationMethod, Madhab, PrayerTimes } from 'adhan'
import { DateTime } from 'luxon'
import { CITIES, getCityById, isValidCityId } from './cities.js'

const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
const HOLD_WINDOW_MS = 15 * 60 * 1000
const PRAYER_LATE_LIMIT_MS = 10 * 60 * 1000
const PRAYER_POSTPONE_MS = 5 * 60 * 1000
const WEEKDAY_MAP = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

const partsFormatterCache = new Map()
const hmFormatterCache = new Map()

function getPartsFormatter (tz) {
  if (!partsFormatterCache.has(tz)) {
    partsFormatterCache.set(tz, new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }))
  }
  return partsFormatterCache.get(tz)
}

function getHmFormatter (tz) {
  if (!hmFormatterCache.has(tz)) {
    hmFormatterCache.set(tz, new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      numberingSystem: 'latn'
    }))
  }
  return hmFormatterCache.get(tz)
}

function toMs (now) {
  return now instanceof Date ? now.getTime() : Number(now)
}

function getCityDateParts (now, tz) {
  const parts = getPartsFormatter(tz).formatToParts(new Date(toMs(now)))
  const map = {}
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value
  }
  const year = Number(map.year)
  const month = Number(map.month)
  const day = Number(map.day)
  const rawHour = Number(map.hour)
  const hour = rawHour === 24 ? 0 : rawHour
  const minute = Number(map.minute)
  const second = Number(map.second)
  const weekday = WEEKDAY_MAP[map.weekday]
  const dateKey = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  return { year, month, day, weekday, hour, minute, second, dateKey }
}

function formatCityTime (now, tz) {
  const formatted = getHmFormatter(tz).format(new Date(toMs(now)))
  return formatted.startsWith('24:') ? `00:${formatted.slice(3)}` : formatted
}

function addCalendarDays (year, month, day, delta) {
  const d = new Date(Date.UTC(year, month - 1, day + delta))
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay()
  }
}

function wallClockToMs (year, month, day, hour, minute, tz) {
  return DateTime.fromObject(
    { year, month, day, hour, minute, second: 0, millisecond: 0 },
    { zone: tz }
  ).toMillis()
}

function parseHHMM (value) {
  if (typeof value !== 'string') return null
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim())
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

function buildCalculationParams (city, { ramadanMode = false, prayerOffset = 0 } = {}) {
  const params = city.method === 'Other'
    ? CalculationMethod.Other()
    : CalculationMethod[city.method]()
  if (city.fajrAngle !== undefined) params.fajrAngle = city.fajrAngle
  if (city.ishaAngle !== undefined) params.ishaAngle = city.ishaAngle
  params.madhab = Madhab.Shafi

  const offset = Number.isInteger(prayerOffset) ? Math.max(-30, Math.min(30, prayerOffset)) : 0
  for (const key of PRAYER_KEYS) {
    params.adjustments[key] = (city.adjustments?.[key] || 0) + offset
  }
  if (ramadanMode && city.saudiRamadanIsha) {
    params.adjustments.isha += 30
  }
  return params
}

function getPrayerTimesForDate (city, year, month, day, { ramadanMode = false, prayerOffset = 0 } = {}) {
  const coords = new Coordinates(city.lat, city.lon)
  const params = buildCalculationParams(city, { ramadanMode, prayerOffset })
  // Use noon in local Date so getFullYear/getMonth/getDate always match (year, month, day) even across local DST gaps
  const dateForAdhan = new Date(year, month - 1, day, 12, 0, 0)
  const pt = new PrayerTimes(coords, dateForAdhan, params)
  const dateKey = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()

  const prayers = PRAYER_KEYS.map((key) => {
    const timeMs = pt[key].getTime()
    return {
      key,
      id: `${dateKey}:${key}`,
      timeMs,
      time: formatCityTime(timeMs, city.tz),
      isJumuah: key === 'dhuhr' && weekday === 5
    }
  })

  return { dateKey, weekday, prayers }
}

function getPrayersAroundNow (now, settings) {
  const ms = toMs(now)
  const city = getCityById(settings.city)
  const parts = getCityDateParts(ms, city.tz)
  const opts = {
    ramadanMode: Boolean(settings.ramadanMode),
    prayerOffset: settings.prayerOffset || 0
  }
  const prev = addCalendarDays(parts.year, parts.month, parts.day, -1)
  const next = addCalendarDays(parts.year, parts.month, parts.day, 1)
  return {
    city,
    parts,
    yesterday: getPrayerTimesForDate(city, prev.year, prev.month, prev.day, opts),
    today: getPrayerTimesForDate(city, parts.year, parts.month, parts.day, opts),
    tomorrow: getPrayerTimesForDate(city, next.year, next.month, next.day, opts)
  }
}

function getEffectiveWorkDays (settings, city = getCityById(settings.city)) {
  if (Array.isArray(settings.workDays)) {
    const valid = [...new Set(settings.workDays.filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b)
    if (valid.length > 0) return valid
  }
  return city.defaultWorkDays.slice()
}

function isWithinWorkHours (now, settings) {
  if (!settings.workHoursOnly) return true
  const city = getCityById(settings.city)
  const workDays = getEffectiveWorkDays(settings, city)
  if (workDays.length === 0) return false
  const startMin = parseHHMM(settings.workStart ?? '09:00')
  const endMin = parseHHMM(settings.workEnd ?? '17:00')
  if (startMin === null || endMin === null) return true

  const parts = getCityDateParts(now, city.tz)
  const currentMin = parts.hour * 60 + parts.minute + parts.second / 60

  if (startMin === endMin) {
    return workDays.includes(parts.weekday)
  }
  if (startMin < endMin) {
    return workDays.includes(parts.weekday) && currentMin >= startMin && currentMin < endMin
  }
  // Overnight shift (end before start means past midnight)
  const prevWeekday = (parts.weekday + 6) % 7
  return (workDays.includes(parts.weekday) && currentMin >= startMin) ||
    (workDays.includes(prevWeekday) && currentMin < endMin)
}

function getNextWorkStart (now, settings) {
  const ms = toMs(now)
  const city = getCityById(settings.city)
  const workDays = getEffectiveWorkDays(settings, city)
  const startMin = parseHHMM(settings.workStart ?? '09:00')
  if (workDays.length === 0 || startMin === null) return null

  const startHour = Math.floor(startMin / 60)
  const startMinute = startMin % 60
  const parts = getCityDateParts(ms, city.tz)

  for (let delta = 0; delta <= 7; delta++) {
    const d = addCalendarDays(parts.year, parts.month, parts.day, delta)
    if (!workDays.includes(d.weekday)) continue
    const candidateMs = wallClockToMs(d.year, d.month, d.day, startHour, startMinute, city.tz)
    if (candidateMs > ms) {
      return {
        timeMs: candidateMs,
        weekday: d.weekday,
        time: settings.workStart
      }
    }
  }
  return null
}

function getCurrentWorkEnd (now, settings) {
  const ms = toMs(now)
  const city = getCityById(settings.city)
  const startMin = parseHHMM(settings.workStart ?? '09:00')
  const endMin = parseHHMM(settings.workEnd ?? '17:00')
  if (startMin === null || endMin === null || startMin === endMin) return null

  const endHour = Math.floor(endMin / 60)
  const endMinute = endMin % 60
  const parts = getCityDateParts(ms, city.tz)
  const currentMin = parts.hour * 60 + parts.minute + parts.second / 60

  if (startMin < endMin) {
    const endMs = wallClockToMs(parts.year, parts.month, parts.day, endHour, endMinute, city.tz)
    return endMs > ms ? endMs : null
  }
  // Overnight shift: if before endMin, ends today; if >= startMin, ends tomorrow
  const dayOffset = currentMin < endMin ? 0 : 1
  const d = addCalendarDays(parts.year, parts.month, parts.day, dayOffset)
  const endMs = wallClockToMs(d.year, d.month, d.day, endHour, endMinute, city.tz)
  return endMs > ms ? endMs : null
}

function isRamadanFastingWindow (now, settings) {
  if (!settings.ramadanMode) return false
  const ms = toMs(now)
  const { today } = getPrayersAroundNow(ms, settings)
  const fajr = today.prayers.find(p => p.key === 'fajr')
  const maghrib = today.prayers.find(p => p.key === 'maghrib')
  return ms >= fajr.timeMs && ms < maghrib.timeMs
}

function getPastPrayerIds (now, settings) {
  const ms = toMs(now)
  const { yesterday, today } = getPrayersAroundNow(ms, settings)
  const ids = []
  for (const p of [...yesterday.prayers, ...today.prayers]) {
    if (p.timeMs <= ms) ids.push(p.id)
  }
  return ids
}

function getPrayerInfo (now, settings, i18next) {
  const ms = toMs(now)
  const { city, today } = getPrayersAroundNow(ms, settings)
  // after Isha the next one is Fajr
  const nextPrayer = today.prayers.find(p => p.timeMs > ms) || today.prayers[0]
  return {
    cities: CITIES.map(({ id, ar, en, countryAr, countryEn, confirmed }) => ({
      id,
      ar,
      en,
      countryAr,
      countryEn,
      confirmed
    })),
    times: today.prayers.map(p => ({
      key: p.key,
      label: i18next.t(p.isJumuah ? 'prayer.jumuah' : `prayer.${p.key}`),
      time: p.time,
      next: nextPrayer.key === p.key
    })),
    workDays: getEffectiveWorkDays(settings, city)
  }
}

/**
 * Unified scheduling decision for BreaksPlanner.
 * Decides among:
 * - { type: 'waitForWorkHours', delayMs, nextWorkStart }
 * - { type: 'waitForWorkEnd', delayMs }
 * - { type: 'prayerBreak', delayMs, prayer, heldBreak, immediate }
 * - { type: 'miniBreak' | 'longBreak', delayMs }
 */
function decideNextSchedule ({
  now,
  settings,
  candidateType, // 'miniBreak' | 'longBreak' | 'prayerBreak' | null
  candidateDelayMs,
  handledPrayerIds = new Set(),
  postponedPrayer = null
}) {
  const ms = toMs(now)

  // 1. Outside work hours -> wait until next work start
  if (settings.workHoursOnly && !isWithinWorkHours(ms, settings)) {
    const nextWorkStart = getNextWorkStart(ms, settings)
    if (nextWorkStart) {
      return {
        type: 'waitForWorkHours',
        delayMs: Math.max(0, nextWorkStart.timeMs - ms),
        nextWorkStart
      }
    }
  }

  // 2. Postponed prayer break returns after 5 minutes (if still in work hours)
  if (candidateType === 'prayerBreak' && postponedPrayer) {
    const dueAt = ms + candidateDelayMs
    if (settings.workHoursOnly && !isWithinWorkHours(dueAt, settings)) {
      const workEndMs = getCurrentWorkEnd(ms, settings)
      if (workEndMs && workEndMs > ms) {
        return { type: 'waitForWorkEnd', delayMs: workEndMs - ms }
      }
      const nextWorkStart = getNextWorkStart(ms, settings)
      if (nextWorkStart) {
        return {
          type: 'waitForWorkHours',
          delayMs: Math.max(0, nextWorkStart.timeMs - ms),
          nextWorkStart
        }
      }
    }
    return {
      type: 'prayerBreak',
      delayMs: Math.max(0, candidateDelayMs),
      prayer: postponedPrayer,
      heldBreak: Boolean(postponedPrayer.heldBreak),
      immediate: false
    }
  }

  // 3. Prayer-aware checks (only when prayerBreaks is enabled)
  if (settings.prayerBreaks) {
    const { yesterday, today, tomorrow } = getPrayersAroundNow(ms, settings)
    const allPrayers = [...yesterday.prayers, ...today.prayers, ...tomorrow.prayers]

    // 3a. Did a prayer arrive while a break was on screen (within 10 min late limit)?
    const recentUnhandled = allPrayers.find(p =>
      !handledPrayerIds.has(p.id) &&
      p.timeMs <= ms &&
      (ms - p.timeMs) <= PRAYER_LATE_LIMIT_MS &&
      (!settings.workHoursOnly || isWithinWorkHours(p.timeMs, settings))
    )
    if (recentUnhandled) {
      return {
        type: 'prayerBreak',
        delayMs: 0,
        prayer: recentUnhandled,
        heldBreak: false,
        immediate: true
      }
    }

    // 3b. Next upcoming unhandled prayer (within work hours if workHoursOnly is on)
    const nextPrayer = allPrayers.find(p =>
      !handledPrayerIds.has(p.id) &&
      p.timeMs > ms &&
      (!settings.workHoursOnly || isWithinWorkHours(p.timeMs, settings))
    )

    if (nextPrayer) {
      const hasNormal = Boolean(candidateType && Number.isFinite(candidateDelayMs))
      const normalAt = hasNormal ? ms + candidateDelayMs : Infinity
      const prayerWithinCurrentShift = !settings.workHoursOnly || (() => {
        const workEndMs = getCurrentWorkEnd(ms, settings)
        return workEndMs === null || nextPrayer.timeMs < workEndMs
      })()

      if (prayerWithinCurrentShift) {
        if (nextPrayer.timeMs < normalAt) {
          // Prayer arrives before the normal break -> prayer break runs even when nothing was held
          return {
            type: 'prayerBreak',
            delayMs: Math.max(0, nextPrayer.timeMs - ms),
            prayer: nextPrayer,
            heldBreak: false,
            immediate: false
          }
        }
        if (hasNormal && (nextPrayer.timeMs - normalAt) <= HOLD_WINDOW_MS) {
          // Normal break lands in the 15 minutes before prayer -> hold it for the prayer break
          return {
            type: 'prayerBreak',
            delayMs: Math.max(0, nextPrayer.timeMs - ms),
            prayer: nextPrayer,
            heldBreak: true,
            immediate: false
          }
        }
      }
    }
  }

  // 4. Normal break (check it does not start outside work hours)
  if (candidateType && Number.isFinite(candidateDelayMs)) {
    const normalAt = ms + candidateDelayMs
    if (settings.workHoursOnly && !isWithinWorkHours(normalAt, settings)) {
      const workEndMs = getCurrentWorkEnd(ms, settings)
      if (workEndMs && workEndMs > ms) {
        return { type: 'waitForWorkEnd', delayMs: workEndMs - ms }
      }
      const nextWorkStart = getNextWorkStart(ms, settings)
      if (nextWorkStart) {
        return {
          type: 'waitForWorkHours',
          delayMs: Math.max(0, nextWorkStart.timeMs - ms),
          nextWorkStart
        }
      }
    }
    return {
      type: candidateType,
      delayMs: Math.max(0, candidateDelayMs)
    }
  }

  return null
}

const REPLAN_SETTING_KEYS = new Set([
  'city',
  'prayerBreaks',
  'prayerBreakDuration',
  'prayerOffset',
  'ramadanMode',
  'workHoursOnly',
  'workDays',
  'workStart',
  'workEnd'
])

function validateSetting (key, value) {
  switch (key) {
    case 'language':
      return value === 'ar' || value === 'en'
    case 'city':
      return isValidCityId(value)
    case 'prayerBreaks':
    case 'ramadanMode':
    case 'workHoursOnly':
      return typeof value === 'boolean'
    case 'prayerBreakDuration':
      return Number.isInteger(value) && value >= 60000 && value <= 3600000
    case 'prayerOffset':
      return Number.isInteger(value) && value >= -30 && value <= 30
    case 'workDays':
      if (value === null) return true
      if (!Array.isArray(value) || value.length === 0) return false
      return value.every(d => Number.isInteger(d) && d >= 0 && d <= 6)
    case 'workStart':
    case 'workEnd':
      return parseHHMM(value) !== null
    case 'trayIconStyle':
      return value === 'default' || value === 'time'
    default:
      return true
  }
}

export {
  PRAYER_KEYS,
  HOLD_WINDOW_MS,
  PRAYER_LATE_LIMIT_MS,
  PRAYER_POSTPONE_MS,
  REPLAN_SETTING_KEYS,
  getCityDateParts,
  formatCityTime,
  parseHHMM,
  getPrayerTimesForDate,
  getPrayersAroundNow,
  getEffectiveWorkDays,
  isWithinWorkHours,
  getNextWorkStart,
  getCurrentWorkEnd,
  isRamadanFastingWindow,
  getPastPrayerIds,
  getPrayerInfo,
  decideNextSchedule,
  validateSetting
}
