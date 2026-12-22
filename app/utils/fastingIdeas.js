// Idea ids excluded during Ramadan daytime (Fajr until Maghrib).
// Builder B lists the exact ids used in ar.json / en.json; reviewer reconciles this set.
const FASTING_EXCLUDED_IDEA_IDS = new Set([
  'drinkWater',
  'drinkWaterLong',
  'makeDrink'
])

function filterIdeasForFasting (ideasData) {
  return ideasData.filter(item => !FASTING_EXCLUDED_IDEA_IDS.has(item.id))
}

export {
  FASTING_EXCLUDED_IDEA_IDS,
  filterIdeasForFasting
}
