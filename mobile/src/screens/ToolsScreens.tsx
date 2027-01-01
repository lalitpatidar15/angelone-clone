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
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { fetchPortfolioSummary, formatRupees } from '../api/account';
import { useAccountData, useSession } from '../store/SessionContext';

const SAFE = ({ navigation, title, right, children }: any) => (
  <SafeAreaView style={ds.page}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title={title} right={right} />
    <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  </SafeAreaView>
);

const inr = (x: number) => `${x < 0 ? '-' : ''}₹${Math.round(Math.abs(x)).toLocaleString('en-IN')}`;
const pct = (x: number) => `${x.toFixed(2)}%`;

/* -------------------------------------------------------------------------- */
/*                            PORTFOLIO ANALYSER                              */
/* -------------------------------------------------------------------------- */

const AllocBar = ({ label, pct: value, color, flag, flagText }: any) => (
  <View style={tStyles.allocRow}>
    <View style={tStyles.allocTop}>
      <Text style={tStyles.allocLabel}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {!!flag && (
          <View style={{ marginRight: 8 }}>
            <Pill label={flagText} tone="red" />
          </View>
        )}
        <Text style={tStyles.allocPct}>{value.toFixed(1)}%</Text>
      </View>
    </View>
    <View style={tStyles.allocTrack}>
      <View style={[tStyles.allocFill, { width: `${Math.min(100, value)}%`, backgroundColor: color }]} />
    </View>
  </View>
);

const PortfolioAnalyserScreen = ({ navigation }: any) => {
  const { token } = useSession();
  const { data: summary, loading, error, reload } = useAccountData(fetchPortfolioSummary, []);

  if (!token) {
    return (
      <SAFE navigation={navigation} title="Portfolio Analyser">
        <EmptyState
          icon="🧭"
          title="Sign in to analyse your portfolio"
          subtitle="Portfolio analysis uses the holdings saved against your account on the server. Sign in with your Client ID to load your real holdings.">
          <View style={{ width: '100%', marginTop: 24 }}>
            <PrimaryButton title="SIGN IN" onPress={() => navigation.navigate('Login')} />
            <OutlineButton
              title="EXPLORE STOCKS"
              onPress={() => navigation.navigate('Main', { screen: 'Watchlist' })}
            />
          </View>
        </EmptyState>
      </SAFE>
    );
  }

  if (loading) {
    return (
      <SAFE navigation={navigation} title="Portfolio Analyser">
        <DetailCard style={{ paddingVertical: 16 }}>
          <Text style={tStyles.emptyText}>Loading your holdings from the server…</Text>
        </DetailCard>
      </SAFE>
    );
  }

  if (error || !summary) {
    return (
      <SAFE navigation={navigation} title="Portfolio Analyser">
        <DetailCard style={{ paddingVertical: 16 }}>
          <Text style={tStyles.emptyText}>
            Your portfolio could not be loaded from the server right now.
          </Text>
        </DetailCard>
        <OutlineButton title="TRY AGAIN" onPress={reload} />
      </SAFE>
    );
  }

  const holdings = summary.holdings || [];
  const totals = summary.totals;

  if (holdings.length === 0) {
    return (
      <SAFE navigation={navigation} title="Portfolio Analyser">
        <EmptyState
          icon="🧭"
          title="No holdings to analyse yet"
          subtitle="Once you hold stocks in your account, your real portfolio is scanned for holding weights and concentration."
        />
        <OutlineButton
          title="EXPLORE STOCKS"
          onPress={() => navigation.navigate('Main', { screen: 'Watchlist' })}
        />
        <Text style={ds.disclaimer}>
          Analysis is based only on holdings stored in your account. It is not investment advice.
        </Text>
      </SAFE>
    );
  }

  const invested =
    Number(totals?.holdingsInvested) ||
    holdings.reduce((sum, h) => sum + (Number(h.invested) || (Number(h.qty) || 0) * (Number(h.avg_price) || 0)), 0);
  const current =
    Number(totals?.holdingsValue) ||
    holdings.reduce((sum, h) => sum + (Number(h.current) || (Number(h.qty) || 0) * (Number(h.ltp) || 0)), 0);
  const pnl = current - invested;
  const absReturn = invested > 0 ? (pnl / invested) * 100 : 0;
  const weights = holdings
    .map(h => {
      const value = Number(h.current) || (Number(h.qty) || 0) * (Number(h.ltp) || 0);
      return {
        id: h.id,
        label: `${h.symbol || h.name || h.instrument_id}`,
        value,
        weight: current > 0 ? (value / current) * 100 : 0,
      };
    })
    .sort((a, b) => b.value - a.value);
  const top = weights[0];

  return (
    <SAFE navigation={navigation} title="Portfolio Analyser">
      <DetailCard style={{ paddingVertical: 16 }}>
        <View style={tStyles.scoreRow}>
          <View style={tStyles.scoreCircle}>
            <Text style={tStyles.scoreValue}>{holdings.length}</Text>
            <Text style={tStyles.scoreMax}>holdings</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={tStyles.scoreTitle}>Your live portfolio</Text>
            <Text style={tStyles.scoreSub}>
              {top
                ? `Largest holding: ${top.label} at ${top.weight.toFixed(1)}% of portfolio value.`
                : 'Holding weights are calculated from your server-side holdings.'}
            </Text>
          </View>
        </View>
        <View style={tStyles.tagRow}>
          <Pill label={`${holdings.length} HOLDINGS`} tone="blue" />
          {top && (
            <View style={{ marginLeft: 8 }}>
              <Pill
                label={top.weight > 25 ? 'CONCENTRATED' : 'DIVERSIFIED'}
                tone={top.weight > 25 ? 'red' : 'green'}
              />
            </View>
          )}
        </View>
      </DetailCard>

      <Text style={ds.sectionTitle}>Portfolio summary</Text>
      <DetailCard>
        <DetailRow label="Invested value" value={formatRupees(invested)} />
        <DetailRow label="Current value" value={formatRupees(current)} />
        <DetailRow
          label="Absolute return"
          value={`${pnl >= 0 ? '+' : '-'}₹${Math.abs(pnl).toLocaleString('en-IN', {
            maximumFractionDigits: 2,
            minimumFractionDigits: 2,
          })} (${absReturn >= 0 ? '+' : ''}${pct(absReturn)})`}
          valueColor={pnl >= 0 ? colors.success : colors.error}
        />
        <DetailRow label="Holdings" value={`${holdings.length} stock${holdings.length === 1 ? '' : 's'}`} />
        {top && (
          <DetailRow
            label="Top holding weight"
            value={`${top.weight.toFixed(1)}% (${top.label})`}
            last
          />
        )}
      </DetailCard>

      <Text style={ds.sectionTitle}>Holding weights</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        {weights.slice(0, 8).map((w, i) => (
          <AllocBar
            key={w.id}
            label={w.label}
            pct={w.weight}
            color={i === 0 ? '#4f8cff' : colors.accent}
            flag={w.weight > 25}
            flagText="HIGH"
          />
        ))}
      </DetailCard>

      <Text style={ds.sectionTitle}>Positions</Text>
      <DetailCard style={{ paddingVertical: 4 }}>
        {holdings.map((h, i) => {
          const value = Number(h.current) || (Number(h.qty) || 0) * (Number(h.ltp) || 0);
          const hp = Number(h.pnl) || 0;
          return (
            <DetailRow
              key={h.id}
              label={`${h.symbol || h.name || h.instrument_id} · Qty ${h.qty}`}
              value={`${formatRupees(value)} (${hp >= 0 ? '+' : '-'}₹${Math.abs(hp).toLocaleString('en-IN')})`}
              valueColor={hp >= 0 ? colors.success : colors.error}
              last={i === holdings.length - 1}
            />
          );
        })}
      </DetailCard>

      <PrimaryButton title="EXPLORE CORPORATE BONDS" onPress={() => navigation.navigate('Bonds')} />
      <OutlineButton title="PLAN YOUR FINANCIAL GOALS" onPress={() => navigation.navigate('GoalPlanner')} />
      <Text style={ds.disclaimer}>
        Analysis is computed only from holdings stored in your account. It is not investment advice.
        Diversification does not guarantee profits or protect against losses.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                               GOAL PLANNER                                 */
/* -------------------------------------------------------------------------- */

const YEAR_OPTIONS = ['2', '3', '5', '8', '10', '15', '20', '25'];
const RATE_OPTIONS = ['8', '10', '12', '14'];
const GOAL_ICON = '🎯';

interface Goal {
  id: number;
  name: string;
  icon: string;
  target: number;
  years: number;
  rate: number;
  saved: number;
  sip: number;
}

const requiredSip = (target: number, years: number, ratePct: number, saved: number) => {
  const r = ratePct / 1200;
  const n = Math.max(1, Math.round(years * 12));
  const fvSaved = saved * Math.pow(1 + ratePct / 100, years);
  const need = Math.max(0, target - fvSaved);
  if (need <= 0) return 0;
  return r > 0 ? (need * r) / ((Math.pow(1 + r, n) - 1) * (1 + r)) : need / n;
};

const GoalPlannerScreen = ({ navigation }: any) => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [years, setYears] = useState('5');
  const [rate, setRate] = useState('12');
  const [saved, setSaved] = useState('0');

  const targetNum = Number(target) || 0;
  const savedNum = Number(saved) || 0;
  const yearsNum = Number(years) || 0;
  const rateNum = Number(rate) || 0;
  const sip = requiredSip(targetNum, yearsNum, rateNum, savedNum);
  const fvSaved = savedNum * Math.pow(1 + rateNum / 100, yearsNum);

  const resetForm = () => {
    setName('');
    setTarget('');
    setYears('5');
    setRate('12');
    setSaved('0');
  };

  const addGoal = () => {
    if (!name.trim()) {
      Alert.alert('Goal name missing', 'Enter a name for your goal.');
      return;
    }
    if (targetNum <= 0) {
      Alert.alert('Enter target amount', 'Please enter how much you want to accumulate.');
      return;
    }
    if (yearsNum <= 0) {
      Alert.alert('Select a timeline', 'Choose how many years you have to reach this goal.');
      return;
    }
    setGoals(prev => [
      ...prev,
      {
        id: Date.now(),
        name: name.trim(),
        icon: GOAL_ICON,
        target: targetNum,
        years: yearsNum,
        rate: rateNum,
        saved: savedNum,
        sip,
      },
    ]);
    setAdding(false);
    resetForm();
  };

  const deleteGoal = (g: Goal) => {
    Alert.alert('Delete goal', `Remove "${g.name}" from your goal planner?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => setGoals(prev => prev.filter(x => x.id !== g.id)) },
    ]);
  };

  if (adding) {
    return (
      <SAFE navigation={navigation} title="Create a Goal">
        <Text style={tStyles.fieldLabel}>Goal name</Text>
        <TextInput
          style={tStyles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Child Education"
          placeholderTextColor={colors.secondaryText}
        />

        <Text style={tStyles.fieldLabel}>Target amount</Text>
        <View style={tStyles.inputBox}>
          <Text style={tStyles.affix}>₹</Text>
          <TextInput
            style={tStyles.boxInput}
            value={target}
            onChangeText={setTarget}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.secondaryText}
          />
        </View>

        <Text style={tStyles.fieldLabel}>Time to goal</Text>
        <View style={tStyles.chipRow}>
          {YEAR_OPTIONS.map(y => (
            <Chip key={y} label={`${y} Yrs`} active={years === y} onPress={() => setYears(y)} />
          ))}
        </View>

        <Text style={tStyles.fieldLabel}>Expected return (p.a.)</Text>
        <View style={tStyles.chipRow}>
          {RATE_OPTIONS.map(r => (
            <Chip key={r} label={`${r}%`} active={rate === r} onPress={() => setRate(r)} />
          ))}
        </View>

        <Text style={tStyles.fieldLabel}>Amount already saved for this goal</Text>
        <View style={tStyles.inputBox}>
          <Text style={tStyles.affix}>₹</Text>
          <TextInput
            style={tStyles.boxInput}
            value={saved}
            onChangeText={setSaved}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.secondaryText}
          />
        </View>

        <Text style={ds.sectionTitle}>Your plan</Text>
        <DetailCard>
          <DetailRow label="Target amount" value={inr(targetNum)} />
          <DetailRow label="Time to goal" value={`${yearsNum} years`} />
          <DetailRow label="Expected return" value={`${rateNum}% p.a.`} />
          <DetailRow
            label="Current savings grow to"
            value={inr(fvSaved)}
            valueColor={colors.success}
          />
          <DetailRow label="SIP step-up assumed" value="None" last />
        </DetailCard>
        <View style={tStyles.sipHero}>
          <Text style={tStyles.sipHeroLabel}>Required monthly SIP</Text>
          <Text style={tStyles.sipHeroValue}>{sip > 0 ? inr(Math.ceil(sip)) : 'Goal already funded'}</Text>
          <Text style={tStyles.sipHeroSub}>
            Invest this amount every month to reach {inr(targetNum)} in {yearsNum} years.
          </Text>
        </View>

        <PrimaryButton title="ADD GOAL" onPress={addGoal} />
        <OutlineButton title="CANCEL" onPress={() => setAdding(false)} />
        <Text style={ds.disclaimer}>
          Projections assume a constant rate of return and monthly compounding. Actual returns may
          vary and are not guaranteed.
        </Text>
      </SAFE>
    );
  }

  return (
    <SAFE
      navigation={navigation}
      title="Financial Goals"
      right={
        goals.length > 0 ? (
          <TouchableOpacity onPress={() => setAdding(true)}>
            <Text style={tStyles.headerLink}>+ New</Text>
          </TouchableOpacity>
        ) : null
      }>
      {goals.length === 0 ? (
        <>
          <EmptyState
            icon="🎯"
            title="No financial goals yet"
            subtitle="Turn your dreams into a plan. Set a goal, pick a timeline and we'll calculate the monthly SIP needed to get there."
          />
          <PrimaryButton title="CREATE YOUR FIRST GOAL" onPress={() => setAdding(true)} />
          <Text style={ds.disclaimer}>
            Goal planning is an educational calculator. Mutual fund investments are subject to market risks.
          </Text>
        </>
      ) : (
        <>
          <Text style={ds.intro}>
            Goals you add here are kept on this device for planning. SIP payments are not submitted
            from the app.
          </Text>
          {goals.map(g => {
            const progress = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
            return (
              <DetailCard key={g.id} style={{ paddingVertical: 14 }}>
                <View style={tStyles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <AppIcon name={g.icon} style={{ fontSize: 24, marginRight: 12 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={tStyles.goalName}>{g.name}</Text>
                      <Text style={tStyles.goalSub}>
                        {inr(g.target)} in {g.years} years • {g.rate}% p.a.
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => deleteGoal(g)}>
                    <Text style={tStyles.deleteText}>DELETE</Text>
                  </TouchableOpacity>
                </View>

                <View style={{ marginTop: 14 }}>
                  <View style={tStyles.rowBetween}>
                    <Text style={tStyles.goalSub}>Saved so far</Text>
                    <Text style={tStyles.goalSub}>
                      {inr(g.saved)} / {inr(g.target)}
                    </Text>
                  </View>
                  <View style={[tStyles.allocTrack, { marginTop: 8, marginBottom: 0 }]}>
                    <View style={[tStyles.allocFill, { width: `${progress}%`, backgroundColor: colors.success }]} />
                  </View>
                </View>

                <DetailCard style={{ marginTop: 14, marginBottom: 4, backgroundColor: '#141821', borderColor: '#20252f' }}>
                  <DetailRow label="Required monthly SIP" value={g.sip > 0 ? inr(Math.ceil(g.sip)) : 'Goal funded'} valueColor={colors.accent} />
                  <DetailRow label="Expected return" value={`${g.rate}% p.a.`} />
                  <DetailRow label="Timeline" value={`${g.years} years`} last />
                </DetailCard>
              </DetailCard>
            );
          })}
          <OutlineButton title="+ ADD ANOTHER GOAL" onPress={() => setAdding(true)} />
          <Text style={ds.disclaimer}>
            SIP amounts are estimates based on the expected return chosen. Review your goals once a
            year and step up contributions as your income grows.
          </Text>
        </>
      )}
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                               SCALPER MODE                                 */
/* -------------------------------------------------------------------------- */

const ScalperModeScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Scalper Mode">
    <EmptyState
      icon="⚡"
      title="Scalper Mode is read-only in this build"
      subtitle="Automatic order placement and simulated positions are not available. Live market data and real option chains can be viewed in the Option Chain and Chart screens."
    />
    <PrimaryButton title="OPEN OPTION CHAIN" onPress={() => navigation.navigate('OptionChain')} />
    <OutlineButton
      title="OPEN LIVE CHART"
      onPress={() => navigation.navigate('Chart', { symbol: 'NIFTY', exchange: 'NSE • Index' })}
    />
    <Text style={ds.disclaimer}>
      No orders are placed from this screen. Trading in derivatives involves substantial risk.
    </Text>
  </SAFE>
);

const tStyles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLink: { color: colors.accent, fontSize: 10, fontWeight: 'bold' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },

  /* Analyser */
  scoreRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  scoreCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 5,
    borderColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#12211d',
  },
  scoreValue: { color: colors.text, fontSize: 20, fontWeight: 'bold', lineHeight: 25 },
  scoreMax: { color: colors.secondaryText, fontSize: 10 },
  scoreTitle: { color: colors.text, fontSize: 14, fontWeight: 'bold', marginBottom: 4 },
  scoreSub: { color: colors.secondaryText, fontSize: 10, lineHeight: 15 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },

  allocRow: { marginBottom: 12 },
  allocTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  allocLabel: { color: colors.text, fontSize: 10, flex: 1, paddingRight: 8 },
  allocPct: { color: colors.text, fontSize: 10, fontWeight: '700' },
  allocTrack: { height: 8, borderRadius: 4, backgroundColor: '#252b37', overflow: 'hidden', marginBottom: 10 },
  allocFill: { height: 8, borderRadius: 4 },

  /* Goals */
  fieldLabel: { color: colors.text, fontSize: 11, fontWeight: '600', marginBottom: 8, marginTop: 6 },
  input: {
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 13,
    marginBottom: 8,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  affix: { color: colors.secondaryText, fontSize: 14, fontWeight: '600' },
  boxInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  sipHero: {
    backgroundColor: '#1d2540',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.accent,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sipHeroLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 6 },
  sipHeroValue: { color: colors.accent, fontSize: 22, fontWeight: 'bold', marginBottom: 6 },
  sipHeroSub: { color: colors.secondaryText, fontSize: 10, textAlign: 'center', lineHeight: 15 },
  goalName: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  goalSub: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  deleteText: { color: colors.error, fontSize: 10, fontWeight: 'bold' },
  emptyText: { color: colors.secondaryText, fontSize: 10, lineHeight: 16 },
});

export { PortfolioAnalyserScreen, GoalPlannerScreen, ScalperModeScreen };
