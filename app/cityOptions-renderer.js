/* global Option */
// Fills a <select> with cities grouped by country; returns the chosen city.
export function fillCities (select, cities, { city, language }) {
  const groups = new Map()
  for (const item of cities) {
    const country = language === 'ar' ? item.countryAr : item.countryEn
    if (!groups.has(country)) {
      groups.set(country, Object.assign(document.createElement('optgroup'), { label: country }))
    }
    groups.get(country).append(new Option(item[language] ?? item.en, item.id))
  }
  select.replaceChildren(...groups.values())
  select.value = city
  return cities.find(item => item.id === city)
}
