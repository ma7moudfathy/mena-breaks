const NON_COUNTDOWN_REFS = new Set([
  null,
  undefined,
  'finishMiniBreak',
  'finishLongBreak',
  'finishPrayerBreak',
  'waitForWorkHours',
  'waitForWorkEnd',
  'resumeBreaks'
])

class AppIcon {
  constructor ({
    platform,
    paused,
    monochrome,
    inverted,
    darkMode,
    trayIconStyle,
    timeToBreak,
    reference
  }) {
    this.platform = platform
    this.paused = paused
    this.monochrome = monochrome
    this.inverted = inverted
    this.darkMode = darkMode
    this.trayIconStyle = trayIconStyle
    this.timeToBreak = timeToBreak
    this.reference = reference
  }

  get trayIconFileName () {
    const pausedString = this.paused ? 'Paused' : ''
    const invertedMonochromeString = this.inverted ? 'Inverted' : ''
    const darkModeString = this.darkMode ? 'Dark' : ''

    if (this.monochrome) {
      if (this.platform === 'darwin') {
        return `trayMacMonochrome${pausedString}Template.png`
      } else {
        const extString = this.platform === 'win32' ? 'ico' : 'png'
        return `trayMonochrome${invertedMonochromeString}${pausedString}.${extString}`
      }
    } else {
      if (this.platform === 'darwin') {
        return `trayMac${pausedString}${darkModeString}.png`
      } else {
        const extString = this.platform === 'win32' ? 'ico' : 'png'
        return `tray${pausedString}${darkModeString}.${extString}`
      }
    }
  }

  get trayTitle () {
    if (this.platform !== 'darwin' || this.trayIconStyle !== 'time') {
      return ''
    }
    if (this.paused || NON_COUNTDOWN_REFS.has(this.reference)) {
      return ''
    }
    if (!Number.isInteger(this.timeToBreak) || this.timeToBreak < 0) {
      return ''
    }
    return String(this.timeToBreak)
  }

  get windowIconFileName () {
    const darkModeString = this.darkMode ? 'Dark' : ''

    return `tray${darkModeString}.png`
  }
}

export default AppIcon
