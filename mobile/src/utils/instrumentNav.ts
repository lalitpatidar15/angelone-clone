/**
 * Shared navigation helper so every instrument card/row opens the right detail
 * screen: ETFs go to the ETF detail page, everything else to StockDetail.
 */
export const isEtfInstrument = (symbol?: string, name?: string, segment?: string): boolean => {
  if (String(segment || '').toUpperCase() === 'ETF') return true;
  return /ETF|BEES/i.test(`${symbol || ''} ${name || ''}`);
};

export interface InstrumentNavParams {
  symbol: string;
  exchange?: string;
  price?: string;
  change?: string;
  up?: boolean;
  name?: string;
  segment?: string;
}

export function openInstrumentDetail(navigation: any, params: InstrumentNavParams) {
  if (isEtfInstrument(params.symbol, params.name, params.segment)) {
    navigation.navigate('EtfDetail', params);
  } else {
    navigation.navigate('StockDetail', params);
  }
}
