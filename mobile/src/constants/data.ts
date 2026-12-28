/**
 * Static, non-market content only (option-chain demo rows, mutual funds, IPOs,
 * research cards, tools). Stock / ETF / index symbols and prices are NOT
 * hardcoded here any more - they are fetched from the server API
 * (`GET /api/market/instruments`, `GET /api/market/live/*`) and derived with
 * `useStockLists()` / `useIndexList()`.
 */

export const OPTION_CHAIN = [
  { strike: '25,850 CE', ltp: '₹210.20', change: '+₹105.70 (+101.15%)', tag: 'ITM', up: true, symbol: 'NIFTY', expiry: '08-Dec-26 25850 CE' },
  { strike: '25,900 CE', ltp: '₹163.05', change: '+₹83.60 (+105.22%)', tag: 'ITM', up: true, symbol: 'NIFTY', expiry: '08-Dec-26 25900 CE' },
  { strike: '25,950 CE', ltp: '₹116.30', change: '+₹57.80 (+98.80%)', tag: 'ITM', up: true, symbol: 'NIFTY', expiry: '08-Dec-26 25950 CE' },
  { strike: '26,000 CE', ltp: '₹75.95', change: '+₹33.80 (+80.19%)', tag: 'ITM', up: true, symbol: 'NIFTY', expiry: '08-Dec-26 26000 CE' },
  { strike: '26,050 CE', ltp: '₹44.15', change: '+₹15.05 (+51.72%)', tag: 'ATM', up: true, symbol: 'NIFTY', expiry: '08-Dec-26 26050 CE' },
  { strike: '26,100 CE', ltp: '₹23.85', change: '+₹3.95 (+19.85%)', tag: 'OTM', up: true, symbol: 'NIFTY', expiry: '08-Dec-26 26100 CE' },
  { strike: '26,150 CE', ltp: '₹12.00', change: '-₹1.20 (-9.09%)', tag: 'OTM', up: false, symbol: 'NIFTY', expiry: '08-Dec-26 26150 CE' },
];

export const MUTUAL_FUNDS = [
  { name: 'HDFC Pharma and Healthcare Fund', category: 'Regular • Growth', minSip: '₹100', investors: '4K+ investors', returns: '30%' },
  { name: 'HDFC Defence Fund', category: 'Regular • Growth', minSip: '₹100', investors: '22K+ investors', returns: '30%' },
  { name: 'UTI Silver ETF Fund of Fund', category: 'Regular • Growth', minSip: '₹25', investors: '8K+ investors', returns: '27%' },
  { name: 'Kotak Silver ETF Fund of Fund', category: 'Regular • Growth', minSip: '₹100', investors: '5K+ investors', returns: '27%' },
];

export const ORDERS = [];

export const POSITIONS = [];

export const HOME_RESEARCH = [
  { name: 'NIFTY', sub: '15 Dec 26500 CE', price: '₹64.05', change: '+₹29.85 (+87.28%)', up: true, target: '88.91%', logo: 'N', bg: '#f2f2f2', fg: '#1a2a6c' },
  { name: 'DRREDDY', sub: '29 Dec 1500 CE', price: '₹15.40', change: '+₹1.45 (+10.39%)', up: true, target: '42.86%', logo: 'D', bg: '#6a3fd6' },
  { name: 'LUPIN', sub: '29 Dec 2200 CE', price: '₹52.30', change: '+₹4.90 (+10.34%)', up: true, target: '36.20%', logo: 'L', bg: '#159a5b' },
];

export const HOME_OPEN_IPOS = [
  { name: 'Integris Medte...', tag: 'MAINBOARD', sub: 'Subscribed : 0.28x', closing: 'Closing Today', logo: 'IM', bg: '#f2f2f2', fg: '#333' },
  { name: 'Travelstack Te...', tag: 'MAINBOARD', sub: 'Subscribed : 0.28x', closing: 'Closing Today', logo: 'TP', bg: '#f2f2f2', fg: '#1a3a8a' },
  { name: 'Tmol Holding...', tag: 'MAINBOARD', sub: 'Subscribed : 0.28x', closing: 'Closing Today', logo: 'TM', bg: '#f2f2f2', fg: '#c62828' },
];

export const HOME_COMMODITIES = [
  { name: 'Crude Oil', exchange: 'NSE', price: '₹7,600.00', change: '-₹50.00 (-0.65%)', up: false, icon: '🛢️', footer: 'Options Expiry Tomorrow' },
  { name: 'Crude Oil', exchange: 'MCX', price: '₹7,601.00', change: '-₹40.00 (-0.52%)', up: false, icon: '🛢️', footer: 'Options Expiry 16 Dec' },
  { name: 'Natural Gas', exchange: 'MCX', price: '₹338.20', change: '+₹7.20 (+2.18%)', up: true, icon: '🔥', footer: 'Options Expiry 16 Dec' },
];

export const HOME_TOOLS = [
  { label: 'FII/DII', icon: '👤' },
  { label: 'Indices', icon: '🌐' },
  { label: 'smallcase', icon: '🧰' },
  { label: 'GTT', icon: '📅' },
  { label: 'Sensibull', icon: '🔻' },
];
