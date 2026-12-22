/* global Option */
import VersionChecker from './utils/versionChecker.js'
import { setSameWidths } from './utils/sameWidths.js'
import HtmlTranslate from './utils/htmlTranslate.js'

import { fillCities } from './cityOptions-renderer.js'
import './platform.js'

const versionChecker = new VersionChecker()

window.onload = async (e) => {
  let versionCheckStarted = false
  let lastPrayerRender = 0
  const bounds = await window.stretchly.getWindowBounds()
  if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    const imagesWithDarkVersion = document.querySelectorAll('[data-has-dark-version]')
    imagesWithDarkVersion.forEach(image => {
      // replace last occurance https://github.com/electron-userland/electron-builder/issues/5152
      const newSource = image.src.replace(/.([^.]*)$/, '-dark.' + '$1')
      image.src = newSource
    })
  }

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
    const imagesWithDarkVersion = document.querySelectorAll('[data-has-dark-version]')
    if (event.matches) {
      imagesWithDarkVersion.forEach(image => {
        const newSource = image.src.replace(/.([^.]*)$/, '-dark.' + '$1')
        image.src = newSource
      })
    } else {
      imagesWithDarkVersion.forEach(image => {
        const newSource = image.src.replace('-dark.', '.')
        image.src = newSource
      })
    }
  })

  document.ondragover = event =>
    event.preventDefault()

  document.ondrop = event =>
    event.preventDefault()

  document.onkeydown = async event => {
    if (event.key === 'd' && (event.ctrlKey || event.metaKey)) {
      const [
        reference, timeleft, breaknumber,
        postponesnumber, settingsfile, logsfile, doNotDisturb, imagesfolder, audiofolder
      ] = await window.stretchly.showDebug()
      const debugInfo = document.querySelector('.debug > :first-child')
      if (!debugInfo.classList.contains('hidden')) {
        debugInfo.classList.add('hidden')
      } else {
        debugInfo.classList.remove('hidden')
        document.querySelector('#reference').innerHTML = reference
        document.querySelector('#timeleft').innerHTML = timeleft
        document.querySelector('#breakNumber').innerHTML = breaknumber
        document.querySelector('#postponesNumber').innerHTML = postponesnumber
        document.querySelector('#settingsfile').textContent = settingsfile
        document.querySelector('#logsfile').textContent = logsfile
        document.querySelector('#imagesfolder').textContent = imagesfolder
        document.querySelector('#audiofolder').textContent = audiofolder
        document.querySelector('#donotdisturb').innerHTML = doNotDisturb
        document.querySelector('#node').innerHTML = await window.runtime.node()
        document.querySelector('#chrome').innerHTML = await window.runtime.chrome()
        document.querySelector('#electron').innerHTML = await window.runtime.electron()
        document.querySelector('#platform').innerHTML = await window.runtime.platform()
        document.querySelector('#windowsStore').innerHTML = await window.runtime.windowsStore() || false
        document.querySelector('#windowsPortable').innerHTML = await window.runtime.windowsPortable() || false
      }
      setWindowHeight()
    }
  }

  window.stretchly.onTranslate(async () => {
    renderSettings(await window.settings.currentSettings())
    renderPrayer()
  })

  document.querySelector('.debug button').onclick = async (event) => {
    event.preventDefault()
    const toCopy = document.querySelector('#to-copy')
    await navigator.clipboard.writeText(toCopy.textContent)
    const copiedEl = document.createElement('span')
    copiedEl.innerHTML = ' copied!'
    event.target.parentNode.appendChild(copiedEl)
    setTimeout(() => copiedEl.remove(), 1275)
  }

  document.querySelectorAll('.navigation a').forEach(element => {
    element.onclick = event => {
      event.preventDefault()
      event.target.closest('.navigation').childNodes.forEach(link => {
        if (link.classList) {
          link.classList.remove('active')
        }
      })
      event.target.closest('a').classList.add('active')

      const toBeDisplayed = document.querySelector(`.${event.target.closest('[data-section]').getAttribute('data-section')}`)
      document.querySelectorAll('body > div:not(.custom-message)').forEach(section => {
        if (section !== toBeDisplayed) {
          section.classList.add('hidden')
        } else {
          section.classList.remove('hidden')
        }
      })

      setSameWidths()
      setWindowHeight()
      renderPrayer()
    }
  })

  function renderSettings (settings, attachEvents = false) {
    document.querySelector('#checkNewVersion').closest('div').classList.toggle('hidden', settings.disableAppUpdateFeatures)
    if (!settings.disableAppUpdateFeatures && settings.checkNewVersion && !versionCheckStarted) {
      versionCheckStarted = true
      document.querySelector('#latest').hidden = false
      const label = document.querySelector('.latest-version')
      versionChecker.latest()
        .then(version => { label.textContent = version.replace('v', '') })
        .catch(exception => {
          console.error(exception)
          label.textContent = 'N/A'
        })
    }
    document.querySelectorAll('[data-strict-mode]').forEach(element => {
      element.classList.toggle('hidden', settings.hideStrictModePreferences)
    })
    document.querySelector('#enablePostponeLong').closest('div').style.marginBottom = settings.hideStrictModePreferences ? '56px' : ''
    document.querySelectorAll('[data-preferences-file]').forEach(element => {
      element.classList.toggle('hidden', settings.hidePreferencesFileLocation)
    })
    const message = document.querySelector('.custom-message')
    message.textContent = settings.customPreferencesMessage
    message.classList.toggle('hidden', !settings.customPreferencesMessage)

    document.querySelectorAll('input[type="checkbox"]:not([data-day])').forEach(checkbox => {
      const isNegative = checkbox.classList.contains('negative')
      checkbox.checked = isNegative ? !settings[checkbox.value] : settings[checkbox.value]
      if (attachEvents && !checkbox.closest('.prayer')) {
        checkbox.onchange = (event) =>
          window.settings.saveSetting(checkbox.value,
            isNegative ? !checkbox.checked : checkbox.checked)
      }
    })

    document.querySelectorAll('input[type="radio"]').forEach(radio => {
      let value
      switch (radio.value) {
        case 'true':
          value = true
          break
        case 'false':
          value = false
          break
        default:
          value = radio.value
      }
      const savedValue = settings[radio.name]
      radio.checked = radio.name === 'longBreakColor'
        ? savedValue.toUpperCase() === value
        : savedValue === value
      if (attachEvents) {
        radio.onchange = (event) => {
          window.settings.saveSetting(radio.name, value)
        }
      }
    })

    document.querySelector('#language').value = settings.language
    if (attachEvents) {
      document.querySelector('#language').onchange = (event) => {
        window.settings.saveSetting('language', event.target.value)
      }
    }

    document.querySelector('#trayIconStyle').value = settings.trayIconStyle
    if (attachEvents) {
      document.querySelector('#trayIconStyle').onchange = (event) => {
        window.settings.saveSetting('trayIconStyle', event.target.value)
      }
    }

    document.querySelectorAll('input[type="range"]').forEach(async range => {
      const divisor = range.dataset.divisor
      const output = range.closest('div').querySelector('output')
      range.value = settings[range.name] / divisor
      const unit = output.dataset.unit
      output.innerHTML = await window.utils.formatUnitAndValue(unit, range.value)
      document.querySelector('#longBreakEvery').closest('div').querySelector('output')
        .innerHTML = await window.i18next.t('utils.minutes', { count: parseInt(longBreakIntervalMinutes()) })
      if (attachEvents) {
        range.onchange = async event => {
          output.innerHTML = await window.utils.formatUnitAndValue(unit, range.value)
          document.querySelector('#longBreakEvery').closest('div').querySelector('output')
            .innerHTML = await window.i18next.t('utils.minutes', { count: parseInt(longBreakIntervalMinutes()) })
          window.settings.saveSetting(range.name, range.value * divisor)
        }
        range.oninput = async event => {
          output.innerHTML = await window.utils.formatUnitAndValue(unit, range.value)
          document.querySelector('#longBreakEvery').closest('div').querySelector('output')
            .innerHTML = await window.i18next.t('utils.minutes', { count: parseInt(longBreakIntervalMinutes()) })
        }
      }
    })

    new HtmlTranslate(document).translate()
    document.documentElement.lang = settings.language
    document.querySelectorAll('[data-i18next-label]').forEach(async element => {
      element.setAttribute('aria-label', await window.i18next.t(element.dataset.i18nextLabel))
    })
    setWindowHeight()
  }

  document.querySelectorAll('.sounds .play').forEach(preview => {
    preview.onclick = () =>
      window.stretchly.playSound(preview.closest('div').querySelector('input').value)
  })

  setWindowHeight()

  document.querySelectorAll('.enabletype').forEach((element) => {
    element.onclick = async (event) => {
      const enabletypeChecked = document.querySelectorAll('.enabletype:checked')
      if (enabletypeChecked.length === 0) {
        element.checked = true
        window.settings.saveSetting(element.value, element.checked)
        window.alert(await window.i18next.t('preferences.schedule.cantDisableBoth'))
      }
    }
  })

  document.querySelector('.settings > div > button').onclick = (event) => {
    window.stretchly.restoreDefaults()
  }

  document.querySelectorAll('.about a').forEach((item) => {
    item.onclick = (event) => {
      event.preventDefault()
      if (item.classList.contains('file')) {
        window.electronApi.openPath(item.textContent)
      } else {
        window.electronApi.openExternal(item.href)
      }
    }
  })

  const initialSettings = await window.settings.currentSettings()
  renderSettings(initialSettings, true)
  window.settings.onRenderSettings(settings => {
    renderSettings(settings)
    renderPrayer()
  })

  // anything saved on the prayer tab can change the times, days or what is greyed out
  document.querySelector('.prayer').addEventListener('change', async (event) => {
    const { target } = event
    const oneDay = document.querySelector('#oneDay')
    oneDay.hidden = true
    if (target.id === 'city') {
      await window.settings.saveSetting('city', target.value)
    } else if (target.id === 'workStart' || target.id === 'workEnd') {
      await window.settings.saveSetting(target.id, target.value)
    } else if (target.id === 'prayerOffset') {
      const offset = Math.max(-30, Math.min(30, Math.round(Number(target.value) || 0)))
      await window.settings.saveSetting('prayerOffset', offset)
    } else if (target.dataset.day) {
      const days = [...document.querySelectorAll('[data-day]:checked')].map(day => Number(day.dataset.day))
      if (days.length === 0) {
        target.checked = true
        oneDay.hidden = false
        return
      }
      await window.settings.saveSetting('workDays', days)
    } else if (target.type === 'checkbox') {
      await window.settings.saveSetting(target.value, target.checked)
    } else {
      return // the duration slider saves itself
    }
    renderPrayer()
  })
  renderPrayer()
  // keeps the "next" mark current without touching a list or field in use
  setInterval(async () => renderTimes(await window.prayer.info()), 30000)

  async function renderPrayer () {
    const render = ++lastPrayerRender
    const settings = await window.settings.currentSettings()
    const info = await window.prayer.info()
    if (render !== lastPrayerRender) return // a newer change is already being drawn

    await renderTimes(info)
    const city = fillCities(document.querySelector('#city'), info.cities, settings)
    document.querySelector('#cityNote').hidden = city?.confirmed !== false

    document.querySelector('#prayerOffset').value = settings.prayerOffset
    document.querySelector('#prayerBreakDuration').disabled = !settings.prayerBreaks
    document.querySelector('#workTimes').disabled = !settings.workHoursOnly

    const weekday = new Intl.DateTimeFormat(settings.language, { weekday: 'long', timeZone: 'UTC' })
    document.querySelectorAll('[data-day]').forEach(day => {
      const number = Number(day.dataset.day)
      day.checked = info.workDays.includes(number)
      day.labels[0].textContent = weekday.format(Date.UTC(2023, 0, 1 + number)) // 2023-01-01 was a Sunday
    })

    fillHours(document.querySelector('#workStart'), settings.workStart)
    fillHours(document.querySelector('#workEnd'), settings.workEnd)
    if (!document.querySelector('.prayer').classList.contains('hidden')) setWindowHeight()
  }

  async function renderTimes (info) {
    const nextText = await window.i18next.t('preferences.prayer.next')
    document.querySelector('.times').replaceChildren(...info.times.map(time => {
      const item = document.createElement('li')
      item.append(Object.assign(document.createElement('span'), { textContent: time.label }))
      if (time.next) {
        item.className = 'next'
        item.append(Object.assign(document.createElement('span'), { textContent: nextText }))
      }
      item.append(Object.assign(document.createElement('time'), { textContent: time.time }))
      return item
    }))
  }

  // half-hour steps: a list shows Western digits in every system language
  function fillHours (select, value) {
    const hours = Array.from({ length: 48 }, (_, i) =>
      `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
    if (!hours.includes(value)) hours.push(value)
    select.replaceChildren(...hours.sort().map(hour => new Option(hour, hour)))
    select.value = value
  }

  document.querySelector('.version').innerHTML = await window.stretchly.getVersion()

  function setWindowHeight () {
    const classes = document.querySelector('body').classList
    const scrollHeight = document.querySelector('body').scrollHeight
    const availHeight = window.screen.availHeight
    let height = null
    if (classes.contains('win32')) {
      if (scrollHeight + 40 > availHeight) {
        height = availHeight
      } else {
        height = scrollHeight + 40
      }
    } else {
      if (scrollHeight + 32 > availHeight) {
        height = availHeight
      } else {
        height = scrollHeight + 32
      }
    }
    if (height) {
      window.stretchly.setWindowSize(bounds.width, height)
    }
  }

  function longBreakIntervalMinutes () {
    const miniBreakInterval = document.querySelector('#miniBreakEvery').value * 1
    const longBreakInterval = document.querySelector('#longBreakEvery').value * 1
    return miniBreakInterval * (longBreakInterval + 1)
  }
}
