import { formatTimeIn } from './utils.js'

function formatWeekday (weekday, locale) {
  // 2026-01-04 is a Sunday (day 0)
  const date = new Date(Date.UTC(2026, 0, 4 + weekday))
  return new Intl.DateTimeFormat(locale || 'ar', {
    weekday: 'long',
    timeZone: 'UTC'
  }).format(date)
}

class StatusMessages {
  constructor ({ breakPlanner, settings, i18next }) {
    this.reference = breakPlanner.scheduler?.reference ?? null
    this.doNotDisturb = breakPlanner.dndManager.isOnDnd
    this.appExclusionPause = breakPlanner.appExclusionsManager.isSchedulerCleared
    this.timeLeft = breakPlanner.scheduler?.timeLeft ?? false
    this.timeToNextBreak = breakPlanner.timeToNextBreak
    this.isPaused = breakPlanner.isPaused
    this.breakNumber = breakPlanner.breakNumber
    this.scheduledPrayer = breakPlanner.scheduledPrayer || null
    this.nextWorkStart = breakPlanner.nextWorkStart || null
    this.settings = settings
    this.i18next = i18next
  }

  get trayMessage () {
    let message = ''
    if (
      this.reference === 'finishMiniBreak' ||
      this.reference === 'finishLongBreak' ||
      this.reference === 'finishPrayerBreak'
    ) {
      return message
    }

    const language = this.settings.get('language')

    if (this.isPaused) {
      if (this.timeLeft) {
        message += this.i18next.t('statusMessages.paused') + ' - ' +
          this.i18next.t('statusMessages.resuming') + ' ' +
          formatTimeIn(this.timeLeft, language, this.i18next)
        return message
      } else {
        message += this.i18next.t('statusMessages.paused') + ' ' +
          this.i18next.t('statusMessages.indefinitely')
        return message
      }
    }

    if (this.doNotDisturb) {
      message += this.i18next.t('statusMessages.paused') + ' - ' + this.i18next.t('statusMessages.dndMode')
      return message
    }

    if (this.appExclusionPause) {
      message += this.i18next.t('statusMessages.paused') + ' - ' + this.i18next.t('statusMessages.appExclusion')
      return message
    }

    if (this.reference === 'waitForWorkHours' && this.nextWorkStart) {
      const day = formatWeekday(this.nextWorkStart.weekday, language)
      return this.i18next.t('statusMessages.outsideWorkHours', {
        day,
        time: this.nextWorkStart.time
      })
    }

    if ((this.reference === 'startPrayerBreak' || this.reference === 'startPrayerBreakNotification') && this.scheduledPrayer) {
      const nameKey = this.scheduledPrayer.isJumuah ? 'prayer.jumuah' : `prayer.${this.scheduledPrayer.key}`
      const name = this.i18next.t(nameKey)
      return this.i18next.t('statusMessages.nextPrayerBreak', {
        name,
        time: this.scheduledPrayer.time
      })
    }

    const longBreakInterval = this.settings.get('longBreakInterval') + 1
    const breakNumber = this.breakNumber % longBreakInterval

    if (this.reference === 'startLongBreak' || this.reference === 'startLongBreakNotification') {
      message += this.i18next.t('statusMessages.nextLongBreak') + ' ' +
        formatTimeIn(this.timeToNextBreak, language, this.i18next)
      return message
    }

    if (this.reference === 'startMiniBreak' || this.reference === 'startMiniBreakNotification') {
      message += this.i18next.t('statusMessages.nextMiniBreak') + ' ' +
        formatTimeIn(this.timeToNextBreak, language, this.i18next)
      if (this.settings.get('longBreak')) {
        message += '\n' + this.i18next.t('statusMessages.nextLongBreak') + ' ' +
          this.i18next.t('statusMessages.afterMiniBreak', { count: longBreakInterval - breakNumber })
      }
      return message
    }

    return message
  }
}

export default StatusMessages
