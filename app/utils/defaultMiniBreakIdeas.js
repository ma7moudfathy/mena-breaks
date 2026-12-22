import { createRequire } from 'node:module'

const { miniBreakIdeas } = createRequire(import.meta.url)('../locales/ar.json')

// Starting list for people who write their own ideas in the config file.
// Drink ideas are left out: custom ideas are never filtered in Ramadan.
export default Object.entries(miniBreakIdeas)
  .filter(([id]) => id !== 'drinkWater')
  .map(([, { text }]) => ({ data: text, enabled: true }))
