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
import { HOME_OPEN_IPOS, MUTUAL_FUNDS, HOME_RESEARCH } from '../constants/data';

const SAFE = ({ navigation, title, right, children }: any) => (
  <SafeAreaView style={ds.page}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title={title} right={right} />
    <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  </SafeAreaView>
);

const SuccessView = ({ icon, title, subtitle, primaryTitle, onPrimary, onDone }: any) => (
  <View style={pStyles.successWrap}>
    <View style={pStyles.successIconCircle}>
      <Text style={{ fontSize: 42 }}>{icon}</Text>
    </View>
    <Text style={pStyles.successTitle}>{title}</Text>
    <Text style={pStyles.successSubtitle}>{subtitle}</Text>
    <PrimaryButton title={primaryTitle} onPress={onPrimary} style={{ alignSelf: 'stretch' }} />
    <OutlineButton title="DONE" onPress={onDone} style={{ alignSelf: 'stretch' }} />
  </View>
);

/* -------------------------------------------------------------------------- */
/*                                    IPO                                     */
/* -------------------------------------------------------------------------- */

const IPOS = [
  ...HOME_OPEN_IPOS.map((ipo, i) => ({
    id: `open-${i}`,
    name: ipo.name.replace('...', '') + (i === 0 ? ' Limited' : i === 1 ? ' Technologies' : ' Holdings'),
    shortName: ipo.name,
    tag: ipo.tag,
    status: 'Open',
    priceBand: ['₹418 - ₹440', '₹108 - ₹114', '₹120 - ₹126'][i] || '₹100 - ₹110',
    lot: ['34 Shares', '130 Shares', '120 Shares'][i] || '100 Shares',
    issueSize: ['₹1,200 Cr', '₹520 Cr', '₹860 Cr'][i] || '₹500 Cr',
    dates: '08 Dec - 10 Dec 2026',
    subscription: ['0.28x', '0.28x', '0.28x'][i],
    logo: ipo.logo,
    bg: ipo.bg,
    fg: ipo.fg,
    about:
      'The company is engaged in manufacturing and technology solutions with a pan-India presence. Proceeds from the issue will be used for capacity expansion, debt repayment and general corporate purposes.',
    revenue: '₹842 Cr',
    pat: '₹96 Cr',
    ipoQty: '34 Shares',
  })),
  {
    id: 'up-1',
    name: 'Nexus Logistics Limited',
    shortName: 'Nexus Logistics',
    tag: 'MAINBOARD',
    status: 'Upcoming',
    priceBand: '₹245 - ₹260',
    lot: '57 Shares',
    issueSize: '₹640 Cr',
    dates: '12 Dec - 15 Dec 2026',
    subscription: '—',
    logo: 'NL',
    bg: '#f2f2f2',
    fg: '#1565c0',
    about:
      'Nexus Logistics provides warehousing, freight forwarding and supply chain solutions across 18 states in India. The IPO includes a fresh issue and an offer for sale.',
    revenue: '₹1,120 Cr',
    pat: '₹74 Cr',
    ipoQty: '57 Shares',
  },
  {
    id: 'up-2',
    name: 'Aarambh Renewable Energy Limited',
    shortName: 'Aarambh Renewable',
    tag: 'SME',
    status: 'Upcoming',
    priceBand: '₹88 - ₹92',
    lot: '1,200 Shares',
    issueSize: '₹48 Cr',
    dates: '14 Dec - 17 Dec 2026',
    subscription: '—',
    logo: 'AR',
    bg: '#f2f2f2',
    fg: '#1f8a4c',
    about:
      'Aarambh Renewable Energy develops rooftop and ground-mounted solar projects for commercial and industrial customers.',
    revenue: '₹120 Cr',
    pat: '₹11 Cr',
    ipoQty: '1,200 Shares',
  },
  {
    id: 'cl-1',
    name: 'Vertex Pharma Labs Limited',
    shortName: 'Vertex Pharma Labs',
    tag: 'MAINBOARD',
    status: 'Closed',
    priceBand: '₹310 - ₹328',
    lot: '45 Shares',
    issueSize: '₹950 Cr',
    dates: '01 Dec - 04 Dec 2026',
    subscription: '12.4x',
    logo: 'VP',
    bg: '#f2f2f2',
    fg: '#6a3fd6',
    about:
      'Vertex Pharma Labs manufactures generic formulations and active pharmaceutical ingredients for regulated markets including the US and Europe.',
    revenue: '₹1,460 Cr',
    pat: '₹182 Cr',
    ipoQty: '45 Shares',
  },
];

const IpoListScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Open');
  const [status, setStatus] = useState('Allotted');
  const tabs = ['Open', 'Upcoming', 'Closed', 'Allotted'];
  const visible = IPOS.filter(i => i.status === tab);

  return (
    <SafeAreaView style={ds.page}>
      <StatusBar barStyle="light-content" />
      <DetailHeader navigation={navigation} title="IPO" />
      <View style={pStyles.tabsRow}>
        {tabs.map(t => (
          <TouchableOpacity key={t} style={pStyles.tabBtn} onPress={() => setTab(t)}>
            <Text style={[pStyles.tabText, tab === t && pStyles.tabTextActive]}>{t}</Text>
            {tab === t && <View style={pStyles.tabIndicator} />}
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false}>
        {tab === 'Allotted' && (
          <>
            <View style={pStyles.chipRow}>
              {['Allotted', 'Not Allotted'].map(s => (
                <Chip key={s} label={s} active={status === s} onPress={() => setStatus(s)} />
              ))}
            </View>
            <EmptyState
              icon="📭"
              title={`No ${status.toLowerCase()} IPOs`}
              subtitle="IPO allotment status will appear here once the basis of allotment is finalised."
            />
          </>
        )}

        {tab !== 'Allotted' &&
          visible.map(ipo => (
            <TouchableOpacity
              key={ipo.id}
              style={pStyles.ipoCard}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('IpoDetail', { ipo })}>
              <View style={pStyles.ipoTopRow}>
                <View style={[pStyles.ipoLogo, { backgroundColor: ipo.bg }]}>
                  <Text style={[pStyles.ipoLogoText, { color: ipo.fg }]}>{ipo.logo}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={pStyles.ipoName} numberOfLines={2}>{ipo.name}</Text>
                  <View style={{ flexDirection: 'row', marginTop: 6, alignItems: 'center' }}>
                    <Pill label={ipo.tag} tone="blue" />
                    <View style={{ marginLeft: 6 }}>
                      <Pill
                        label={ipo.status === 'Open' ? 'OPEN' : ipo.status === 'Upcoming' ? 'UPCOMING' : 'CLOSED'}
                        tone={ipo.status === 'Open' ? 'green' : ipo.status === 'Upcoming' ? 'gold' : 'grey'}
                      />
                    </View>
                  </View>
                </View>
                <Text style={pStyles.ipoChevron}>›</Text>
              </View>

              <View style={pStyles.ipoStatsRow}>
                <View style={pStyles.ipoStat}>
                  <Text style={pStyles.ipoStatLabel}>Price Band</Text>
                  <Text style={pStyles.ipoStatValue}>{ipo.priceBand}</Text>
                </View>
                <View style={pStyles.ipoStat}>
                  <Text style={pStyles.ipoStatLabel}>Lot Size</Text>
                  <Text style={pStyles.ipoStatValue}>{ipo.lot}</Text>
                </View>
                <View style={pStyles.ipoStat}>
                  <Text style={pStyles.ipoStatLabel}>Issue Size</Text>
                  <Text style={pStyles.ipoStatValue}>{ipo.issueSize}</Text>
                </View>
              </View>

              <View style={pStyles.ipoFooter}>
                <Text style={pStyles.ipoDates}>🗓 {ipo.dates}</Text>
                {tab === 'Open' && (
                  <Text style={pStyles.ipoSub}>Subscribed {ipo.subscription}</Text>
                )}
              </View>
            </TouchableOpacity>
          ))}

        {tab !== 'Allotted' && visible.length === 0 && (
          <EmptyState icon="📣" title={`No ${tab.toLowerCase()} IPOs`} subtitle="Check back later for new public issues." />
        )}

        <Text style={pStyles.disclaimer}>
          Investments in IPOs are subject to market risks. Read the red herring prospectus carefully
          before investing.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const IpoDetailScreen = ({ navigation, route }: any) => {
  const ipo = route?.params?.ipo || IPOS[0];
  const canApply = ipo.status === 'Open';
  const subPct = ipo.status === 'Open' ? 28 : ipo.status === 'Closed' ? 100 : 0;

  return (
    <SAFE navigation={navigation} title="IPO Details">
      <View style={pStyles.ipoDetailHero}>
        <View style={[pStyles.ipoLogo, { backgroundColor: ipo.bg, width: 56, height: 56, borderRadius: 14 }]}>
          <Text style={[pStyles.ipoLogoText, { color: ipo.fg, fontSize: 18 }]}>{ipo.logo}</Text>
        </View>
        <Text style={pStyles.ipoDetailName}>{ipo.name}</Text>
        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          <Pill label={ipo.tag} tone="blue" />
          <View style={{ marginLeft: 8 }}>
            <Pill
              label={ipo.status.toUpperCase()}
              tone={ipo.status === 'Open' ? 'green' : ipo.status === 'Upcoming' ? 'gold' : 'grey'}
            />
          </View>
        </View>
      </View>

      <DetailCard>
        <DetailRow label="Price Band" value={ipo.priceBand} />
        <DetailRow label="Lot Size" value={ipo.lot} />
        <DetailRow label="Issue Size" value={ipo.issueSize} />
        <DetailRow label="Issue Dates" value={ipo.dates} />
        <DetailRow label="Minimum Investment" value={ipo.priceBand.split(' - ')[1]} last />
      </DetailCard>

      <Text style={ds.sectionTitle}>Subscription</Text>
      <DetailCard style={{ paddingVertical: 16 }}>
        <View style={pStyles.subHeaderRow}>
          <Text style={pStyles.subLabel}>Overall subscription</Text>
          <Text style={pStyles.subValue}>{ipo.subscription}</Text>
        </View>
        <View style={pStyles.progressTrack}>
          <View style={[pStyles.progressFill, { width: `${Math.max(subPct, 8)}%` }]} />
        </View>
        <View style={pStyles.subGrid}>
          <View style={pStyles.subCell}>
            <Text style={pStyles.subCellLabel}>QIB</Text>
            <Text style={pStyles.subCellValue}>{ipo.status === 'Open' ? '0.42x' : ipo.status === 'Closed' ? '18.2x' : '—'}</Text>
          </View>
          <View style={pStyles.subCell}>
            <Text style={pStyles.subCellLabel}>NII</Text>
            <Text style={pStyles.subCellValue}>{ipo.status === 'Open' ? '0.31x' : ipo.status === 'Closed' ? '22.6x' : '—'}</Text>
          </View>
          <View style={pStyles.subCell}>
            <Text style={pStyles.subCellLabel}>Retail</Text>
            <Text style={pStyles.subCellValue}>{ipo.status === 'Open' ? '0.28x' : ipo.status === 'Closed' ? '8.9x' : '—'}</Text>
          </View>
        </View>
      </DetailCard>

      <Text style={ds.sectionTitle}>About the company</Text>
      <Text style={pStyles.aboutText}>{ipo.about}</Text>

      <Text style={ds.sectionTitle}>Financials (FY 2025)</Text>
      <DetailCard>
        <DetailRow label="Revenue from operations" value={ipo.revenue} />
        <DetailRow label="Profit after tax" value={ipo.pat} last />
      </DetailCard>

      <Text style={ds.sectionTitle}>IPO timeline</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        {[
          { label: 'Bid/Offer opens', value: ipo.dates.split(' - ')[0], done: ipo.status !== 'Upcoming' },
          { label: 'Bid/Offer closes', value: ipo.dates.split(' - ')[1] || '10 Dec 2026', done: ipo.status !== 'Open' && ipo.status !== 'Upcoming' },
          { label: 'Basis of allotment', value: '11 Dec 2026', done: false },
          { label: 'Refunds / Credit to demat', value: '12-15 Dec 2026', done: false },
          { label: 'Listing on exchanges', value: '16 Dec 2026', done: false },
        ].map((step, i, arr) => (
          <View key={step.label} style={[pStyles.timelineRow, i === arr.length - 1 && { marginBottom: 0 }]}>
            <View style={[pStyles.timelineDot, step.done && pStyles.timelineDotDone]} />
            <View style={{ flex: 1 }}>
              <Text style={pStyles.timelineLabel}>{step.label}</Text>
              <Text style={pStyles.timelineValue}>{step.value}</Text>
            </View>
          </View>
        ))}
      </DetailCard>

      {canApply ? (
        <PrimaryButton title="APPLY NOW" onPress={() => navigation.navigate('IpoApply', { ipo })} />
      ) : (
        <>
          <PrimaryButton
            title={ipo.status === 'Upcoming' ? 'REMIND ME' : 'APPLY NOW'}
            onPress={() => Alert.alert('IPO', ipo.status === 'Upcoming' ? "We'll remind you when the issue opens." : 'Bidding is closed for this issue.')}
          />
          <OutlineButton title="DOWNLOAD RHP" onPress={() => Alert.alert('RHP', 'Red Herring Prospectus will be sent to your registered email.')} />
        </>
      )}
    </SAFE>
  );
};

const IpoApplyScreen = ({ navigation, route }: any) => {
  const ipo = route?.params?.ipo || IPOS[0];
  const [lots, setLots] = useState(1);
  const [cutOff, setCutOff] = useState(true);
  const [upi, setUpi] = useState('ankit@okhdfc');
  const [submitted, setSubmitted] = useState(false);

  const upper = Number(ipo.priceBand.split(' - ')[1].replace(/[^0-9]/g, '')) || 100;
  const lotNum = Number(ipo.lot.replace(/[^0-9]/g, '')) || 1;
  const amount = lots * lotNum * upper;

  if (submitted) {
    return (
      <SAFE navigation={navigation} title="Application Submitted">
        <SuccessView
          icon="✅"
          title="IPO application submitted"
          subtitle={`${ipo.name}\n${lots} lot(s) • ${lots * lotNum} shares • ₹${amount.toLocaleString('en-IN')} blocked via UPI`}
          primaryTitle="VIEW IPO ORDERS"
          onPrimary={() => navigation.navigate('IpoList')}
          onDone={() => navigation.goBack()}
        />
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title="Apply for IPO">
      <Text style={pStyles.applyName}>{ipo.name}</Text>
      <Text style={pStyles.applySub}>{ipo.tag} • {ipo.status} • {ipo.dates}</Text>

      <DetailCard>
        <DetailRow label="Price Band" value={ipo.priceBand} />
        <DetailRow label="Lot Size" value={`${lotNum} Shares`} />
        <DetailRow label="Minimum Investment" value={`₹${(lotNum * upper).toLocaleString('en-IN')}`} last />
      </DetailCard>

      <Text style={ds.sectionTitle}>Select lots</Text>
      <View style={pStyles.stepperRow}>
        <TouchableOpacity
          style={pStyles.stepperBtn}
          onPress={() => setLots(Math.max(1, lots - 1))}>
          <Text style={pStyles.stepperBtnText}>−</Text>
        </TouchableOpacity>
        <View style={pStyles.stepperValueBox}>
          <Text style={pStyles.stepperValue}>{lots}</Text>
          <Text style={pStyles.stepperSub}>{lots * lotNum} shares</Text>
        </View>
        <TouchableOpacity
          style={pStyles.stepperBtn}
          onPress={() => setLots(lots + 1)}>
          <Text style={pStyles.stepperBtnText}>＋</Text>
        </TouchableOpacity>
      </View>

      <View style={pStyles.applyRow}>
        <Text style={pStyles.applyRowLabel}>Bid at Cut-off price</Text>
        <TouchableOpacity
          style={[pStyles.togglePill, cutOff && pStyles.togglePillOn]}
          onPress={() => setCutOff(!cutOff)}>
          <Text style={[pStyles.togglePillText, cutOff && { color: '#4fd1c5' }]}>{cutOff ? 'YES' : 'NO'}</Text>
        </TouchableOpacity>
      </View>
      {!cutOff && (
        <TextInput
          style={pStyles.input}
          placeholder={`Enter price (₹${ipo.priceBand.replace('₹', '').replace(' - ', ' - ₹')})`}
          placeholderTextColor={colors.secondaryText}
          keyboardType="numeric"
        />
      )}

      <Text style={ds.sectionTitle}>UPI mandate</Text>
      <TextInput
        style={pStyles.input}
        placeholder="yourname@bank"
        placeholderTextColor={colors.secondaryText}
        value={upi}
        onChangeText={setUpi}
        autoCapitalize="none"
      />
      <Text style={ds.note}>A UPI mandate will be sent to your UPI app to block the bid amount.</Text>

      <DetailCard>
        <DetailRow label="Total shares" value={`${lots * lotNum}`} />
        <DetailRow label="Bid amount" value={`₹${amount.toLocaleString('en-IN')}`} last />
      </DetailCard>

      <PrimaryButton
        title={`SUBMIT APPLICATION • ₹${amount.toLocaleString('en-IN')}`}
        onPress={() => {
          if (!upi.trim()) {
            Alert.alert('UPI ID required', 'Enter your UPI ID to receive the mandate.');
            return;
          }
          setSubmitted(true);
        }}
      />
      <Text style={ds.disclaimer}>
        Please review your bid before submitting. Applications cannot be modified after 5:00 PM on
        the issue closing date.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                              MUTUAL FUNDS                                  */
/* -------------------------------------------------------------------------- */

const MutualFundDetailScreen = ({ navigation, route }: any) => {
  const fund = route?.params || MUTUAL_FUNDS[0];
  const [mode, setMode] = useState('SIP');

  return (
    <SAFE navigation={navigation} title="Mutual Fund">
      <View style={pStyles.fundHero}>
        <View style={pStyles.fundLogo}>
          <Text style={pStyles.fundLogoText}>{fund.name.charAt(0)}</Text>
        </View>
        <Text style={pStyles.fundName}>{fund.name}</Text>
        <Text style={pStyles.fundSub}>{fund.category} • {fund.investors}</Text>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          <Pill label="EQUITY" tone="blue" />
          <View style={{ marginLeft: 8 }}>
            <Pill label="MODERATELY HIGH RISK" tone="red" />
          </View>
        </View>
      </View>

      <View style={pStyles.fundMetrics}>
        <View style={pStyles.fundMetricCard}>
          <Text style={pStyles.fundMetricLabel}>NAV</Text>
          <Text style={pStyles.fundMetricValue}>₹24.81</Text>
          <Text style={pStyles.fundMetricSub}>08 Dec 2026</Text>
        </View>
        <View style={pStyles.fundMetricCard}>
          <Text style={pStyles.fundMetricLabel}>Min. SIP</Text>
          <Text style={pStyles.fundMetricValue}>{fund.minSip}</Text>
          <Text style={pStyles.fundMetricSub}>per month</Text>
        </View>
      </View>

      <Text style={ds.sectionTitle}>Trailing returns</Text>
      <View style={pStyles.fundMetrics}>
        {[
          { label: '1Y', value: '18.4%' },
          { label: '3Y', value: fund.returns },
          { label: '5Y', value: '21.2%' },
        ].map(r => (
          <View key={r.label} style={pStyles.fundMetricCard}>
            <Text style={pStyles.fundMetricLabel}>{r.label} return</Text>
            <Text style={[pStyles.fundMetricValue, { color: colors.success }]}>{r.value}</Text>
            <Text style={pStyles.fundMetricSub}>annualised</Text>
          </View>
        ))}
      </View>

      <Text style={ds.sectionTitle}>Riskometer</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        <View style={pStyles.riskBar}>
          {['#2fd6a3', '#8fd14f', '#f0b429', '#f5822a', '#f0564a'].map((c, i) => (
            <View
              key={c}
              style={[
                pStyles.riskSegment,
                { backgroundColor: c, opacity: i === 3 ? 1 : 0.35 },
              ]}
            />
          ))}
        </View>
        <Text style={pStyles.riskLabel}>Moderately High Risk • Investors should expect volatility</Text>
      </DetailCard>

      <Text style={ds.sectionTitle}>Top holdings</Text>
      <DetailCard>
        {[
          { name: 'HDFC Bank', pct: '9.2%' },
          { name: 'ICICI Bank', pct: '7.8%' },
          { name: 'Reliance Industries', pct: '6.4%' },
          { name: 'Larsen & Toubro', pct: '4.9%' },
          { name: 'Sun Pharma', pct: '4.1%' },
        ].map((h, i, arr) => (
          <DetailRow key={h.name} label={h.name} value={h.pct} last={i === arr.length - 1} />
        ))}
      </DetailCard>

      <Text style={ds.sectionTitle}>Fund details</Text>
      <DetailCard>
        <DetailRow label="Category" value={fund.category} />
        <DetailRow label="Fund manager" value="Rahul Baijal" />
        <DetailRow label="Expense ratio" value="0.62%" />
        <DetailRow label="Exit load" value="Nil after 1 year" last />
      </DetailCard>

      <Text style={ds.sectionTitle}>Investment mode</Text>
      <View style={pStyles.chipRow}>
        {['SIP', 'Lumpsum'].map(m => (
          <Chip key={m} label={m} active={mode === m} onPress={() => setMode(m)} />
        ))}
      </View>

      <PrimaryButton
        title={mode === 'SIP' ? `START SIP FROM ${fund.minSip}` : 'INVEST LUMPSUM'}
        onPress={() =>
          navigation.navigate('SipSetup', {
            name: fund.name,
            mode,
            minSip: fund.minSip,
            returns: fund.returns,
          })
        }
      />
      <Text style={pStyles.disclaimer}>
        Mutual fund investments are subject to market risks. Read all scheme related documents
        carefully.
      </Text>
    </SAFE>
  );
};

const SipSetupScreen = ({ navigation, route }: any) => {
  const name = route?.params?.name || MUTUAL_FUNDS[0].name;
  const mode = route?.params?.mode || 'SIP';
  const minSip = route?.params?.minSip || '₹100';
  const returns = route?.params?.returns || '30%';
  const [amount, setAmount] = useState(mode === 'SIP' ? '500' : '5000');
  const [date, setDate] = useState('1st');
  const [duration, setDuration] = useState('5Y');
  const [started, setStarted] = useState(false);
  const [stepUp, setStepUp] = useState('0');

  const amt = Number(amount.replace(/[^0-9]/g, '')) || 0;
  const years = Number(duration.replace('Y', '')) || 5;
  const rate = Number(returns.replace('%', '')) || 12;
  const rateDec = rate / 100;
  const months = years * 12;
  const monthly = (rateDec || 0.12) / 12;
  const stepPct = Number(stepUp) || 0;

  let sipValue = 0;
  let sipInvested = 0;
  if (mode === 'SIP') {
    let contrib = amt;
    for (let m = 1; m <= months; m++) {
      sipValue = (sipValue + contrib) * (1 + monthly);
      sipInvested += contrib;
      if (m % 12 === 0) contrib *= 1 + stepPct / 100;
    }
  }
  const futureValue =
    mode === 'SIP' ? Math.round(sipValue) : Math.round(amt * Math.pow(1 + rateDec, years));
  const invested = mode === 'SIP' ? Math.round(sipInvested) : amt;

  if (started) {
    return (
      <SAFE navigation={navigation} title={mode === 'SIP' ? 'SIP Started' : 'Investment Placed'}>
        <SuccessView
          icon="🎉"
          title={mode === 'SIP' ? 'SIP started successfully' : 'Lumpsum investment placed'}
          subtitle={`${name}\n₹${amt.toLocaleString('en-IN')} ${mode === 'SIP' ? `every month on the ${date}` : 'one-time'}\nExpected value after ${duration}: ₹${futureValue.toLocaleString('en-IN')}`}
          primaryTitle="VIEW PORTFOLIO"
          onPrimary={() => navigation.navigate('Main', { screen: 'Portfolio' })}
          onDone={() => navigation.goBack()}
        />
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title={mode === 'SIP' ? 'Start SIP' : 'Invest Lumpsum'}>
      <Text style={pStyles.applyName}>{name}</Text>
      <Text style={pStyles.applySub}>Min. {mode === 'SIP' ? `SIP ${minSip}` : 'Lumpsum ₹5,000'} • Expected return {returns} p.a.</Text>

      <Text style={ds.sectionTitle}>{mode === 'SIP' ? 'Monthly SIP amount' : 'One-time investment amount'}</Text>
      <View style={pStyles.amountBox}>
        <Text style={pStyles.rupee}>₹</Text>
        <TextInput
          style={pStyles.amountInput}
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={colors.secondaryText}
        />
      </View>
      <View style={pStyles.chipRow}>
        {(mode === 'SIP' ? ['500', '1000', '2500', '5000'] : ['5000', '10000', '25000', '50000']).map(a => (
          <Chip key={a} label={`₹${Number(a).toLocaleString('en-IN')}`} active={amount === a} onPress={() => setAmount(a)} />
        ))}
      </View>

      {mode === 'SIP' && (
        <>
          <Text style={ds.sectionTitle}>SIP date</Text>
          <View style={pStyles.chipRow}>
            {['1st', '5th', '10th', '15th', '25th'].map(d => (
              <Chip key={d} label={d} active={date === d} onPress={() => setDate(d)} />
            ))}
          </View>

          <Text style={ds.sectionTitle}>Annual step-up</Text>
          <View style={pStyles.chipRow}>
            {['0', '5', '10', '15'].map(s => (
              <Chip
                key={s}
                label={s === '0' ? 'No step-up' : `+${s}% every year`}
                active={stepUp === s}
                onPress={() => setStepUp(s)}
              />
            ))}
          </View>
        </>
      )}

      <Text style={ds.sectionTitle}>Investment duration</Text>
      <View style={pStyles.chipRow}>
        {['1Y', '3Y', '5Y', '10Y', '15Y'].map(d => (
          <Chip key={d} label={d} active={duration === d} onPress={() => setDuration(d)} />
        ))}
      </View>

      <Text style={ds.sectionTitle}>Projected value</Text>
      <DetailCard>
        <DetailRow label="Total invested" value={`₹${invested.toLocaleString('en-IN')}`} />
        {mode === 'SIP' && (
          <DetailRow
            label="Annual step-up"
            value={stepPct === 0 ? 'None' : `${stepPct}% every year`}
          />
        )}
        <DetailRow label="Expected return" value={`${rate}% p.a.`} />
        <DetailRow
          label="Expected value"
          value={`₹${futureValue.toLocaleString('en-IN')}`}
          valueColor={colors.success}
          last
        />
      </DetailCard>

      <PrimaryButton
        title={mode === 'SIP' ? 'START SIP' : 'INVEST NOW'}
        onPress={() => {
          if (amt <= 0) {
            Alert.alert('Enter amount', 'Please enter a valid investment amount.');
            return;
          }
          setStarted(true);
        }}
      />
      <Text style={pStyles.disclaimer}>
        Projected values are indicative and based on the fund's trailing returns. Actual returns may
        vary.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                                    ETF                                     */
/* -------------------------------------------------------------------------- */

const ETF_HOLDINGS: Record<string, { name: string; pct: string }[]> = {
  TATAGOLD: [
    { name: 'Gold Bullion', pct: '97.2%' },
    { name: 'Cash & equivalents', pct: '2.8%' },
  ],
  NIFTYBEES: [
    { name: 'HDFC Bank', pct: '9.1%' },
    { name: 'ICICI Bank', pct: '8.2%' },
    { name: 'Reliance Industries', pct: '7.6%' },
    { name: 'Infosys', pct: '6.1%' },
  ],
  TATASILVER: [
    { name: 'Silver Bullion', pct: '96.5%' },
    { name: 'Cash & equivalents', pct: '3.5%' },
  ],
  ITBEES: [
    { name: 'Infosys', pct: '14.2%' },
    { name: 'TCS', pct: '13.8%' },
    { name: 'HCL Technologies', pct: '9.3%' },
  ],
};

const EtfDetailScreen = ({ navigation, route }: any) => {
  const p = route?.params || {};
  const symbol = p.symbol || 'TATAGOLD';
  const price = p.price || '₹12.47';
  const change = p.change || '-₹0.03 (-0.24%)';
  const up = p.up !== undefined ? p.up : false;
  const note = p.note || '1Y Return: 12.40%';
  const holdings = ETF_HOLDINGS[symbol] || [
    { name: 'Reliance Industries', pct: '8.4%' },
    { name: 'HDFC Bank', pct: '7.9%' },
    { name: 'Tata Consultancy Services', pct: '6.2%' },
  ];

  return (
    <SAFE navigation={navigation} title="ETF Details">
      <View style={pStyles.etfHero}>
        <View style={pStyles.etfLogo}>
          <Text style={pStyles.etfLogoText}>{symbol.slice(0, 2)}</Text>
        </View>
        <Text style={pStyles.etfSymbol}>{symbol}</Text>
        <Text style={pStyles.etfSub}>ETF • NSE • Angel One Recommended</Text>
        <Text style={[pStyles.etfPrice, { color: up ? colors.success : colors.error }]}>
          {price} {up ? '▲' : '▼'}
        </Text>
        <Text style={pStyles.etfChange}>{change}</Text>
      </View>

      <View style={pStyles.fundMetrics}>
        <View style={pStyles.fundMetricCard}>
          <Text style={pStyles.fundMetricLabel}>Return</Text>
          <Text style={[pStyles.fundMetricValue, { color: colors.success }]}>{note.replace('Return: ', '')}</Text>
        </View>
        <View style={pStyles.fundMetricCard}>
          <Text style={pStyles.fundMetricLabel}>Expense ratio</Text>
          <Text style={pStyles.fundMetricValue}>0.28%</Text>
        </View>
      </View>

      <Text style={ds.sectionTitle}>About this ETF</Text>
      <Text style={pStyles.aboutText}>
        {symbol} is an exchange traded fund that tracks its underlying index or commodity. It trades
        on NSE like a stock and can be bought in a single share, making it an affordable way to
        diversify your portfolio.
      </Text>

      <DetailCard>
        <DetailRow label="Tracking error" value="0.04%" />
        <DetailRow label="AUM" value="₹2,842 Cr" />
        <DetailRow label="Fund house" value="Angel One / Tata AMC" />
        <DetailRow label="Lot size" value="1 unit" last />
      </DetailCard>

      <Text style={ds.sectionTitle}>Top constituents</Text>
      <DetailCard>
        {holdings.map((h, i) => (
          <DetailRow key={h.name} label={h.name} value={h.pct} last={i === holdings.length - 1} />
        ))}
      </DetailCard>

      <View style={{ flexDirection: 'row' }}>
        <PrimaryButton
          title="BUY"
          style={{ flex: 1, marginRight: 8, backgroundColor: '#1fa78a' }}
          onPress={() => navigation.navigate('OrderEntry', { side: 'BUY', symbol })}
        />
        <PrimaryButton
          title="SELL"
          style={{ flex: 1, marginLeft: 8, backgroundColor: '#f0564a' }}
          onPress={() => navigation.navigate('OrderEntry', { side: 'SELL', symbol })}
        />
      </View>
      <OutlineButton
        title="VIEW CHART"
        onPress={() => navigation.navigate('Chart', { symbol })}
      />
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                              FIXED DEPOSIT                                 */
/* -------------------------------------------------------------------------- */

const FD_PLANS = [
  { tenure: '1 Year', rate: '7.00%', min: '₹5,000' },
  { tenure: '2 Years', rate: '7.25%', min: '₹5,000' },
  { tenure: '3 Years', rate: '7.50%', min: '₹10,000' },
  { tenure: '5 Years', rate: '7.75%', min: '₹10,000' },
];

const FdBookingScreen = ({ navigation }: any) => {
  const [planIdx, setPlanIdx] = useState(2);
  const [amount, setAmount] = useState('10000');
  const [booked, setBooked] = useState(false);
  const plan = FD_PLANS[planIdx];
  const amt = Number(amount.replace(/[^0-9]/g, '')) || 0;
  const years = Number(plan.tenure.split(' ')[0]) || 1;
  const rate = Number(plan.rate.replace('%', '')) / 100;
  const maturity = Math.round(amt * Math.pow(1 + rate, years));

  if (booked) {
    return (
      <SAFE navigation={navigation} title="FD Booked">
        <SuccessView
          icon="🔒"
          title="Fixed Deposit booked"
          subtitle={`${plan.tenure} FD at ${plan.rate} p.a.\nInvested ₹${amt.toLocaleString('en-IN')}\nMaturity value ₹${maturity.toLocaleString('en-IN')}`}
          primaryTitle="BOOK ANOTHER FD"
          onPrimary={() => setBooked(false)}
          onDone={() => navigation.goBack()}
        />
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title="Book Fixed Deposit">
      <Text style={ds.intro}>
        Earn assured returns with a fixed deposit from our partner banks. Minimum investment ₹5,000.
      </Text>

      <Text style={ds.sectionTitle}>Choose tenure</Text>
      {FD_PLANS.map((p, i) => (
        <TouchableOpacity
          key={p.tenure}
          style={[pStyles.fdRow, planIdx === i && pStyles.fdRowActive]}
          onPress={() => setPlanIdx(i)}>
          <View style={{ flex: 1 }}>
            <Text style={pStyles.fdTenure}>{p.tenure}</Text>
            <Text style={pStyles.fdMin}>Min. {p.min}</Text>
          </View>
          <Text style={pStyles.fdRate}>{p.rate} p.a.</Text>
          <View style={[pStyles.radio, planIdx === i && pStyles.radioOn]}>
            {planIdx === i && <View style={pStyles.radioDot} />}
          </View>
        </TouchableOpacity>
      ))}

      <Text style={ds.sectionTitle}>Investment amount</Text>
      <View style={pStyles.amountBox}>
        <Text style={pStyles.rupee}>₹</Text>
        <TextInput
          style={pStyles.amountInput}
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={colors.secondaryText}
        />
      </View>
      <View style={pStyles.chipRow}>
        {['10000', '25000', '50000', '100000'].map(a => (
          <Chip key={a} label={`₹${Number(a).toLocaleString('en-IN')}`} active={amount === a} onPress={() => setAmount(a)} />
        ))}
      </View>

      <Text style={ds.sectionTitle}>Summary</Text>
      <DetailCard>
        <DetailRow label="Tenure" value={plan.tenure} />
        <DetailRow label="Interest rate" value={`${plan.rate} p.a.`} />
        <DetailRow label="Interest earned" value={`₹${(maturity - amt).toLocaleString('en-IN')}`} />
        <DetailRow label="Maturity value" value={`₹${maturity.toLocaleString('en-IN')}`} valueColor={colors.success} last />
      </DetailCard>

      <PrimaryButton
        title="BOOK FD"
        onPress={() => {
          if (amt < 5000) {
            Alert.alert('Minimum amount', 'Minimum FD investment is ₹5,000.');
            return;
          }
          setBooked(true);
        }}
      />
      <Text style={pStyles.disclaimer}>
        Fixed deposits are offered by partner banks/NBFCs. Interest is taxable as per your slab.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                                    OFS                                     */
/* -------------------------------------------------------------------------- */

const OfsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="OFS">
    <Text style={ds.intro}>
      Offer for Sale (OFS) lets you buy shares from promoters or large shareholders at a discount
      to the market price.
    </Text>
    <EmptyState
      icon="⚙️"
      title="No OFS available right now"
      subtitle="There are no active Offer for Sale issues available for bidding. You will be notified when a new OFS opens.">
      <OutlineButton title="VIEW IPOS" onPress={() => navigation.navigate('IpoList')} />
    </EmptyState>
    <Text style={ds.sectionTitle}>How OFS works</Text>
    <DetailCard style={{ paddingVertical: 14 }}>
      {[
        'OFS is announced by companies when promoters sell part of their stake',
        'Retail investors can bid during the OFS window on the exchange',
        'Allocation is done on a price-priority basis; shares are credited to your demat account',
      ].map(b => (
        <View key={b} style={ds.bulletRow}>
          <Text style={ds.bulletDot}>•</Text>
          <Text style={ds.bulletText}>{b}</Text>
        </View>
      ))}
    </DetailCard>
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                                 STOCK SIP                                  */
/* -------------------------------------------------------------------------- */

const STOCK_SIP_PLAN = [
  { symbol: 'RELIANCE', price: '₹2,945.50', change: '+₹32.10 (+1.10%)', up: true, freq: 'Monthly • 5th', qty: '2 shares' },
  { symbol: 'HDFCBANK', price: '₹1,684.20', change: '+₹12.10 (+0.72%)', up: true, freq: 'Monthly • 10th', qty: '3 shares' },
  { symbol: 'INFY', price: '₹1,251.90', change: '+₹29.80 (+2.44%)', up: true, freq: 'Weekly • Mon', qty: '4 shares' },
];

const StockSipScreen = ({ navigation }: any) => {
  const [freq, setFreq] = useState('Monthly');
  const [amount, setAmount] = useState('5000');
  const [created, setCreated] = useState(false);

  if (created) {
    return (
      <SAFE navigation={navigation} title="Stock SIP Created">
        <SuccessView
          icon="🌱"
          title="Stock SIP created"
          subtitle={`${freq} investment of ₹${Number(amount || '0').toLocaleString('en-IN')} has been set up. Shares will be bought automatically on the chosen date.`}
          primaryTitle="VIEW PORTFOLIO"
          onPrimary={() => navigation.navigate('Main', { screen: 'Portfolio' })}
          onDone={() => setCreated(false)}
        />
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title="Stock SIP">
      <Text style={ds.intro}>
        Build a portfolio systematically by investing a fixed amount in stocks every week or month.
      </Text>

      <Text style={ds.sectionTitle}>Investment frequency</Text>
      <View style={pStyles.chipRow}>
        {['Weekly', 'Monthly'].map(f => (
          <Chip key={f} label={f} active={freq === f} onPress={() => setFreq(f)} />
        ))}
      </View>

      <Text style={ds.sectionTitle}>Investment amount</Text>
      <View style={pStyles.amountBox}>
        <Text style={pStyles.rupee}>₹</Text>
        <TextInput
          style={pStyles.amountInput}
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={colors.secondaryText}
        />
      </View>
      <View style={pStyles.chipRow}>
        {['1000', '2500', '5000', '10000'].map(a => (
          <Chip key={a} label={`₹${Number(a).toLocaleString('en-IN')}`} active={amount === a} onPress={() => setAmount(a)} />
        ))}
      </View>

      <Text style={ds.sectionTitle}>Popular stock SIPs</Text>
      <DetailCard>
        {STOCK_SIP_PLAN.map((s, i) => (
          <TouchableOpacity
            key={s.symbol}
            style={[pStyles.stockSipRow, i === STOCK_SIP_PLAN.length - 1 && { borderBottomWidth: 0 }]}
            onPress={() => navigation.navigate('StockDetail', { symbol: s.symbol, exchange: 'NSE', price: s.price, change: s.change, up: s.up })}>
            <View style={{ flex: 1 }}>
              <Text style={pStyles.stockSipSymbol}>{s.symbol}</Text>
              <Text style={pStyles.stockSipMeta}>{s.freq} • {s.qty}</Text>
            </View>
            <Text style={[pStyles.stockSipPrice, { color: colors.success }]}>{s.price}</Text>
          </TouchableOpacity>
        ))}
      </DetailCard>

      <PrimaryButton
        title="CREATE STOCK SIP"
        onPress={() => {
          if ((Number(amount.replace(/[^0-9]/g, '')) || 0) < 500) {
            Alert.alert('Minimum amount', 'Minimum Stock SIP amount is ₹500.');
            return;
          }
          setCreated(true);
        }}
      />
      <Text style={ds.disclaimer}>
        Stock SIP purchases are subject to available funds and market price on the execution date.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                              PRO INSIGHT / RESEARCH                        */
/* -------------------------------------------------------------------------- */

const PRO_CALLS = [
  ...HOME_RESEARCH.map(r => ({
    symbol: r.name,
    contract: r.sub,
    price: r.price,
    change: r.change,
    up: r.up,
    target: r.target,
    analyst: 'Manish Mehta',
    type: 'Options Call',
    rationale: 'Price action shows strong momentum above the 20-DMA with rising open interest and positive sector cues.',
  })),
  {
    symbol: 'TATAMOTORS',
    contract: 'Cash • 1M Target',
    price: '₹742.30',
    change: '+₹18.40 (+2.54%)',
    up: true,
    target: '12.4%',
    analyst: 'Ruchit Jain',
    type: 'Research Call',
    rationale: 'JLR order book remains healthy and EV portfolio ramp-up supports margin expansion over the next two quarters.',
  },
];

const ProInsightScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Research Calls');
  const calls = tab === 'Research Calls' ? PRO_CALLS.filter(c => c.type === 'Research Call') : PRO_CALLS.filter(c => c.type === 'Options Call');
  const visible = calls.length ? calls : PRO_CALLS;

  return (
    <SAFE navigation={navigation} title="Pro Insight" right={<Pill label="SEBI RA" tone="gold" />}>
      <Text style={ds.intro}>
        Curated research and options calls from SEBI-registered research analysts. 74% accuracy in
        the last quarter.
      </Text>

      <View style={pStyles.chipRow}>
        {['Options Calls', 'Research Calls'].map(t => (
          <Chip key={t} label={t} active={tab === t} onPress={() => setTab(t)} />
        ))}
      </View>

      {visible.map((c, i) => (
        <TouchableOpacity
          key={`${c.symbol}-${i}`}
          style={pStyles.callCard}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('ResearchDetail', { call: c })}>
          <View style={pStyles.callTop}>
            <View style={{ flex: 1 }}>
              <Text style={pStyles.callSymbol}>{c.symbol}</Text>
              <Text style={pStyles.callContract}>{c.contract}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[pStyles.callPrice, { color: c.up ? colors.success : colors.error }]}>{c.price}</Text>
              <Text style={pStyles.callChange}>{c.change}</Text>
            </View>
          </View>
          <View style={pStyles.callBottom}>
            <View>
              <Text style={pStyles.callTargetLabel}>Target left</Text>
              <Text style={pStyles.callTarget}>{c.target}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={pStyles.callTargetLabel}>Analyst</Text>
              <Text style={pStyles.callAnalyst}>{c.analyst}</Text>
            </View>
          </View>
          <View style={pStyles.callDivider} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={pStyles.callType}>{c.type}</Text>
            <Text style={pStyles.callView}>View call ›</Text>
          </View>
        </TouchableOpacity>
      ))}

      <Text style={ds.disclaimer}>
        Research calls are for educational purposes. Past accuracy does not guarantee future
        performance. Please read the SEBI research analyst disclosures.
      </Text>
    </SAFE>
  );
};

const ResearchDetailScreen = ({ navigation, route }: any) => {
  const c = route?.params?.call || PRO_CALLS[0];
  return (
    <SAFE navigation={navigation} title="Research Call">
      <View style={pStyles.callHero}>
        <Text style={pStyles.callHeroSymbol}>{c.symbol}</Text>
        <Text style={pStyles.callContract}>{c.contract}</Text>
        <Text style={[pStyles.etfPrice, { color: c.up ? colors.success : colors.error }]}>
          {c.price} {c.up ? '▲' : '▼'}
        </Text>
        <Text style={pStyles.etfChange}>{c.change}</Text>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          <Pill label={c.type} tone="blue" />
          <View style={{ marginLeft: 8 }}>
            <Pill label={`TARGET ${c.target}`} tone="green" />
          </View>
        </View>
      </View>

      <DetailCard>
        <DetailRow label="Analyst" value={c.analyst} />
        <DetailRow label="Call type" value={c.type} />
        <DetailRow label="Upside potential" value={c.target} valueColor={colors.success} />
        <DetailRow label="Recommended horizon" value="15-30 days" last />
      </DetailCard>

      <Text style={ds.sectionTitle}>Rationale</Text>
      <Text style={pStyles.aboutText}>{c.rationale}</Text>

      <Text style={ds.sectionTitle}>Key risks</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        {[
          'Volatility in broader markets may impact short-term price movement',
          'Positional calls may be reviewed if the stop loss is breached',
          'Sector-specific news flow can change the outlook',
        ].map(b => (
          <View key={b} style={ds.bulletRow}>
            <Text style={ds.bulletDot}>•</Text>
            <Text style={ds.bulletText}>{b}</Text>
          </View>
        ))}
      </DetailCard>

      <View style={{ flexDirection: 'row' }}>
        <PrimaryButton
          title="BUY"
          style={{ flex: 1, marginRight: 8, backgroundColor: '#1fa78a' }}
          onPress={() => navigation.navigate('OrderEntry', { side: 'BUY', symbol: c.symbol })}
        />
        <OutlineButton
          title="CHARTS"
          style={{ flex: 1, marginLeft: 8 }}
          onPress={() => navigation.navigate('Chart', { symbol: c.symbol })}
        />
      </View>
      <Text style={ds.disclaimer}>
        This recommendation is issued by a SEBI-registered Research Analyst. Investments in
        securities are subject to market risks.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                          STOCK COLLECTIONS / BASKETS                       */
/* -------------------------------------------------------------------------- */

const COLLECTIONS = [
  { name: 'Top Gainers Basket', desc: 'Momentum stocks with strong volume', count: 5, icon: '🚀', stocks: ['POLYCAB', 'TITAN', 'INFY', 'HCLTECH', 'LT'], cagr: '24.1%' },
  { name: 'Dividend Champions', desc: 'High dividend yield large caps', count: 4, icon: '💰', stocks: ['ITC', 'ONGC', 'COALINDIA', 'POWERGRID'], cagr: '16.8%' },
  { name: 'Defence Leaders', desc: 'Order-book strong defence companies', count: 4, icon: '🛡️', stocks: ['BEL', 'HAL', 'DATAPATTNS', 'BEML'], cagr: '31.4%' },
  { name: 'EV & Mobility', desc: 'Companies driving the EV transition', count: 4, icon: '🔋', stocks: ['TATAMOTORS', 'M&M', 'TVSMOTOR', 'BAJAJ-AUTO'], cagr: '19.7%' },
];

const StockCollectionsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Stock Collections">
    <Text style={ds.intro}>
      Ready-made baskets of stocks curated by Angel One research. Invest in a basket with a single
      order.
    </Text>
    <DetailCard style={{ paddingVertical: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ fontSize: 26, marginRight: 12 }}>🧺</Text>
        <View style={{ flex: 1 }}>
          <Text style={pStyles.collectionName}>Investment Baskets</Text>
          <Text style={pStyles.collectionDesc}>
            Themed baskets rebalanced by Angel One research — see active packs and the 6 discontinued
            packs.
          </Text>
        </View>
      </View>
      <OutlineButton
        title="OPEN INVESTMENT BASKETS"
        style={{ marginTop: 12, marginBottom: 0 }}
        onPress={() => navigation.navigate('InvestmentBaskets')}
      />
    </DetailCard>
    {COLLECTIONS.map(c => (
      <DetailCard key={c.name} style={{ paddingVertical: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontSize: 28, marginRight: 12 }}>{c.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={pStyles.collectionName}>{c.name}</Text>
            <Text style={pStyles.collectionDesc}>{c.desc}</Text>
          </View>
          <Pill label={`${c.cagr} CAGR`} tone="green" />
        </View>
        <Text style={pStyles.collectionStocks}>{c.stocks.join(' • ')}</Text>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          <OutlineButton
            title={`VIEW ${c.count} STOCKS`}
            style={{ flex: 1, marginRight: 8, marginBottom: 0, marginTop: 0 }}
            onPress={() => navigation.navigate('BasketOrders', { name: c.name, stocks: c.stocks })}
          />
          <PrimaryButton
            title="INVEST"
            style={{ flex: 1, marginLeft: 8, marginTop: 0, marginBottom: 0 }}
            onPress={() => navigation.navigate('BasketOrders', { name: c.name, stocks: c.stocks })}
          />
        </View>
      </DetailCard>
    ))}
  </SAFE>
);

const pStyles = StyleSheet.create({
  successWrap: { alignItems: 'center', paddingTop: 40, paddingHorizontal: 8 },
  successIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#14342c',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  successTitle: { color: colors.text, fontSize: 21, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  successSubtitle: { color: colors.secondaryText, fontSize: 13, textAlign: 'center', lineHeight: 21, marginBottom: 26 },

  tabsRow: { flexDirection: 'row', paddingHorizontal: 8 },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  tabText: { color: colors.secondaryText, fontSize: 13 },
  tabTextActive: { color: colors.accent, fontWeight: 'bold' },
  tabIndicator: { height: 2, backgroundColor: colors.accent, width: '70%', marginTop: 8, borderRadius: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 },

  ipoCard: {
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 14,
    marginBottom: 12,
  },
  ipoTopRow: { flexDirection: 'row', alignItems: 'center' },
  ipoLogo: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  ipoLogoText: { fontSize: 14, fontWeight: 'bold' },
  ipoName: { color: colors.text, fontSize: 15, fontWeight: '700' },
  ipoChevron: { color: colors.secondaryText, fontSize: 22, marginLeft: 6 },
  ipoStatsRow: {
    flexDirection: 'row',
    marginTop: 14,
    backgroundColor: '#141821',
    borderRadius: 10,
    paddingVertical: 10,
  },
  ipoStat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  ipoStatLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 4 },
  ipoStatValue: { color: colors.text, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  ipoFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  ipoDates: { color: colors.secondaryText, fontSize: 12 },
  ipoSub: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  disclaimer: { color: colors.secondaryText, fontSize: 11, lineHeight: 17, marginTop: 6, marginBottom: 24 },

  ipoDetailHero: { alignItems: 'center', paddingVertical: 14 },
  ipoDetailName: { color: colors.text, fontSize: 19, fontWeight: 'bold', textAlign: 'center', marginTop: 12 },
  subHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  subLabel: { color: colors.secondaryText, fontSize: 12 },
  subValue: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: '#252b37', overflow: 'hidden', marginBottom: 14 },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
  subGrid: { flexDirection: 'row' },
  subCell: { flex: 1, alignItems: 'center' },
  subCellLabel: { color: colors.secondaryText, fontSize: 11, marginBottom: 4 },
  subCellValue: { color: colors.text, fontSize: 14, fontWeight: '700' },
  aboutText: { color: colors.secondaryText, fontSize: 13, lineHeight: 21, marginBottom: 6 },
  timelineRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#3a4152',
    marginRight: 12,
    marginTop: 3,
  },
  timelineDotDone: { borderColor: colors.accent, backgroundColor: colors.accent },
  timelineLabel: { color: colors.text, fontSize: 13, fontWeight: '600' },
  timelineValue: { color: colors.secondaryText, fontSize: 12, marginTop: 2 },

  applyName: { color: colors.text, fontSize: 18, fontWeight: 'bold' },
  applySub: { color: colors.secondaryText, fontSize: 12, marginTop: 4, marginBottom: 14 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  stepperBtn: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#1b1f28',
    borderWidth: 1,
    borderColor: '#2c3342',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: { color: colors.text, fontSize: 24, fontWeight: '600' },
  stepperValueBox: {
    flex: 1,
    height: 52,
    marginHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#1b1f28',
    borderWidth: 1,
    borderColor: '#2c3342',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: { color: colors.text, fontSize: 18, fontWeight: 'bold' },
  stepperSub: { color: colors.secondaryText, fontSize: 10, marginTop: 1 },
  applyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  applyRowLabel: { color: colors.text, fontSize: 14 },
  togglePill: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 7,
  },
  togglePillOn: { borderColor: '#1f5a4e', backgroundColor: '#122a26' },
  togglePillText: { color: colors.secondaryText, fontSize: 12, fontWeight: 'bold' },
  input: {
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    marginBottom: 10,
  },

  fundHero: { alignItems: 'center', paddingVertical: 12 },
  fundLogo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1d2540',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  fundLogoText: { color: colors.accent, fontSize: 22, fontWeight: 'bold' },
  fundName: { color: colors.text, fontSize: 19, fontWeight: 'bold', textAlign: 'center' },
  fundSub: { color: colors.secondaryText, fontSize: 12, marginTop: 5 },
  fundMetrics: { flexDirection: 'row', marginBottom: 6 },
  fundMetricCard: {
    flex: 1,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 13,
    marginRight: 8,
  },
  fundMetricLabel: { color: colors.secondaryText, fontSize: 11, marginBottom: 5 },
  fundMetricValue: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
  fundMetricSub: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  riskBar: { flexDirection: 'row', marginBottom: 10 },
  riskSegment: { flex: 1, height: 8, borderRadius: 3, marginRight: 4 },
  riskLabel: { color: colors.secondaryText, fontSize: 11, lineHeight: 17 },

  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2c3342',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  rupee: { color: colors.secondaryText, fontSize: 22, marginRight: 6 },
  amountInput: { flex: 1, color: colors.text, fontSize: 24, fontWeight: 'bold', paddingVertical: 12 },

  etfHero: { alignItems: 'center', paddingVertical: 12 },
  etfLogo: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: '#2f4df5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  etfLogoText: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  etfSymbol: { color: colors.text, fontSize: 21, fontWeight: 'bold' },
  etfSub: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
  etfPrice: { fontSize: 22, fontWeight: 'bold', marginTop: 12 },
  etfChange: { color: colors.secondaryText, fontSize: 13, marginTop: 4 },

  fdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 14,
    marginBottom: 10,
  },
  fdRowActive: { borderColor: colors.accent, backgroundColor: '#1a2133' },
  fdTenure: { color: colors.text, fontSize: 15, fontWeight: '700' },
  fdMin: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  fdRate: { color: colors.success, fontSize: 15, fontWeight: 'bold', marginRight: 12 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#3a4152',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.accent },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },

  stockSipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },
  stockSipSymbol: { color: colors.text, fontSize: 14, fontWeight: '700' },
  stockSipMeta: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  stockSipPrice: { fontSize: 14, fontWeight: '700' },

  callCard: {
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 14,
    marginBottom: 12,
  },
  callTop: { flexDirection: 'row', alignItems: 'flex-start' },
  callSymbol: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  callContract: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },
  callPrice: { fontSize: 15, fontWeight: 'bold' },
  callChange: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  callBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  callTargetLabel: { color: colors.secondaryText, fontSize: 11, marginBottom: 3 },
  callTarget: { color: colors.success, fontSize: 16, fontWeight: 'bold' },
  callAnalyst: { color: colors.text, fontSize: 13, fontWeight: '600' },
  callDivider: { height: 1, backgroundColor: '#252b37', marginVertical: 12 },
  callType: { color: colors.secondaryText, fontSize: 12 },
  callView: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  callHero: { alignItems: 'center', paddingVertical: 10, marginBottom: 8 },
  callHeroSymbol: { color: colors.text, fontSize: 23, fontWeight: 'bold' },

  collectionName: { color: colors.text, fontSize: 15, fontWeight: '700' },
  collectionDesc: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },
  collectionStocks: { color: colors.secondaryText, fontSize: 11, marginTop: 12, lineHeight: 17 },
});

export {
  IpoListScreen,
  IpoDetailScreen,
  IpoApplyScreen,
  MutualFundDetailScreen,
  SipSetupScreen,
  EtfDetailScreen,
  FdBookingScreen,
  OfsScreen,
  StockSipScreen,
  ProInsightScreen,
  ResearchDetailScreen,
  StockCollectionsScreen,
};
