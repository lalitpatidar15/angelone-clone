import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { colors } from '../theme/colors';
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

interface Bond {
  id: string;
  name: string;
  issuer: string;
  rating: string;
  ratingTone: string;
  ytm: number;
  min: number;
  face: number;
  maturity: string;
  years: number;
  payout: string;
  freq: number;
  tags: string[];
  secured: boolean;
  type: string;
}

const BONDS: Bond[] = [
  {
    id: 'b1',
    name: 'Muthoot Finance NCD 2029',
    issuer: 'Muthoot Finance Ltd',
    rating: 'AA+',
    ratingTone: 'gold',
    ytm: 9.25,
    min: 1000,
    face: 1000,
    maturity: '15 Mar 2029',
    years: 3,
    payout: 'Monthly',
    freq: 12,
    tags: ['High Returns'],
    secured: true,
    type: 'NCD',
  },
  {
    id: 'b2',
    name: 'Tata Capital NCD 2028',
    issuer: 'Tata Capital Financial Services Ltd',
    rating: 'AAA',
    ratingTone: 'green',
    ytm: 8.1,
    min: 1000,
    face: 1000,
    maturity: '22 Jun 2028',
    years: 2.5,
    payout: 'Quarterly',
    freq: 4,
    tags: ['Short-Term'],
    secured: true,
    type: 'NCD',
  },
  {
    id: 'b3',
    name: 'Shriram Finance NCD 2030',
    issuer: 'Shriram Finance Ltd',
    rating: 'AA+',
    ratingTone: 'gold',
    ytm: 10.75,
    min: 5000,
    face: 5000,
    maturity: '10 Jan 2030',
    years: 4,
    payout: 'Monthly',
    freq: 12,
    tags: ['High Returns', 'Under ₹10,000'],
    secured: true,
    type: 'NCD',
  },
  {
    id: 'b4',
    name: 'Manappuram Finance NCD 2028',
    issuer: 'Manappuram Finance Ltd',
    rating: 'AA',
    ratingTone: 'blue',
    ytm: 10.1,
    min: 1000,
    face: 1000,
    maturity: '28 Sep 2028',
    years: 2.75,
    payout: 'Monthly',
    freq: 12,
    tags: ['Under ₹10,000'],
    secured: true,
    type: 'NCD',
  },
  {
    id: 'b5',
    name: 'HDFC Bank Senior Bond 2030',
    issuer: 'HDFC Bank Ltd',
    rating: 'AAA',
    ratingTone: 'green',
    ytm: 8.4,
    min: 10000,
    face: 10000,
    maturity: '05 Feb 2030',
    years: 4,
    payout: 'Annually',
    freq: 1,
    tags: ['Short-Term'],
    secured: true,
    type: 'Bond',
  },
  {
    id: 'b6',
    name: 'Indiabulls Housing Bond 2029',
    issuer: 'Indiabulls Housing Finance Ltd',
    rating: 'AA',
    ratingTone: 'blue',
    ytm: 11.2,
    min: 1000,
    face: 1000,
    maturity: '19 Dec 2029',
    years: 3,
    payout: 'Quarterly',
    freq: 4,
    tags: ['High Returns', 'Under ₹10,000'],
    secured: true,
    type: 'Bond',
  },
];

const BOND_FILTERS = ['All', 'High Returns', 'Under ₹10,000', 'Short-Term'];

const bondsMatching = (filter: string) =>
  filter === 'All' ? BONDS : BONDS.filter(b => b.tags.includes(filter));

const BondLogo = ({ name }: { name: string }) => (
  <View style={wStyles.bondLogo}>
    <Text style={wStyles.bondLogoText}>{name.charAt(0)}</Text>
  </View>
);

const BondsScreen = ({ navigation }: any) => {
  const [filter, setFilter] = useState('All');
  const list = bondsMatching(filter);

  return (
    <SAFE navigation={navigation} title="Corporate Bonds">
      <View style={wStyles.heroCard}>
        <View style={wStyles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={wStyles.heroTitle}>Earn up to 12% p.a.</Text>
            <Text style={wStyles.heroSub}>
              Exchange-listed, investment-grade corporate bonds with regular interest payouts.
            </Text>
          </View>
          <Text style={{ fontSize: 34, marginLeft: 10 }}>🏦</Text>
        </View>
        <View style={wStyles.heroStats}>
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>₹1,000</Text>
            <Text style={wStyles.heroStatLabel}>Min. investment</Text>
          </View>
          <View style={wStyles.heroStatDivider} />
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>BBB+ & above</Text>
            <Text style={wStyles.heroStatLabel}>Credit rating</Text>
          </View>
          <View style={wStyles.heroStatDivider} />
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>Sell Anytime</Text>
            <Text style={wStyles.heroStatLabel}>Early exit facility</Text>
          </View>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
        {BOND_FILTERS.map(f => (
          <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>

      {list.length === 0 ? (
        <EmptyState
          icon="🏦"
          title="No bonds in this category"
          subtitle="Try another filter to explore more corporate bonds."
        />
      ) : (
        list.map(bond => (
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
                <Text style={wStyles.statLabel}>Maturity</Text>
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
              <Text style={wStyles.cardLink}>View Details ›</Text>
            </View>
          </TouchableOpacity>
        ))
      )}

      <Text style={ds.sectionTitle}>Why invest in Corporate Bonds?</Text>
      <DetailCard style={{ paddingVertical: 6 }}>
        {[
          'Higher yields — indicative YTM of up to 12% p.a., higher than traditional fixed-income options.',
          'Regular payouts — interest credited to your bank account monthly, quarterly or annually as per bond terms.',
          'Sell Anytime — request an early exit before maturity, subject to market conditions and daily quota.',
          'Investment-grade — all bonds are rated BBB+ and above and are listed on the exchange.',
        ].map(t => (
          <View key={t} style={ds.bulletRow}>
            <Text style={ds.bulletDot}>•</Text>
            <Text style={ds.bulletText}>{t}</Text>
          </View>
        ))}
      </DetailCard>

      <Text style={ds.disclaimer}>
        Fixed returns are not guaranteed. Investments in debt securities are subject to credit, market
        and liquidity risks. Read all offer documents carefully before investing.
      </Text>
    </SAFE>
  );
};

const BondDetailScreen = ({ navigation, route }: any) => {
  const bond: Bond = route?.params?.bond || BONDS[0];
  const [stage, setStage] = useState<'detail' | 'order' | 'paid'>('detail');
  const [units, setUnits] = useState(Math.max(1, Math.round(bond.min / bond.face)));
  const [showPayouts, setShowPayouts] = useState(false);
  const [payment, setPayment] = useState('UPI');

  const maxUnits = 400;
  const investment = units * bond.face;
  const annualInterest = (investment * bond.ytm) / 100;
  const perPayout = annualInterest / bond.freq;
  const totalPayouts = Math.max(1, Math.round(bond.years * bond.freq));
  const totalInterest = perPayout * totalPayouts;
  const maturityValue = investment + totalInterest;

  if (stage === 'paid') {
    return (
      <SAFE navigation={navigation} title="Order Placed">
        <View style={wStyles.successWrap}>
          <View style={wStyles.successIcon}>
            <Text style={{ fontSize: 40 }}>✅</Text>
          </View>
          <Text style={wStyles.successTitle}>Bond order placed successfully</Text>
          <Text style={wStyles.successSub}>
            Your application for {bond.name} has been submitted to the exchange.
          </Text>
        </View>
        <DetailCard>
          <DetailRow label="Bond" value={bond.name} />
          <DetailRow label="Units" value={`${units}`} />
          <DetailRow label="Amount paid" value={`₹${investment.toLocaleString('en-IN')}`} valueColor={colors.success} />
          <DetailRow label="Payment method" value={payment} />
          <DetailRow label="Order ID" value="BND081226000418" />
          <DetailRow label="Credit date" value="T+1 working day" last />
        </DetailCard>
        <Text style={ds.note}>
          Your bonds will appear under Portfolio → Corporate Bonds after allotment. Interest payouts
          will be credited to your registered bank account as per the payout schedule.
        </Text>
        <PrimaryButton
          title="VIEW PORTFOLIO"
          onPress={() => navigation.navigate('Main', { screen: 'Portfolio' })}
        />
        <OutlineButton title="BACK TO BONDS" onPress={() => navigation.goBack()} />
      </SAFE>
    );
  }

  if (stage === 'order') {
    return (
      <SAFE navigation={navigation} title="Place Bond Order">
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
            <Text style={wStyles.stepBtnText}>−</Text>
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
          1 unit = ₹{bond.face.toLocaleString('en-IN')} face value • Allowed range 1 – {maxUnits} units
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
          <DetailRow label="Brokerage & charges" value="₹0" />
          <DetailRow label="Estimated annual interest" value={`₹${Math.round(annualInterest).toLocaleString('en-IN')}`} />
          <DetailRow
            label="Total payable"
            value={`₹${investment.toLocaleString('en-IN')}`}
            valueColor={colors.accent}
            last
          />
        </DetailCard>

        <PrimaryButton title="PLACE ORDER" onPress={() => setStage('paid')} />
        <OutlineButton title="BACK TO DETAILS" onPress={() => setStage('detail')} />
        <Text style={ds.disclaimer}>
          By placing the order you agree to the bond's offer document and terms. Allotment is subject
          to availability at the time of execution.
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
          <Pill label="SELL ANYTIME" tone="blue" />
          <View style={{ marginLeft: 8 }}>
            <Pill label={bond.secured ? 'SECURED' : 'UNSECURED'} tone="green" />
          </View>
          <View style={{ marginLeft: 8 }}>
            <Pill label="EXCHANGE LISTED" tone="grey" />
          </View>
        </View>
      </View>

      <Text style={ds.sectionTitle}>Bond details</Text>
      <DetailCard>
        <DetailRow label="Issuer" value={bond.issuer} />
        <DetailRow label="Instrument type" value={bond.type} />
        <DetailRow label="Credit rating" value={bond.rating} />
        <DetailRow label="Face value" value={`₹${bond.face.toLocaleString('en-IN')}`} />
        <DetailRow label="Maturity date" value={bond.maturity} />
        <DetailRow label="Interest payout" value={`${bond.payout}`} />
        <DetailRow label="Listing" value="NSE • Exchange listed" />
        <DetailRow label="Security" value={bond.secured ? 'Secured by pledged assets' : 'Unsecured'} />
        <DetailRow
          label="Taxation"
          value="Interest taxed at slab rate; LTCG @ 12.5% after 12 months"
          last
        />
      </DetailCard>

      <Text style={ds.sectionTitle}>Returns calculator</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        <Text style={wStyles.calcLabel}>Units</Text>
        <View style={wStyles.stepperRow}>
          <TouchableOpacity
            style={wStyles.stepBtn}
            onPress={() => setUnits(Math.max(1, units - 1))}>
            <Text style={wStyles.stepBtnText}>−</Text>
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
        <DetailRow label="Interest per payout" value={`₹${Math.round(perPayout).toLocaleString('en-IN')}`} />
        <DetailRow label="Total interest" value={`₹${Math.round(totalInterest).toLocaleString('en-IN')}`} valueColor={colors.success} />
        <DetailRow
          label="Maturity value"
          value={`₹${Math.round(maturityValue).toLocaleString('en-IN')}`}
          valueColor={colors.accent}
          last
        />
        <TouchableOpacity
          style={wStyles.payoutToggle}
          onPress={() => setShowPayouts(v => !v)}>
          <Text style={wStyles.cardLink}>
            {showPayouts ? 'Hide Payouts ▲' : 'View Payouts ▼'}
          </Text>
        </TouchableOpacity>
      </DetailCard>

      {showPayouts && (
        <DetailCard>
          <DetailRow label="Payout frequency" value={bond.payout} />
          <DetailRow label="Interest per payout" value={`₹${Math.round(perPayout).toLocaleString('en-IN')}`} />
          <DetailRow label="Payouts per year" value={`${bond.freq}`} />
          <DetailRow label="Total payouts" value={`${totalPayouts}`} />
          <DetailRow label="Total interest earned" value={`₹${Math.round(totalInterest).toLocaleString('en-IN')}`} />
          <DetailRow label="Principal returned at maturity" value={`₹${investment.toLocaleString('en-IN')}`} last />
          <Text style={wStyles.payoutNote}>
            Interest is credited directly to your registered bank account on each payout date.
          </Text>
        </DetailCard>
      )}

      <View style={wStyles.sellAnyBox}>
        <Text style={wStyles.sellAnyTitle}>💡 Sell Anytime — early exit</Text>
        <Text style={wStyles.sellAnyText}>
          Hold until maturity or request an early exit by selling your bonds before maturity. Early
          exits are subject to prevailing interest rates, daily quota, issuer credit events and
          applicable exit charges.
        </Text>
      </View>

      <PrimaryButton title="INVEST NOW" onPress={() => setStage('order')} />
      <Text style={ds.disclaimer}>
        Indicative YTM is based on current market prices and may change with market conditions. Credit
        ratings are opinions, not guarantees of repayment.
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

const US_SECTORS = [
  'All',
  'Technology',
  'Communication Services',
  'Consumer Cyclical',
  'Financials',
  'Healthcare',
  'Consumer Defensive',
];

const UsLogo = ({ stock, size = 40 }: { stock: UsStock; size?: number }) => (
  <View
    style={[
      wStyles.usLogo,
      { backgroundColor: stock.bg, width: size, height: size, borderRadius: size / 2 },
    ]}>
    <Text style={[wStyles.usLogoText, { color: stock.fg || '#fff' }]}>{stock.logo}</Text>
  </View>
);

const usChange = (s: UsStock) => s.price - s.price / (1 + s.changePct / 100);

const UsStocksScreen = ({ navigation }: any) => {
  const [sector, setSector] = useState('All');
  const list = sector === 'All' ? US_STOCKS : US_STOCKS.filter(s => s.sector === sector);

  return (
    <SAFE navigation={navigation} title="US Stocks">
      <View style={wStyles.heroCard}>
        <View style={wStyles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={wStyles.heroTitle}>Invest in US Stocks from $1</Text>
            <Text style={wStyles.heroSub}>
              Own fractional shares of Apple, Microsoft, Nvidia and 5,000+ US-listed companies from
              your Angel One account.
            </Text>
          </View>
          <Text style={{ fontSize: 34, marginLeft: 10 }}>🇺🇸</Text>
        </View>
        <View style={wStyles.heroStats}>
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>$1</Text>
            <Text style={wStyles.heroStatLabel}>Min. investment</Text>
          </View>
          <View style={wStyles.heroStatDivider} />
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>5,000+</Text>
            <Text style={wStyles.heroStatLabel}>US stocks & ETFs</Text>
          </View>
          <View style={wStyles.heroStatDivider} />
          <View style={wStyles.heroStat}>
            <Text style={wStyles.heroStatValue}>Fractional</Text>
            <Text style={wStyles.heroStatLabel}>Own a slice</Text>
          </View>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
        {US_SECTORS.map(s => (
          <Chip key={s} label={s} active={sector === s} onPress={() => setSector(s)} />
        ))}
      </ScrollView>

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
              <Text style={wStyles.usPrice}>${s.price.toFixed(2)}</Text>
              <Text style={{ color: s.up ? colors.success : colors.error, fontSize: 12, fontWeight: '600' }}>
                {s.up ? '+' : '-'}${usChange(s).toFixed(2)} ({s.up ? '+' : '-'}
                {s.changePct.toFixed(2)}%)
              </Text>
            </View>
          </View>
          <View style={wStyles.usMetaRow}>
            <Text style={wStyles.cardMeta}>Market cap {s.mcap}</Text>
            <Text style={wStyles.cardMeta}>P/E {s.pe}</Text>
            <Text style={wStyles.cardLink}>Buy ›</Text>
          </View>
        </TouchableOpacity>
      ))}

      <Text style={ds.sectionTitle}>How to invest in US Stocks</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        {[
          'Fund your USD wallet — add money via UPI or net banking; INR is converted at live FX rates.',
          'Pick a stock — browse by sector or search from 5,000+ US-listed companies and ETFs.',
          'Buy fractional shares — start with as little as $1, no need to buy a full share.',
          'Track in one place — US holdings appear in Portfolio → US Stocks, in ₹ and $.',
        ].map((t, i) => (
          <View key={t} style={wStyles.stepRow}>
            <View style={wStyles.stepNum}>
              <Text style={wStyles.stepNumText}>{i + 1}</Text>
            </View>
            <Text style={[ds.bulletText, { marginBottom: 0 }]}>{t}</Text>
          </View>
        ))}
        <Text style={wStyles.payoutNote}>
          US market hours: 9:30 PM – 4:00 AM IST (closed on US holidays). Orders placed when the US
          market is closed are sent at the next market open.
        </Text>
      </DetailCard>

      <Text style={ds.disclaimer}>
        Investments in US stocks are subject to foreign exchange risk and US market risk. Prices shown
        are indicative and delayed. Fractional shares are held through a regulated US brokerage
        partner.
      </Text>
    </SAFE>
  );
};

const UsStockDetailScreen = ({ navigation, route }: any) => {
  const stock: UsStock = route?.params?.stock || US_STOCKS[0];
  const [stage, setStage] = useState<'detail' | 'paid'>('detail');
  const [amount, setAmount] = useState('500');
  const USD_INR = 88.2;

  const amt = Number(amount) || 0;
  const shares = amt / stock.price;
  const inr = amt * USD_INR;

  if (stage === 'paid') {
    return (
      <SAFE navigation={navigation} title="Order Placed">
        <View style={wStyles.successWrap}>
          <View style={wStyles.successIcon}>
            <Text style={{ fontSize: 40 }}>✅</Text>
          </View>
          <Text style={wStyles.successTitle}>US stock order placed</Text>
          <Text style={wStyles.successSub}>
            {stock.name} shares will be credited to your US holdings after settlement.
          </Text>
        </View>
        <DetailCard>
          <DetailRow label="Stock" value={`${stock.name} (${stock.symbol})`} />
          <DetailRow label="Order type" value="Market" />
          <DetailRow label="Amount" value={`$${amt.toFixed(2)}`} />
          <DetailRow label="Fractional shares" value={shares.toFixed(4)} valueColor={colors.success} />
          <DetailRow label="FX rate" value={`₹${USD_INR.toFixed(2)} / USD`} />
          <DetailRow label="Approx. debit" value={`₹${Math.round(inr).toLocaleString('en-IN')}`} />
          <DetailRow label="Order ID" value="US0812260007042" />
          <DetailRow label="Settlement" value="T+1 US trading day" last />
        </DetailCard>
        <Text style={ds.note}>
          A small FX conversion markup may apply. Your order is executed at the next available US
          market price.
        </Text>
        <PrimaryButton
          title="VIEW PORTFOLIO"
          onPress={() => navigation.navigate('Main', { screen: 'Portfolio' })}
        />
        <OutlineButton title="BUY MORE" onPress={() => setStage('detail')} />
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title={stock.symbol}>
      <View style={wStyles.usHero}>
        <UsLogo stock={stock} size={52} />
        <Text style={wStyles.usHeroName}>{stock.name}</Text>
        <Text style={wStyles.cardSub}>
          {stock.symbol} • {stock.sector} • NASDAQ
        </Text>
        <Text style={wStyles.usHeroPrice}>${stock.price.toFixed(2)}</Text>
        <Text style={{ color: stock.up ? colors.success : colors.error, fontSize: 14, fontWeight: '600' }}>
          {stock.up ? '+' : '-'}${usChange(stock).toFixed(2)} ({stock.up ? '+' : '-'}
          {stock.changePct.toFixed(2)}%) today
        </Text>
      </View>

      <DetailCard>
        <DetailRow label="Market cap" value={stock.mcap} />
        <DetailRow label="P/E ratio" value={stock.pe} />
        <DetailRow label="52-week low" value={stock.low52} />
        <DetailRow label="52-week high" value={stock.high52} />
        <DetailRow label="Dividend yield" value={stock.divYield} />
        <DetailRow label="Exchange" value="NASDAQ • USD" last />
      </DetailCard>

      <Text style={ds.sectionTitle}>About {stock.name}</Text>
      <Text style={[ds.intro, { marginBottom: 8 }]}>{stock.about}</Text>

      <Text style={ds.sectionTitle}>Buy fractional shares</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        <Text style={wStyles.calcLabel}>Amount to invest (USD)</Text>
        <View style={wStyles.usdInputBox}>
          <Text style={wStyles.usdPrefix}>$</Text>
          <TextInput
            style={wStyles.usdInput}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.secondaryText}
          />
        </View>
        <View style={wStyles.chipRow}>
          {['100', '250', '500', '1000'].map(a => (
            <Chip key={a} label={`$${a}`} active={amount === a} onPress={() => setAmount(a)} />
          ))}
        </View>
        <DetailRow label="You get" value={`${shares > 0 ? shares.toFixed(4) : '0'} shares`} />
        <DetailRow label="Live FX rate" value={`₹${USD_INR.toFixed(2)} / USD`} />
        <DetailRow label="Brokerage" value="$0" />
        <DetailRow
          label="Approx. INR debit"
          value={`₹${Math.round(inr).toLocaleString('en-IN')}`}
          valueColor={colors.accent}
          last
        />
      </DetailCard>

      <PrimaryButton
        title={amt > 0 ? `BUY $${amt} OF ${stock.symbol}` : 'ENTER AMOUNT'}
        onPress={() => {
          if (amt < 1) {
            Alert.alert('Minimum $1', 'Enter at least $1 to buy fractional shares.');
            return;
          }
          if (amt > 25000) {
            Alert.alert('Limit exceeded', 'Maximum order value for this demo is $25,000.');
            return;
          }
          setStage('paid');
        }}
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

const ACTIVE_BASKETS = [
  {
    name: 'Top Gainers Basket',
    theme: 'Momentum',
    desc: 'Momentum stocks with strong volume and price strength.',
    stocks: ['POLYCAB', 'TITAN', 'INFY', 'HCLTECH', 'LT'],
    cagr: '24.1%',
    min: '₹2,500',
    icon: '🚀',
    rebalance: 'Rebalanced monthly',
  },
  {
    name: 'Defence Leaders',
    theme: 'Sectoral',
    desc: 'Order-book strong defence companies benefiting from indigenisation.',
    stocks: ['BEL', 'HAL', 'DATAPATTNS', 'BEML'],
    cagr: '31.4%',
    min: '₹2,000',
    icon: '🛡️',
    rebalance: 'Rebalanced monthly',
  },
  {
    name: 'EV & Mobility',
    theme: 'Thematic',
    desc: 'Companies driving the electric vehicle and mobility transition.',
    stocks: ['TATAMOTORS', 'M&M', 'TVSMOTOR', 'BAJAJ-AUTO'],
    cagr: '19.7%',
    min: '₹2,000',
    icon: '🔋',
    rebalance: 'Rebalanced monthly',
  },
  {
    name: 'Financial Services Pack',
    theme: 'Sectoral',
    desc: 'India’s leading private and public sector banks.',
    stocks: ['HDFCBANK', 'ICICIBANK', 'SBIN', 'AXISBANK'],
    cagr: '17.2%',
    min: '₹1,200',
    icon: '🏦',
    rebalance: 'Rebalanced monthly',
  },
];

const DISCONTINUED_BASKETS = [
  'Chemicals Pack',
  'Consumer Durables Pack',
  'Dividend Pack',
  'Nifty Next 50 Quality 10 Pack',
  'Quality & Momentum Pack',
  'Infra Pack',
];

const InvestmentBasketsScreen = ({ navigation }: any) => {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <SAFE navigation={navigation} title="Investment Baskets">
      <Text style={ds.intro}>
        Readymade portfolios of stocks built around a theme, curated and rebalanced by Angel One
        research. Invest in a whole basket with a single order.
      </Text>

      <View style={wStyles.basketStatRow}>
        <View style={wStyles.basketStat}>
          <Text style={wStyles.basketStatValue}>{ACTIVE_BASKETS.length}</Text>
          <Text style={wStyles.statLabel}>Active baskets</Text>
        </View>
        <View style={wStyles.basketStat}>
          <Text style={wStyles.basketStatValue}>1 order</Text>
          <Text style={wStyles.statLabel}>To invest in a basket</Text>
        </View>
        <View style={wStyles.basketStat}>
          <Text style={wStyles.basketStatValue}>Monthly</Text>
          <Text style={wStyles.statLabel}>Rebalance review</Text>
        </View>
      </View>

      <Text style={ds.sectionTitle}>Active baskets</Text>
      {ACTIVE_BASKETS.map(b => {
        const isOpen = open === b.name;
        return (
          <DetailCard key={b.name} style={{ paddingVertical: 14 }}>
            <View style={wStyles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Text style={{ fontSize: 26, marginRight: 12 }}>{b.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={wStyles.cardTitle}>{b.name}</Text>
                  <Text style={wStyles.cardSub}>
                    {b.theme} • {b.stocks.length} stocks • Min. {b.min}
                  </Text>
                </View>
              </View>
              <Pill label={`${b.cagr} CAGR`} tone="green" />
            </View>
            <Text style={wStyles.basketDesc}>{b.desc}</Text>

            {isOpen && (
              <View style={wStyles.basketDetail}>
                <Text style={wStyles.basketDetailTitle}>Constituents</Text>
                {b.stocks.map((s, i) => (
                  <View key={s} style={wStyles.basketStockRow}>
                    <Text style={wStyles.basketStockIndex}>{i + 1}</Text>
                    <Text style={wStyles.basketStockName}>{s}</Text>
                    <Text style={wStyles.cardSub}>NSE • 1 share</Text>
                  </View>
                ))}
                <Text style={wStyles.payoutNote}>
                  {b.rebalance}. Basket weights are indicative and may change with rebalancing.
                </Text>
              </View>
            )}

            <View style={{ flexDirection: 'row', marginTop: 12 }}>
              <OutlineButton
                title={isOpen ? 'HIDE STOCKS' : `VIEW ${b.stocks.length} STOCKS`}
                style={{ flex: 1, marginRight: 8, marginTop: 0, marginBottom: 0 }}
                onPress={() => setOpen(isOpen ? null : b.name)}
              />
              <PrimaryButton
                title="INVEST"
                style={{ flex: 1, marginLeft: 8, marginTop: 0, marginBottom: 0 }}
                onPress={() => navigation.navigate('BasketOrders', { name: b.name, stocks: b.stocks })}
              />
            </View>
          </DetailCard>
        );
      })}

      <Text style={ds.sectionTitle}>Discontinued baskets</Text>
      <Text style={[ds.note, { marginBottom: 10 }]}>
        Angel One has discontinued active management of these 6 baskets from 31 December 2026 as
        their themes achieved their intended objectives.
      </Text>
      <DetailCard style={{ paddingVertical: 4 }}>
        {DISCONTINUED_BASKETS.map((name, i) => (
          <View
            key={name}
            style={[wStyles.discontinuedRow, i === DISCONTINUED_BASKETS.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={wStyles.basketStockName}>{name}</Text>
            <Pill label="NO NEW REBALANCING" tone="grey" />
          </View>
        ))}
      </DetailCard>
      <View style={wStyles.sellAnyBox}>
        <Text style={wStyles.sellAnyTitle}>What happens to existing holdings?</Text>
        <Text style={wStyles.sellAnyText}>
          Stocks already bought through these baskets remain in your portfolio and will not be sold
          automatically. You can continue to hold them or sell them at your discretion. No further
          additions, removals or rebalancing will be carried out.
        </Text>
      </View>

      <Text style={ds.sectionTitle}>How Investment Baskets work</Text>
      <DetailCard style={{ paddingVertical: 6 }}>
        {[
          'Pick a basket that matches your theme and risk appetite.',
          'Invest a lump sum and all constituent stocks are bought in one go.',
          'Angel One research reviews the basket periodically and rebalances weights.',
          'You can exit individual stocks or the whole basket anytime from Portfolio.',
        ].map(t => (
          <View key={t} style={ds.bulletRow}>
            <Text style={ds.bulletDot}>•</Text>
            <Text style={ds.bulletText}>{t}</Text>
          </View>
        ))}
      </DetailCard>

      <Text style={ds.disclaimer}>
        Investment Baskets are advisory portfolios, not guaranteed return products. Past performance
        does not indicate future results. Read the basket factsheet before investing.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                            CURRENCY DERIVATIVES                            */
/* -------------------------------------------------------------------------- */

const CURRENCY_PAIRS = [
  { pair: 'USDINR', name: 'US Dollar / Indian Rupee', ltp: 88.24, change: '+0.12 (+0.14%)', up: true, expiry: '29 Dec 2026', lot: '1,000 USD', margin: '₹3,530' },
  { pair: 'EURINR', name: 'Euro / Indian Rupee', ltp: 96.48, change: '-0.18 (-0.19%)', up: false, expiry: '29 Dec 2026', lot: '1,000 EUR', margin: '₹3,860' },
  { pair: 'GBPINR', name: 'British Pound / Indian Rupee', ltp: 112.36, change: '+0.26 (+0.23%)', up: true, expiry: '29 Dec 2026', lot: '1,000 GBP', margin: '₹4,495' },
  { pair: 'JPYINR', name: 'Japanese Yen / Indian Rupee', ltp: 58.92, change: '+0.07 (+0.12%)', up: true, expiry: '29 Dec 2026', lot: '1,000 JPY', margin: '₹2,360' },
];

const CurrenciesScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Currency Derivatives">
    <View style={wStyles.heroCard}>
      <View style={wStyles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={wStyles.heroTitle}>Trade Currencies on NSE</Text>
          <Text style={wStyles.heroSub}>
            Hedge forex risk or trade USDINR, EURINR, GBPINR and JPYINR futures & options with
            leverage.
          </Text>
        </View>
        <Text style={{ fontSize: 34, marginLeft: 10 }}>💱</Text>
      </View>
      <View style={wStyles.heroStats}>
        <View style={wStyles.heroStat}>
          <Text style={wStyles.heroStatValue}>4 pairs</Text>
          <Text style={wStyles.heroStatLabel}>Futures & options</Text>
        </View>
        <View style={wStyles.heroStatDivider} />
        <View style={wStyles.heroStat}>
          <Text style={wStyles.heroStatValue}>₹20</Text>
          <Text style={wStyles.heroStatLabel}>Flat brokerage / order</Text>
        </View>
        <View style={wStyles.heroStatDivider} />
        <View style={wStyles.heroStat}>
          <Text style={wStyles.heroStatValue}>9 AM – 5 PM</Text>
          <Text style={wStyles.heroStatLabel}>Trading hours</Text>
        </View>
      </View>
    </View>

    {CURRENCY_PAIRS.map(c => (
      <DetailCard key={c.pair} style={{ paddingVertical: 14 }}>
        <View style={wStyles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={wStyles.cardTitle}>{c.pair}</Text>
            <Text style={wStyles.cardSub}>
              {c.name} • Expiry {c.expiry}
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
          <Text style={wStyles.cardMeta}>Lot: {c.lot}</Text>
          <Text style={wStyles.cardMeta}>Margin ≈ {c.margin}</Text>
        </View>
        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          <TouchableOpacity
            style={[wStyles.curBtn, { backgroundColor: colors.success, marginRight: 8 }]}
            onPress={() =>
              navigation.navigate('OrderEntry', {
                side: 'BUY',
                symbol: c.pair,
                price: `₹${c.ltp.toFixed(2)}`,
                exchange: 'NSE • CURRENCY',
              })
            }>
            <Text style={wStyles.curBtnText}>BUY</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[wStyles.curBtn, { backgroundColor: colors.error, marginLeft: 8 }]}
            onPress={() =>
              navigation.navigate('OrderEntry', {
                side: 'SELL',
                symbol: c.pair,
                price: `₹${c.ltp.toFixed(2)}`,
                exchange: 'NSE • CURRENCY',
              })
            }>
            <Text style={wStyles.curBtnText}>SELL</Text>
          </TouchableOpacity>
        </View>
      </DetailCard>
    ))}

    <Text style={ds.note}>
      Currency derivatives are cash-settled in INR and are available on all days the currency market
      is open. Lot sizes, margins and expiry dates shown are indicative.
    </Text>
    <Text style={ds.disclaimer}>
      Currency trading involves leverage and can result in losses exceeding your initial margin.
      Please read the risk disclosure documents carefully.
    </Text>
  </SAFE>
);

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
  heroTitle: { color: colors.text, fontSize: 18, fontWeight: 'bold', marginBottom: 6 },
  heroSub: { color: colors.secondaryText, fontSize: 12, lineHeight: 18 },
  heroStats: {
    flexDirection: 'row',
    marginTop: 14,
    backgroundColor: '#141821',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  heroStat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  heroStatValue: { color: colors.text, fontSize: 12, fontWeight: 'bold', textAlign: 'center' },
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
  bondLogoText: { color: '#8fb8ff', fontSize: 16, fontWeight: 'bold' },
  cardTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  cardSub: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  cardMeta: { color: colors.secondaryText, fontSize: 11 },
  cardLink: { color: colors.accent, fontSize: 12, fontWeight: '700' },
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
  statValue: { color: colors.success, fontSize: 16, fontWeight: 'bold' },
  statValueLight: { color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  statLabel: { color: colors.secondaryText, fontSize: 10, marginTop: 4, textAlign: 'center' },

  bondHero: {
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 16,
    marginBottom: 14,
  },
  bondHeroName: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  bondHeroStats: { flexDirection: 'row', marginTop: 16, marginBottom: 14 },
  bondYtm: { color: colors.success, fontSize: 22, fontWeight: 'bold' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap' },

  calcLabel: { color: colors.secondaryText, fontSize: 12, marginBottom: 10 },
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
  stepBtnText: { color: colors.text, fontSize: 22, fontWeight: 'bold', lineHeight: 26 },
  stepValueBox: {
    minWidth: 110,
    alignItems: 'center',
    marginHorizontal: 18,
  },
  stepValue: { color: colors.text, fontSize: 24, fontWeight: 'bold' },
  stepUnitLabel: { color: colors.secondaryText, fontSize: 11, marginTop: 2 },
  helperText: { color: colors.secondaryText, fontSize: 11, textAlign: 'center', marginBottom: 12 },
  payoutToggle: { alignItems: 'center', paddingVertical: 14 },
  payoutNote: { color: colors.secondaryText, fontSize: 11, lineHeight: 17, marginTop: 10 },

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
  sellAnyTitle: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  sellAnyText: { color: colors.secondaryText, fontSize: 12, lineHeight: 18 },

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
  successTitle: { color: colors.text, fontSize: 20, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  successSub: { color: colors.secondaryText, fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 18 },

  usLogo: { alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  usLogoText: { fontSize: 17, fontWeight: 'bold' },
  usPrice: { color: colors.text, fontSize: 15, fontWeight: 'bold' },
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
  stepNumText: { color: colors.accent, fontSize: 11, fontWeight: 'bold' },

  usHero: { alignItems: 'center', paddingVertical: 12, marginBottom: 6 },
  usHeroName: { color: colors.text, fontSize: 18, fontWeight: 'bold', marginTop: 10, textAlign: 'center' },
  usHeroPrice: { color: colors.text, fontSize: 28, fontWeight: 'bold', marginTop: 12, marginBottom: 4 },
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
  usdPrefix: { color: colors.secondaryText, fontSize: 20, fontWeight: 'bold', marginRight: 8 },
  usdInput: { flex: 1, color: colors.text, fontSize: 22, fontWeight: 'bold', paddingVertical: 12 },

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
  basketStatValue: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  basketDesc: { color: colors.secondaryText, fontSize: 12, lineHeight: 18, marginTop: 10 },
  basketDetail: {
    backgroundColor: '#141821',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },
  basketDetailTitle: { color: colors.text, fontSize: 12, fontWeight: '700', marginBottom: 8 },
  basketStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#20252f',
  },
  basketStockIndex: { color: colors.secondaryText, fontSize: 11, width: 22 },
  basketStockName: { color: colors.text, fontSize: 13, fontWeight: '600', flex: 1 },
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
  curBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
});

export {
  BondsScreen,
  BondDetailScreen,
  UsStocksScreen,
  UsStockDetailScreen,
  InvestmentBasketsScreen,
  CurrenciesScreen,
  BONDS,
  US_STOCKS,
};
