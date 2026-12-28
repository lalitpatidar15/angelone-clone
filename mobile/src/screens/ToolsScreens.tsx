import React, { useEffect, useState } from 'react';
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

const inr = (x: number) => `${x < 0 ? '-' : ''}₹${Math.round(Math.abs(x)).toLocaleString('en-IN')}`;
const pct = (x: number) => `${x.toFixed(2)}%`;

/* -------------------------------------------------------------------------- */
/*                            PORTFOLIO ANALYSER                              */
/* -------------------------------------------------------------------------- */

const CAP_SPLIT = [
  { label: 'Large Cap', pct: 58, color: '#4f8cff' },
  { label: 'Mid Cap', pct: 27, color: '#2fd6a3' },
  { label: 'Small Cap', pct: 15, color: '#f5c542' },
];

const SECTOR_EXPOSURE = [
  { label: 'Financials', pct: 31, flag: true },
  { label: 'Information Technology', pct: 19, flag: false },
  { label: 'Automobile', pct: 12, flag: false },
  { label: 'FMCG', pct: 10, flag: false },
  { label: 'Capital Goods', pct: 9, flag: false },
  { label: 'Others', pct: 19, flag: false },
];

const TOP_HOLDINGS = [
  { name: 'HDFC Bank', sector: 'Financials', weight: 9.2 },
  { name: 'ICICI Bank', sector: 'Financials', weight: 8.1 },
  { name: 'Reliance Industries', sector: 'Energy', weight: 7.4 },
  { name: 'Infosys', sector: 'IT', weight: 6.3 },
  { name: 'TCS', sector: 'IT', weight: 5.2 },
];

const INSIGHTS = [
  { tone: 'good', icon: '✅', text: 'Well diversified across 14 sectors and 18 holdings.' },
  { tone: 'warn', icon: '⚠️', text: 'Financials exposure is 31% — above the 25% comfort zone. Consider trimming.' },
  { tone: 'good', icon: '✅', text: 'Small-cap allocation of 15% fits your moderate risk profile.' },
  { tone: 'warn', icon: '⚠️', text: 'Top 5 holdings account for 36% of the portfolio — monitor concentration.' },
  { tone: 'info', icon: '💡', text: 'Add debt for stability — Corporate Bonds offer up to 12% p.a. with Sell Anytime.' },
];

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
        <Text style={tStyles.allocPct}>{value}%</Text>
      </View>
    </View>
    <View style={tStyles.allocTrack}>
      <View style={[tStyles.allocFill, { width: `${Math.min(100, value)}%`, backgroundColor: color }]} />
    </View>
  </View>
);

const PortfolioAnalyserScreen = ({ navigation }: any) => {
  const [analysed, setAnalysed] = useState(false);

  if (!analysed) {
    return (
      <SAFE navigation={navigation} title="Portfolio Analyser">
        <EmptyState
          icon="🧭"
          title="No holdings to analyse yet"
          subtitle={
            'Once you buy stocks or mutual funds, your portfolio is scanned for diversification, sector concentration, market-cap mix and risk.'
          }>
          <View style={{ width: '100%', marginTop: 24 }}>
            <PrimaryButton title="ANALYSE SAMPLE PORTFOLIO" onPress={() => setAnalysed(true)} />
            <OutlineButton
              title="EXPLORE STOCKS"
              onPress={() => navigation.navigate('Main', { screen: 'Watchlist' })}
            />
          </View>
        </EmptyState>
        <Text style={ds.disclaimer}>
          The sample portfolio is for demonstration only. Your real analysis appears here once you
          hold stocks, ETFs or mutual funds.
        </Text>
      </SAFE>
    );
  }

  return (
    <SAFE
      navigation={navigation}
      title="Portfolio Analyser"
      right={
        <TouchableOpacity onPress={() => setAnalysed(false)}>
          <Text style={tStyles.headerLink}>RESET</Text>
        </TouchableOpacity>
      }>
      <DetailCard style={{ paddingVertical: 16 }}>
        <View style={tStyles.scoreRow}>
          <View style={tStyles.scoreCircle}>
            <Text style={tStyles.scoreValue}>74</Text>
            <Text style={tStyles.scoreMax}>/ 100</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={tStyles.scoreTitle}>Moderately diversified</Text>
            <Text style={tStyles.scoreSub}>
              Your portfolio is reasonably spread out, with some sector concentration to watch.
            </Text>
          </View>
        </View>
        <View style={tStyles.allocTrack}>
          <View style={[tStyles.allocFill, { width: '74%', backgroundColor: colors.success }]} />
        </View>
        <View style={tStyles.tagRow}>
          <Pill label="MODERATE RISK" tone="gold" />
          <View style={{ marginLeft: 8 }}>
            <Pill label="BETA 0.94" tone="blue" />
          </View>
          <View style={{ marginLeft: 8 }}>
            <Pill label="DIV YIELD 1.2%" tone="green" />
          </View>
        </View>
      </DetailCard>

      <Text style={ds.sectionTitle}>Portfolio summary</Text>
      <DetailCard>
        <DetailRow label="Invested value" value={inr(210000)} />
        <DetailRow label="Current value" value={inr(284650)} />
        <DetailRow label="Absolute return" value="+₹74,650 (+35.55%)" valueColor={colors.success} />
        <DetailRow label="XIRR (annualised)" value="21.40%" valueColor={colors.success} />
        <DetailRow label="Holdings" value="18 stocks • 14 sectors" />
        <DetailRow label="Top holding weight" value="9.2% (HDFC Bank)" last />
      </DetailCard>

      <Text style={ds.sectionTitle}>Market-cap allocation</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        {CAP_SPLIT.map(c => (
          <AllocBar key={c.label} label={c.label} pct={c.pct} color={c.color} />
        ))}
      </DetailCard>

      <Text style={ds.sectionTitle}>Sector exposure</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        {SECTOR_EXPOSURE.map(s => (
          <AllocBar
            key={s.label}
            label={s.label}
            pct={s.pct}
            color={s.flag ? '#f0564a' : colors.accent}
            flag={s.flag}
            flagText="HIGH"
          />
        ))}
      </DetailCard>

      <Text style={ds.sectionTitle}>Top holdings</Text>
      <DetailCard style={{ paddingVertical: 14 }}>
        {TOP_HOLDINGS.map(h => (
          <AllocBar key={h.name} label={`${h.name} · ${h.sector}`} pct={h.weight} color="#4f8cff" />
        ))}
      </DetailCard>

      <Text style={ds.sectionTitle}>Smart insights</Text>
      {INSIGHTS.map(i => (
        <View
          key={i.text}
          style={[
            tStyles.insightRow,
            i.tone === 'warn'
              ? { borderColor: '#4a3b1a', backgroundColor: '#221d12' }
              : i.tone === 'info'
              ? { borderColor: '#24384a', backgroundColor: '#141f2a' }
              : { borderColor: '#1f3a33', backgroundColor: '#12211d' },
          ]}>
          <Text style={{ fontSize: 15, marginRight: 10 }}>{i.icon}</Text>
          <Text style={tStyles.insightText}>{i.text}</Text>
        </View>
      ))}

      <PrimaryButton title="EXPLORE CORPORATE BONDS" onPress={() => navigation.navigate('Bonds')} />
      <OutlineButton title="PLAN YOUR FINANCIAL GOALS" onPress={() => navigation.navigate('GoalPlanner')} />
      <Text style={ds.disclaimer}>
        Analysis shown is based on a sample portfolio for demonstration. It is not investment advice.
        Diversification does not guarantee profits or protect against losses.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                               GOAL PLANNER                                 */
/* -------------------------------------------------------------------------- */

const GOAL_TEMPLATES = [
  { name: 'Child Education', icon: '🎓', target: '2500000', years: '15' },
  { name: 'Retirement', icon: '🏖️', target: '10000000', years: '25' },
  { name: 'Dream Home', icon: '🏠', target: '3000000', years: '10' },
  { name: 'New Car', icon: '🚗', target: '800000', years: '5' },
  { name: 'Wedding', icon: '💍', target: '1500000', years: '8' },
  { name: 'Emergency Fund', icon: '🛡️', target: '300000', years: '2' },
  { name: 'Vacation', icon: '✈️', target: '200000', years: '3' },
  { name: 'Wealth Growth', icon: '📈', target: '5000000', years: '20' },
];

const YEAR_OPTIONS = ['2', '3', '5', '8', '10', '15', '20', '25'];
const RATE_OPTIONS = ['8', '10', '12', '14'];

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
  const [tplIdx, setTplIdx] = useState(0);
  const [name, setName] = useState(GOAL_TEMPLATES[0].name);
  const [target, setTarget] = useState(GOAL_TEMPLATES[0].target);
  const [years, setYears] = useState(GOAL_TEMPLATES[0].years);
  const [rate, setRate] = useState('12');
  const [saved, setSaved] = useState('0');

  const pickTemplate = (idx: number) => {
    setTplIdx(idx);
    setName(GOAL_TEMPLATES[idx].name);
    setTarget(GOAL_TEMPLATES[idx].target);
    setYears(GOAL_TEMPLATES[idx].years);
  };

  const targetNum = Number(target) || 0;
  const savedNum = Number(saved) || 0;
  const yearsNum = Number(years) || 0;
  const rateNum = Number(rate) || 0;
  const sip = requiredSip(targetNum, yearsNum, rateNum, savedNum);
  const fvSaved = savedNum * Math.pow(1 + rateNum / 100, yearsNum);

  const resetForm = () => {
    const t = GOAL_TEMPLATES[tplIdx];
    setName(t.name);
    setTarget(t.target);
    setYears(t.years);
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
        icon: GOAL_TEMPLATES[tplIdx].icon,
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
        <Text style={ds.sectionTitle}>Choose a goal</Text>
        <View style={tStyles.tplGrid}>
          {GOAL_TEMPLATES.map((t, i) => (
            <TouchableOpacity
              key={t.name}
              style={[tStyles.tplCard, tplIdx === i && tStyles.tplCardActive]}
              onPress={() => pickTemplate(i)}>
              <Text style={{ fontSize: 22, marginBottom: 6 }}>{t.icon}</Text>
              <Text
                style={[tStyles.tplName, tplIdx === i && { color: colors.accent }]}
                numberOfLines={2}>
                {t.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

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
          <Text style={tStyles.sipHeroValue}>{sip > 0 ? inr(Math.ceil(sip)) : 'Goal already funded 🎉'}</Text>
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
          <Text style={ds.sectionTitle}>Popular goals</Text>
          <DetailCard style={{ paddingVertical: 4 }}>
            {GOAL_TEMPLATES.slice(0, 5).map((t, i) => (
              <DetailRow
                key={t.name}
                label={`${t.icon}  ${t.name}`}
                value={`${inr(Number(t.target))} · ${t.years} yrs`}
                last={i === 4}
                onPress={() => {
                  setAdding(true);
                  pickTemplate(i);
                }}
              />
            ))}
          </DetailCard>
          <Text style={ds.disclaimer}>
            Goal planning is an educational tool. Mutual fund investments are subject to market risks.
          </Text>
        </>
      ) : (
        <>
          <Text style={ds.intro}>
            Track your goals and start the SIP required for each one with a single tap.
          </Text>
          {goals.map(g => {
            const progress = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
            return (
              <DetailCard key={g.id} style={{ paddingVertical: 14 }}>
                <View style={tStyles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <Text style={{ fontSize: 28, marginRight: 12 }}>{g.icon}</Text>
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

                <PrimaryButton
                  title={g.sip > 0 ? 'START SIP FOR THIS GOAL' : 'GOAL ALREADY FUNDED'}
                  onPress={() =>
                    navigation.navigate('SipSetup', {
                      name: `SIP for ${g.name}`,
                      mode: 'SIP',
                      minSip: inr(Math.ceil(g.sip / 100) * 100),
                      returns: `${g.rate}%`,
                    })
                  }
                />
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

const INDEX_CONTRACTS = [
  {
    key: 'NIFTY',
    lot: 75,
    strikes: [
      { strike: '26000 CE', ltp: 75.95 },
      { strike: '26050 CE', ltp: 44.15 },
      { strike: '26100 CE', ltp: 23.85 },
    ],
  },
  {
    key: 'BANKNIFTY',
    lot: 35,
    strikes: [
      { strike: '63100 CE', ltp: 182.4 },
      { strike: '63200 CE', ltp: 128.75 },
      { strike: '63300 CE', ltp: 84.2 },
    ],
  },
  {
    key: 'SENSEX',
    lot: 20,
    strikes: [
      { strike: '84900 CE', ltp: 210.6 },
      { strike: '85000 CE', ltp: 142.35 },
      { strike: '85100 CE', ltp: 96.8 },
    ],
  },
];

const TFS = ['15s', '30s', '45s', '1m'];
const CHART_H = 112;

const makeCandles = (seed: number, base: number) => {
  const raw = Array.from({ length: 26 }, (_, i) => {
    const wave = Math.sin((i + seed) * 0.55) * 0.55 + Math.sin((i + seed) * 1.3) * 0.22;
    const o = base * (1 + wave * 0.012);
    const drift = Math.sin((i + 1) * 1.7 + seed) * 0.006 + (i % 3 === 0 ? -0.004 : 0.004);
    const c = o * (1 + drift);
    const h = Math.max(o, c) * 1.004;
    const l = Math.min(o, c) * 0.996;
    return { o, h, l, c };
  });
  const hi = Math.max(...raw.map(c => c.h));
  const lo = Math.min(...raw.map(c => c.l));
  const y = (v: number) => ((v - lo) / (hi - lo || 1)) * CHART_H;
  return raw.map(c => ({
    bodyBottom: y(Math.min(c.o, c.c)),
    bodyHeight: Math.max(2, y(Math.max(c.o, c.c)) - y(Math.min(c.o, c.c))),
    wickBottom: y(c.l),
    wickHeight: Math.max(2, y(c.h) - y(c.l)),
    up: c.c >= c.o,
  }));
};

const clockNow = () => {
  const d = new Date();
  const hh = String(d.getHours() % 12 || 12).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
};

const ScalperModeScreen = ({ navigation }: any) => {
  const [indexIdx, setIndexIdx] = useState(0);
  const [strikeIdx, setStrikeIdx] = useState(1);
  const [tf, setTf] = useState('15s');
  const [lots, setLots] = useState(1);
  const [slPct, setSlPct] = useState('10');
  const [tgPct, setTgPct] = useState('20');
  const [auto, setAuto] = useState(true);

  const contract = INDEX_CONTRACTS[indexIdx];
  const strike = contract.strikes[Math.min(strikeIdx, contract.strikes.length - 1)];

  const [live, setLive] = useState(strike.ltp);
  const [positions, setPositions] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [realized, setRealized] = useState(0);
  const [flash, setFlash] = useState('');

  useEffect(() => {
    const id = setInterval(() => {
      setLive(prev => {
        const step = Math.max(0.05, prev * 0.008);
        const next = prev + (Math.random() - 0.47) * step * 2;
        return Math.max(0.05, Math.round(next * 100) / 100);
      });
    }, 1800);
    return () => clearInterval(id);
  }, []);

  const selectIndex = (i: number) => {
    setIndexIdx(i);
    const nextStrike = Math.min(1, INDEX_CONTRACTS[i].strikes.length - 1);
    setStrikeIdx(nextStrike);
    setLive(INDEX_CONTRACTS[i].strikes[nextStrike].ltp);
  };

  const selectStrike = (i: number) => {
    setStrikeIdx(i);
    setLive(contract.strikes[i].ltp);
  };

  const lot = contract.lot;
  const chgPct = ((live - strike.ltp) / strike.ltp) * 100;
  const premium = live * lot * lots;
  const symbol = `${contract.key} ${strike.strike}`;
  const candles = makeCandles(indexIdx * 7 + strikeIdx * 3 + TFS.indexOf(tf) + 1, strike.ltp);

  const pnlOf = (p: any) =>
    p.indexIdx === indexIdx
      ? (live - p.entry) * p.lots * p.lot * (p.side === 'BUY' ? 1 : -1)
      : 0;
  const totalPnl = positions.reduce((sum, p) => sum + pnlOf(p), 0);

  const pushOrder = (text: string, sub: string, tone: string) => {
    setOrders(prev => [{ id: `${Date.now()}-${Math.random()}`, text, sub, time: clockNow(), tone }, ...prev].slice(0, 8));
  };

  const place = (side: 'BUY' | 'SELL') => {
    const slVal = Number(slPct) || 0;
    const tgVal = Number(tgPct) || 0;
    const entry = live;
    const sl = auto ? (side === 'BUY' ? entry * (1 - slVal / 100) : entry * (1 + slVal / 100)) : 0;
    const target = auto ? (side === 'BUY' ? entry * (1 + tgVal / 100) : entry * (1 - tgVal / 100)) : 0;
    setPositions(prev => [
      { id: `${Date.now()}-${Math.random()}`, indexIdx, symbol, side, lots, lot, entry, sl, target },
      ...prev,
    ]);
    pushOrder(
      `${side} ${lots} lot${lots > 1 ? 's' : ''} ${strike.strike} @ ₹${entry.toFixed(2)}`,
      auto ? `Auto SL ₹${sl.toFixed(2)} · Target ₹${target.toFixed(2)}` : 'Market order · No auto SL/TG',
      side,
    );
    setFlash(`⚡ ${side} ${lots} lot${lots > 1 ? 's' : ''} of ${symbol} executed at ₹${entry.toFixed(2)}`);
  };

  const exitPos = (pos: any) => {
    const pnl = pnlOf(pos);
    const exitPrice = pos.indexIdx === indexIdx ? live : pos.entry;
    setRealized(r => r + pnl);
    setPositions(prev => prev.filter(p => p.id !== pos.id));
    pushOrder(
      `EXIT ${pos.side} ${pos.lots} lot${pos.lots > 1 ? 's' : ''} ${pos.symbol} @ ₹${exitPrice.toFixed(2)}`,
      `Realised P&L ${pnl >= 0 ? '+' : '-'}₹${Math.abs(pnl).toFixed(2)}`,
      'EXIT',
    );
    setFlash(`Position exited · P&L ${pnl >= 0 ? '+' : '-'}₹${Math.abs(pnl).toFixed(2)}`);
  };

  const exitAll = () => {
    const total = positions.reduce((sum, p) => sum + pnlOf(p), 0);
    setRealized(r => r + total);
    setPositions([]);
    pushOrder(
      `EXIT ALL ${positions.length} position(s)`,
      `Realised P&L ${total >= 0 ? '+' : '-'}₹${Math.abs(total).toFixed(2)}`,
      'EXIT',
    );
    setFlash(`All positions squared off · P&L ${total >= 0 ? '+' : '-'}₹${Math.abs(total).toFixed(2)}`);
  };

  return (
    <SAFE
      navigation={navigation}
      title="Scalper Mode"
      right={<Pill label="TRADE ONE" tone="gold" />}>
      <Text style={[ds.intro, { marginBottom: 10 }]}>
        ⚡ One-click index options terminal with auto SL/TG, seconds charts and live P&L. Prices tick
        every few seconds in this demo.
      </Text>

      {/* Index and strike selection */}
      <View style={tStyles.chipRow}>
        {INDEX_CONTRACTS.map((c, i) => (
          <Chip key={c.key} label={c.key} active={indexIdx === i} onPress={() => selectIndex(i)} />
        ))}
      </View>
      <View style={tStyles.chipRow}>
        {contract.strikes.map((s, i) => (
          <Chip key={s.strike} label={s.strike} active={strikeIdx === i} onPress={() => selectStrike(i)} />
        ))}
      </View>

      {/* Quote + seconds chart */}
      <DetailCard style={{ paddingVertical: 14 }}>
        <View style={tStyles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={tStyles.scrip}>{symbol}</Text>
            <Text style={tStyles.scripSub}>
              08 Dec 2026 expiry • Lot {lot} • NSE FO
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[tStyles.ltp, { color: chgPct >= 0 ? colors.success : colors.error }]}>
              ₹{live.toFixed(2)}
            </Text>
            <Text style={[tStyles.ltpChg, { color: chgPct >= 0 ? colors.success : colors.error }]}>
              {chgPct >= 0 ? '+' : ''}
              {pct(chgPct)} today
            </Text>
          </View>
        </View>

        <View style={[tStyles.chipRow, { marginTop: 12 }]}>
          {TFS.map(t => (
            <Chip key={t} label={t} active={tf === t} onPress={() => setTf(t)} />
          ))}
          <View style={{ marginLeft: 'auto', alignSelf: 'center' }}>
            <Pill label={`${tf} candles`} tone="grey" />
          </View>
        </View>

        <View style={tStyles.chartBox}>
          <View style={tStyles.candlesRow}>
            {candles.map((c, i) => (
              <View key={i} style={tStyles.candleCol}>
                <View
                  style={[
                    tStyles.wick,
                    {
                      bottom: c.wickBottom,
                      height: c.wickHeight,
                      backgroundColor: c.up ? '#2fd6a3' : '#ff6b6b',
                    },
                  ]}
                />
                <View
                  style={[
                    tStyles.body,
                    {
                      bottom: c.bodyBottom,
                      height: c.bodyHeight,
                      backgroundColor: c.up ? '#2fd6a3' : '#ff6b6b',
                    },
                  ]}
                />
              </View>
            ))}
          </View>
          <View style={tStyles.chartFoot}>
            <Text style={tStyles.chartFootText}>Simulated {tf} chart</Text>
            <Text style={tStyles.chartFootText}>LTP ₹{live.toFixed(2)}</Text>
          </View>
        </View>

        <View style={tStyles.twoCol}>
          <View style={tStyles.col}>
            <Text style={tStyles.smallLabel}>Stop loss (%)</Text>
            <TextInput
              style={tStyles.smallInput}
              value={slPct}
              onChangeText={setSlPct}
              keyboardType="numeric"
              placeholder="10"
              placeholderTextColor={colors.secondaryText}
            />
          </View>
          <View style={tStyles.col}>
            <Text style={tStyles.smallLabel}>Target (%)</Text>
            <TextInput
              style={tStyles.smallInput}
              value={tgPct}
              onChangeText={setTgPct}
              keyboardType="numeric"
              placeholder="20"
              placeholderTextColor={colors.secondaryText}
            />
          </View>
        </View>
        <TouchableOpacity
          style={[tStyles.autoRow, auto && { borderColor: colors.accent, backgroundColor: '#1d2540' }]}
          onPress={() => setAuto(v => !v)}>
          <Text style={[tStyles.autoText, auto && { color: colors.accent }]}>
            {auto ? '☑' : '☐'} Auto-apply SL & Target on every order
          </Text>
        </TouchableOpacity>
      </DetailCard>

      {/* One-click order pad */}
      <DetailCard style={{ paddingVertical: 14 }}>
        <View style={tStyles.rowBetween}>
          <View>
            <Text style={tStyles.smallLabel}>Quantity (lots)</Text>
            <View style={tStyles.lotRow}>
              <TouchableOpacity style={tStyles.lotBtn} onPress={() => setLots(Math.max(1, lots - 1))}>
                <Text style={tStyles.lotBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={tStyles.lotValue}>{lots}</Text>
              <TouchableOpacity style={tStyles.lotBtn} onPress={() => setLots(Math.min(20, lots + 1))}>
                <Text style={tStyles.lotBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={tStyles.smallLabel}>Premium required</Text>
            <Text style={tStyles.premium}>{inr(premium)}</Text>
            <Text style={tStyles.scripSub}>
              {lots} lot{lots > 1 ? 's' : ''} × {lot} qty
            </Text>
          </View>
        </View>

        <View style={tStyles.tradeBtnRow}>
          <TouchableOpacity
            style={[tStyles.tradeBtn, { backgroundColor: colors.success }]}
            onPress={() => place('BUY')}>
            <Text style={tStyles.tradeBtnText}>BUY</Text>
            <Text style={tStyles.tradeBtnSub}>1-click · Market</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[tStyles.tradeBtn, { backgroundColor: colors.error, marginLeft: 10 }]}
            onPress={() => place('SELL')}>
            <Text style={tStyles.tradeBtnText}>SELL</Text>
            <Text style={tStyles.tradeBtnSub}>1-click · Market</Text>
          </TouchableOpacity>
        </View>
        {!!flash && (
          <View style={tStyles.flashBox}>
            <Text style={tStyles.flashText}>{flash}</Text>
          </View>
        )}
      </DetailCard>

      {/* Positions */}
      <Text style={ds.sectionTitle}>Open positions ({positions.length})</Text>
      {positions.length === 0 ? (
        <DetailCard style={{ paddingVertical: 14 }}>
          <Text style={tStyles.emptyText}>
            No open positions. Use the one-click BUY / SELL buttons to enter a trade.
          </Text>
        </DetailCard>
      ) : (
        positions.map(p => {
          const pnl = pnlOf(p);
          const valid = p.indexIdx === indexIdx;
          return (
            <DetailCard key={p.id} style={{ paddingVertical: 12 }}>
              <View style={tStyles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <Pill label={p.side} tone={p.side === 'BUY' ? 'green' : 'red'} />
                  <View style={{ marginLeft: 10, flex: 1 }}>
                    <Text style={tStyles.posSymbol}>{p.symbol}</Text>
                    <Text style={tStyles.scripSub}>
                      {p.lots} lot{p.lots > 1 ? 's' : ''} • Entry ₹{p.entry.toFixed(2)} • LTP{' '}
                      {valid ? `₹${live.toFixed(2)}` : 'other index'}
                    </Text>
                    {p.target > 0 && (
                      <Text style={tStyles.scripSub}>
                        SL ₹{p.sl.toFixed(2)} • Target ₹{p.target.toFixed(2)}
                      </Text>
                    )}
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[tStyles.posPnl, { color: pnl >= 0 ? colors.success : colors.error }]}>
                    {valid ? `${pnl >= 0 ? '+' : '-'}₹${Math.abs(pnl).toFixed(2)}` : '—'}
                  </Text>
                  <TouchableOpacity style={tStyles.exitBtn} onPress={() => exitPos(p)}>
                    <Text style={tStyles.exitBtnText}>EXIT</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </DetailCard>
          );
        })
      )}

      {positions.length > 0 && (
        <DetailCard style={{ paddingVertical: 12 }}>
          <View style={tStyles.rowBetween}>
            <View>
              <Text style={tStyles.smallLabel}>Unrealised P&L</Text>
              <Text style={[tStyles.posPnl, { color: totalPnl >= 0 ? colors.success : colors.error }]}>
                {totalPnl >= 0 ? '+' : '-'}₹{Math.abs(totalPnl).toFixed(2)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={tStyles.smallLabel}>Realised P&L</Text>
              <Text
                style={[
                  tStyles.posPnl,
                  { color: realized >= 0 ? colors.success : colors.error },
                ]}>
                {realized >= 0 ? '+' : '-'}₹{Math.abs(realized).toFixed(2)}
              </Text>
            </View>
          </View>
          <OutlineButton title="EXIT ALL POSITIONS" onPress={exitAll} />
        </DetailCard>
      )}

      {positions.length === 0 && realized !== 0 && (
        <DetailCard style={{ paddingVertical: 12 }}>
          <DetailRow label="Realised P&L (today)" value={`${realized >= 0 ? '+' : '-'}${inr(Math.abs(realized))}`} valueColor={realized >= 0 ? colors.success : colors.error} last />
        </DetailCard>
      )}

      {/* Blotter */}
      <Text style={ds.sectionTitle}>Order blotter</Text>
      {orders.length === 0 ? (
        <DetailCard style={{ paddingVertical: 14 }}>
          <Text style={tStyles.emptyText}>No orders yet. Executed trades will appear here.</Text>
        </DetailCard>
      ) : (
        <DetailCard style={{ paddingVertical: 4 }}>
          {orders.map((o, i) => (
            <View
              key={o.id}
              style={[tStyles.orderRow, i === orders.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <Text style={tStyles.orderText}>{o.text}</Text>
                <Text style={tStyles.scripSub}>{o.sub}</Text>
              </View>
              <Text style={tStyles.orderTime}>{o.time}</Text>
            </View>
          ))}
        </DetailCard>
      )}

      <Text style={ds.disclaimer}>
        Scalper Mode is designed for fast index-options trading and involves substantial risk. This
        screen is a simulated demo — no real orders are sent to the exchange. Prices are not live
        market data.
      </Text>
    </SAFE>
  );
};

const tStyles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLink: { color: colors.accent, fontSize: 12, fontWeight: 'bold' },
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
  scoreValue: { color: colors.text, fontSize: 24, fontWeight: 'bold', lineHeight: 28 },
  scoreMax: { color: colors.secondaryText, fontSize: 10 },
  scoreTitle: { color: colors.text, fontSize: 17, fontWeight: 'bold', marginBottom: 4 },
  scoreSub: { color: colors.secondaryText, fontSize: 12, lineHeight: 17 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },

  allocRow: { marginBottom: 12 },
  allocTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  allocLabel: { color: colors.text, fontSize: 12, flex: 1, paddingRight: 8 },
  allocPct: { color: colors.text, fontSize: 12, fontWeight: '700' },
  allocTrack: { height: 8, borderRadius: 4, backgroundColor: '#252b37', overflow: 'hidden', marginBottom: 10 },
  allocFill: { height: 8, borderRadius: 4 },

  insightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
  },
  insightText: { color: colors.text, fontSize: 12, lineHeight: 18, flex: 1 },

  /* Goals */
  tplGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 },
  tplCard: {
    width: '23.5%',
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#252b37',
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    marginBottom: 8,
  },
  tplCardActive: { borderColor: colors.accent, backgroundColor: '#1d2540' },
  tplName: { color: colors.text, fontSize: 10, textAlign: 'center', fontWeight: '600', lineHeight: 13 },
  fieldLabel: { color: colors.text, fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 6 },
  input: {
    backgroundColor: '#1b1f28',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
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
  affix: { color: colors.secondaryText, fontSize: 16, fontWeight: '600' },
  boxInput: {
    flex: 1,
    color: colors.text,
    fontSize: 17,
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
  },
  sipHeroLabel: { color: colors.secondaryText, fontSize: 12, marginBottom: 6 },
  sipHeroValue: { color: colors.accent, fontSize: 26, fontWeight: 'bold', marginBottom: 6 },
  sipHeroSub: { color: colors.secondaryText, fontSize: 11, textAlign: 'center', lineHeight: 17 },
  goalName: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  goalSub: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  deleteText: { color: colors.error, fontSize: 11, fontWeight: 'bold' },

  /* Scalper */
  scrip: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  scripSub: { color: colors.secondaryText, fontSize: 11, marginTop: 3, lineHeight: 16 },
  ltp: { fontSize: 24, fontWeight: 'bold' },
  ltpChg: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  chartBox: {
    backgroundColor: '#141821',
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#20252f',
  },
  candlesRow: { flexDirection: 'row', height: CHART_H, alignItems: 'flex-start' },
  candleCol: { flex: 1, height: CHART_H, position: 'relative' },
  wick: { position: 'absolute', width: 1, left: '50%', marginLeft: -0.5 },
  body: { position: 'absolute', width: 6, left: '50%', marginLeft: -3, borderRadius: 1 },
  chartFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  chartFootText: { color: colors.secondaryText, fontSize: 10 },

  twoCol: { flexDirection: 'row', marginBottom: 4 },
  col: { flex: 1, marginRight: 10 },
  smallLabel: { color: colors.secondaryText, fontSize: 11, marginBottom: 6 },
  smallInput: {
    backgroundColor: '#141821',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2c3342',
    color: colors.text,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    fontWeight: '600',
  },
  autoRow: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  autoText: { color: colors.secondaryText, fontSize: 12, fontWeight: '600' },

  lotRow: { flexDirection: 'row', alignItems: 'center' },
  lotBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#252b37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lotBtnText: { color: colors.text, fontSize: 18, fontWeight: 'bold', lineHeight: 21 },
  lotValue: { color: colors.text, fontSize: 18, fontWeight: 'bold', minWidth: 44, textAlign: 'center' },
  premium: { color: colors.accent, fontSize: 18, fontWeight: 'bold', marginBottom: 2 },

  tradeBtnRow: { flexDirection: 'row', marginTop: 14 },
  tradeBtn: { flex: 1, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  tradeBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  tradeBtnSub: { color: 'rgba(255,255,255,0.85)', fontSize: 10, marginTop: 2 },
  flashBox: {
    backgroundColor: '#1d2540',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginTop: 12,
  },
  flashText: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  emptyText: { color: colors.secondaryText, fontSize: 12, lineHeight: 18 },

  posSymbol: { color: colors.text, fontSize: 14, fontWeight: '700' },
  posPnl: { fontSize: 14, fontWeight: 'bold' },
  exitBtn: {
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 6,
  },
  exitBtnText: { color: colors.error, fontSize: 11, fontWeight: 'bold' },

  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },
  orderText: { color: colors.text, fontSize: 12, fontWeight: '600' },
  orderTime: { color: colors.secondaryText, fontSize: 10, marginLeft: 10 },
});

export { PortfolioAnalyserScreen, GoalPlannerScreen, ScalperModeScreen };
