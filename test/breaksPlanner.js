import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import EventEmitter from 'events'

vi.mock('../app/utils/naturalBreaksManager.js', () => ({
  default: class MockNaturalBreaksManager extends EventEmitter {
    constructor () {
      super()
      this.isSchedulerCleared = false
    }

    start () {}
    stop () {}
  }
}))

vi.mock('../app/utils/dndManager.js', () => ({
  default: class MockDndManager extends EventEmitter {
    constructor () {
      super()
      this.isOnDnd = false
    }

    start () {}
    stop () {}
  }
}))

vi.mock('../app/utils/appExclusionsManager.js', () => ({
  default: class MockAppExclusionsManager extends EventEmitter {
    constructor () {
      super()
      this.isOnAppExclusion = false
      this.isSchedulerCleared = false
    }

    start () {}
    stop () {}
    reset () { this.isOnAppExclusion = false }
    reinitialize () {}
  }
}))

const { default: BreaksPlanner } = await import('../app/breaksPlanner.js')

function makeSettings (overrides = {}) {
  const store = {
    miniBreak: true,
    longBreak: true,
    miniBreakDuration: 20000,
    miniBreakInterval: 1200000, // 20 min
    longBreakDuration: 300000, // 5 min
    longBreakInterval: 2,
    miniBreakNotification: true,
    miniBreakNotificationInterval: 10000,
    longBreakNotification: true,
    longBreakNotificationInterval: 30000,
    miniBreakPostponeTime: 300000, // 5 min
    longBreakPostponeTime: 300000, // 5 min
    naturalBreaks: false,
    monitorDnd: false,
    appExclusions: [],
    city: 'riyadh',
    prayerBreaks: true,
    prayerBreakDuration: 600000, // 10 min
    prayerOffset: 0,
    ramadanMode: false,
    workHoursOnly: false,
    workDays: null,
    workStart: '09:00',
    workEnd: '17:00',
    ...overrides
  }
  return {
    store,
    get: (key) => store[key],
    set: (key, val) => { store[key] = val }
  }
}

describe('BreaksPlanner prayer-aware & work-hours scheduling', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // Riyadh 2026-12-22 prayers (+03:00):
  // Fajr 05:10, Dhuhr 11:52, Asr 14:50, Maghrib 17:10, Isha 18:40

  it('holds a break due within 15 minutes before a prayer and runs one prayer break at prayer time', () => {
    // 14:20 -> normal mini break would be at 14:40 (10 min before Asr 14:50) -> held!
    vi.setSystemTime(new Date('2026-12-22T14:20:00+03:00'))
    const settings = makeSettings()
    const planner = new BreaksPlanner(settings)

    const events = []
    planner.on('startMiniBreak', () => events.push('mini'))
    planner.on('startLongBreak', () => events.push('long'))
    planner.on('startPrayerBreakNotification', (p) => {
      events.push(`prayer-notif:${p.key}:${p.heldBreak}`)
      planner.nextBreakAfterNotification()
    })
    planner.on('startPrayerBreak', (p) => {
      events.push(`prayer:${p.key}:${p.heldBreak}`)
    })

    planner.nextBreak()
    expect(planner.scheduler.reference).toBe('startPrayerBreakNotification')
    expect(planner.scheduledPrayer.key).toBe('asr')
    expect(planner.scheduledPrayer.heldBreak).toBe(true)

    // Advance 25 minutes to 14:45 -> still no mini break!
    vi.advanceTimersByTime(25 * 60 * 1000)
    expect(events).toEqual([])

    // Advance 4m30s to 14:49:30 -> 30s prayer notification fires
    vi.advanceTimersByTime(4 * 60 * 1000 + 30 * 1000)
    expect(events).toEqual(['prayer-notif:asr:true'])
    expect(planner.scheduler.reference).toBe('startPrayerBreak')

    // Advance 30s to 14:50:00 -> prayer break starts (only ONE break!)
    vi.advanceTimersByTime(30 * 1000)
    expect(events).toEqual(['prayer-notif:asr:true', 'prayer:asr:true'])
  })

  it('runs a prayer break even when no normal break was held', () => {
    // 14:35 -> normal break would be 14:55 (after Asr 14:50) -> prayer runs at 14:50 with heldBreak=false
    vi.setSystemTime(new Date('2026-12-22T14:35:00+03:00'))
    const planner = new BreaksPlanner(makeSettings())
    planner.nextBreak()
    expect(planner.scheduler.reference).toBe('startPrayerBreakNotification')
    expect(planner.scheduledPrayer.key).toBe('asr')
    expect(planner.scheduledPrayer.heldBreak).toBe(false)
  })

  it('runs breaks as normal when prayerBreaks is off', () => {
    // 14:20 -> normal break at 14:40 even though Asr is at 14:50
    vi.setSystemTime(new Date('2026-12-22T14:20:00+03:00'))
    const planner = new BreaksPlanner(makeSettings({ prayerBreaks: false }))
    const miniSpy = vi.fn()
    const prayerSpy = vi.fn()
    planner.on('startMiniBreakNotification', () => planner.nextBreakAfterNotification())
    planner.on('startMiniBreak', miniSpy)
    planner.on('startPrayerBreak', prayerSpy)

    planner.nextBreak()
    expect(planner.scheduler.reference).toBe('startMiniBreakNotification')
    vi.advanceTimersByTime(20 * 60 * 1000)
    expect(miniSpy).toHaveBeenCalledOnce()
    expect(prayerSpy).not.toHaveBeenCalled()
  })

  it('runs prayer break right after a running break finishes if prayer arrived on screen (within 10m)', () => {
    // 14:47:00 -> user skips to long break (5 min -> finishes at 14:52:00, 2 min after Asr 14:50)
    vi.setSystemTime(new Date('2026-12-22T14:47:00+03:00'))
    const planner = new BreaksPlanner(makeSettings())
    const startedPrayer = vi.fn()
    planner.on('startPrayerBreak', startedPrayer)

    planner.skipToLongBreak(0)
    vi.advanceTimersByTime(0)
    planner.emit('longBreakStarted', true)
    expect(planner.scheduler.reference).toBe('finishLongBreak')

    // Long break finishes at 14:52:00 -> main calls nextBreak()
    vi.advanceTimersByTime(5 * 60 * 1000)
    planner.nextBreak()
    expect(planner.scheduler.reference).toBe('startPrayerBreak')
    vi.advanceTimersByTime(0)
    expect(startedPrayer).toHaveBeenCalledOnce()
    expect(startedPrayer.mock.calls[0][0].key).toBe('asr')
  })

  it('never shows a prayer late if missed by more than 10 minutes', () => {
    // 14:47:00 -> 15-minute long break finishes at 15:02:00 (12 min after Asr 14:50)
    vi.setSystemTime(new Date('2026-12-22T14:47:00+03:00'))
    const planner = new BreaksPlanner(makeSettings({ longBreakDuration: 15 * 60 * 1000 }))
    planner.skipToLongBreak(0)
    vi.advanceTimersByTime(0)
    planner.emit('longBreakStarted', true)

    vi.advanceTimersByTime(15 * 60 * 1000)
    planner.nextBreak()
    expect(planner.scheduler.reference).toBe('startMiniBreakNotification')
  })

  it('restarts rhythm from zero after prayer break ends or is skipped', () => {
    vi.setSystemTime(new Date('2026-12-22T14:50:00+03:00'))
    const planner = new BreaksPlanner(makeSettings())
    planner.breakNumber = 2 // next would have been a long break
    planner.nextBreakAfterPrayer()
    expect(planner.breakNumber).toBe(1) // reset to first mini break
    expect(planner.scheduler.reference).toBe('startMiniBreakNotification')
  })

  it('returns a postponed prayer break after 5 minutes', () => {
    vi.setSystemTime(new Date('2026-12-22T14:35:00+03:00'))
    const planner = new BreaksPlanner(makeSettings())
    const prayerStarts = []
    planner.on('startPrayerBreakNotification', () => planner.nextBreakAfterNotification())
    planner.on('startPrayerBreak', (p) => {
      prayerStarts.push(Date.now())
      planner.emit('prayerBreakStarted', true)
    })

    planner.nextBreak()
    vi.advanceTimersByTime(15 * 60 * 1000) // 14:50:00
    expect(prayerStarts).toHaveLength(1)
    expect(planner.scheduler.reference).toBe('finishPrayerBreak')

    // Postpone at 14:50:00 -> returns at 14:55:00 (5 min later)
    planner.postponeCurrentBreak()
    expect(planner.postponesNumber).toBe(1)
    expect(planner.scheduler.reference).toBe('startPrayerBreakNotification')

    vi.advanceTimersByTime(4 * 60 * 1000 + 59 * 1000)
    expect(prayerStarts).toHaveLength(1)

    vi.advanceTimersByTime(1000)
    expect(prayerStarts).toHaveLength(2)
    expect(prayerStarts[1] - prayerStarts[0]).toBe(5 * 60 * 1000)
  })

  it('holds a postponed short/long break that lands in the 15 minutes before a prayer', () => {
    // 14:33:00 -> mini break running -> postponed by 5m -> lands at 14:38 (12m before Asr 14:50) -> held!
    vi.setSystemTime(new Date('2026-12-22T14:33:00+03:00'))
    const planner = new BreaksPlanner(makeSettings())
    planner.emit('miniBreakStarted', true)
    expect(planner.scheduler.reference).toBe('finishMiniBreak')

    planner.postponeCurrentBreak()
    expect(planner.scheduler.reference).toBe('startPrayerBreakNotification')
    expect(planner.scheduledPrayer.key).toBe('asr')
    expect(planner.scheduledPrayer.heldBreak).toBe(true)
  })

  it('treats a prayer passed during sleep, pause or idle as taken with no pile-up', () => {
    // 1. Sleep (handleSystemResume)
    vi.setSystemTime(new Date('2026-12-22T14:40:00+03:00'))
    const planner = new BreaksPlanner(makeSettings())
    const prayerSpy = vi.fn()
    planner.on('startPrayerBreak', prayerSpy)
    planner.nextBreak()
    expect(planner.scheduledPrayer.key).toBe('asr')

    // Jump clock across Asr (14:50) to 14:54 (only 4 min after Asr, still within 10m if not asleep)
    vi.setSystemTime(new Date('2026-12-22T14:54:00+03:00'))
    planner.handleSystemResume()
    expect(prayerSpy).not.toHaveBeenCalled()
    expect(planner.scheduler.reference).toBe('startMiniBreakNotification')

    // 2. Manual pause + resume across Maghrib (17:10)
    vi.setSystemTime(new Date('2026-12-22T17:00:00+03:00'))
    planner.pause(1)
    vi.setSystemTime(new Date('2026-12-22T17:13:00+03:00'))
    planner.resume()
    expect(prayerSpy).not.toHaveBeenCalled()
    expect(planner.scheduler.reference).toBe('startMiniBreakNotification')

    // 3. Idle reset across Isha (18:40)
    vi.setSystemTime(new Date('2026-12-22T18:30:00+03:00'))
    planner.nextBreak()
    planner.naturalBreaksManager.emit('clearBreakScheduler')
    expect(planner.scheduler.reference).toBe(null)
    vi.setSystemTime(new Date('2026-12-22T18:43:00+03:00'))
    planner.naturalBreaksManager.emit('naturalBreakFinished')
    expect(prayerSpy).not.toHaveBeenCalled()
    expect(planner.scheduler.reference).toBe('startMiniBreakNotification')
  })

  it('offers a prayer that passed during Do Not Disturb within 10 minutes, not later', () => {
    for (const [end, expected] of [['14:55', 1], ['15:01', 0]]) {
      vi.setSystemTime(new Date('2026-12-22T14:40:00+03:00'))
      const planner = new BreaksPlanner(makeSettings())
      const prayerSpy = vi.fn()
      planner.on('startPrayerBreak', prayerSpy)
      planner.nextBreak()
      planner.dndManager.emit('dndStarted')
      vi.setSystemTime(new Date(`2026-12-22T${end}:00+03:00`))
      planner.dndManager.emit('dndFinished')
      vi.advanceTimersByTime(1000)
      expect(prayerSpy).toHaveBeenCalledTimes(expected)
      planner.clear()
    }
  })

  it('protects a running prayer break with the same guards as mini and long breaks', () => {
    vi.setSystemTime(new Date('2026-12-22T14:50:00+03:00'))
    const planner = new BreaksPlanner(makeSettings())
    const finishPrayerSpy = vi.fn()
    planner.on('finishPrayerBreak', finishPrayerSpy)

    planner.emit('prayerBreakStarted', true)
    expect(planner.scheduler.reference).toBe('finishPrayerBreak')

    // Idle and DND must NOT clear a running prayer break
    planner.naturalBreaksManager.emit('clearBreakScheduler')
    expect(planner.scheduler.reference).toBe('finishPrayerBreak')
    planner.dndManager.emit('dndStarted')
    expect(planner.scheduler.reference).toBe('finishPrayerBreak')

    // Replan on setting change must NOT disturb a running prayer break
    planner.replan()
    expect(planner.scheduler.reference).toBe('finishPrayerBreak')

    // App exclusion 'pause' closes the running prayer break cleanly
    planner.appExclusionsManager.emit('appExclusionStarted', 'pause', 'zoom')
    expect(finishPrayerSpy).toHaveBeenCalledWith(false, false)
    expect(planner.scheduler.reference).toBe(null)
  })

  it('waits for work hours when outside them and starts fresh when work begins', () => {
    // Tuesday 2026-12-22 18:00 Riyadh, work hours 09:00-17:00
    vi.setSystemTime(new Date('2026-12-22T18:00:00+03:00'))
    const planner = new BreaksPlanner(makeSettings({ workHoursOnly: true }))
    const miniSpy = vi.fn()
    const prayerSpy = vi.fn()
    planner.on('startMiniBreak', miniSpy)
    planner.on('startPrayerBreak', prayerSpy)

    planner.nextBreak()
    expect(planner.scheduler.reference).toBe('waitForWorkHours')
    expect(planner.nextWorkStart.weekday).toBe(3) // Wednesday
    expect(planner.nextWorkStart.time).toBe('09:00')

    // Advance 14 hours (through Isha 18:40 and Fajr 05:10) -> still waiting, zero breaks fired
    vi.advanceTimersByTime(14 * 60 * 60 * 1000)
    expect(miniSpy).not.toHaveBeenCalled()
    expect(prayerSpy).not.toHaveBeenCalled()

    // Advance 1 more hour to 09:00 Wednesday -> rhythm starts fresh at break #1
    vi.advanceTimersByTime(60 * 60 * 1000)
    expect(planner.breakNumber).toBe(1)
    expect(planner.scheduler.reference).toBe('startMiniBreakNotification')
  })

  it('replans immediately when waiting, without disturbing a pause', () => {
    vi.setSystemTime(new Date('2026-12-22T14:20:00+03:00'))
    const settings = makeSettings({ prayerBreaks: true })
    const planner = new BreaksPlanner(settings)
    planner.nextBreak()
    expect(planner.scheduler.reference).toBe('startPrayerBreakNotification')

    // Toggle prayerBreaks off -> replan switches to normal break immediately
    settings.set('prayerBreaks', false)
    planner.replan()
    expect(planner.scheduler.reference).toBe('startMiniBreakNotification')

    // Pause -> replan must NOT disturb pause
    planner.pause(1)
    settings.set('prayerBreaks', true)
    planner.replan()
    expect(planner.isPaused).toBe(true)
    expect(planner.scheduler.reference).toBe(null)
  })

  it('runs skipToMiniBreak and skipToLongBreak immediately even outside work hours', () => {
    vi.setSystemTime(new Date('2026-12-22T18:00:00+03:00'))
    const planner = new BreaksPlanner(makeSettings({ workHoursOnly: true }))
    const miniSpy = vi.fn()
    planner.on('startMiniBreak', miniSpy)
    planner.nextBreak()
    expect(planner.scheduler.reference).toBe('waitForWorkHours')

    planner.skipToMiniBreak(100)
    expect(planner.scheduler.reference).toBe('startMiniBreak')
    vi.advanceTimersByTime(100)
    expect(miniSpy).toHaveBeenCalledOnce()
  })
})
