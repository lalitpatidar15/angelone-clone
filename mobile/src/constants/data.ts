/**
 * Static navigation config only (tool labels / icons). All market and product
 * data is fetched live from the server API (`src/api/content.ts` and
 * `src/api/market.ts`) - nothing price-related is hardcoded here any more.
 */

export const HOME_TOOLS = [
  { label: 'FII/DII', icon: '👤' },
  { label: 'Indices', icon: '🌐' },
  { label: 'smallcase', icon: '🧰' },
  { label: 'GTT', icon: '📅' },
  { label: 'Sensibull', icon: '🔻' },
];
