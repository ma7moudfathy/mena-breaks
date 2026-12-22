import { formatTimeRemaining, formatElapsedDuration, formatTimeIn, canSkip, canPostpone, formatKeyboardShortcut, formatCurrentTime, minutesRemaining, shouldShowNotificationTitle, formatUnitAndValue, insideFlatpak, insideWindowsStore, insideSnap, insideWindowsPortable, getLinuxDisplayBackend, shouldRelaunchWithX11, shouldSuggestX11OnWayland } from '../app/utils/utils'
import { beforeAll, afterAll, vi } from 'vitest'
import { expect } from 'chai'
import 'chai/register-should'
import i18next from 'i18next'
import semver from 'semver'
import { DateTime, Settings } from 'luxon'

const enFixture = {
  utils: {
    elapsed: '+{{count}}',
    seconds_one: '{{count}} second',
    seconds_other: '{{count}} seconds',
    minutes_one: '{{count}} minute',
    minutes_other: '{{count}} minutes',
    hours_one: '{{count}} hour',
    hours_other: '{{count}} hours',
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

const arFixture = {
  utils: {
    elapsed: '+{{count}}',
    inMinutes_zero: 'بعد أقل من دقيقة',
    inMinutes_one: 'بعد دقيقة واحدة',
    inMinutes_two: 'بعد دقيقتين',
    inMinutes_few: 'بعد {{count}} دقائق',
    inMinutes_many: 'بعد {{count}} دقيقة',
    inMinutes_other: 'بعد {{count}} دقيقة',
    inHours_zero: 'بعد أقل من ساعة',
    inHours_one: 'بعد ساعة واحدة',
    inHours_two: 'بعد ساعتين',
    inHours_few: 'بعد {{count}} ساعات',
    inHours_many: 'بعد {{count}} ساعة',
    inHours_other: 'بعد {{count}} ساعة',
    andMinutes_zero: '',
    andMinutes_one: ' ودقيقة واحدة',
    andMinutes_two: ' ودقيقتين',
    andMinutes_few: ' و{{count}} دقائق',
    andMinutes_many: ' و{{count}} دقيقة',
    andMinutes_other: ' و{{count}} دقيقة',
    inHoursMinutes: '$t(utils.inHours, {"count": {{hours}} })$t(utils.andMinutes, {"count": {{minutes}} })'
  }
}

describe('Times formatters', function () {
  let i18nEn
  let i18nAr

  beforeAll(async () => {
    i18nEn = i18next.createInstance()
    await i18nEn.init({ lng: 'en', resources: { en: { translation: enFixture } } })
    i18nAr = i18next.createInstance()
    await i18nAr.init({ lng: 'ar', resources: { ar: { translation: arFixture } } })
  })

  it('formats remaining milliseconds as m:ss with Western digits', function () {
    formatTimeRemaining(-800).should.equal('0:00')
    formatTimeRemaining(0).should.equal('0:00')
    formatTimeRemaining(800).should.equal('0:01')
    formatTimeRemaining(1000).should.equal('0:01')
    formatTimeRemaining(2000).should.equal('0:02')
    formatTimeRemaining(20000).should.equal('0:20')
    formatTimeRemaining(59000).should.equal('0:59')
    formatTimeRemaining(60000).should.equal('1:00')
    formatTimeRemaining(119000).should.equal('1:59')
    formatTimeRemaining(300000).should.equal('5:00')
    formatTimeRemaining(600000).should.equal('10:00')
  })

  it('formats elapsed milliseconds as +m:ss with Western digits', function () {
    formatElapsedDuration(-800, 'en', i18nEn).should.equal('+0:00')
    formatElapsedDuration(800, 'en', i18nEn).should.equal('+0:00')
    formatElapsedDuration(1000, 'en', i18nEn).should.equal('+0:01')
    formatElapsedDuration(65000, 'en', i18nEn).should.equal('+1:05')
    formatElapsedDuration(300000, 'ar', i18nAr).should.equal('+5:00')
  })

  it('formats "in" milliseconds using i18next plurals (English)', function () {
    formatTimeIn(-800, 'en', i18nEn).should.equal('in less than a minute')
    formatTimeIn(800, 'en', i18nEn).should.equal('in less than a minute')
    formatTimeIn(58001, 'en', i18nEn).should.equal('in 1 minute')
    formatTimeIn(120001, 'en', i18nEn).should.equal('in 2 minutes')
    formatTimeIn(3540001, 'en', i18nEn).should.equal('in 59 minutes')
    formatTimeIn(3600001, 'en', i18nEn).should.equal('in 1 hour')
    formatTimeIn(3660000, 'en', i18nEn).should.equal('in 1 hour and 1 minute')
    formatTimeIn(7140000, 'en', i18nEn).should.equal('in 1 hour and 59 minutes')
    formatTimeIn(7200000, 'en', i18nEn).should.equal('in 2 hours')
    formatTimeIn(7260000, 'en', i18nEn).should.equal('in 2 hours and 1 minute')
  })

  it('formats "in" milliseconds with all Arabic plural forms', function () {
    formatTimeIn(0, 'ar', i18nAr).should.equal('بعد أقل من دقيقة')
    formatTimeIn(60000, 'ar', i18nAr).should.equal('بعد دقيقة واحدة')
    formatTimeIn(120000, 'ar', i18nAr).should.equal('بعد دقيقتين')
    formatTimeIn(3 * 60000, 'ar', i18nAr).should.equal('بعد 3 دقائق')
    formatTimeIn(15 * 60000, 'ar', i18nAr).should.equal('بعد 15 دقيقة')
    formatTimeIn(60 * 60000, 'ar', i18nAr).should.equal('بعد ساعة واحدة')
    formatTimeIn(120 * 60000, 'ar', i18nAr).should.equal('بعد ساعتين')
    formatTimeIn(122 * 60000, 'ar', i18nAr).should.equal('بعد ساعتين ودقيقتين')
  })

  it('formats unit and value correctly', function () {
    formatUnitAndValue('seconds', 30, i18nEn).should.equal('30 seconds')
    formatUnitAndValue('seconds', 1, i18nEn).should.equal('1 second')
    formatUnitAndValue('seconds', 60, i18nEn).should.equal('1 minute')
    formatUnitAndValue('seconds', 120, i18nEn).should.equal('2 minutes')
    formatUnitAndValue('seconds', 90, i18nEn).should.equal('1.5 minutes')
    formatUnitAndValue('seconds', 150, i18nEn).should.equal('2.5 minutes')
    formatUnitAndValue('minutes', 5, i18nEn).should.equal('5 minutes')
    formatUnitAndValue('minutes', 1, i18nEn).should.equal('1 minute')
    formatUnitAndValue('hours', 2, i18nEn).should.equal('2 hours')
    formatUnitAndValue('hours', 1, i18nEn).should.equal('1 hour')
  })
})

describe('Others', () => {
  // stubbing date
  beforeAll(() => {
    vi.setSystemTime(1537347700000)
  })

  afterAll(() => {
    vi.useRealTimers()
  })

  describe('canSkip', () => {
    // strictMode, postpone, passedPercent, postponePercent
    it('is false when in strict mode I', () => {
      canSkip(true, true, 20, 30).should.equal(false)
    })
    it('is false when in strict mode II', () => {
      canSkip(true, true, 40, 30).should.equal(false)
    })
    it('is false when in strict mode III', () => {
      canSkip(true, false, 20, 30).should.equal(false)
    })
    it('is false when in strict mode IV', () => {
      canSkip(true, false, 40, 30).should.equal(false)
    })
    it('is true when not in strict mode and after postpone percent', () => {
      canSkip(false, true, 40, 30).should.equal(true)
    })
    it('is true when not in strict mode even before postpone percent', () => {
      canSkip(false, true, 20, 30).should.equal(true)
    })
    it('is true when not in strict mode I', () => {
      canSkip(false, false, 40, 30).should.equal(true)
    })
    it('is true when not in strict mode II', () => {
      canSkip(false, false, 20, 30).should.equal(true)
    })
  })

  describe('canPostpone', () => {
    // postpone, passedPercent, postponePercent
    it('is true when postpone and before postpone percent', () => {
      canPostpone(true, 20, 30).should.equal(true)
    })
    it('is false when postpone and after postpone percent', () => {
      canPostpone(true, 40, 30).should.equal(false)
    })
    it('is false when not postpone I', () => {
      canPostpone(false, 20, 30).should.equal(false)
    })
    it('is false when not postpone II', () => {
      canPostpone(false, 40, 30).should.equal(false)
    })
  })

  describe('formatKeyboardShortcut', () => {
    it('formats Or to /', () => {
      formatKeyboardShortcut('CmdOrCtrl+X').should.equal('Cmd/Ctrl + X')
    })
    it('formats + to have spaces', () => {
      formatKeyboardShortcut('Command+X').should.equal('Command + X')
    })
  })

  describe('formatCurrentTime', () => {
    const dateTime = DateTime.fromISO('2026-10-23T14:05:09', { locale: 'en-US' })
    it('formats default format like toLocaleTimeString', () => {
      formatCurrentTime('tt', dateTime).should.equal(dateTime.toJSDate().toLocaleTimeString('en-US'))
    })
    it('formats date and weekday', () => {
      formatCurrentTime('cccc, d. L. HH:mm', dateTime).should.equal('Friday, 23. 10. 14:05')
    })
    it('formats weekday in system locale when no locale is specified', () => {
      const { resolvedOptions } = Intl.DateTimeFormat.prototype
      const spy = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(function () {
        return { ...resolvedOptions.call(this), locale: 'de-DE' }
      })
      Settings.resetCaches()
      const systemDateTime = DateTime.fromISO('2026-10-23T14:05:09')
      spy.mockRestore()
      Settings.resetCaches()
      formatCurrentTime('cccc', systemDateTime).should.equal('Freitag')
    })
  })

  describe('minutesRemaining', () => {
    it('one minute remaining', () => {
      minutesRemaining(60 * 1000).should.equal(1)
    })
    it('twenty seconds remaining', () => {
      minutesRemaining(20 * 1000).should.equal(0)
    })
    it('forty seconds remaining', () => {
      minutesRemaining(40 * 1000).should.equal(1)
    })
    it('ten minutes remaining', () => {
      minutesRemaining(600 * 1000).should.equal(10)
    })
  })

  describe('shouldShowNotificationTitle', () => {
    it('works for older windows', () => {
      shouldShowNotificationTitle('win32', '10.0.19041', semver).should.equal(true)
      shouldShowNotificationTitle('win32', '6.3.9600', semver).should.equal(true)
    })
    it('works for new windows', () => {
      shouldShowNotificationTitle('win32', '10.0.19042', semver).should.equal(false)
    })
    it('works for older mac', () => {
      shouldShowNotificationTitle('darwin', '10.15.1', semver).should.equal(true)
    })
    it('works for new mac', () => {
      shouldShowNotificationTitle('darwin', '10.16', semver).should.equal(false)
      shouldShowNotificationTitle('darwin', '11.0.1', semver).should.equal(false)
    })
    it('works for others', () => {
      shouldShowNotificationTitle('linux', '1.0.0', semver).should.equal(true)
    })
  })

  describe('environment helpers', () => {
    it('detects Flatpak on Linux', () => {
      insideFlatpak({ platform: 'linux' }, () => true).should.equal(true)
      insideFlatpak({ platform: 'linux' }, () => false).should.equal(false)
      insideFlatpak({ platform: 'darwin' }, () => true).should.equal(false)
    })

    it('detects Windows Store builds', () => {
      insideWindowsStore({ platform: 'win32', windowsStore: true }).should.equal(true)
      insideWindowsStore({ platform: 'win32', windowsStore: false }).should.equal(false)
      insideWindowsStore({ platform: 'linux', windowsStore: true }).should.equal(false)
    })

    it('detects Snap builds', () => {
      insideSnap({ platform: 'linux', env: { SNAP: '/snap/stretchly' } }).should.equal(true)
      insideSnap({ platform: 'linux', env: {} }).should.equal(false)
      insideSnap({ platform: 'darwin', env: { SNAP: '/snap/stretchly' } }).should.equal(false)
    })

    it('detects portable Windows builds', () => {
      insideWindowsPortable({ platform: 'win32', env: { PORTABLE_EXECUTABLE_DIR: 'C:\\Stretchly' } }).should.equal(true)
      insideWindowsPortable({ platform: 'win32', env: {} }).should.equal(false)
      insideWindowsPortable({ platform: 'linux', env: { PORTABLE_EXECUTABLE_DIR: '/opt/stretchly' } }).should.equal(false)
    })

    describe('getLinuxDisplayBackend', () => {
      it('returns null for non-Linux platforms', () => {
        const backend = getLinuxDisplayBackend('wayland', {
          platform: 'darwin',
          env: { XDG_SESSION_TYPE: 'wayland', WAYLAND_DISPLAY: 'wayland-0' }
        })
        expect(backend).to.equal(null)
      })

      it('returns an explicit Wayland backend', () => {
        getLinuxDisplayBackend(' Wayland ', { platform: 'linux', env: {} }).should.equal('wayland')
      })

      it('returns an explicit X11 backend in a Wayland session', () => {
        getLinuxDisplayBackend(' X11 ', {
          platform: 'linux',
          env: { XDG_SESSION_TYPE: 'wayland', WAYLAND_DISPLAY: 'wayland-0' }
        }).should.equal('x11')
      })

      it('falls back to the Wayland session type', () => {
        getLinuxDisplayBackend('', {
          platform: 'linux',
          env: { XDG_SESSION_TYPE: ' Wayland ', DISPLAY: ':1' }
        }).should.equal('wayland')
      })

      it('falls back to the X11 session type', () => {
        getLinuxDisplayBackend('', {
          platform: 'linux',
          env: { XDG_SESSION_TYPE: ' X11 ', WAYLAND_DISPLAY: 'wayland-0' }
        }).should.equal('x11')
      })

      it('falls back to the Wayland display', () => {
        getLinuxDisplayBackend('', {
          platform: 'linux',
          env: { WAYLAND_DISPLAY: 'wayland-0' }
        }).should.equal('wayland')
      })

      it('falls back to the X11 display', () => {
        getLinuxDisplayBackend('', {
          platform: 'linux',
          env: { DISPLAY: ':1' }
        }).should.equal('x11')
      })

      it('returns null when the Linux backend is unknown', () => {
        expect(getLinuxDisplayBackend('', { platform: 'linux', env: {} })).to.equal(null)
      })
    })

    describe('shouldRelaunchWithX11', () => {
      const waylandSession = { platform: 'linux', env: { XDG_SESSION_TYPE: 'wayland', WAYLAND_DISPLAY: 'wayland-0' } }
      const notFlatpak = () => false

      it('relaunches on native Wayland when enabled', () => {
        shouldRelaunchWithX11(true, [], 'wayland', waylandSession, notFlatpak).should.equal(true)
        shouldRelaunchWithX11(true, ['--hidden'], 'wayland', waylandSession, notFlatpak).should.equal(true)
        shouldRelaunchWithX11(true, [], '', waylandSession, notFlatpak).should.equal(true)
      })

      it('does not relaunch when disabled', () => {
        shouldRelaunchWithX11(false, [], 'wayland', waylandSession, notFlatpak).should.equal(false)
        shouldRelaunchWithX11(undefined, [], 'wayland', waylandSession, notFlatpak).should.equal(false)
        shouldRelaunchWithX11('true', [], 'wayland', waylandSession, notFlatpak).should.equal(false)
      })

      it('does not relaunch when already running with the X11 backend', () => {
        shouldRelaunchWithX11(true, [], 'x11', waylandSession, notFlatpak).should.equal(false)
      })

      it('does not relaunch when the ozone platform is passed explicitly', () => {
        shouldRelaunchWithX11(true, ['--ozone-platform=wayland'], 'wayland', waylandSession, notFlatpak).should.equal(false)
      })

      it('does not relaunch when running a command', () => {
        shouldRelaunchWithX11(true, ['pause', '-d', '60'], 'wayland', waylandSession, notFlatpak).should.equal(false)
        shouldRelaunchWithX11(true, ['--hidden', 'help'], 'wayland', waylandSession, notFlatpak).should.equal(false)
      })

      it('does not relaunch in an X11 session', () => {
        shouldRelaunchWithX11(true, [], '', { platform: 'linux', env: { XDG_SESSION_TYPE: 'x11', DISPLAY: ':0' } }, notFlatpak).should.equal(false)
      })

      it('does not relaunch inside Flatpak', () => {
        shouldRelaunchWithX11(true, [], 'wayland', waylandSession, () => true).should.equal(false)
      })

      it('does not relaunch on other platforms', () => {
        shouldRelaunchWithX11(true, [], '', { platform: 'darwin', env: {} }, notFlatpak).should.equal(false)
        shouldRelaunchWithX11(true, [], '', { platform: 'win32', env: {} }, notFlatpak).should.equal(false)
      })
    })

    describe('shouldSuggestX11OnWayland', () => {
      const waylandSession = { platform: 'linux', env: { XDG_SESSION_TYPE: 'wayland', WAYLAND_DISPLAY: 'wayland-0' } }
      const notFlatpak = () => false

      it('suggests on native Wayland', () => {
        shouldSuggestX11OnWayland(false, '', waylandSession, notFlatpak).should.equal(true)
        shouldSuggestX11OnWayland(undefined, 'wayland', waylandSession, notFlatpak).should.equal(true)
      })

      it('does not suggest when already enabled', () => {
        shouldSuggestX11OnWayland(true, '', waylandSession, notFlatpak).should.equal(false)
      })

      it('does not suggest when running with the X11 backend', () => {
        shouldSuggestX11OnWayland(false, 'x11', waylandSession, notFlatpak).should.equal(false)
      })

      it('does not suggest in an X11 session', () => {
        shouldSuggestX11OnWayland(false, '', { platform: 'linux', env: { XDG_SESSION_TYPE: 'x11', DISPLAY: ':0' } }, notFlatpak).should.equal(false)
      })

      it('does not suggest inside Flatpak', () => {
        shouldSuggestX11OnWayland(false, '', waylandSession, () => true).should.equal(false)
      })

      it('does not suggest on other platforms', () => {
        shouldSuggestX11OnWayland(false, '', { platform: 'darwin', env: {} }, notFlatpak).should.equal(false)
      })
    })
  })
})
