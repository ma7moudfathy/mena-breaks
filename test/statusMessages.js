import { beforeAll, describe, expect, it } from 'vitest'
import i18next from 'i18next'
import StatusMessages from '../app/utils/statusMessages.js'

const resources = {
  ar: {
    translation: {
      prayer: {
        asr: 'العصر',
        jumuah: 'الجمعة'
      },
      statusMessages: {
        paused: 'الاستراحات متوقفة',
        indefinitely: 'حتى تستأنفها',
        dndMode: 'وضع «عدم الإزعاج» مفعّل',
        appExclusion: 'بسبب تطبيق مستثنى',
        nextLongBreak: 'الاستراحة الطويلة القادمة',
        nextMiniBreak: 'الاستراحة القصيرة القادمة',
        afterMiniBreak_one: 'بعد استراحة قصيرة واحدة',
        afterMiniBreak_two: 'بعد استراحتين قصيرتين',
        afterMiniBreak_few: 'بعد {{count}} استراحات قصيرة',
        afterMiniBreak_many: 'بعد {{count}} استراحة قصيرة',
        afterMiniBreak_other: 'بعد {{count}} استراحة قصيرة',
        resuming: 'تعود',
        nextPrayerBreak: 'الاستراحة القادمة مع صلاة {{name}} {{time}}',
        outsideWorkHours: 'أنت خارج ساعات العمل. تبدأ الاستراحات {{day}} {{time}}.'
      },
      utils: {
        inMinutes_zero: 'بعد أقل من دقيقة',
        inMinutes_one: 'بعد دقيقة واحدة',
        inMinutes_two: 'بعد دقيقتين',
        inMinutes_few: 'بعد {{count}} دقائق',
        inMinutes_many: 'بعد {{count}} دقيقة',
        inMinutes_other: 'بعد {{count}} دقيقة',
        inHours_one: 'بعد ساعة واحدة',
        inHours_two: 'بعد ساعتين',
        inHours_few: 'بعد {{count}} ساعات',
        inHours_many: 'بعد {{count}} ساعة',
        inHours_other: 'بعد {{count}} ساعة',
        andMinutes_one: ' ودقيقة واحدة',
        andMinutes_two: ' ودقيقتين',
        andMinutes_few: ' و{{count}} دقائق',
        andMinutes_many: ' و{{count}} دقيقة',
        andMinutes_other: ' و{{count}} دقيقة',
        inHoursMinutes: '$t(utils.inHours, {"count": {{hours}} })$t(utils.andMinutes, {"count": {{minutes}} })'
      }
    }
  },
  en: {
    translation: {
      prayer: {
        asr: 'Asr',
        jumuah: 'Jumuah'
      },
      statusMessages: {
        paused: 'Breaks are paused',
        indefinitely: 'until you resume',
        dndMode: 'Do Not Disturb is on',
        appExclusion: 'Excluded app is open',
        nextLongBreak: 'Next long break',
        nextMiniBreak: 'Next short break',
        afterMiniBreak_one: 'after {{count}} short break',
        afterMiniBreak_other: 'after {{count}} short breaks',
        resuming: 'back',
        nextPrayerBreak: 'Next break with {{name}} prayer {{time}}',
        outsideWorkHours: 'You are outside work hours. Breaks start {{day}} {{time}}.'
      },
      utils: {
        inMinutes_zero: 'in less than a minute',
        inMinutes_one: 'in {{count}} minute',
        inMinutes_other: 'in {{count}} minutes',
        inHours_one: 'in {{count}} hour',
        inHours_other: 'in {{count}} hours',
        andMinutes_one: ' and {{count}} minute',
        andMinutes_other: ' and {{count}} minutes',
        inHoursMinutes: '$t(utils.inHours, {"count": {{hours}} })$t(utils.andMinutes, {"count": {{minutes}} })'
      }
    }
  }
}

function makePlanner (overrides = {}) {
  return {
    scheduler: { reference: 'startMiniBreak', timeLeft: 1200000 },
    dndManager: { isOnDnd: false },
    appExclusionsManager: { isSchedulerCleared: false },
    timeToNextBreak: 1200000,
    isPaused: false,
    breakNumber: 1,
    scheduledPrayer: null,
    nextWorkStart: null,
    ...overrides
  }
}

describe('StatusMessages', () => {
  let i18nAr
  let i18nEn

  beforeAll(async () => {
    i18nAr = i18next.createInstance()
    await i18nAr.init({ lng: 'ar', resources })
    i18nEn = i18next.createInstance()
    await i18nEn.init({ lng: 'en', resources })
  })

  it('returns empty string during mini, long and prayer breaks', () => {
    const settings = { get: (k) => k === 'language' ? 'ar' : 2 }
    for (const ref of ['finishMiniBreak', 'finishLongBreak', 'finishPrayerBreak']) {
      const msg = new StatusMessages({
        breakPlanner: makePlanner({ scheduler: { reference: ref, timeLeft: 10000 } }),
        settings,
        i18next: i18nAr
      }).trayMessage
      expect(msg).toBe('')
    }
  })

  it('shows next prayer break with prayer name and clock time (including Jumuah)', () => {
    const settings = { get: (k) => k === 'language' ? 'ar' : 2 }
    const asrMsg = new StatusMessages({
      breakPlanner: makePlanner({
        scheduler: { reference: 'startPrayerBreakNotification', timeLeft: 600000 },
        scheduledPrayer: { key: 'asr', time: '14:50', isJumuah: false }
      }),
      settings,
      i18next: i18nAr
    }).trayMessage
    expect(asrMsg).toBe('الاستراحة القادمة مع صلاة العصر 14:50')

    const jumuahMsg = new StatusMessages({
      breakPlanner: makePlanner({
        scheduler: { reference: 'startPrayerBreak', timeLeft: 600000 },
        scheduledPrayer: { key: 'dhuhr', time: '11:52', isJumuah: true }
      }),
      settings,
      i18next: i18nAr
    }).trayMessage
    expect(jumuahMsg).toBe('الاستراحة القادمة مع صلاة الجمعة 11:52')
  })

  it('shows outside work hours message with localized weekday and start time', () => {
    const arMsg = new StatusMessages({
      breakPlanner: makePlanner({
        scheduler: { reference: 'waitForWorkHours', timeLeft: 3600000 },
        nextWorkStart: { weekday: 0, time: '09:00' }
      }),
      settings: { get: (k) => k === 'language' ? 'ar' : 2 },
      i18next: i18nAr
    }).trayMessage
    expect(arMsg).toContain('09:00')
    expect(arMsg).toContain('الأحد')

    const enMsg = new StatusMessages({
      breakPlanner: makePlanner({
        scheduler: { reference: 'waitForWorkHours', timeLeft: 3600000 },
        nextWorkStart: { weekday: 0, time: '09:00' }
      }),
      settings: { get: (k) => k === 'language' ? 'en' : 2 },
      i18next: i18nEn
    }).trayMessage
    expect(enMsg).toBe('You are outside work hours. Breaks start Sunday 09:00.')
  })

  it('formats normal mini break and timed pause using i18next plurals', () => {
    const miniMsg = new StatusMessages({
      breakPlanner: makePlanner({
        scheduler: { reference: 'startMiniBreak', timeLeft: 120000 },
        timeToNextBreak: 120000,
        breakNumber: 1
      }),
      settings: { get: (k) => ({ language: 'ar', longBreak: true, longBreakInterval: 2 })[k] },
      i18next: i18nAr
    }).trayMessage
    expect(miniMsg).toBe('الاستراحة القصيرة القادمة بعد دقيقتين\nالاستراحة الطويلة القادمة بعد استراحتين قصيرتين')

    const pausedMsg = new StatusMessages({
      breakPlanner: makePlanner({
        isPaused: true,
        scheduler: { reference: 'resumeBreaks', timeLeft: 5400000 }
      }),
      settings: { get: (k) => k === 'language' ? 'en' : 2 },
      i18next: i18nEn
    }).trayMessage
    expect(pausedMsg).toBe('Breaks are paused - back in 1 hour and 30 minutes')
  })
})
