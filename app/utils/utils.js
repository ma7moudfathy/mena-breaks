import fs from 'node:fs'
import { DateTime } from 'luxon'

function formatClock (totalSeconds) {
  const safe = Math.max(0, totalSeconds)
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

function formatTimeRemaining (milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000))
  return formatClock(totalSeconds)
}

function formatElapsedDuration (milliseconds, locale, i18next) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000))
  const clock = formatClock(totalSeconds)
  return i18next ? i18next.t('utils.elapsed', { count: clock }) : `+${clock}`
}

function formatTimeIn (milliseconds, locale, i18next) {
  const totalMinutes = Math.max(0, Math.round(milliseconds / 60000))
  if (totalMinutes < 60) {
    return i18next.t('utils.inMinutes', { count: totalMinutes })
  }
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (minutes === 0) {
    return i18next.t('utils.inHours', { count: hours })
  }
  return i18next.t('utils.inHoursMinutes', { hours, minutes })
}

function formatUnitAndValue (unit, value, i18next) {
  if (unit === 'seconds') {
    if (value < 60) {
      return i18next.t('utils.seconds', { count: parseInt(value) })
    } else {
      const val = parseFloat((value / 60).toFixed(1))
      if (val % 1 === 0) {
        return i18next.t('utils.minutes', { count: parseInt(val) })
      } else {
        return i18next.t('utils.minutes', { count: parseFloat(val) })
      }
    }
  } else {
    return i18next.t(`utils.${unit}`, { count: parseInt(value) })
  }
}

// does not consider `postponesLimit`
function canPostpone (postpone, passedPercent, postponePercent) {
  return postpone && passedPercent <= postponePercent
}

// Outside strict mode, skip is available from the first second.
// does not consider `postponesLimit`
function canSkip (strictMode, postpone, passedPercent, postponePercent) {
  return !strictMode
}

function formatKeyboardShortcut (keyboardShortcut) {
  return keyboardShortcut.replace('Or', '/').replace('+', ' + ')
}

function formatCurrentTime (format, dateTime = DateTime.local()) {
  return dateTime.toFormat(format, { locale: dateTime.locale })
}

function minutesRemaining (milliseconds) {
  return Math.round(milliseconds / 60000.0)
}

function shouldShowNotificationTitle (platform, systemVersion, semver) {
  if (platform === 'win32' && semver.gte(semver.coerce(systemVersion), '10.0.19042')) {
    return false
  }
  if (platform === 'darwin' && semver.gte(semver.coerce(systemVersion), '10.16.0')) {
    return false
  }
  return true
}

function insideFlatpak (runtime = process, fileExists = fs.existsSync) {
  return runtime.platform === 'linux' && fileExists('/.flatpak-info')
}

function insideWindowsStore (runtime = process) {
  return runtime.platform === 'win32' && !!runtime.windowsStore
}

function insideSnap (runtime = process) {
  return runtime.platform === 'linux' && !!runtime.env.SNAP
}

function insideWindowsPortable (runtime = process) {
  return runtime.platform === 'win32' && !!runtime.env.PORTABLE_EXECUTABLE_DIR
}

function getLinuxDisplayBackend (ozonePlatform = '', runtime = process) {
  if (runtime.platform !== 'linux') return null

  const normalizedOzonePlatform = ozonePlatform.trim().toLowerCase()
  if (normalizedOzonePlatform === 'wayland' || normalizedOzonePlatform === 'x11') {
    return normalizedOzonePlatform
  }

  const normalizedSessionType = (runtime.env.XDG_SESSION_TYPE || '').trim().toLowerCase()
  if (normalizedSessionType === 'wayland' || normalizedSessionType === 'x11') {
    return normalizedSessionType
  }

  if (runtime.env.WAYLAND_DISPLAY) return 'wayland'
  if (runtime.env.DISPLAY) return 'x11'
  return null
}

function shouldRelaunchWithX11 (forceX11OnWayland, commandLineArguments, ozonePlatform, runtime = process, fileExists = fs.existsSync) {
  if (forceX11OnWayland !== true) return false
  if (!commandLineArguments.every(arg => arg.startsWith('--'))) return false
  if (commandLineArguments.some(arg => arg.startsWith('--ozone-platform='))) return false
  if (insideFlatpak(runtime, fileExists)) return false
  return getLinuxDisplayBackend(ozonePlatform, runtime) === 'wayland'
}

function shouldSuggestX11OnWayland (forceX11OnWayland, ozonePlatform, runtime = process, fileExists = fs.existsSync) {
  if (forceX11OnWayland === true) return false
  if (insideFlatpak(runtime, fileExists)) return false
  return getLinuxDisplayBackend(ozonePlatform, runtime) === 'wayland'
}

export {
  formatTimeRemaining,
  formatElapsedDuration,
  formatTimeIn,
  formatUnitAndValue,
  canPostpone,
  canSkip,
  formatKeyboardShortcut,
  formatCurrentTime,
  minutesRemaining,
  shouldShowNotificationTitle,
  insideFlatpak,
  insideWindowsStore,
  insideSnap,
  insideWindowsPortable,
  getLinuxDisplayBackend,
  shouldRelaunchWithX11,
  shouldSuggestX11OnWayland
}
