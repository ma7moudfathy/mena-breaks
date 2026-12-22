import 'chai/register-should'
import AppIcon from '../app/utils/appIcon'

describe('appIcon', function () {
  it('trayIconFileName works for dark mode on macOS', function () {
    const appIcon = new AppIcon({
      paused: false,
      monochrome: false,
      inverted: false,
      darkMode: true,
      platform: 'darwin',
      trayIconStyle: 'default',
      timeToBreak: 2,
      reference: 'finishMiniBreak'
    })
    appIcon.trayIconFileName.should.equal('trayMacDark.png')
  })

  it('trayIconFileName ignores time style in filename (uses default icon)', function () {
    const appIcon = new AppIcon({
      paused: false,
      monochrome: false,
      inverted: false,
      darkMode: true,
      platform: 'darwin',
      trayIconStyle: 'time',
      timeToBreak: 2,
      reference: 'startMiniBreak'
    })
    appIcon.trayIconFileName.should.equal('trayMacDark.png')
  })

  it('trayIconFileName works for light mode on macOS, Linux and Windows', function () {
    new AppIcon({ paused: false, monochrome: false, inverted: false, darkMode: false, platform: 'darwin' })
      .trayIconFileName.should.equal('trayMac.png')
    new AppIcon({ paused: false, monochrome: false, inverted: false, darkMode: false, platform: 'linux' })
      .trayIconFileName.should.equal('tray.png')
    new AppIcon({ paused: false, monochrome: false, inverted: false, darkMode: false, platform: 'win32' })
      .trayIconFileName.should.equal('tray.ico')
  })

  it('trayIconFileName works for dark mode on Linux and Windows', function () {
    new AppIcon({ paused: false, monochrome: false, inverted: false, darkMode: true, platform: 'linux' })
      .trayIconFileName.should.equal('trayDark.png')
    new AppIcon({ paused: false, monochrome: false, inverted: false, darkMode: true, platform: 'win32' })
      .trayIconFileName.should.equal('trayDark.ico')
  })

  it('trayIconFileName works for paused state on all platforms', function () {
    new AppIcon({ paused: true, monochrome: false, inverted: false, darkMode: false, platform: 'darwin' })
      .trayIconFileName.should.equal('trayMacPaused.png')
    new AppIcon({ paused: true, monochrome: false, inverted: false, darkMode: true, platform: 'darwin' })
      .trayIconFileName.should.equal('trayMacPausedDark.png')
    new AppIcon({ paused: true, monochrome: false, inverted: false, darkMode: false, platform: 'linux' })
      .trayIconFileName.should.equal('trayPaused.png')
    new AppIcon({ paused: true, monochrome: false, inverted: false, darkMode: true, platform: 'win32' })
      .trayIconFileName.should.equal('trayPausedDark.ico')
  })

  it('trayIconFileName works for monochrome and inverted monochrome on all platforms', function () {
    new AppIcon({ paused: false, monochrome: true, inverted: false, darkMode: false, platform: 'darwin' })
      .trayIconFileName.should.equal('trayMacMonochromeTemplate.png')
    new AppIcon({ paused: true, monochrome: true, inverted: false, darkMode: false, platform: 'darwin' })
      .trayIconFileName.should.equal('trayMacMonochromePausedTemplate.png')
    new AppIcon({ paused: false, monochrome: true, inverted: false, darkMode: false, platform: 'linux' })
      .trayIconFileName.should.equal('trayMonochrome.png')
    new AppIcon({ paused: false, monochrome: true, inverted: true, darkMode: true, platform: 'linux' })
      .trayIconFileName.should.equal('trayMonochromeInverted.png')
    new AppIcon({ paused: true, monochrome: true, inverted: true, darkMode: true, platform: 'win32' })
      .trayIconFileName.should.equal('trayMonochromeInvertedPaused.ico')
  })

  it('trayTitle shows minutes left on macOS when trayIconStyle is time', function () {
    new AppIcon({
      platform: 'darwin',
      paused: false,
      trayIconStyle: 'time',
      timeToBreak: 14,
      reference: 'startMiniBreak'
    }).trayTitle.should.equal('14')

    new AppIcon({
      platform: 'darwin',
      paused: false,
      trayIconStyle: 'time',
      timeToBreak: 8,
      reference: 'startPrayerBreak'
    }).trayTitle.should.equal('8')

    new AppIcon({
      platform: 'darwin',
      paused: false,
      trayIconStyle: 'time',
      timeToBreak: 0,
      reference: 'startLongBreakNotification'
    }).trayTitle.should.equal('0')
  })

  it('trayTitle is empty for default style, non-macOS, paused, in-break or outside work hours', function () {
    new AppIcon({ platform: 'darwin', paused: false, trayIconStyle: 'default', timeToBreak: 10, reference: 'startMiniBreak' })
      .trayTitle.should.equal('')
    new AppIcon({ platform: 'linux', paused: false, trayIconStyle: 'time', timeToBreak: 10, reference: 'startMiniBreak' })
      .trayTitle.should.equal('')
    new AppIcon({ platform: 'win32', paused: false, trayIconStyle: 'time', timeToBreak: 10, reference: 'startMiniBreak' })
      .trayTitle.should.equal('')
    new AppIcon({ platform: 'darwin', paused: true, trayIconStyle: 'time', timeToBreak: 10, reference: 'startMiniBreak' })
      .trayTitle.should.equal('')
    new AppIcon({ platform: 'darwin', paused: false, trayIconStyle: 'time', timeToBreak: 10, reference: 'finishMiniBreak' })
      .trayTitle.should.equal('')
    new AppIcon({ platform: 'darwin', paused: false, trayIconStyle: 'time', timeToBreak: 10, reference: 'finishLongBreak' })
      .trayTitle.should.equal('')
    new AppIcon({ platform: 'darwin', paused: false, trayIconStyle: 'time', timeToBreak: 10, reference: 'finishPrayerBreak' })
      .trayTitle.should.equal('')
    new AppIcon({ platform: 'darwin', paused: false, trayIconStyle: 'time', timeToBreak: 10, reference: 'waitForWorkHours' })
      .trayTitle.should.equal('')
    new AppIcon({ platform: 'darwin', paused: false, trayIconStyle: 'time', timeToBreak: -1, reference: 'startMiniBreak' })
      .trayTitle.should.equal('')
    new AppIcon({ platform: 'darwin', paused: false, trayIconStyle: 'time', timeToBreak: null, reference: 'startMiniBreak' })
      .trayTitle.should.equal('')
  })

  it('windowIconFileName works for light and dark mode', function () {
    new AppIcon({ darkMode: false }).windowIconFileName.should.equal('tray.png')
    new AppIcon({ darkMode: true }).windowIconFileName.should.equal('trayDark.png')
  })
})
