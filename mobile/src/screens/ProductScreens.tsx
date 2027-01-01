import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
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
import {
  fetchIpos,
  fetchMutualFundDetail,
  fetchMutualFunds,
  fetchResearch,
} from '../api/content';
import {
  formatNumber,
  formatSigned,
  formatSignedPct,
} from '../api/market';
import { useContent } from '../store/useContent';
import { useStockLists } from '../store/useStockLists';
import { useMarketData } from '../store/MarketDataContext';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { openInstrumentDetail } from '../utils/instrumentNav';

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
      <AppIcon name={icon} style={{ fontSize: 36 }} />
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

const IpoListScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Open');
  const [status, setStatus] = useState('Allotted');
  const tabs = ['Open', 'Upcoming', 'Closed', 'Allotted'];
  const { data, loading, error } = useContent(fetchIpos, []);
  const allIpos = data?.ipos || [];
  const visible = allIpos.filter(i => i.status === tab);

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
        {loading && <Text style={pStyles.aboutText}>Loading live IPO data…</Text>}
        {error && !loading && (
          <EmptyState icon="📣" title="IPO data unavailable" subtitle="Live IPO listings could not be loaded from the server right now." />
        )}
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
                <AppIcon name="›" style={pStyles.ipoChevron} />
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
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <AppIcon name="calendar" size={12} color={colors.secondaryText} style={{ marginRight: 4 }} />
                  <Text style={pStyles.ipoDates}>{ipo.dates}</Text>
                </View>
                {tab === 'Open' && (
                  <Text style={pStyles.ipoSub}>Subscribed {ipo.subscription}</Text>
                )}
              </View>
            </TouchableOpacity>
          ))}

        {tab !== 'Allotted' && !loading && !error && visible.length === 0 && (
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

const fmtIpoDate = (value: any) => {
  if (!value) return '—';
  const ms = typeof value === 'number' ? value : Date.parse(String(value));
  if (!Number.isFinite(ms)) return String(value);
  const d = new Date(ms + 330 * 60000);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d.getUTCDate()).padStart(2, '0')} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

const IpoDetailScreen = ({ navigation, route }: any) => {
  const ipo = route?.params?.ipo;
  if (!ipo) {
    return (
      <SAFE navigation={navigation} title="IPO Details">
        <EmptyState icon="📣" title="IPO details unavailable" subtitle="Go back and select an IPO to view its live details." />
      </SAFE>
    );
  }
  const canApply = ipo.status === 'Open';
  const subNum = parseFloat(String(ipo.subscription || '').replace(/[^0-9.]/g, '')) || 0;
  const subPct = Math.min(100, Math.max(0, Math.round(subNum * 10)));

  return (
    <SAFE navigation={navigation} title="IPO Details">
      <View style={pStyles.ipoDetailHero}>
        <View style={[pStyles.ipoLogo, { backgroundColor: ipo.bg, width: 56, height: 56, borderRadius: 14 }]}>
          <Text style={[pStyles.ipoLogoText, { color: ipo.fg, fontSize: 15 }]}>{ipo.logo}</Text>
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
          <View style={[pStyles.progressFill, { width: `${Math.max(subPct, 4)}%` }]} />
        </View>
        <Text style={ds.note}>
          Source: {ipo.source === 'groww' ? 'Groww live IPO feed' : ipo.source || 'public feed'}
          {ipo.isin ? ` • ISIN ${ipo.isin}` : ''}
        </Text>
      </DetailCard>

      <Text style={ds.sectionTitle}>About the company</Text>
      <Text style={pStyles.aboutText}>
        {ipo.about || 'Company description is not provided by the live IPO feed.'}
      </Text>

      <Text style={ds.sectionTitle}>Financials</Text>
      <DetailCard>
        <DetailRow label="Revenue from operations" value={ipo.revenue || '—'} />
        <DetailRow label="Profit after tax" value={ipo.pat || '—'} last />
      </DetailCard>

      <Text style={ds.sectionTitle}>IPO timeline</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        {[
          { label: 'Bid/Offer opens', value: fmtIpoDate(ipo.openingDate), done: ipo.status !== 'Upcoming' },
          { label: 'Bid/Offer closes', value: fmtIpoDate(ipo.closingDate), done: ipo.status === 'Closed' },
          { label: 'Basis of allotment', value: fmtIpoDate(ipo.allotmentDate), done: ipo.status === 'Closed' },
          { label: 'Listing on exchanges', value: fmtIpoDate(ipo.listingTimestamp), done: !!ipo.listingPrice },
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
  const ipo = route?.params?.ipo;
  const [lots, setLots] = useState(1);
  const [cutOff, setCutOff] = useState(true);
  const [upi, setUpi] = useState('');
  const [submitted, setSubmitted] = useState(false);
  if (!ipo) {
    return (
      <SAFE navigation={navigation} title="Apply for IPO">
        <EmptyState icon="📣" title="IPO unavailable" subtitle="Go back and select an open IPO to apply." />
      </SAFE>
    );
  }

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
          <AppIcon name="−" style={pStyles.stepperBtnText} />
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
  const params = route?.params || {};
  const [mode, setMode] = useState('SIP');
  const { data: fund, loading, error } = useContent(
    () =>
      params.code
        ? fetchMutualFundDetail(params.code)
        : fetchMutualFunds(params.name || '', 1).then(list => (list && list.length ? list[0] : null)),
    [params.code, params.name],
  );

  if (loading || error || !fund) {
    return (
      <SAFE navigation={navigation} title="Mutual Fund">
        <EmptyState
          icon="🪴"
          title={loading ? 'Loading fund…' : 'Fund details unavailable'}
          subtitle="Live NAV and scheme details could not be loaded from AMFI right now."
        />
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title="Mutual Fund">
      <View style={pStyles.fundHero}>
        <View style={pStyles.fundLogo}>
          <Text style={pStyles.fundLogoText}>{fund.name.charAt(0)}</Text>
        </View>
        <Text style={pStyles.fundName}>{fund.name}</Text>
        <Text style={pStyles.fundSub}>{fund.fundHouse || fund.category}</Text>
        <View style={{ flexDirection: 'row', marginTop: 10, flexWrap: 'wrap' }}>
          <Pill label={fund.plan || 'Growth'} tone="blue" />
          {!!fund.planCategory && (
            <View style={{ marginLeft: 8 }}>
              <Pill label={fund.planCategory} tone="grey" />
            </View>
          )}
        </View>
      </View>

      <View style={pStyles.fundMetrics}>
        <View style={pStyles.fundMetricCard}>
          <Text style={pStyles.fundMetricLabel}>NAV</Text>
          <Text style={pStyles.fundMetricValue}>{fund.navText}</Text>
          <Text style={pStyles.fundMetricSub}>{fund.navDate}</Text>
        </View>
        <View style={pStyles.fundMetricCard}>
          <Text style={pStyles.fundMetricLabel}>Scheme code</Text>
          <Text style={pStyles.fundMetricValue}>{fund.code}</Text>
          <Text style={pStyles.fundMetricSub}>AMFI</Text>
        </View>
      </View>

      <Text style={ds.sectionTitle}>Trailing returns</Text>
      <View style={pStyles.fundMetrics}>
        {[
          { label: '1Y', value: fund.returnsText?.y1 ?? '—' },
          { label: '3Y', value: fund.returnsText?.y3 ?? '—' },
          { label: '5Y', value: fund.returnsText?.y5 ?? '—' },
        ].map(r => (
          <View key={r.label} style={pStyles.fundMetricCard}>
            <Text style={pStyles.fundMetricLabel}>{r.label} return</Text>
            <Text style={[pStyles.fundMetricValue, { color: colors.success }]}>{r.value}</Text>
            <Text style={pStyles.fundMetricSub}>annualised</Text>
          </View>
        ))}
      </View>

      <Text style={ds.sectionTitle}>Fund details</Text>
      <DetailCard>
        <DetailRow label="Fund house" value={fund.fundHouse || '—'} />
        <DetailRow label="Category" value={fund.category || '—'} />
        <DetailRow label="Scheme type" value={fund.schemeType || '—'} />
        <DetailRow label="ISIN (Growth)" value={fund.isin || '—'} />
        <DetailRow label="NAV date" value={fund.navDate || '—'} last />
      </DetailCard>

      <Text style={ds.sectionTitle}>Investment mode</Text>
      <View style={pStyles.chipRow}>
        {['SIP', 'Lumpsum'].map(m => (
          <Chip key={m} label={m} active={mode === m} onPress={() => setMode(m)} />
        ))}
      </View>

      <PrimaryButton
        title={mode === 'SIP' ? 'START SIP' : 'INVEST LUMPSUM'}
        onPress={() =>
          navigation.navigate('SipSetup', {
            code: fund.code,
            name: fund.name,
            mode,
            minSip: fund.minSip,
            returns: fund.returnsText?.y3 || fund.returns,
          })
        }
      />
      <Text style={pStyles.disclaimer}>
        NAV and trailing returns are sourced from AMFI via api.mfapi.in. Past performance does not
        guarantee future returns. Mutual fund investments are subject to market risks.
      </Text>
    </SAFE>
  );
};

const SipSetupScreen = ({ navigation, route }: any) => {
  const name = route?.params?.name || 'Mutual Fund';
  const code = route?.params?.code;
  const mode = route?.params?.mode || 'SIP';
  const minSip = route?.params?.minSip || '₹100';
  const returns = route?.params?.returns || '';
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
      <Text style={pStyles.applySub}>
        Min. {mode === 'SIP' ? `SIP ${minSip}` : 'Lumpsum ₹5,000'} • Expected return{' '}
        {returns ? `${returns} p.a.` : 'assumed 12% p.a.'}
      </Text>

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

const EtfDetailScreen = ({ navigation, route }: any) => {
  const p = route?.params || {};
  const symbol = p.symbol || '';
  const price = p.price || '—';
  const change = p.change || '—';
  const up = p.up;
  const note = p.note || '';
  if (!symbol) {
    return (
      <SAFE navigation={navigation} title="ETF Details">
        <EmptyState icon="📦" title="ETF unavailable" subtitle="Search for an ETF to view its live quote." />
      </SAFE>
    );
  }
  return (
    <SAFE navigation={navigation} title="ETF Details">
      <View style={pStyles.etfHero}>
        <View style={pStyles.etfLogo}>
          <Text style={pStyles.etfLogoText}>{symbol.slice(0, 2)}</Text>
        </View>
        <Text style={pStyles.etfSymbol}>{symbol}</Text>
        <Text style={pStyles.etfSub}>ETF • NSE</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[pStyles.etfPrice, { color: up === false ? colors.error : colors.success }]}>{price}</Text>
          <AppIcon name={up === false ? 'arrowDown' : 'arrowUp'} size={11} color={up === false ? colors.error : colors.success} style={{ marginLeft: 3 }} />
        </View>
        <Text style={pStyles.etfChange}>{change}</Text>
      </View>

      {!!note && (
        <>
          <Text style={ds.sectionTitle}>Snapshot</Text>
          <DetailCard>
            <DetailRow label="Note" value={note} last />
          </DetailCard>
        </>
      )}

      <Text style={ds.sectionTitle}>About this ETF</Text>
      <Text style={pStyles.aboutText}>
        {symbol} is an exchange traded fund listed on NSE. It trades like a stock and can be bought
        in a single share. Quote shown here comes from the live NSE/Yahoo market feed.
      </Text>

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

const FdBookingScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Book Fixed Deposit">
    <EmptyState
      icon="🔒"
      title="FD rates unavailable"
      subtitle="Live fixed deposit rates from partner banks are not exposed by the public data sources this app uses, so booking is disabled until those rates are available."
    />
  </SAFE>
);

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

const StockSipScreen = ({ navigation }: any) => {
  const { HOME_TOP_MOVERS } = useStockLists();
  const { getQuote } = useMarketData();
  const [freq, setFreq] = useState('Monthly');
  const [amount, setAmount] = useState('5000');
  const [created, setCreated] = useState(false);
  const sipPlans = HOME_TOP_MOVERS.slice(0, 3).map((s: any, i: number) => {
    const q = getQuote(s.symbol);
    const up = q ? q.change >= 0 : !!s.up;
    return {
      symbol: s.symbol,
      price: q ? `₹${formatNumber(q.ltp)}` : s.price,
      change: q ? `${formatSigned(q.change)} (${formatSignedPct(q.change_pct)})` : s.change,
      up,
      freq: i === 0 ? 'Monthly • 5th' : i === 1 ? 'Monthly • 10th' : 'Weekly • Mon',
      qty: '1 share',
      name: s.name,
      segment: s.segment,
    };
  });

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
        {sipPlans.map((s, i) => (
          <TouchableOpacity
            key={s.symbol}
            style={[pStyles.stockSipRow, i === sipPlans.length - 1 && { borderBottomWidth: 0 }]}
            onPress={() => openInstrumentDetail(navigation, { symbol: s.symbol, exchange: 'NSE', price: s.price, change: s.change, up: s.up, segment: s.segment, name: s.name })}>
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

const ProInsightScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Research Calls');
  const { data, loading, error } = useContent(fetchResearch, []);
  const items = tab === 'Research Calls' ? data?.stocks || [] : data?.options || [];

  return (
    <SAFE navigation={navigation} title="Pro Insight" right={<Pill label="LIVE DATA" tone="green" />}>
      <Text style={ds.intro}>
        Live market cards derived from real NSE/BSE option-chain open interest and cash market
        moves. These are market observations for education, not analyst recommendations.
      </Text>

      <View style={pStyles.chipRow}>
        {['Options Calls', 'Research Calls'].map(t => (
          <Chip key={t} label={t} active={tab === t} onPress={() => setTab(t)} />
        ))}
      </View>

      {loading && <Text style={pStyles.aboutText}>Loading live research cards…</Text>}
      {error && !loading && (
        <EmptyState icon="📊" title="Research data unavailable" subtitle="Live option-chain and market data could not be loaded right now." />
      )}

      {items.map(c => (
        <TouchableOpacity
          key={c.id}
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
              <Text style={pStyles.callTargetLabel}>{c.metaLabel}</Text>
              <Text style={pStyles.callTarget}>{c.metaValue}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={pStyles.callTargetLabel}>Source</Text>
              <Text style={pStyles.callAnalyst}>{c.analyst}</Text>
            </View>
          </View>
          <View style={pStyles.callDivider} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={pStyles.callType}>{c.type}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={pStyles.callView}>View call</Text><AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(pStyles.callView)?.color || colors.accent} /></View>
          </View>
        </TouchableOpacity>
      ))}

      <Text style={ds.disclaimer}>
        Cards reflect live market data at the time of loading and are for educational purposes only.
        Past performance does not guarantee future returns.
      </Text>
    </SAFE>
  );
};

const ResearchDetailScreen = ({ navigation, route }: any) => {
  const c = route?.params?.call;
  if (!c) {
    return (
      <SAFE navigation={navigation} title="Research Call">
        <EmptyState icon="📊" title="Research card unavailable" subtitle="Open Pro Insight to view live market cards." />
      </SAFE>
    );
  }
  return (
    <SAFE navigation={navigation} title="Research Card">
      <View style={pStyles.callHero}>
        <Text style={pStyles.callHeroSymbol}>{c.symbol}</Text>
        <Text style={pStyles.callContract}>{c.contract}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[pStyles.etfPrice, { color: c.up ? colors.success : colors.error }]}>{c.price}</Text><AppIcon name={c.up ? 'arrowUp' : 'arrowDown'} size={11} color={c.up ? colors.success : colors.error} style={{ marginLeft: 3 }} /></View>
        <Text style={pStyles.etfChange}>{c.change}</Text>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          <Pill label={c.type} tone="blue" />
          <View style={{ marginLeft: 8 }}>
            <Pill label={`${c.metaLabel} ${c.metaValue}`} tone="green" />
          </View>
        </View>
      </View>

      <DetailCard>
        <DetailRow label="Underlying" value={c.underlying || c.symbol} />
        <DetailRow label="Contract" value={c.contract || '—'} />
        <DetailRow label={c.metaLabel || 'Metric'} value={c.metaValue || '—'} valueColor={colors.success} />
        {c.expiry ? <DetailRow label="Expiry" value={c.expiry} /> : null}
        {c.strike ? <DetailRow label="Strike" value={formatNumber(c.strike, 0)} /> : null}
        <DetailRow label="Source" value={c.analyst} last />
      </DetailCard>

      <Text style={ds.sectionTitle}>Market snapshot</Text>
      <Text style={pStyles.aboutText}>{c.rationale}</Text>

      <Text style={ds.sectionTitle}>Key risks</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        {[
          'Volatility in broader markets may impact short-term price movement',
          'Option values can decay quickly with time and implied volatility changes',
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
        This card reflects live market data and is not a SEBI research analyst recommendation.
        Investments in securities are subject to market risks.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                          STOCK COLLECTIONS / BASKETS                       */
/* -------------------------------------------------------------------------- */

const StockCollectionsScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Stock Collections">
    <Text style={ds.intro}>
      Themed baskets are not offered by the public market data feeds used by this app, so no
      curated stock collections are shown here.
    </Text>
    <EmptyState
      icon="🧺"
      title="No live stock collections"
      subtitle="Curated baskets are an Angel One advisory product and are not available from live public data."
    >
      <OutlineButton
        title="OPEN INVESTMENT BASKETS"
        onPress={() => navigation.navigate('InvestmentBaskets')}
      />
    </EmptyState>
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
  successTitle: { color: colors.text, fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  successSubtitle: { color: colors.secondaryText, fontSize: 11, textAlign: 'center', lineHeight: 18, marginBottom: 26 },

  tabsRow: { flexDirection: 'row', paddingHorizontal: 8 },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  tabText: { color: colors.secondaryText, fontSize: 11 },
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
    flexDirection: 'row',
    alignItems: 'center',
  },
  ipoTopRow: { flexDirection: 'row', alignItems: 'center' },
  ipoLogo: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  ipoLogoText: { fontSize: 12, fontWeight: 'bold', color: colors.text },
  ipoName: { color: colors.text, fontSize: 13, fontWeight: '700', marginLeft: 12 },
  ipoChevron: { color: colors.secondaryText, fontSize: 19, marginLeft: 6 },
  ipoStatsRow: {
    flexDirection: 'row',
    marginTop: 14,
    backgroundColor: '#141821',
    borderRadius: 10,
    paddingVertical: 10,
  },
  ipoStat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  ipoStatLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 4 },
  ipoStatValue: { color: colors.text, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  ipoFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  ipoDates: { color: colors.secondaryText, fontSize: 10 },
  ipoSub: { color: colors.accent, fontSize: 10, fontWeight: '600' },
  disclaimer: { color: colors.secondaryText, fontSize: 10, lineHeight: 15, marginTop: 6, marginBottom: 24 },

  ipoDetailHero: { alignItems: 'center', paddingVertical: 14 },
  ipoDetailName: { color: colors.text, fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginTop: 12 },
  subHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  subLabel: { color: colors.secondaryText, fontSize: 10 },
  subValue: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: '#252b37', overflow: 'hidden', marginBottom: 14 },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
  subGrid: { flexDirection: 'row' },
  subCell: { flex: 1, alignItems: 'center' },
  subCellLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 4 },
  subCellValue: { color: colors.text, fontSize: 12, fontWeight: '700' },
  aboutText: { color: colors.secondaryText, fontSize: 11, lineHeight: 18, marginBottom: 6 },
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
  timelineLabel: { color: colors.text, fontSize: 11, fontWeight: '600' },
  timelineValue: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },

  applyName: { color: colors.text, fontSize: 15, fontWeight: 'bold' },
  applySub: { color: colors.secondaryText, fontSize: 10, marginTop: 4, marginBottom: 14 },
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
  stepperBtnText: { color: colors.text, fontSize: 20, fontWeight: '600' },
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
  stepperValue: { color: colors.text, fontSize: 15, fontWeight: 'bold' },
  stepperSub: { color: colors.secondaryText, fontSize: 10, marginTop: 1 },
  applyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  applyRowLabel: { color: colors.text, fontSize: 12 },
  togglePill: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 7,
  },
  togglePillOn: { borderColor: '#1f5a4e', backgroundColor: '#122a26' },
  togglePillText: { color: colors.secondaryText, fontSize: 10, fontWeight: 'bold' },
  input: {
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 13,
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
  fundLogoText: { color: colors.accent, fontSize: 19, fontWeight: 'bold' },
  fundName: { color: colors.text, fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  fundSub: { color: colors.secondaryText, fontSize: 10, marginTop: 5 },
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
  fundMetricLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 5 },
  fundMetricValue: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  fundMetricSub: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  riskBar: { flexDirection: 'row', marginBottom: 10 },
  riskSegment: { flex: 1, height: 8, borderRadius: 3, marginRight: 4 },
  riskLabel: { color: colors.secondaryText, fontSize: 10, lineHeight: 15 },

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
  rupee: { color: colors.secondaryText, fontSize: 19, marginRight: 6 },
  amountInput: { flex: 1, color: colors.text, fontSize: 20, fontWeight: 'bold', paddingVertical: 12 },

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
  etfLogoText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  etfSymbol: { color: colors.text, fontSize: 18, fontWeight: 'bold' },
  etfSub: { color: colors.secondaryText, fontSize: 10, marginTop: 4 },
  etfPrice: { fontSize: 19, fontWeight: 'bold', marginTop: 12 },
  etfChange: { color: colors.secondaryText, fontSize: 11, marginTop: 4 },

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
  fdTenure: { color: colors.text, fontSize: 13, fontWeight: '700' },
  fdMin: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  fdRate: { color: colors.success, fontSize: 13, fontWeight: 'bold', marginRight: 12 },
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
  stockSipSymbol: { color: colors.text, fontSize: 12, fontWeight: '700' },
  stockSipMeta: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  stockSipPrice: { fontSize: 12, fontWeight: '700' },

  callCard: {
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 14,
    marginBottom: 12,
  },
  callTop: { flexDirection: 'row', alignItems: 'flex-start' },
  callSymbol: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  callContract: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  callPrice: { fontSize: 13, fontWeight: 'bold' },
  callChange: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  callBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  callTargetLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 3 },
  callTarget: { color: colors.success, fontSize: 14, fontWeight: 'bold' },
  callAnalyst: { color: colors.text, fontSize: 11, fontWeight: '600' },
  callDivider: { height: 1, backgroundColor: '#252b37', marginVertical: 12 },
  callType: { color: colors.secondaryText, fontSize: 10 },
  callView: { color: colors.accent, fontSize: 10, fontWeight: '700' },
  callHero: { alignItems: 'center', paddingVertical: 10, marginBottom: 8 },
  callHeroSymbol: { color: colors.text, fontSize: 20, fontWeight: 'bold' },

  collectionName: { color: colors.text, fontSize: 13, fontWeight: '700' },
  collectionDesc: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  collectionStocks: { color: colors.secondaryText, fontSize: 10, marginTop: 12, lineHeight: 15 },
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
