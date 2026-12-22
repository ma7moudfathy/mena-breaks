import Scheduler from './utils/scheduler.js'
import EventEmitter from 'events'
import NaturalBreaksManager from './utils/naturalBreaksManager.js'
import DndManager from './utils/dndManager.js'
import AppExclusionsManager from './utils/appExclusionsManager.js'
import {
  PRAYER_POSTPONE_MS,
  decideNextSchedule,
  getPastPrayerIds
} from './utils/prayerSchedule.js'
import log from 'electron-log/main.js'

class BreaksPlanner extends EventEmitter {
  constructor (settings, { now = () => Date.now() } = {}) {
    super()
    this.settings = settings
    this._now = now
    this.breakNumber = 0
    this.postponesNumber = 0
    this.scheduler = null
    this.isPaused = false
    this.pollersSuspended = false
    this.scheduledPrayer = null
    this.activePrayer = null
    this.nextWorkStart = null
    this.handledPrayerIds = new Set()
    this._markPastPrayersHandled()

    this.naturalBreaksManager = new NaturalBreaksManager(settings)
    this.dndManager = new DndManager(settings)
    this.appExclusionsManager = new AppExclusionsManager(settings)

    this.on('miniBreakStarted', (shouldPlaySound) => {
      const interval = this.settings.get('miniBreakDuration')
      this.scheduler = new Scheduler(() => this.emit('finishMiniBreak', shouldPlaySound, true), interval, 'finishMiniBreak')
      this.scheduler.plan()
    })

    this.on('longBreakStarted', (shouldPlaySound) => {
      const interval = this.settings.get('longBreakDuration')
      this.scheduler = new Scheduler(() => this.emit('finishLongBreak', shouldPlaySound, true), interval, 'finishLongBreak')
      this.scheduler.plan()
    })

    this.on('prayerBreakStarted', (shouldPlaySound) => {
      const interval = this.settings.get('prayerBreakDuration')
      this.scheduler = new Scheduler(() => this.emit('finishPrayerBreak', shouldPlaySound, true), interval, 'finishPrayerBreak')
      this.scheduler.plan()
    })

    this.naturalBreaksManager.on('clearBreakScheduler', () => {
      if (!this.isPaused && !this.isInBreak && this.scheduler?.reference !== null) {
        this.clear()
        log.info('Stretchly: pausing breaks because of idle time')
      }
    })

    this.naturalBreaksManager.on('naturalBreakFinished', () => {
      if (!this.isPaused && !this.isInBreak && !this.dndManager.isOnDnd) {
        this.reset()
        log.info('Stretchly: resuming breaks after idle time')
        this.emit('updateToolTip')
      }
    })

    this.dndManager.on('dndStarted', () => {
      if (!this.isPaused && !this.isInBreak && this.scheduler?.reference !== null) {
        this.clear()
        log.info('Stretchly: pausing breaks for Do Not Distrub')
        this.emit('updateToolTip')
      } else {
        this.dndManager.isOnDnd = false
      }
    })

    this.dndManager.on('dndFinished', () => {
      if (!this.isPaused && !this.isInBreak) {
        this.reset({ prayersTaken: false })
        log.info('Stretchly: resuming breaks for Do Not Distrub')
        this.emit('updateToolTip')
      }
    })

    this.appExclusionsManager.on('appExclusionStarted', (rule, exclusion) => {
      if (rule === 'pause') {
        if (!this.isPaused && !this.isInBreak && this.scheduler?.reference !== null) {
          this.clear()
          log.info(`Stretchly: pausing breaks as 'pause' exclusion found running: '${exclusion}'`)
          this.emit('updateToolTip')
        } else if (!this.isPaused && this.scheduler?.reference === 'finishLongBreak') {
          this.emit('finishLongBreak', false, false)
          this.clear()
          log.info(`Stretchly: closing current and pausing breaks as 'pause' exclusion found running: '${exclusion}'`)
          this.emit('updateToolTip')
        } else if (!this.isPaused && this.scheduler?.reference === 'finishMiniBreak') {
          this.emit('finishMiniBreak', false, false)
          this.clear()
          log.info(`Stretchly: closing current and pausing breaks as 'pause' exclusion found running: '${exclusion}'`)
          this.emit('updateToolTip')
        } else if (!this.isPaused && this.scheduler?.reference === 'finishPrayerBreak') {
          this.emit('finishPrayerBreak', false, false)
          this.clear()
          log.info(`Stretchly: closing current and pausing breaks as 'pause' exclusion found running: '${exclusion}'`)
          this.emit('updateToolTip')
        } else {
          this.appExclusionsManager.isOnAppExclusion = false
        }
      } else if (rule === 'resume') {
        if (!this.isPaused && !this.isInBreak) {
          this.reset({ prayersTaken: false })
          log.info(`Stretchly: resuming breaks as 'resume' exclusion found running: '${exclusion}'`)
          this.emit('updateToolTip')
        }
      }
    })

    this.appExclusionsManager.on('appExclusionFinished', (rule) => {
      if (rule === 'pause') {
        if (!this.isPaused && !this.isInBreak) {
          this.reset({ prayersTaken: false })
          log.info("Stretchly: resuming breaks as no 'pause' exclusion found running")
          this.emit('updateToolTip')
        }
      } else if (rule === 'resume') {
        if (!this.isPaused && !this.isInBreak && this.scheduler?.reference !== null) {
          this.clear()
          log.info("Stretchly: pausing breaks as no 'resume' exclusion found running")
          this.emit('updateToolTip')
        } else {
          this.appExclusionsManager.isOnAppExclusion = true
        }
      }
    })
  }

  get isInBreak () {
    const ref = this.scheduler?.reference
    return ref === 'finishMiniBreak' || ref === 'finishLongBreak' || ref === 'finishPrayerBreak'
  }

  _settingsSnapshot () {
    return {
      city: this.settings.get('city'),
      prayerBreaks: Boolean(this.settings.get('prayerBreaks')),
      prayerBreakDuration: this.settings.get('prayerBreakDuration'),
      prayerOffset: this.settings.get('prayerOffset') || 0,
      ramadanMode: Boolean(this.settings.get('ramadanMode')),
      workHoursOnly: Boolean(this.settings.get('workHoursOnly')),
      workDays: this.settings.get('workDays'),
      workStart: this.settings.get('workStart') || '09:00',
      workEnd: this.settings.get('workEnd') || '17:00'
    }
  }

  _markPastPrayersHandled () {
    const ids = getPastPrayerIds(this._now(), this._settingsSnapshot())
    for (const id of ids) {
      this.handledPrayerIds.add(id)
    }
    if (this.handledPrayerIds.size > 60) {
      const keep = new Set(ids)
      for (const existing of this.handledPrayerIds) {
        if (!keep.has(existing)) {
          this.handledPrayerIds.delete(existing)
          if (this.handledPrayerIds.size <= 40) break
        }
      }
    }
  }

  _computeNormalCandidate (advanceBreakNumber = true) {
    const shouldLongBreak = this.settings.get('longBreak')
    const shouldMiniBreak = this.settings.get('miniBreak')
    const interval = this.settings.get('miniBreakInterval')

    if (!shouldLongBreak && shouldMiniBreak) {
      return { type: 'miniBreak', delayMs: interval }
    }
    if (shouldLongBreak && !shouldMiniBreak) {
      return { type: 'longBreak', delayMs: interval * (this.settings.get('longBreakInterval') + 1) }
    }
    if (shouldLongBreak && shouldMiniBreak) {
      if (advanceBreakNumber || this.breakNumber === 0) {
        this.breakNumber += 1
      }
      const longBreakInterval = this.settings.get('longBreakInterval') + 1
      return this.breakNumber % longBreakInterval === 0
        ? { type: 'longBreak', delayMs: interval }
        : { type: 'miniBreak', delayMs: interval }
    }
    return { type: null, delayMs: Infinity }
  }

  _triggerPrayerBreak () {
    const prayer = this.scheduledPrayer
    if (prayer) {
      this.handledPrayerIds.add(prayer.id)
    }
    this.activePrayer = prayer
    this.emit('startPrayerBreak', prayer)
  }

  _planFromDecision (decision) {
    this.scheduledPrayer = null
    this.nextWorkStart = null

    if (!decision) {
      this.scheduler = new Scheduler(() => {}, 0, null)
      return
    }

    if (decision.type === 'waitForWorkHours') {
      this.nextWorkStart = decision.nextWorkStart
      this.scheduler = new Scheduler(() => {
        this.breakNumber = 0
        this.postponesNumber = 0
        this._markPastPrayersHandled()
        this.nextBreak()
        this.emit('updateToolTip')
      }, decision.delayMs, 'waitForWorkHours')
      this.scheduler.plan()
      return
    }

    if (decision.type === 'waitForWorkEnd') {
      this.scheduler = new Scheduler(() => {
        this.nextBreak()
        this.emit('updateToolTip')
      }, decision.delayMs, 'waitForWorkEnd')
      this.scheduler.plan()
      return
    }

    if (decision.type === 'prayerBreak') {
      this.scheduledPrayer = { ...decision.prayer, heldBreak: decision.heldBreak }
      const useNotification = !decision.immediate && this.settings.get('longBreakNotification')
      const notificationInterval = this.settings.get('longBreakNotificationInterval')
      if (useNotification && decision.delayMs > notificationInterval) {
        this.scheduler = new Scheduler(
          () => this.emit('startPrayerBreakNotification', this.scheduledPrayer),
          decision.delayMs - notificationInterval,
          'startPrayerBreakNotification'
        )
      } else {
        this.scheduler = new Scheduler(
          () => this._triggerPrayerBreak(),
          decision.delayMs,
          'startPrayerBreak'
        )
      }
      this.scheduler.plan()
      return
    }

    if (decision.type === 'miniBreak') {
      const useNotification = this.settings.get('miniBreakNotification')
      const notificationInterval = this.settings.get('miniBreakNotificationInterval')
      if (useNotification && decision.delayMs > notificationInterval) {
        this.scheduler = new Scheduler(
          () => this.emit('startMiniBreakNotification'),
          decision.delayMs - notificationInterval,
          'startMiniBreakNotification'
        )
      } else {
        this.scheduler = new Scheduler(
          () => this.emit('startMiniBreak'),
          decision.delayMs,
          'startMiniBreak'
        )
      }
      this.scheduler.plan()
      return
    }

    if (decision.type === 'longBreak') {
      const useNotification = this.settings.get('longBreakNotification')
      const notificationInterval = this.settings.get('longBreakNotificationInterval')
      if (useNotification && decision.delayMs > notificationInterval) {
        this.scheduler = new Scheduler(
          () => this.emit('startLongBreakNotification'),
          decision.delayMs - notificationInterval,
          'startLongBreakNotification'
        )
      } else {
        this.scheduler = new Scheduler(
          () => this.emit('startLongBreak'),
          decision.delayMs,
          'startLongBreak'
        )
      }
      this.scheduler.plan()
    }
  }

  nextBreak ({ advanceBreakNumber = true } = {}) {
    this.postponesNumber = 0
    this.activePrayer = null
    if (this.scheduler) this.scheduler.cancel()
    const candidate = this._computeNormalCandidate(advanceBreakNumber)
    const decision = decideNextSchedule({
      now: this._now(),
      settings: this._settingsSnapshot(),
      candidateType: candidate.type,
      candidateDelayMs: candidate.delayMs,
      handledPrayerIds: this.handledPrayerIds
    })
    this._planFromDecision(decision)
  }

  nextBreakAfterPrayer () {
    this.breakNumber = 0
    this.postponesNumber = 0
    this.activePrayer = null
    this.scheduledPrayer = null
    this.nextBreak()
  }

  nextBreakAfterNotification () {
    const ref = this.scheduler.reference
    this.scheduler.cancel()
    if (ref === 'startPrayerBreakNotification') {
      const interval = this.settings.get('longBreakNotificationInterval')
      this.scheduler = new Scheduler(() => this._triggerPrayerBreak(), interval, 'startPrayerBreak')
      this.scheduler.plan()
      return
    }
    const scheduledBreakType = this.scheduledBreakType
    const breakNotificationInterval = this.settings.get(`${scheduledBreakType}NotificationInterval`)
    const eventName = `start${scheduledBreakType.charAt(0).toUpperCase() + scheduledBreakType.slice(1)}`
    this.scheduler = new Scheduler(() => this.emit(eventName), breakNotificationInterval, eventName)
    this.scheduler.plan()
  }

  postponeCurrentBreak () {
    const ref = this.scheduler?.reference
    if (this.scheduler) this.scheduler.cancel()
    this.postponesNumber += 1

    if (ref === 'finishPrayerBreak' || this.activePrayer) {
      const prayer = this.activePrayer || this.scheduledPrayer
      this.activePrayer = null
      const decision = decideNextSchedule({
        now: this._now(),
        settings: this._settingsSnapshot(),
        candidateType: 'prayerBreak',
        candidateDelayMs: PRAYER_POSTPONE_MS,
        handledPrayerIds: this.handledPrayerIds,
        postponedPrayer: prayer
      })
      this._planFromDecision(decision)
      this.emit('updateToolTip')
      return
    }

    const scheduledBreakType = ref === 'finishLongBreak'
      ? 'longBreak'
      : (ref === 'finishMiniBreak' ? 'miniBreak' : this.scheduledBreakType)
    const postponeTime = this.settings.get(`${scheduledBreakType}PostponeTime`)
    const decision = decideNextSchedule({
      now: this._now(),
      settings: this._settingsSnapshot(),
      candidateType: scheduledBreakType,
      candidateDelayMs: postponeTime,
      handledPrayerIds: this.handledPrayerIds
    })
    this._planFromDecision(decision)
    this.emit('updateToolTip')
  }

  replan ({ resetHandledPrayers = false } = {}) {
    if (resetHandledPrayers) {
      this.handledPrayerIds.clear()
      this._markPastPrayersHandled()
      if (this.activePrayer) {
        this.handledPrayerIds.add(this.activePrayer.id)
      }
    }
    if (
      this.isPaused ||
      this.isInBreak ||
      this.dndManager.isOnDnd ||
      this.naturalBreaksManager.isSchedulerCleared ||
      this.appExclusionsManager.isSchedulerCleared ||
      this.scheduler?.reference === null
    ) {
      return
    }
    this.nextBreak({ advanceBreakNumber: false })
    this.emit('updateToolTip')
  }

  handleSystemResume () {
    this._markPastPrayersHandled()
    if (!this.scheduler || this.scheduler.reference === null || this.isPaused) {
      return
    }
    if (this.isInBreak) {
      this.scheduler.correct()
      return
    }
    const ref = this.scheduler.reference
    if ((ref === 'startPrayerBreak' || ref === 'startPrayerBreakNotification') &&
      this.scheduledPrayer && this.scheduledPrayer.timeMs <= this._now()) {
      this.breakNumber = 0
      this.nextBreak()
      this.emit('updateToolTip')
      return
    }
    if (this.scheduler.timeLeft <= 0) {
      this.breakNumber = 0
      this.nextBreak()
      this.emit('updateToolTip')
      return
    }
    this.scheduler.correct()
  }

  skipToMiniBreak (delay = 100) {
    if (this.scheduler) this.scheduler.cancel()
    this.scheduledPrayer = null
    this.activePrayer = null
    this.nextWorkStart = null
    const shouldLongBreak = this.settings.get('longBreak')
    const shouldMiniBreak = this.settings.get('miniBreak')
    if (shouldLongBreak && shouldMiniBreak) {
      const longBreakInterval = this.settings.get('longBreakInterval') + 1
      if (this.breakNumber % longBreakInterval === 0) {
        this.breakNumber = 1
      }
    }
    this.scheduler = new Scheduler(() => this.emit('startMiniBreak'), delay, 'startMiniBreak')
    this.scheduler.plan()
    this.emit('updateToolTip')
  }

  skipToLongBreak (delay = 100) {
    if (this.scheduler) this.scheduler.cancel()
    this.scheduledPrayer = null
    this.activePrayer = null
    this.nextWorkStart = null
    const shouldLongBreak = this.settings.get('longBreak')
    const shouldMiniBreak = this.settings.get('miniBreak')
    if (shouldLongBreak && shouldMiniBreak) {
      const longBreakInterval = this.settings.get('longBreakInterval') + 1
      this.breakNumber = longBreakInterval
    }
    this.scheduler = new Scheduler(() => this.emit('startLongBreak'), delay, 'startLongBreak')
    this.scheduler.plan()
    this.emit('updateToolTip')
  }

  skipToPrayerBreak (delay = 100) {
    if (!this.scheduledPrayer) return
    if (this.scheduler) this.scheduler.cancel()
    this.nextWorkStart = null
    this.scheduler = new Scheduler(() => this._triggerPrayerBreak(), delay, 'startPrayerBreak')
    this.scheduler.plan()
    this.emit('updateToolTip')
  }

  clear () {
    if (this.scheduler) this.scheduler.cancel()
    this.breakNumber = 0
    this.postponesNumber = 0
    this.scheduledPrayer = null
    this.activePrayer = null
    this.nextWorkStart = null
  }

  pause (milliseconds) {
    this.clear()
    this.isPaused = true
    this.pollersSuspended = true
    this.naturalBreaksManager.stop()
    this.dndManager.stop()
    this.appExclusionsManager.stop()
    if (milliseconds !== 1) {
      this.scheduler = new Scheduler(() => this.emit('resumeBreaks'), milliseconds, 'resumeBreaks')
      this.scheduler.plan()
    }
  }

  // After Do Not Disturb or an app exclusion the person is still at the computer,
  // so a prayer that just passed is still offered. After idle, lock or a manual pause it counts as taken.
  resume ({ prayersTaken = true } = {}) {
    if (this.scheduler) this.scheduler.cancel()
    this.isPaused = false
    this.appExclusionsManager.reset()
    if (prayersTaken) this._markPastPrayersHandled()
    this.nextBreak()
    if (this.pollersSuspended) {
      this.pollersSuspended = false
      if (this.settings.get('naturalBreaks')) this.naturalBreaksManager.start()
      if (this.settings.get('monitorDnd')) this.dndManager.start()
      this.appExclusionsManager.reinitialize(this.settings)
    }
  }

  correctScheduler () {
    this.handleSystemResume()
  }

  reset (options) {
    this.clear()
    this.resume(options)
  }

  get scheduledBreakType () {
    const ref = this.scheduler?.reference
    if (ref === 'startPrayerBreak' || ref === 'startPrayerBreakNotification' || ref === 'finishPrayerBreak') {
      return 'prayerBreak'
    }
    const shouldLongBreak = this.settings.get('longBreak')
    const shouldMiniBreak = this.settings.get('miniBreak')
    const longBreakInterval = this.settings.get('longBreakInterval') + 1
    let scheduledBreakType
    if (shouldLongBreak && shouldMiniBreak) {
      scheduledBreakType = this.breakNumber % longBreakInterval !== 0 ? 'miniBreak' : 'longBreak'
    } else if (!shouldLongBreak) {
      scheduledBreakType = 'miniBreak'
    } else if (!shouldMiniBreak) {
      scheduledBreakType = 'longBreak'
    }
    return scheduledBreakType
  }

  naturalBreaks (shouldUse) {
    if (shouldUse) {
      this.naturalBreaksManager.start()
    } else {
      this.naturalBreaksManager.stop()
    }
  }

  doNotDisturb (shouldUse) {
    if (shouldUse) {
      this.dndManager.start()
    } else {
      this.dndManager.stop()
      if (!this.isPaused && this.scheduler?.reference === null) {
        this.reset()
      }
    }
  }

  get timeToNextBreak () {
    if (!this.scheduler) return null
    const ref = this.scheduler.reference
    if (ref === 'startMiniBreak' || ref === 'startLongBreak' || ref === 'startPrayerBreak') {
      return this.scheduler.timeLeft
    }
    if (ref === 'startLongBreakNotification' || ref === 'startPrayerBreakNotification') {
      return this.scheduler.timeLeft + (this.settings.get('longBreakNotification')
        ? this.settings.get('longBreakNotificationInterval')
        : 0)
    }
    if (ref === 'startMiniBreakNotification') {
      return this.scheduler.timeLeft + (this.settings.get('miniBreakNotification')
        ? this.settings.get('miniBreakNotificationInterval')
        : 0)
    }
    return null
  }
}

export default BreaksPlanner
