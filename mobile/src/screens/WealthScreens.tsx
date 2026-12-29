import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Alert,
} from 'react-native';
import { colors } from '../theme/colors';
import {
  fetchBonds,
  fetchCurrencies,
  fetchUsStocks,
  type ContentBond,
  type ContentCurrency,
  type ContentUsSector,
} from '../api/content';
import { useContent } from '../store/useContent';
import {
  DetailHeader,
  DetailCard,
  DetailRow,
  PrimaryButton,
  OutlineButton,
  EmptyState,
  Chip,
  Pill,
  detailStyles as ds,
} from '../components/DetailUI';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';

const SAFE = ({ navigation, title, right, children }: any) => (
  <SafeAreaView style={ds.page}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title={title} right={right} />
    <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                              CORPORATE BONDS                               */
/* -------------------------------------------------------------------------- */

const BOND_FILTERS = ['All', 'High Returns', 'Under ₹10,000', 'Short-Term'];

const bondsMatching = (bonds: ContentBond[], filter: string) =>
  filter === 'All' ? bonds : bonds.filter(b => b.tags.includes(filter));

const BondLogo = ({ name }: { name: string }) => (
  <View style={wStyles.bondLogo}>
    <Text style={wStyles.bondLogoText}>{name.charAt(0)}</Text>
  </View>
);

const BondsScreen = ({ navigation }: any) => {
  const [filter, setFilter] = useState('All');
  const { data, loading, error } = useContent(fetchBonds, []);
  const bonds = data || [];
  const list = bondsMatching(bonds, filter);
  const topYtm = bonds.reduce((m, b) => Math.max(m, Number(b.ytm) || 0), 0);
  const minValues = bonds.map(b => Number(b.min) || 0).filter(v => v > 0);
  const minInv = minValues.length ? Math.min(...minValues) : 0;

  return (
    <SAFE navigation={navigation} title="Corporate Bonds">
      <View style={wStyles.heroCard}>
        <View style={wStyles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={wStyles.heroTitle}>Live corporate bonds</Text>
            <Text style={wStyles.heroSub}>
              Exchange-listed corporate bonds fetched live from Groww's public bond listings.
            </Text>
          </View>
          <AppIcon name="🏦" style={{ fontSize: 29, marginLeft: 10 }} />
        </View>
        <View style={wStyles.heroStats}>
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>{topYtm > 0 ? `Up to ${topYtm.toFixed(2)}%` : '—'}</Text>
            <Text style={wStyles.heroStatLabel}>Indicative YTM</Text>
          </View>
          <View style={wStyles.heroStatDivider} />
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>{minInv > 0 ? `₹${minInv.toLocaleString('en-IN')}` : '—'}</Text>
            <Text style={wStyles.heroStatLabel}>Lowest min. investment</Text>
          </View>
          <View style={wStyles.heroStatDivider} />
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>{loading ? '…' : `${bonds.length}`}</Text>
            <Text style={wStyles.heroStatLabel}>Live listings</Text>
          </View>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
        {BOND_FILTERS.map(f => (
          <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>

      {loading && <Text style={wStyles.cardSub}>Loading live bond listings…</Text>}
      {error && !loading && (
        <EmptyState
          icon="🏦"
          title="Bond listings unavailable"
          subtitle="Live bond listings could not be loaded from Groww right now."
        />
      )}
      {!loading && !error && list.length === 0 && (
        <EmptyState
          icon="🏦"
          title={bonds.length === 0 ? 'No live bond listings' : 'No bonds in this category'}
          subtitle={
            bonds.length === 0
              ? 'The live feed returned no bond listings right now.'
              : 'Try another filter to explore more corporate bonds.'
          }
        />
      )}
      {list.map(bond => (
        <TouchableOpacity
          key={bond.id}
          style={wStyles.card}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('BondDetail', { bond })}>
          <View style={wStyles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <BondLogo name={bond.issuer} />
              <View style={{ flex: 1 }}>
                <Text style={wStyles.cardTitle} numberOfLines={1}>
                  {bond.name}
                </Text>
                <Text style={wStyles.cardSub} numberOfLines={1}>
                  {bond.issuer}
                </Text>
              </View>
            </View>
            <View style={{ marginLeft: 8 }}>
              <Pill label={bond.rating} tone={bond.ratingTone} />
            </View>
          </View>

          <View style={wStyles.statsRow}>
            <View style={wStyles.statCell}>
              <Text style={wStyles.statValue}>{bond.ytm}%</Text>
              <Text style={wStyles.statLabel}>Indicative YTM</Text>
            </View>
            <View style={wStyles.statCell}>
              <Text style={wStyles.statValueLight}>{bond.maturity}</Text>
              <Text style={wStyles.statLabel}>Maturity / tenure</Text>
            </View>
            <View style={wStyles.statCell}>
              <Text style={wStyles.statValueLight}>{bond.payout}</Text>
              <Text style={wStyles.statLabel}>Interest payout</Text>
            </View>
          </View>

          <View style={wStyles.cardFooter}>
            <Text style={wStyles.cardMeta}>
              Min. investment ₹{bond.min.toLocaleString('en-IN')} • {bond.type}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={wStyles.cardLink}>View Details</Text><AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(wStyles.cardLink)?.color || colors.accent} /></View>
          </View>
        </TouchableOpacity>
      ))}

      <Text style={ds.sectionTitle}>About corporate bonds</Text>
      <DetailCard style={{ paddingVertical: 6 }}>
        {[
          'Indicative yields are shown per live listing and change with market prices.',
          'Interest payout frequency, tenure and credit rating are taken from each live listing.',
          'Credit ratings are agency opinions, not guarantees of repayment.',
          'Bonds are subject to credit, interest-rate and liquidity risk.',
        ].map(t => (
          <View key={t} style={ds.bulletRow}>
            <Text style={ds.bulletDot}>•</Text>
            <Text style={ds.bulletText}>{t}</Text>
          </View>
        ))}
      </DetailCard>

      <Text style={ds.disclaimer}>
        Fixed returns are not guaranteed. Investments in debt securities are subject to credit, market
        and liquidity risks. Read all offer documents carefully before investing. Bond data source:
        Groww public listings.
      </Text>
    </SAFE>
  );
};

const BondDetailScreen = ({ navigation, route }: any) => {
  const bond: ContentBond | undefined = route?.params?.bond;
  const [stage, setStage] = useState<'detail' | 'order'>('detail');
  const [units, setUnits] = useState(1);
  const [showPayouts, setShowPayouts] = useState(false);
  const [payment, setPayment] = useState('UPI');

  if (!bond) {
    return (
      <SAFE navigation={navigation} title="Bond Details">
        <EmptyState
          icon="🏦"
          title="Bond details unavailable"
          subtitle="Go back and select a live bond listing to view its details."
        />
      </SAFE>
    );
  }

  const face = Number(bond.face) || Number(bond.min) || 0;
  const ytm = Number(bond.ytm) || 0;
  const freq = Number(bond.freq) || 1;
  const years = Number(bond.years) || 0;
  const maxUnits = 400;
  const investment = units * face;
  const annualInterest = (investment * ytm) / 100;
  const perPayout = annualInterest / freq;
  const totalPayouts = years > 0 ? Math.max(1, Math.round(years * freq)) : 0;
  const totalInterest = perPayout * totalPayouts;
  const maturityValue = investment + totalInterest;

  if (stage === 'order') {
    return (
      <SAFE navigation={navigation} title="Review Bond Order">
        <View style={wStyles.orderHead}>
          <BondLogo name={bond.issuer} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={wStyles.cardTitle}>{bond.name}</Text>
            <Text style={wStyles.cardSub}>
              {bond.rating} • {bond.ytm}% YTM • {bond.payout} payout
            </Text>
          </View>
        </View>

        <Text style={ds.sectionTitle}>Number of units</Text>
        <View style={wStyles.stepperRow}>
          <TouchableOpacity
            style={wStyles.stepBtn}
            onPress={() => setUnits(Math.max(1, units - 1))}>
            <AppIcon name="−" style={wStyles.stepBtnText} />
          </TouchableOpacity>
          <View style={wStyles.stepValueBox}>
            <Text style={wStyles.stepValue}>{units}</Text>
            <Text style={wStyles.stepUnitLabel}>unit(s)</Text>
          </View>
          <TouchableOpacity
            style={wStyles.stepBtn}
            onPress={() => setUnits(Math.min(maxUnits, units + 1))}>
            <Text style={wStyles.stepBtnText}>+</Text>
          </TouchableOpacity>
        </View>
        <Text style={wStyles.helperText}>
          1 unit = ₹{face.toLocaleString('en-IN')} face value • Allowed range 1 – {maxUnits} units
        </Text>
        <View style={wStyles.chipRow}>
          {[1, 5, 10, 25, 50, 100].map(u => (
            <Chip key={u} label={`${u}`} active={units === u} onPress={() => setUnits(u)} />
          ))}
        </View>

        <Text style={ds.sectionTitle}>Payment method</Text>
        <View style={wStyles.chipRow}>
          {['UPI', 'Net Banking', 'Trading Balance'].map(m => (
            <Chip key={m} label={m} active={payment === m} onPress={() => setPayment(m)} />
          ))}
        </View>

        <DetailCard>
          <DetailRow label="Investment amount" value={`₹${investment.toLocaleString('en-IN')}`} />
          <DetailRow label="Estimated annual interest" value={`₹${Math.round(annualInterest).toLocaleString('en-IN')}`} />
          <DetailRow
            label="Total payable"
            value={`₹${investment.toLocaleString('en-IN')}`}
            valueColor={colors.accent}
            last
          />
        </DetailCard>

        <PrimaryButton
          title="PLACE ORDER"
          onPress={() =>
            Alert.alert(
              'Order not placed',
              'This build only displays live market data and does not submit bond orders. No order was placed.',
            )
          }
        />
        <OutlineButton title="BACK TO DETAILS" onPress={() => setStage('detail')} />
        <Text style={ds.disclaimer}>
          By placing the order you agree to the bond's offer document and terms. Allotment is subject
          to availability at the time of execution. Estimated values use the live indicative YTM.
        </Text>
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title="Bond Details">
      <View style={wStyles.bondHero}>
        <View style={wStyles.rowBetween}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <BondLogo name={bond.issuer} />
            <View style={{ flex: 1 }}>
              <Text style={wStyles.bondHeroName}>{bond.name}</Text>
              <Text style={wStyles.cardSub}>{bond.issuer}</Text>
            </View>
          </View>
          <Pill label={bond.rating} tone={bond.ratingTone} />
        </View>
        <View style={wStyles.bondHeroStats}>
          <View style={wStyles.statCell}>
            <Text style={wStyles.bondYtm}>{bond.ytm}%</Text>
            <Text style={wStyles.statLabel}>Indicative YTM p.a.</Text>
          </View>
          <View style={wStyles.statCell}>
            <Text style={wStyles.statValueLight}>₹{bond.min.toLocaleString('en-IN')}</Text>
            <Text style={wStyles.statLabel}>Min. investment</Text>
          </View>
          <View style={wStyles.statCell}>
            <Text style={wStyles.statValueLight}>{bond.payout}</Text>
            <Text style={wStyles.statLabel}>Interest payout</Text>
          </View>
        </View>
        <View style={wStyles.tagRow}>
          <Pill label={bond.type || 'BOND'} tone="blue" />
          <View style={{ marginLeft: 8 }}>
            <Pill label={`${bond.source || 'PUBLIC'} FEED`} tone="grey" />
          </View>
        </View>
      </View>

      <Text style={ds.sectionTitle}>Bond details</Text>
      <DetailCard>
        <DetailRow label="Issuer" value={bond.issuer} />
        <DetailRow label="Instrument type" value={bond.type} />
        <DetailRow label="Credit rating" value={bond.rating} />
        <DetailRow label="Face value" value={face > 0 ? `₹${face.toLocaleString('en-IN')}` : '—'} />
        <DetailRow label="Minimum investment" value={bond.min > 0 ? `₹${bond.min.toLocaleString('en-IN')}` : '—'} />
        <DetailRow label="Maturity / tenure" value={bond.maturity} />
        <DetailRow label="Interest payout" value={bond.payout} />
        {bond.bondScore !== null && bond.bondScore !== undefined && (
          <DetailRow label="Bond score" value={`${bond.bondScore}`} />
        )}
        {!!bond.isin && <DetailRow label="ISIN" value={bond.isin} />}
        <DetailRow label="Data source" value={bond.source || '—'} last />
      </DetailCard>

      <Text style={ds.sectionTitle}>Returns calculator</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        <Text style={wStyles.calcLabel}>Units</Text>
        <View style={wStyles.stepperRow}>
          <TouchableOpacity
            style={wStyles.stepBtn}
            onPress={() => setUnits(Math.max(1, units - 1))}>
            <AppIcon name="−" style={wStyles.stepBtnText} />
          </TouchableOpacity>
          <View style={wStyles.stepValueBox}>
            <Text style={wStyles.stepValue}>{units}</Text>
            <Text style={wStyles.stepUnitLabel}>unit(s)</Text>
          </View>
          <TouchableOpacity
            style={wStyles.stepBtn}
            onPress={() => setUnits(Math.min(maxUnits, units + 1))}>
            <Text style={wStyles.stepBtnText}>+</Text>
          </TouchableOpacity>
        </View>
        <View style={wStyles.chipRow}>
          {[1, 5, 10, 25, 50, 100].map(u => (
            <Chip key={u} label={`${u}`} active={units === u} onPress={() => setUnits(u)} />
          ))}
        </View>
        <DetailRow label="Investment" value={`₹${investment.toLocaleString('en-IN')}`} />
        <DetailRow label="Estimated interest per payout" value={`₹${Math.round(perPayout).toLocaleString('en-IN')}`} />
        <DetailRow label="Estimated total interest" value={`₹${Math.round(totalInterest).toLocaleString('en-IN')}`} valueColor={colors.success} />
        <DetailRow
          label="Estimated maturity value"
          value={`₹${Math.round(maturityValue).toLocaleString('en-IN')}`}
          valueColor={colors.accent}
          last
        />
        <TouchableOpacity
          style={wStyles.payoutToggle}
          onPress={() => setShowPayouts(v => !v)}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={wStyles.cardLink}>{showPayouts ? 'Hide Payouts' : 'View Payouts'}</Text>
            <AppIcon
              name={showPayouts ? 'chevronUp' : 'chevronDown'}
              size={13}
              color={colors.accent}
              style={{ marginLeft: 4 }}
            />
          </View>
        </TouchableOpacity>
      </DetailCard>

      {showPayouts && (
        <DetailCard>
          <DetailRow label="Payout frequency" value={bond.payout} />
          <DetailRow label="Estimated interest per payout" value={`₹${Math.round(perPayout).toLocaleString('en-IN')}`} />
          <DetailRow label="Payouts per year" value={`${freq}`} />
          <DetailRow label="Total payouts" value={totalPayouts > 0 ? `${totalPayouts}` : '—'} />
          <DetailRow label="Estimated total interest" value={`₹${Math.round(totalInterest).toLocaleString('en-IN')}`} />
          <DetailRow label="Principal returned at maturity" value={`₹${investment.toLocaleString('en-IN')}`} last />
          <Text style={wStyles.payoutNote}>
            Interest is credited directly to your registered bank account on each payout date.
            Figures are estimates based on the live indicative YTM and tenure.
          </Text>
        </DetailCard>
      )}

      <View style={wStyles.sellAnyBox}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <AppIcon name="bulb" size={15} color="#f5c542" style={{ marginRight: 6 }} />
          <Text style={wStyles.sellAnyTitle}>Early exit</Text>
        </View>
        <Text style={wStyles.sellAnyText}>
          Selling before maturity depends on exchange liquidity, prevailing yields, issuer credit
          events and applicable charges. This app only displays the live listing and does not place
          bond orders.
        </Text>
      </View>

      <PrimaryButton title="REVIEW ORDER" onPress={() => setStage('order')} />
      <Text style={ds.disclaimer}>
        Indicative YTM is based on current market prices and may change with market conditions. Credit
        ratings are opinions, not guarantees of repayment. Bond data source: Groww public listings.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                                 US STOCKS                                  */
/* -------------------------------------------------------------------------- */

interface UsStock {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
  up: boolean;
  mcap: string;
  sector: string;
  pe: string;
  low52: string;
  high52: string;
  divYield: string;
  about: string;
  logo: string;
  bg: string;
  fg?: string;
}

const US_STOCKS: UsStock[] = [
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 345.52,
    changePct: 0.57,
    up: true,
    mcap: '$5.02 T',
    sector: 'Technology',
    pe: '34.2',
    low52: '$198.40',
    high52: '$352.10',
    divYield: '0.42%',
    logo: 'A',
    bg: '#f2f2f2',
    fg: '#111',
    about:
      'Apple designs and sells consumer electronics, software and services including iPhone, Mac, iPad, Apple Watch and the App Store ecosystem.',
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corp',
    price: 465.06,
    changePct: 0.05,
    up: true,
    mcap: '$3.47 T',
    sector: 'Technology',
    pe: '36.8',
    low52: '$344.60',
    high52: '$478.20',
    divYield: '0.72%',
    logo: 'M',
    bg: '#f2f2f2',
    fg: '#0d6efd',
    about:
      'Microsoft develops cloud computing (Azure), productivity software (Microsoft 365), Windows, gaming (Xbox) and enterprise AI solutions.',
  },
  {
    symbol: 'NVDA',
    name: 'Nvidia Corp',
    price: 140.87,
    changePct: 0.61,
    up: true,
    mcap: '$3.40 T',
    sector: 'Technology',
    pe: '52.4',
    low52: '$86.62',
    high52: '$153.13',
    divYield: '0.03%',
    logo: 'N',
    bg: '#f2f2f2',
    fg: '#3a8f04',
    about:
      'Nvidia is a leader in accelerated computing, GPUs for data centres, gaming graphics and AI infrastructure hardware and software.',
  },
  {
    symbol: 'GOOGL',
    name: 'Alphabet Inc. Class A',
    price: 291.72,
    changePct: 0.08,
    up: true,
    mcap: '$3.60 T',
    sector: 'Communication Services',
    pe: '27.9',
    low52: '$142.10',
    high52: '$298.45',
    divYield: '0.28%',
    logo: 'G',
    bg: '#f2f2f2',
    fg: '#d93025',
    about:
      'Alphabet is the parent of Google Search, YouTube, Android, Google Cloud, Workspace and Waymo autonomous driving technology.',
  },
  {
    symbol: 'AMZN',
    name: 'Amazon.com Inc',
    price: 273.82,
    changePct: 0.31,
    up: true,
    mcap: '$2.97 T',
    sector: 'Consumer Cyclical',
    pe: '41.5',
    low52: '$161.38',
    high52: '$278.60',
    divYield: '—',
    logo: 'a',
    bg: '#f2f2f2',
    fg: '#111',
    about:
      'Amazon operates the world’s largest e-commerce marketplace, Amazon Web Services (AWS) cloud and a fast-growing digital advertising business.',
  },
  {
    symbol: 'META',
    name: 'Meta Platforms, Inc.',
    price: 736.0,
    changePct: 0.58,
    up: true,
    mcap: '$1.88 T',
    sector: 'Communication Services',
    pe: '29.1',
    low52: '$479.80',
    high52: '$752.30',
    divYield: '0.28%',
    logo: 'M',
    bg: '#f2f2f2',
    fg: '#0866ff',
    about:
      'Meta builds social platforms Facebook, Instagram, WhatsApp and Threads, and invests in AI and Reality Labs mixed-reality hardware.',
  },
  {
    symbol: 'AVGO',
    name: 'Broadcom Inc.',
    price: 396.34,
    changePct: 0.92,
    up: true,
    mcap: '$1.90 T',
    sector: 'Technology',
    pe: '44.7',
    low52: '$128.50',
    high52: '$402.20',
    divYield: '0.82%',
    logo: 'B',
    bg: '#f2f2f2',
    fg: '#cc0000',
    about:
      'Broadcom supplies semiconductor and infrastructure software solutions for networking, broadband, wireless, storage and enterprise AI.',
  },
  {
    symbol: 'TSLA',
    name: 'Tesla Inc.',
    price: 412.65,
    changePct: 1.24,
    up: false,
    mcap: '$1.32 T',
    sector: 'Consumer Cyclical',
    pe: '78.3',
    low52: '$182.00',
    high52: '$488.50',
    divYield: '—',
    logo: 'T',
    bg: '#f2f2f2',
    fg: '#e82127',
    about:
      'Tesla designs electric vehicles, energy storage systems, solar products and develops full self-driving and AI robotics.',
  },
  {
    symbol: 'JPM',
    name: 'JPMorgan Chase & Co.',
    price: 289.4,
    changePct: 0.36,
    up: true,
    mcap: '$0.81 T',
    sector: 'Financials',
    pe: '14.8',
    low52: '$190.20',
    high52: '$296.10',
    divYield: '1.92%',
    logo: 'J',
    bg: '#f2f2f2',
    fg: '#1a3a8a',
    about:
      'JPMorgan Chase is a global financial services firm offering investment banking, consumer banking, asset management and payments.',
  },
  {
    symbol: 'JNJ',
    name: 'Johnson & Johnson',
    price: 171.25,
    changePct: 0.18,
    up: false,
    mcap: '$0.41 T',
    sector: 'Healthcare',
    pe: '17.2',
    low52: '$140.85',
    high52: '$179.40',
    divYield: '2.88%',
    logo: 'J',
    bg: '#f2f2f2',
    fg: '#d93025',
    about:
      'Johnson & Johnson develops innovative medicines and medical technologies across oncology, immunology, neuroscience and surgical care.',
  },
  {
    symbol: 'KO',
    name: 'Coca-Cola Co.',
    price: 71.8,
    changePct: 0.22,
    up: true,
    mcap: '$0.31 T',
    sector: 'Consumer Defensive',
    pe: '24.6',
    low52: '$59.90',
    high52: '$74.20',
    divYield: '2.84%',
    logo: 'K',
    bg: '#f2f2f2',
    fg: '#d93025',
    about:
      'Coca-Cola is one of the world’s largest beverage companies with a portfolio of sparkling soft drinks, water, coffee and juice brands.',
  },
  {
    symbol: 'V',
    name: 'Visa Inc.',
    price: 352.1,
    changePct: 0.44,
    up: true,
    mcap: '$0.68 T',
    sector: 'Financials',
    pe: '31.4',
    low52: '$252.30',
    high52: '$360.40',
    divYield: '0.66%',
    logo: 'V',
    bg: '#f2f2f2',
    fg: '#1a1f71',
    about:
      'Visa operates a global payments network that connects consumers, merchants, issuers and acquirers across more than 200 countries.',
  },
];

const UsLogo = ({ stock, size = 40 }: { stock: ContentUsSector; size?: number }) => (
  <View
    style={[
      wStyles.usLogo,
      { backgroundColor: stock.bg, width: size, height: size, borderRadius: size / 2 },
    ]}>
    <Text style={[wStyles.usLogoText, { color: stock.fg || '#fff' }]}>{stock.logo}</Text>
  </View>
);

const UsStocksScreen = ({ navigation }: any) => {
  const [sector, setSector] = useState('All');
  const { data, loading, error } = useContent(fetchUsStocks, []);
  const stocks = data?.stocks || [];
  const sectors = data?.sectors || ['All'];
  const list = sector === 'All' ? stocks : stocks.filter(s => s.sector === sector);

  return (
    <SAFE navigation={navigation} title="US Stocks">
      <View style={wStyles.heroCard}>
        <View style={wStyles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={wStyles.heroTitle}>Live US market movers</Text>
            <Text style={wStyles.heroSub}>
              Trending US-listed stocks with live quotes, market cap, P/E and 52-week ranges from
              Yahoo Finance.
            </Text>
          </View>
          <AppIcon name="🇺🇸" style={{ fontSize: 29, marginLeft: 10 }} />
        </View>
        <View style={wStyles.heroStats}>
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>{loading ? '…' : `${stocks.length}`}</Text>
            <Text style={wStyles.heroStatLabel}>Live stocks</Text>
          </View>
          <View style={wStyles.heroStatDivider} />
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>{sectors.length}</Text>
            <Text style={wStyles.heroStatLabel}>Sectors covered</Text>
          </View>
          <View style={wStyles.heroStatDivider} />
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>USD</Text>
            <Text style={wStyles.heroStatLabel}>Quote currency</Text>
          </View>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
        {sectors.map(s => (
          <Chip key={s} label={s} active={sector === s} onPress={() => setSector(s)} />
        ))}
      </ScrollView>

      {loading && <Text style={wStyles.cardSub}>Loading live US stock quotes…</Text>}
      {error && !loading && (
        <EmptyState
          icon="🇺🇸"
          title="US stock quotes unavailable"
          subtitle="Live US quotes could not be loaded from Yahoo Finance right now."
        />
      )}
      {!loading && !error && list.length === 0 && (
        <EmptyState
          icon="🇺🇸"
          title="No live US stocks"
          subtitle="The live feed returned no trending US stocks right now."
        />
      )}
      {list.map(s => (
        <TouchableOpacity
          key={s.symbol}
          style={wStyles.card}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('UsStockDetail', { stock: s })}>
          <View style={wStyles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <UsLogo stock={s} />
              <View style={{ flex: 1 }}>
                <Text style={wStyles.cardTitle} numberOfLines={1}>
                  {s.name}
                </Text>
                <Text style={wStyles.cardSub} numberOfLines={1}>
                  {s.symbol} • {s.sector}
                </Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
              <Text style={wStyles.usPrice}>{s.priceText}</Text>
              <Text style={{ color: s.up ? colors.success : colors.error, fontSize: 10, fontWeight: '600' }}>
                {s.change}
              </Text>
            </View>
          </View>
          <View style={wStyles.usMetaRow}>
            <Text style={wStyles.cardMeta}>Market cap {s.mcap}</Text>
            <Text style={wStyles.cardMeta}>P/E {s.pe}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={wStyles.cardLink}>View</Text><AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(wStyles.cardLink)?.color || colors.accent} /></View>
          </View>
        </TouchableOpacity>
      ))}

      <Text style={ds.sectionTitle}>About US stocks data</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        {[
          'Quotes, market cap, P/E, dividend yield and 52-week ranges are live Yahoo Finance data.',
          'Sector and industry labels come from each company profile on Yahoo Finance.',
          'US stocks trade in USD; INR conversion depends on live FX rates.',
          'Order placement for US stocks is not enabled in this data-only build.',
        ].map((t, i) => (
          <View key={t} style={wStyles.stepRow}>
            <View style={wStyles.stepNum}>
              <Text style={wStyles.stepNumText}>{i + 1}</Text>
            </View>
            <Text style={[ds.bulletText, { marginBottom: 0 }]}>{t}</Text>
          </View>
        ))}
        <Text style={wStyles.payoutNote}>
          US market hours: 9:30 PM – 4:00 AM IST (closed on US holidays). Prices shown are live or
          delayed Yahoo Finance quotes.
        </Text>
      </DetailCard>

      <Text style={ds.disclaimer}>
        Investments in US stocks are subject to foreign exchange risk and US market risk. Quotes are
        indicative and may be delayed. This app shows live data only and does not place US orders.
      </Text>
    </SAFE>
  );
};

const UsStockDetailScreen = ({ navigation, route }: any) => {
  const stock: ContentUsSector | undefined = route?.params?.stock;

  if (!stock) {
    return (
      <SAFE navigation={navigation} title="US Stock">
        <EmptyState
          icon="🇺🇸"
          title="US stock details unavailable"
          subtitle="Go back and select a live US stock from the list."
        />
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title={stock.symbol}>
      <View style={wStyles.usHero}>
        <UsLogo stock={stock} size={52} />
        <Text style={wStyles.usHeroName}>{stock.name}</Text>
        <Text style={wStyles.cardSub}>
          {stock.symbol} • {stock.sector} • {stock.industry}
        </Text>
        <Text style={wStyles.usHeroPrice}>{stock.priceText}</Text>
        <Text style={{ color: stock.up ? colors.success : colors.error, fontSize: 12, fontWeight: '600' }}>
          {stock.change} today
        </Text>
      </View>

      <DetailCard>
        <DetailRow label="Market cap" value={stock.mcap} />
        <DetailRow label="P/E ratio" value={stock.pe} />
        <DetailRow label="52-week low" value={stock.low52} />
        <DetailRow label="52-week high" value={stock.high52} />
        <DetailRow label="Dividend yield" value={stock.divYield} />
        <DetailRow label="Sector" value={stock.sector} />
        <DetailRow label="Industry" value={stock.industry} />
        <DetailRow label="Quote currency" value={stock.currency} last />
      </DetailCard>

      <Text style={ds.sectionTitle}>About {stock.name}</Text>
      <Text style={[ds.intro, { marginBottom: 8 }]}>{stock.about}</Text>

      <View style={wStyles.sellAnyBox}>
        <Text style={wStyles.sellAnyTitle}>Read-only live data</Text>
        <Text style={wStyles.sellAnyText}>
          This quote and company profile come from Yahoo Finance
          {stock.source ? ` (${stock.source})` : ''}. Order placement for US stocks is not enabled in
          this build, so no order can be submitted from here.
        </Text>
      </View>

      <OutlineButton
        title="VIEW CHART"
        onPress={() => navigation.navigate('Chart', { symbol: stock.symbol })}
      />
      <Text style={ds.disclaimer}>
        Prices are indicative and may be delayed. US stocks carry market and currency risk. Fractional
        shares are not traded on Indian exchanges.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                            INVESTMENT BASKETS                              */
/* -------------------------------------------------------------------------- */

const InvestmentBasketsScreen = ({ navigation }: any) => {
  return (
    <SAFE navigation={navigation} title="Investment Baskets">
      <Text style={ds.intro}>
        Investment Baskets are curated stock portfolios offered as an Angel One advisory product.
        Live basket constituents, weights and rebalance history are not provided by the public
        market data feeds this app uses, so no basket data is shown here.
      </Text>
      <EmptyState
        icon="🧺"
        title="No live basket data"
        subtitle="Curated basket portfolios are not available from the live public feeds. You can still browse live stock quotes and set up a watchlist."
      >
        <OutlineButton
          title="BROWSE LIVE STOCKS"
          onPress={() => navigation.navigate('Main', { screen: 'Watchlist' })}
        />
      </EmptyState>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                            CURRENCY DERIVATIVES                            */
/* -------------------------------------------------------------------------- */

const CurrenciesScreen = ({ navigation }: any) => {
  const { data, loading, error } = useContent(fetchCurrencies, []);
  const pairs = data || [];

  return (
    <SAFE navigation={navigation} title="Currency Derivatives">
      <View style={wStyles.heroCard}>
        <View style={wStyles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={wStyles.heroTitle}>Live currency quotes</Text>
            <Text style={wStyles.heroSub}>
              USDINR, EURINR, GBPINR and JPYINR exchange rates fetched live from Yahoo Finance.
            </Text>
          </View>
          <AppIcon name="💱" style={{ fontSize: 29, marginLeft: 10 }} />
        </View>
        <View style={wStyles.heroStats}>
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>{loading ? '…' : `${pairs.length}`}</Text>
            <Text style={wStyles.heroStatLabel}>Live pairs</Text>
          </View>
          <View style={wStyles.heroStatDivider} />
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>Yahoo FX</Text>
            <Text style={wStyles.heroStatLabel}>Data source</Text>
          </View>
          <View style={wStyles.heroStatDivider} />
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>₹</Text>
            <Text style={wStyles.heroStatLabel}>Quote currency (INR)</Text>
          </View>
        </View>
      </View>

      {loading && <Text style={wStyles.cardSub}>Loading live currency quotes…</Text>}
      {error && !loading && (
        <EmptyState
          icon="💱"
          title="Currency quotes unavailable"
          subtitle="Live currency quotes could not be loaded from Yahoo Finance right now."
        />
      )}
      {!loading && !error && pairs.length === 0 && (
        <EmptyState
          icon="💱"
          title="No live currency quotes"
          subtitle="The live feed returned no currency pairs right now."
        />
      )}

      {pairs.map(c => (
        <DetailCard key={c.pair} style={{ paddingVertical: 14 }}>
          <View style={wStyles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={wStyles.cardTitle}>{c.pair}</Text>
              <Text style={wStyles.cardSub}>
                {c.name}
                {c.expiry && c.expiry !== '—' ? ` • Expiry ${c.expiry}` : ''}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[wStyles.usPrice, { color: c.up ? colors.success : colors.error }]}>
                ₹{c.ltp.toFixed(2)}
              </Text>
              <Text style={wStyles.cardSub}>{c.change}</Text>
            </View>
          </View>
          <View style={wStyles.usMetaRow}>
            <Text style={wStyles.cardMeta}>Lot: {c.lot || '—'}</Text>
            {!!c.margin && c.margin !== '—' && <Text style={wStyles.cardMeta}>Margin ≈ {c.margin}</Text>}
            <Text style={wStyles.cardMeta}>Source: {c.source || 'Yahoo Finance'}</Text>
          </View>
        </DetailCard>
      ))}

      <Text style={ds.note}>
        These are live spot FX quotes from Yahoo Finance. Expiry dates, margins and NSE currency
        derivative contracts are not provided by this feed, and currency order placement is not
        enabled in this read-only build.
      </Text>
      <Text style={ds.disclaimer}>
        Currency trading involves leverage and can result in losses exceeding your initial margin.
        Please read the risk disclosure documents carefully.
      </Text>
    </SAFE>
  );
};

const wStyles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },

  heroCard: {
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 16,
    marginBottom: 14,
  },
  heroTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', marginBottom: 6 },
  heroSub: { color: colors.secondaryText, fontSize: 10, lineHeight: 16 },
  heroStats: {
    flexDirection: 'row',
    marginTop: 14,
    backgroundColor: '#141821',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  heroStat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  heroStatValue: { color: colors.text, fontSize: 10, fontWeight: 'bold', textAlign: 'center' },
  heroStatLabel: { color: colors.secondaryText, fontSize: 10, marginTop: 3, textAlign: 'center' },
  heroStatDivider: { width: 1, height: 26, backgroundColor: '#2c3342' },

  card: {
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 14,
    marginBottom: 12,
  },
  bondLogo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#22303f',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  bondLogoText: { color: '#8fb8ff', fontSize: 14, fontWeight: 'bold' },
  cardTitle: { color: colors.text, fontSize: 12, fontWeight: '700' },
  cardSub: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  cardMeta: { color: colors.secondaryText, fontSize: 10 },
  cardLink: { color: colors.accent, fontSize: 10, fontWeight: '700' },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#252b37',
  },

  statsRow: {
    flexDirection: 'row',
    marginTop: 12,
    backgroundColor: '#141821',
    borderRadius: 10,
    paddingVertical: 10,
  },
  statCell: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  statValue: { color: colors.success, fontSize: 14, fontWeight: 'bold' },
  statValueLight: { color: colors.text, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  statLabel: { color: colors.secondaryText, fontSize: 10, marginTop: 4, textAlign: 'center' },

  bondHero: {
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 16,
    marginBottom: 14,
  },
  bondHeroName: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  bondHeroStats: { flexDirection: 'row', marginTop: 16, marginBottom: 14 },
  bondYtm: { color: colors.success, fontSize: 19, fontWeight: 'bold' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap' },

  calcLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 10 },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#252b37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { color: colors.text, fontSize: 19, fontWeight: 'bold', lineHeight: 23 },
  stepValueBox: {
    minWidth: 110,
    alignItems: 'center',
    marginHorizontal: 18,
  },
  stepValue: { color: colors.text, fontSize: 20, fontWeight: 'bold' },
  stepUnitLabel: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
  helperText: { color: colors.secondaryText, fontSize: 10, textAlign: 'center', marginBottom: 12 },
  payoutToggle: { alignItems: 'center', paddingVertical: 14 },
  payoutNote: { color: colors.secondaryText, fontSize: 10, lineHeight: 15, marginTop: 10 },

  orderHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  sellAnyBox: {
    backgroundColor: '#141f2a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#24384a',
    padding: 14,
    marginBottom: 14,
  },
  sellAnyTitle: { color: colors.text, fontSize: 11, fontWeight: '700', marginBottom: 6 },
  sellAnyText: { color: colors.secondaryText, fontSize: 10, lineHeight: 16 },

  successWrap: { alignItems: 'center', paddingTop: 20, paddingBottom: 10, paddingHorizontal: 8 },
  successIcon: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#14342c',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  successTitle: { color: colors.text, fontSize: 17, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  successSub: { color: colors.secondaryText, fontSize: 11, textAlign: 'center', lineHeight: 18, marginBottom: 18 },

  usLogo: { alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  usLogoText: { fontSize: 14, fontWeight: 'bold' },
  usPrice: { color: colors.text, fontSize: 13, fontWeight: 'bold' },
  usMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#252b37',
  },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#1d2540',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  stepNumText: { color: colors.accent, fontSize: 10, fontWeight: 'bold' },

  usHero: { alignItems: 'center', paddingVertical: 12, marginBottom: 6 },
  usHeroName: { color: colors.text, fontSize: 15, fontWeight: 'bold', marginTop: 10, textAlign: 'center' },
  usHeroPrice: { color: colors.text, fontSize: 24, fontWeight: 'bold', marginTop: 12, marginBottom: 4 },
  usdInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#141821',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  usdPrefix: { color: colors.secondaryText, fontSize: 17, fontWeight: 'bold', marginRight: 8 },
  usdInput: { flex: 1, color: colors.text, fontSize: 19, fontWeight: 'bold', paddingVertical: 12 },

  basketStatRow: { flexDirection: 'row', marginBottom: 6 },
  basketStat: {
    flex: 1,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    paddingVertical: 12,
    paddingHorizontal: 6,
    marginRight: 8,
    alignItems: 'center',
  },
  basketStatValue: { color: colors.text, fontSize: 12, fontWeight: 'bold' },
  basketDesc: { color: colors.secondaryText, fontSize: 10, lineHeight: 16, marginTop: 10 },
  basketDetail: {
    backgroundColor: '#141821',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },
  basketDetailTitle: { color: colors.text, fontSize: 10, fontWeight: '700', marginBottom: 8 },
  basketStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#20252f',
  },
  basketStockIndex: { color: colors.secondaryText, fontSize: 10, width: 22 },
  basketStockName: { color: colors.text, fontSize: 11, fontWeight: '600', flex: 1 },
  discontinuedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },

  curBtn: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
  },
  curBtnText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
});

export {
  BondsScreen,
  BondDetailScreen,
  UsStocksScreen,
  UsStockDetailScreen,
  InvestmentBasketsScreen,
  CurrenciesScreen,
};
