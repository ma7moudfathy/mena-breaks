import { createRequire } from 'node:module'

const { longBreakIdeas } = createRequire(import.meta.url)('../locales/ar.json')

// Starting list for people who write their own ideas in the config file.
// Drink ideas are left out: custom ideas are never filtered in Ramadan.
export default Object.entries(longBreakIdeas)
  .filter(([id]) => !['drinkWaterLong', 'makeDrink'].includes(id))
  .map(([, { title, text }]) => ({ data: [title, text], enabled: true }))
