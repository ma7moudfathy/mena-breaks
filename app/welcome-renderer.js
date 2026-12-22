import HtmlTranslate from './utils/htmlTranslate.js'
import { fillCities } from './cityOptions-renderer.js'
import './platform.js'

window.onload = async () => {
  const language = document.querySelector('#language')
  const city = document.querySelector('#city')

  document.ondragover = event =>
    event.preventDefault()

  document.ondrop = event =>
    event.preventDefault()

  async function render () {
    const settings = await window.settings.currentSettings()
    await new HtmlTranslate(document).translate()
    document.documentElement.lang = settings.language
    language.value = settings.language
    document.querySelector(settings.workHoursOnly ? '#workOnly' : '#allDay').checked = true
    const { cities } = await window.prayer.info()
    const chosen = fillCities(city, cities, settings)
    document.querySelector('#cityNote').hidden = chosen?.confirmed !== false
  }

  language.onchange = () => window.settings.saveSetting('language', language.value)
  city.onchange = async () => {
    await window.settings.saveSetting('city', city.value)
    await render()
  }
  document.querySelectorAll('input[type="radio"]').forEach(radio => {
    radio.onchange = () => window.settings.saveSetting(radio.name, radio.value === 'true')
  })
  document.querySelector('#start').onclick = async () => {
    await window.settings.saveSetting('isFirstRun', false)
    window.stretchly.closeWindow()
  }

  window.stretchly.onTranslate(render)
  await render()
  language.focus()
}
