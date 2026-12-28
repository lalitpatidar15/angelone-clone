export const INDICES = [
  {
    name: 'NIFTY',
    value: '26,041.10',
    change: '+119.90 (+0.46%)',
    expiry: 'Expiry Today',
    up: true,
  },
  {
    name: 'SENSEX',
    value: '84,906.94',
    change: '+428.81 (+0.51%)',
    expiry: 'Expiry Today',
    up: true,
  },
];

export const WATCHLIST_STOCKS = [
  { symbol: 'FEDERALBNK', exchange: 'NSE', price: '₹355.70', change: '-₹2.80 (-0.78%)', up: false },
  { symbol: 'SOUTHBANK', exchange: 'NSE', price: '₹56.47', change: '-₹0.11 (-0.19%)', up: false },
  { symbol: 'IDFCFIRSTB', exchange: 'NSE', price: '₹84.50', change: '+₹0.52 (+0.62%)', up: true },
  { symbol: 'SUZLON', exchange: 'NSE', price: '₹34.70', change: '-₹0.15 (-0.43%)', up: false },
  { symbol: 'DISHTV', exchange: 'NSE', price: '₹1.96', change: '+₹0.01 (+0.51%)', up: true },
  { symbol: 'TRIDENT', exchange: 'NSE', price: '₹24.45', change: '+₹0.36 (+1.49%)', up: true },
];

export const BUZZING_STOCKS = [
  { symbol: 'IREDA', exchange: 'NSE', price: '₹122.87', change: '+₹0.60 (+0.49%)', up: true },
  { symbol: 'RTNPOWER', exchange: 'NSE', price: '₹6.33', change: '-₹0.06 (-0.94%)', up: false },
  { symbol: 'NHPC', exchange: 'NSE', price: '₹79.12', change: '+₹0.13 (+0.16%)', up: true },
  { symbol: 'TRENT', exchange: 'BSE', price: '₹3,297.10', change: '-₹22.90 (-0.69%)', up: false },
  { symbol: 'HDFCLIFE', exchange: 'NSE', price: '₹587.45', change: '+₹1.30 (+0.22%)', up: true },
  { symbol: 'ABB', exchange: 'NSE', price: '₹7,481.00', change: '+₹46.00 (+0.62%)', up: true },
];

export const MY_WATCHLIST_STOCKS = [
  { symbol: 'HEROMOTOCO', exchange: '25-FEB-27 5450 CE • BSE FO', price: '₹298.10', change: '-₹6.15 (-2.02%)', up: false },
  { symbol: 'ADANIENT', exchange: 'NSE', price: '₹2,571.70', change: '-₹42.20 (-1.61%)', up: false },
  { symbol: 'BAJFINANCE', exchange: 'NSE', price: '₹1,095.20', change: '+₹7.30 (+0.67%)', up: true },
  { symbol: 'BAJAJFINSV', exchange: 'NSE', price: '₹1,846.00', change: '+₹46.80 (+2.60%)', up: true },
  { symbol: 'SHRIRAMFIN', exchange: 'NSE', price: '₹917.10', change: '+₹17.15 (+1.91%)', up: true },
  { symbol: 'SBIN', exchange: 'NSE', price: '₹1,130.70', change: '+₹0.90 (+0.08%)', up: true },
  { symbol: 'HINDPETRO', exchange: 'NSE', price: '₹385.25', change: '+₹4.10 (+1.08%)', up: true },
];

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

/* -------------------------------------------------------------------------- */
/*                          HOME FEED (Stocks tab)                            */
/* -------------------------------------------------------------------------- */

export interface HomeStock {
  symbol: string;
  price: string;
  change: string;
  up: boolean;
  logo: string;
  bg: string;
  fg?: string;
  note?: string;
}

export const HOME_INTERESTED: HomeStock[] = [
  { symbol: 'POLYCAB', price: '₹7,590.50', change: '+₹281.50 (+3.85%)', up: true, logo: 'C', bg: '#e02020' },
];

export const HOME_TOP_MOVERS: HomeStock[] = [
  { symbol: 'POLYCAB', price: '₹7,590.50', change: '+₹281.50 (+3.85%)', up: true, logo: 'C', bg: '#e02020' },
  { symbol: 'TITAN', price: '₹4,834.50', change: '+₹166.10 (+3.56%)', up: true, logo: 'T', bg: '#0f3d3e' },
  { symbol: 'JINDALSTEL', price: '₹1,120.00', change: '+₹32.40 (+2.98%)', up: true, logo: 'J', bg: '#4a4f57' },
];

export const HOME_MOST_BOUGHT: HomeStock[] = [
  { symbol: 'ADANIPOWER', price: '₹184.65', change: '-₹13.11 (-6.63%)', up: false, logo: 'adani', bg: '#f2f2f2', fg: '#1b3a8a' },
  { symbol: 'HSCL', price: '₹615.50', change: '+₹51.50 (+9.13%)', up: true, logo: 'H', bg: '#f2f2f2', fg: '#d32f2f' },
  { symbol: 'PCJEWELLER', price: '₹15.36', change: '-₹0.30 (-1.92%)', up: false, logo: 'PCJ', bg: '#f2f2f2', fg: '#555' },
];

export const HOME_SIMILAR: HomeStock[] = [
  { symbol: 'HAVELLS', price: '₹1,122.70', change: '+₹12.90 (+1.16%)', up: true, logo: 'H', bg: '#e02020' },
  { symbol: 'KEI', price: '₹3,908.70', change: '+₹192.10 (+5.17%)', up: true, logo: 'KEI', bg: '#f2f2f2', fg: '#1565c0' },
  { symbol: 'STL', price: '₹59.20', change: '-₹14.30 (-19.45%)', up: false, logo: 'STL', bg: '#1b1f27' },
];

export const HOME_TOP_INTRADAY: HomeStock[] = [
  { symbol: 'HSCL', price: '₹615.20', change: '+₹51.20 (+9.08%)', up: true, logo: 'H', bg: '#f2f2f2', fg: '#d32f2f' },
  { symbol: 'DATAPATTNS', price: '₹4,846.30', change: '+₹456.30 (+10.39%)', up: true, logo: 'D', bg: '#f2f2f2', fg: '#c62828' },
  { symbol: 'ADANIPOWER', price: '₹184.65', change: '-₹12.86 (-6.50%)', up: false, logo: 'adani', bg: '#f2f2f2', fg: '#1b3a8a' },
];

export const HOME_LARGE_CAP: HomeStock[] = [
  { symbol: 'POLYCAB', price: '₹7,590.50', change: '+₹281.50 (+3.85%)', up: true, logo: 'C', bg: '#e02020' },
  { symbol: 'TITAN', price: '₹4,833.50', change: '+₹165.10 (+3.54%)', up: true, logo: 'T', bg: '#0f3d3e' },
  { symbol: 'HEROMOTOCO', price: '₹5,540.00', change: '+₹132.40 (+2.45%)', up: true, logo: 'H', bg: '#f2f2f2', fg: '#c62828' },
];

export const HOME_AFFORDABLE: HomeStock[] = [
  { symbol: 'PCJEWELLER', price: '₹15.36', change: '-₹0.30 (-1.92%)', up: false, logo: 'PCJ', bg: '#f2f2f2', fg: '#555' },
  { symbol: 'IDEA', price: '₹12.04', change: '+₹0.01 (+0.08%)', up: true, logo: 'VI', bg: '#e02020' },
  { symbol: 'YESBANK', price: '₹17.60', change: '+₹0.12 (+0.69%)', up: true, logo: 'Y', bg: '#1565c0' },
];

export const HOME_TOP_PERFORMERS: HomeStock[] = [
  { symbol: 'HCLTECH', price: '₹1,542.10', change: '1W Return: 8%', up: true, logo: 'HCL', bg: '#1565c0', note: '1W Return: 8%' },
  { symbol: 'INFY', price: '₹1,251.90', change: '1W Return: 6%', up: true, logo: 'Infy', bg: '#0d7fd6', note: '1W Return: 6%' },
  { symbol: 'DIVISLAB', price: '₹12,480.00', change: '1W Return: 5%', up: false, logo: 'D', bg: '#e02020', note: '1W Return: 5%' },
];

export const HOME_RSI_OVERSOLD: HomeStock[] = [
  { symbol: 'RATEGAIN', price: '₹672.50', change: '+₹53.20 (+8.59%)', up: true, logo: 'R', bg: '#f2f2f2', fg: '#c9a227' },
  { symbol: 'RRKABEL', price: '₹1,769.00', change: '+₹116.50 (+7.05%)', up: true, logo: 'RR', bg: '#f2f2f2', fg: '#e65100' },
  { symbol: 'FEDERALBNK', price: '₹132.40', change: '+₹3.70 (+2.88%)', up: true, logo: 'F', bg: '#f2f2f2', fg: '#1a3a8a' },
];

export const HOME_RSI_OVERBOUGHT: HomeStock[] = [
  { symbol: 'CHEMPLASTS', price: '₹336.60', change: '+₹37.00 (+12.35%)', up: true, logo: 'C', bg: '#f2f2f2', fg: '#1565c0' },
  { symbol: 'CARRARO', price: '₹672.45', change: '+₹25.25 (+3.90%)', up: true, logo: 'C', bg: '#f2f2f2', fg: '#d32f2f' },
  { symbol: 'BEL', price: '₹2,430.00', change: '+₹58.20 (+2.45%)', up: true, logo: 'B', bg: '#f2f2f2', fg: '#c62828' },
];

export const HOME_ACTIVE_VOLUME: HomeStock[] = [
  { symbol: 'ADANIPOWER', price: '₹184.90', change: '-₹12.86 (-6.50%)', up: false, logo: 'adani', bg: '#f2f2f2', fg: '#1b3a8a' },
  { symbol: 'PCJEWELLER', price: '₹15.36', change: '-₹0.30 (-1.92%)', up: false, logo: 'PCJ', bg: '#f2f2f2', fg: '#555' },
  { symbol: 'IDEA', price: '₹12.04', change: '₹0.00 (0.00%)', up: true, logo: 'VI', bg: '#e02020' },
];

export const HOME_ACTIVE_VALUE: HomeStock[] = [
  { symbol: 'ADANIPOWER', price: '₹184.90', change: '-₹12.86 (-6.50%)', up: false, logo: 'adani', bg: '#f2f2f2', fg: '#1b3a8a' },
  { symbol: 'DATAPATTNS', price: '₹4,849.20', change: '+₹459.20 (+10.46%)', up: true, logo: 'D', bg: '#f2f2f2', fg: '#c62828' },
  { symbol: 'BHARATFORG', price: '₹1,912.00', change: '+₹142.50 (+8.05%)', up: true, logo: 'B', bg: '#1565c0' },
];

export const HOME_POPULAR_COMPANIES: HomeStock[] = [
  { symbol: 'ADANIPOWER', price: '₹184.88', change: '-₹12.88 (-6.51%)', up: false, logo: 'adani', bg: '#f2f2f2', fg: '#1b3a8a' },
  { symbol: 'IDEA', price: '₹12.04', change: '+₹0.01 (+0.08%)', up: true, logo: 'VI', bg: '#e02020' },
  { symbol: 'CANBK', price: '₹132.60', change: '-₹0.72 (-0.54%)', up: false, logo: 'C', bg: '#1565c0' },
];

export const HOME_TRENDING_ETFS: HomeStock[] = [
  { symbol: 'TATAGOLD', price: '₹12.47', change: '-₹0.03 (-0.24%)', up: false, logo: 'TATA', bg: '#f2f2f2', fg: '#1a3a8a' },
  { symbol: 'ITBEES', price: '₹38.83', change: '+₹0.52 (+1.36%)', up: true, logo: 'N', bg: '#e02020' },
  { symbol: 'TATASILVER', price: '₹15.80', change: '-₹0.08 (-0.50%)', up: false, logo: 'TATA', bg: '#f2f2f2', fg: '#1a3a8a' },
];

export const HOME_ETFS_BY_ANGEL: HomeStock[] = [
  { symbol: 'AONETMMQ50', price: '₹10.48', change: '+₹0.08 (+0.77%)', up: true, logo: 'A', bg: '#2f4df5' },
  { symbol: 'AONELIQUID', price: '₹1,089.75', change: '+₹0.19 (+0.02%)', up: true, logo: 'A', bg: '#2f4df5' },
  { symbol: 'AONETGOLD', price: '₹12.10', change: '+₹0.05 (+0.41%)', up: true, logo: 'A', bg: '#2f4df5' },
];

export const HOME_MTF: HomeStock[] = [
  { symbol: 'TATAMOTORS', price: '₹742.30', change: '+₹18.40 (+2.54%)', up: true, logo: 'T', bg: '#f2f2f2', fg: '#c9a227' },
  { symbol: 'HDFCBANK', price: '₹1,684.20', change: '+₹12.10 (+0.72%)', up: true, logo: 'H', bg: '#1565c0' },
  { symbol: 'POLYCAB', price: '₹7,590.50', change: '+₹281.50 (+3.85%)', up: true, logo: 'C', bg: '#e02020' },
];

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

export const HOME_NEWS = [
  {
    symbol: 'IIFL',
    price: '₹534.45',
    change: '-₹6.30 (-1.17%)',
    up: false,
    logo: 'iifl',
    bg: '#f2f2f2',
    fg: '#e07b00',
    source: 'ScoutQuest.in • 6m',
    headline: "Crisis Ratings reaffirmed IIFL Finance's ratings: CRISIL AA/St...",
  },
  {
    symbol: 'MARATHON',
    price: '₹428.00',
    change: '+₹4.10 (+0.97%)',
    up: true,
    logo: 'M',
    bg: '#f2f2f2',
    fg: '#8d1f1f',
    source: 'ScoutQuest.in • 8m',
    headline: 'Key Insight: CFC Finlease Private Limited, a SEBI-registere...',
  },
];

export const HOME_BEST_ETFS: HomeStock[] = [
  { symbol: 'TATAGOLD', price: '₹12.47', change: '-₹0.03 (-0.24%)', up: false, logo: 'TATA', bg: '#f2f2f2', fg: '#1a3a8a', note: '1Y Return: -0.32%' },
  { symbol: 'NIFTYBEES', price: '₹297.25', change: '+₹0.45 (+0.15%)', up: true, logo: 'N', bg: '#e02020', note: '3Y Return: 28.39%' },
  { symbol: 'AONETMMQ50', price: '₹10.48', change: '+₹0.08 (+0.77%)', up: true, logo: 'A', bg: '#2f4df5', note: '1Y Return: 12.40%' },
];

export const HOME_TRADING_SIGNALS = [
  {
    symbol: 'INFY',
    pattern: 'Piercing Line',
    stance: 'Bullish',
    frame: 'Frame: 1h • 1:15 pm',
    price: '₹1,251.70',
    change: '+₹29.80 (+2.44%)',
    up: true,
    icon: '🕯️',
    iconBg: '#1c3b3a',
    iconColor: '#2fd6a3',
  },
  {
    symbol: 'LT',
    pattern: 'Doji',
    stance: 'Neutral',
    frame: 'Frame: 15m • 1:15 pm',
    price: '₹4,172.50',
    change: '+₹22.50 (+0.54%)',
    up: true,
    icon: '✝',
    iconBg: '#1b1f28',
    iconColor: '#aaa',
  },
  {
    symbol: 'BAJAJ-AUTO',
    pattern: 'Doji',
    stance: 'Neutral',
    frame: 'Frame: 1h • 1:15 pm',
    price: '₹10,289.00',
    change: '+₹139.00 (+1.37%)',
    up: true,
    icon: '✝',
    iconBg: '#1b1f28',
    iconColor: '#aaa',
  },
];

export const HOME_TOOLS = [
  { label: 'FII/DII', icon: '👤' },
  { label: 'Indices', icon: '🌐' },
  { label: 'smallcase', icon: '🧰' },
  { label: 'GTT', icon: '📅' },
  { label: 'Sensibull', icon: '🔻' },
];
