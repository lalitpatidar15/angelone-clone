import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  ScrollView,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import {
  MUTUAL_FUNDS,
  HOME_RESEARCH,
  HOME_OPEN_IPOS,
  HOME_COMMODITIES,
  HOME_TOOLS,
} from '../constants/data';
import { BONDS, US_STOCKS } from './WealthScreens';
import { useMarketData } from '../store/MarketDataContext';
import { useStockLists } from '../store/useStockLists';
import {
  formatNumber,
  formatSigned,
  formatSignedPct,
  LiveQuote,
} from '../api/market';

const HOME_TABS = ['Stocks', 'F&O', 'Mutual Funds', 'Commodity'];

/** Build the display fields for a stock card, preferring a live quote. */
const liveStockView = (stock: any, q: LiveQuote | null) => {
  if (q && q.ltp > 0) {
    const up = q.change >= 0;
    return {
      price: `₹${formatNumber(q.ltp)}`,
      change: `${formatSigned(q.change)} (${formatSignedPct(q.change_pct)})`,
      up,
      live: true,
    };
  }
  return { price: stock.price, change: stock.change, up: !!stock.up, live: false };
};

const PRODUCT_ICONS = [
  { label: 'IPO', icon: '📣', badge: '13' },
  { label: 'Commodity', icon: '🛢️', badge: '' },
  { label: 'Pro Insight', icon: '👤', badge: 'New' },
  { label: 'Pay Later', icon: '％', badge: '' },
  { label: 'ETF', icon: '⇄', badge: '' },
  { label: 'Stock SIP', icon: '🌱', badge: '' },
  { label: 'Bonds', icon: '🏦', badge: 'New' },
  { label: 'US Stocks', icon: '🇺🇸', badge: '' },
  { label: 'Baskets', icon: '🧺', badge: '' },
  { label: 'Calculators', icon: '🧮', badge: '' },
];

/* -------------------------------------------------------------------------- */
/*                              SHARED PIECES                                 */
/* -------------------------------------------------------------------------- */

const SectionHeader = ({ title, live, onViewAll }: any) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {!!live && (
        <View style={styles.livePill}>
          <Text style={styles.livePillText}>● LIVE</Text>
        </View>
      )}
    </View>
    <TouchableOpacity onPress={onViewAll}>
      <Text style={styles.viewAll}>View All ›</Text>
    </TouchableOpacity>
  </View>
);

const StockLogo = ({ text, bg, fg, size = 40 }: any) => (
  <View
    style={[
      styles.stockLogo,
      { backgroundColor: bg, width: size, height: size, borderRadius: size / 2 },
    ]}>
    <Text
      style={[
        styles.stockLogoText,
        { color: fg || '#fff' },
        text.length > 2 && styles.stockLogoTextSmall,
      ]}>
      {text}
    </Text>
  </View>
);

const StockCard = ({ stock, navigation }: any) => {
  const { getQuote } = useMarketData();
  const view = liveStockView(stock, getQuote(stock.symbol));
  return (
    <TouchableOpacity
      style={styles.stockCard}
      activeOpacity={0.8}
      onPress={() =>
        navigation.navigate('StockDetail', {
          symbol: stock.symbol,
          exchange: 'NSE',
          price: view.price,
          change: view.change,
          up: view.up,
        })
      }>
      <StockLogo text={stock.logo} bg={stock.bg} fg={stock.fg} />
      <Text style={styles.stockSymbol} numberOfLines={1}>
        {stock.symbol}
      </Text>
      <Text style={[styles.stockPrice, { color: view.up ? colors.success : colors.error }]}>
        {view.price} {view.up ? '▲' : '▼'}
      </Text>
      {stock.note && !view.live ? (
        <Text style={styles.stockNote}>
          {stock.note.split(': ')[0]}:{' '}
          <Text style={styles.stockNoteValue}>{stock.note.split(': ')[1]}</Text>
        </Text>
      ) : (
        <Text style={styles.stockChange} numberOfLines={1}>
          {view.change}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const StockSection = ({ title, live, stocks, navigation }: any) => {
  if (!stocks || !stocks.length) return null;
  return (
    <View style={styles.section}>
      <SectionHeader
        title={title}
        live={live}
        onViewAll={() =>
          navigation.navigate('Watchlist')
        }
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {stocks.map((s: any, i: number) => (
          <StockCard key={`${s.symbol}-${i}`} stock={s} navigation={navigation} />
        ))}
      </ScrollView>
    </View>
  );
};

const HomeIndexItem = ({ title, fallbackValue, fallbackChange, fallbackPct }: any) => {
  const { getIndex } = useMarketData();
  const live = getIndex(title);
  const value = live ? formatNumber(live.value) : fallbackValue;
  const change = live ? live.change : fallbackChange;
  const pct = live ? live.change_pct : fallbackPct;
  const up = change >= 0;
  return (
    <>
      <View style={styles.indexTopRow}>
        <Text style={styles.indexTitle}>{title}</Text>
        <View style={styles.expiryPill}>
          <Text style={styles.expiryText}>Expiry Today</Text>
        </View>
      </View>
      <Text style={styles.indexValueRow}>
        <Text style={styles.indexValue}>{value}</Text>
        <Text style={[styles.indexUp, { color: up ? '#2fd6a3' : colors.error }]}>
          {' '}{up ? '▲' : '▼'} {formatSigned(change)} ({formatSignedPct(pct)})
        </Text>
      </Text>
    </>
  );
};

const IndicesStrip = () => (
  <View style={styles.indicesStrip}>
    <View style={styles.indexItem}>
      <HomeIndexItem title="NIFTY" fallbackValue="--" fallbackChange={0} fallbackPct={0} />
    </View>
    <View style={[styles.indexItem, styles.indexBorder]}>
      <HomeIndexItem title="SENSEX" fallbackValue="--" fallbackChange={0} fallbackPct={0} />
    </View>
  </View>
);

const SipBanner = ({ onPress }: any) => (
  <TouchableOpacity style={styles.sipBanner} onPress={onPress}>
    <View style={styles.sipIconCircle}>
      <Text style={styles.sipIconText}>₹10</Text>
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.sipTitle} numberOfLines={1}>
        Start a daily SIP in Mutual Funds from ₹...
      </Text>
      <Text style={styles.sipLink}>Explore More ›</Text>
    </View>
  </TouchableOpacity>
);

const AskAngelBanner = ({ onPress }: any) => (
  <TouchableOpacity style={styles.askAngel} onPress={onPress}>
    <View style={styles.askAngelIconCircle}>
      <Text style={styles.askAngelIcon}>✦</Text>
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.askAngelTitle}>Ask Angel</Text>
      <Text style={styles.askAngelSubtitle}>Get AI-powered market intelligence</Text>
    </View>
  </TouchableOpacity>
);

const ProInsightBanner = ({ onPress }: any) => (
  <View style={styles.proInsightWrap}>
    <View style={styles.proInsightBlue} />
    <View style={styles.proInsightCircle}>
      <Text style={styles.proInsightEmoji}>🎓</Text>
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.proInsightTitle}>Pro Insight is LIVE!</Text>
      <Text style={styles.proInsightSubtitle}>
        Get access to research insights and calls from SEBI registered experts.
      </Text>
      <TouchableOpacity style={styles.proInsightBtn} onPress={onPress}>
        <Text style={styles.proInsightBtnText}>EXPLORE NOW</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const ProPlusBanner = ({ onPress }: any) => (
  <TouchableOpacity style={styles.proPlusBanner} onPress={onPress}>
    <View style={styles.proPlusBadge}>
      <Text style={styles.proPlusCrown}>👑</Text>
      <View style={styles.proPlusTag}>
        <Text style={styles.proPlusTagText}>Premier Plus</Text>
      </View>
    </View>
    <View style={{ flex: 1, marginLeft: 12 }}>
      <Text style={styles.proPlusTitle}>Save more with Pro Plus</Text>
      <Text style={styles.proPlusSubtitle}>Free AMC for 10Y  •  MTF at 12.99%</Text>
    </View>
    <Text style={styles.chevron}>›</Text>
  </TouchableOpacity>
);

const RewardsRow = ({ navigation }: any) => (
  <View style={styles.rewardsRow}>
    <TouchableOpacity style={styles.rewardCard} onPress={() => navigation.navigate('RewardsOffers')}>
      <View style={styles.rewardIconWrap}>
        <Text style={styles.rewardIcon}>🎁</Text>
        <View style={styles.rewardBadge}>
          <Text style={styles.rewardBadgeText}>1</Text>
        </View>
      </View>
      <Text style={styles.rewardTitle}>Rewards and{'\n'}Offers</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.rewardCard} onPress={() => navigation.navigate('ReferAndEarn')}>
      <View style={[styles.rewardIconWrap, { backgroundColor: '#1c3b3a' }]}>
        <Text style={styles.rewardIcon}>🤝</Text>
      </View>
      <Text style={styles.rewardTitle}>Refer and Earn{'\n'}₹2250</Text>
    </TouchableOpacity>
  </View>
);

const TOOL_ROUTES: Record<string, string> = {
  'FII/DII': 'FiiDii',
  Indices: 'IndicesInsight',
  smallcase: 'Smallcase',
  GTT: 'Gtt',
  Sensibull: 'Sensibull',
  'Goal Planner': 'GoalPlanner',
};

const EXTRA_TOOLS = [{ label: 'Goal Planner', icon: '🎯' }];

const ToolsRow = ({ navigation }: any) => (
  <View style={styles.toolsRow}>
    {[...HOME_TOOLS, ...EXTRA_TOOLS].map(tool => (
      <TouchableOpacity
        key={tool.label}
        style={styles.toolItem}
        onPress={() => navigation.navigate(TOOL_ROUTES[tool.label] || 'Watchlist')}>
        <View style={styles.toolIconCircle}>
          <Text style={styles.toolIcon}>{tool.icon}</Text>
        </View>
        <Text style={styles.toolLabel}>{tool.label}</Text>
      </TouchableOpacity>
    ))}
  </View>
);

const SavingsFooter = () => (
  <View style={styles.savingsSection}>
    <Text style={styles.savingsLogo}>Angel One</Text>
    <Text style={styles.savingsTagline}>for savings</Text>
    <View style={styles.savingsDivider} />
    <Text style={styles.certText}>✓ ISO 27001 certified  |  Trusted by 3.25 Cr+ Indians</Text>
  </View>
);

/* -------------------------------------------------------------------------- */
/*                          STOCKS TAB SECTIONS                               */
/* -------------------------------------------------------------------------- */

const ResearchSection = ({ navigation }: any) => {
  const [tab, setTab] = useState('F&O');
  return (
    <View style={styles.section}>
      <SectionHeader
        title="Research Recommendations"
        onViewAll={() => navigation.navigate('ProInsight')}
      />
      <View style={styles.filterTabs}>
        {['Stocks', 'F&O', 'Baskets'].map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.filterTab, tab === t && styles.activeFilter]}
            onPress={() => setTab(t)}>
            <Text style={[styles.filterText, tab === t && styles.activeFilterText]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {HOME_RESEARCH.map(r => (
          <TouchableOpacity
            key={r.name}
            style={styles.researchCard}
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate('ResearchDetail', {
                call: {
                  symbol: r.name,
                  contract: r.sub,
                  price: r.price,
                  change: r.change,
                  up: r.up,
                  target: r.target,
                  analyst: 'Manish Mehta',
                  type: 'Options Call',
                  rationale: 'Price action shows strong momentum above the 20-DMA with rising open interest and positive sector cues.',
                },
              })
            }>
            <StockLogo text={r.logo} bg={r.bg} fg={r.fg} />
            <Text style={styles.stockSymbol} numberOfLines={1}>
              {r.name}
            </Text>
            <Text style={styles.researchSub}>{r.sub}</Text>
            <Text style={[styles.stockPrice, { color: r.up ? colors.success : colors.error }]}>
              {r.price} {r.up ? '▲' : '▼'}
            </Text>
            <Text style={styles.stockChange}>{r.change}</Text>
            <View style={styles.researchDivider} />
            <Text style={styles.researchTarget}>
              Target left: <Text style={styles.stockNoteValue}>{r.target}</Text>
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const IposSection = ({ navigation }: any) => (
  <View style={styles.section}>
    <SectionHeader title="Open IPOs" onViewAll={() => navigation.navigate('IpoList')} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {HOME_OPEN_IPOS.map(ipo => (
        <TouchableOpacity
          key={ipo.name}
          style={styles.ipoCard}
          activeOpacity={0.8}
          onPress={() =>
            navigation.navigate('IpoDetail', {
              ipo: {
                id: ipo.name,
                name: ipo.name.replace('...', '') + ' Limited',
                tag: ipo.tag,
                status: 'Open',
                priceBand: '₹418 - ₹440',
                lot: '34 Shares',
                issueSize: '₹1,200 Cr',
                dates: '08 Dec - 10 Dec 2026',
                subscription: '0.28x',
                logo: ipo.logo,
                bg: ipo.bg,
                fg: ipo.fg,
                about: 'The company is engaged in manufacturing and technology solutions with a pan-India presence. Proceeds from the issue will be used for capacity expansion, debt repayment and general corporate purposes.',
                revenue: '₹842 Cr',
                pat: '₹96 Cr',
              },
            })
          }>
          <StockLogo text={ipo.logo} bg={ipo.bg} fg={ipo.fg} />
          <Text style={styles.ipoName} numberOfLines={1}>
            {ipo.name}
          </Text>
          <View style={styles.ipoTag}>
            <Text style={styles.ipoTagText}>{ipo.tag}</Text>
          </View>
          <Text style={styles.ipoSub}>
            Subscribed : <Text style={styles.ipoSubValue}>{ipo.sub.split(': ')[1]}</Text>
          </Text>
          <View style={styles.ipoFooter}>
            <Text style={styles.ipoClosing}>🕒 {ipo.closing}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
);

const CommoditiesSection = ({ navigation, live = true }: any) => (
  <View style={styles.section}>
    <SectionHeader title="Top Commodities" live={live} onViewAll={() => navigation.navigate('Watchlist')} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {HOME_COMMODITIES.map(c => (
        <TouchableOpacity
          key={`${c.name}-${c.exchange}`}
          style={styles.commodityCard}
          activeOpacity={0.8}
          onPress={() =>
            navigation.navigate('StockDetail', {
              symbol: c.name.toUpperCase().replace(' ', ''),
              exchange: c.exchange,
              price: c.price,
              change: c.change,
              up: c.up,
            })
          }>
          <View style={styles.commodityIconCircle}>
            <Text style={styles.commodityIcon}>{c.icon}</Text>
          </View>
          <Text style={styles.stockSymbol}>{c.name}</Text>
          <View style={styles.exchangePill}>
            <Text style={styles.exchangePillText}>{c.exchange}</Text>
          </View>
          <Text style={[styles.stockPrice, { color: c.up ? colors.success : colors.error }]}>
            {c.price} {c.up ? '▲' : '▼'}
          </Text>
          <Text style={styles.stockChange}>{c.change}</Text>
          <View style={styles.commodityFooter}>
            <Text style={styles.commodityFooterText}>{c.footer}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
);

const NewsSection = ({ navigation }: any) => {
  const { getQuote } = useMarketData();
  const { HOME_NEWS } = useStockLists();
  return (
    <View style={styles.section}>
      <SectionHeader title="Stocks in the News" onViewAll={() => navigation.navigate('TrendingNews')} />
      {HOME_NEWS.map(item => {
        const view = liveStockView(item, getQuote(item.symbol));
        return (
          <View key={item.symbol} style={styles.newsRow}>
            <StockLogo text={item.logo} bg={item.bg} fg={item.fg} size={44} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.newsSymbol}>{item.symbol}</Text>
              <Text style={styles.newsSource}>{item.source}</Text>
              <Text style={styles.newsHeadline} numberOfLines={2}>
                {item.headline}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('StockDetail', {
                    symbol: item.symbol,
                    price: view.price,
                    change: view.change,
                    up: view.up,
                  })
                }>
                <Text style={styles.newsReadMore}>Read More ›</Text>
              </TouchableOpacity>
            </View>
            <View style={{ alignItems: 'flex-end', marginLeft: 8, maxWidth: 110 }}>
              <Text style={[styles.newsPrice, { color: view.up ? colors.success : colors.error }]}>
                {view.price} {view.up ? '▲' : '▼'}
              </Text>
              <Text style={styles.newsChange}>{view.change}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const BestEtfSection = ({ navigation }: any) => {
  const { HOME_BEST_ETFS } = useStockLists();
  if (!HOME_BEST_ETFS.length) return null;
  return (
    <View style={styles.section}>
      <SectionHeader title="Find the Best ETF for You" onViewAll={() => navigation.navigate('Search', { filter: 'ETFs' })} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {HOME_BEST_ETFS.map((s, i) => (
          <StockCard key={`${s.symbol}-${i}`} stock={s} navigation={navigation} />
        ))}
      </ScrollView>
    </View>
  );
};

const TradingSignalsSection = ({ navigation }: any) => {
  const { getQuote } = useMarketData();
  const { HOME_TRADING_SIGNALS } = useStockLists();
  return (
    <View style={styles.section}>
      <SectionHeader title="Trading Signals" live onViewAll={() => navigation.navigate('Watchlist')} />
      {HOME_TRADING_SIGNALS.map(sig => {
        const view = liveStockView(sig, getQuote(sig.symbol));
        return (
          <TouchableOpacity
            key={sig.symbol}
            style={styles.signalRow}
            onPress={() =>
              navigation.navigate('StockDetail', {
                symbol: sig.symbol,
                exchange: 'NSE',
                price: view.price,
                change: view.change,
                up: view.up,
              })
            }>
            <View style={[styles.signalIcon, { backgroundColor: sig.iconBg }]}>
              <Text style={{ color: sig.iconColor, fontSize: 18 }}>{sig.icon}</Text>
              <Text style={[styles.signalStance, { color: sig.iconColor }]}>{sig.stance}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.signalSymbol}>{sig.symbol}</Text>
              <Text style={styles.signalPattern}>{sig.pattern}</Text>
              <Text style={styles.signalFrame}>{sig.frame}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.stockPrice, { color: view.up ? '#2fd6a3' : colors.error }]}>
                {view.price} {view.up ? '▲' : '▼'}
              </Text>
              <Text style={styles.stockChange}>{view.change}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const PreMarketSection = ({ navigation }: any) => (
  <View style={styles.section}>
    <SectionHeader title="Pre-Market Insights" onViewAll={() => navigation.navigate('PreMarketDetail')} />
    <View style={styles.giftRow}>
      <Text style={styles.giftLabel}>GIFT NIFTY ●</Text>
      <Text style={styles.giftValue}>
        ₹26,214.50  <Text style={styles.indexUp}>+₹210.00 (+0.81%)</Text>
      </Text>
    </View>
    <View style={styles.preMarketCards}>
      <TouchableOpacity style={styles.preMarketCard} onPress={() => navigation.navigate('IndicesInsight')}>
        <Text style={styles.preMarketIcon}>🧭</Text>
        <Text style={styles.preMarketCardText}>Indices Insight</Text>
        <Text style={styles.preMarketChevron}>›</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.preMarketCard} onPress={() => navigation.navigate('TrendingNews')}>
        <Text style={styles.preMarketIcon}>📰</Text>
        <Text style={styles.preMarketCardText}>Trending News</Text>
        <Text style={styles.preMarketChevron}>›</Text>
      </TouchableOpacity>
    </View>
  </View>
);

const LearningSection = ({ navigation }: any) => (
  <View style={styles.section}>
    <SectionHeader title="Market Learning Sessions" onViewAll={() => navigation.navigate('MarketLearning')} />
    <TouchableOpacity style={styles.learningCard} activeOpacity={0.85} onPress={() => navigation.navigate('MarketLearning')}>
      <View style={styles.learningThumb}>
        <View style={styles.learningPlay}>
          <Text style={styles.learningPlayText}>▶</Text>
        </View>
        <View style={styles.learningStats}>
          <View style={styles.learningStatPill}>
            <Text style={styles.learningStatText}>👁 27.2k</Text>
          </View>
          <View style={styles.learningStatPill}>
            <Text style={styles.learningStatText}>💬 11.6k</Text>
          </View>
        </View>
      </View>
      <View style={styles.learningContent}>
        <View style={styles.livePill}>
          <Text style={styles.livePillText}>● LIVE</Text>
        </View>
        <Text style={styles.learningTitle}>F&O Learning Session (Hindi)</Text>
        <Text style={styles.learningWith}>with</Text>
        <Text style={styles.learningInstructor}>Rajit Rajoriya</Text>
      </View>
    </TouchableOpacity>
    <View style={styles.pagerDots}>
      <View style={styles.pagerDotActive} />
      <View style={styles.pagerDot} />
    </View>
  </View>
);

const PRODUCT_ROUTES: Record<string, { route: string; params?: any }> = {
  IPO: { route: 'IpoList' },
  Commodity: { route: 'Main', params: { screen: 'Home' } },
  'Pro Insight': { route: 'ProInsight' },
  'Pay Later': { route: 'PayLaterMTF' },
  ETF: { route: 'Search', params: { filter: 'ETFs' } },
  'Stock SIP': { route: 'StockSip' },
  Bonds: { route: 'Bonds' },
  'US Stocks': { route: 'UsStocks' },
  Baskets: { route: 'InvestmentBaskets' },
  Calculators: { route: 'Calculators' },
};

/* -------------------------------------------------------------------------- */
/*                      WEALTH SECTIONS (BONDS / US STOCKS)                   */
/* -------------------------------------------------------------------------- */

const BondsSection = ({ navigation }: any) => (
  <View style={styles.section}>
    <SectionHeader title="Corporate Bonds" live onViewAll={() => navigation.navigate('Bonds')} />
    <Text style={styles.wealthSub}>
      Earn up to 12% p.a. with regular interest payouts • Min. investment ₹1,000
    </Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {BONDS.map(bond => (
        <TouchableOpacity
          key={bond.id}
          style={styles.bondCard}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('BondDetail', { bond })}>
          <View style={styles.bondCardTop}>
            <View style={styles.bondLogo}>
              <Text style={styles.bondLogoText}>{bond.issuer.charAt(0)}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.bondName} numberOfLines={1}>
                {bond.name}
              </Text>
              <Text style={styles.bondIssuer} numberOfLines={1}>
                {bond.rating} • {bond.type}
              </Text>
            </View>
          </View>
          <Text style={styles.bondYtm}>{bond.ytm}%</Text>
          <Text style={styles.bondYtmLabel}>Indicative YTM p.a.</Text>
          <View style={styles.bondMetaRow}>
            <Text style={styles.bondMeta}>{bond.payout} payout</Text>
            <Text style={styles.bondMeta}>Min. ₹{bond.min.toLocaleString('en-IN')}</Text>
          </View>
          <Text style={styles.bondCta}>Invest Now ›</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
);

const UsStocksSection = ({ navigation }: any) => (
  <View style={styles.section}>
    <SectionHeader title="US Stocks" onViewAll={() => navigation.navigate('UsStocks')} />
    <TouchableOpacity
      style={styles.usBanner}
      activeOpacity={0.85}
      onPress={() => navigation.navigate('UsStocks')}>
      <View style={{ flex: 1 }}>
        <Text style={styles.usBannerTitle}>🇺🇸 Invest in US Stocks from $1</Text>
        <Text style={styles.usBannerSub}>
          Fractional shares of Apple, Microsoft, Nvidia & 5,000+ US companies
        </Text>
      </View>
      <Text style={styles.usBannerArrow}>›</Text>
    </TouchableOpacity>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {US_STOCKS.slice(0, 6).map(s => (
        <TouchableOpacity
          key={s.symbol}
          style={styles.usCard}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('UsStockDetail', { stock: s })}>
          <View style={[styles.usLogo, { backgroundColor: s.bg }]}>
            <Text style={[styles.usLogoText, { color: s.fg || '#fff' }]}>{s.logo}</Text>
          </View>
          <Text style={styles.usSymbol}>{s.symbol}</Text>
          <Text style={styles.usName} numberOfLines={1}>
            {s.name}
          </Text>
          <Text style={styles.usPrice}>${s.price.toFixed(2)}</Text>
          <Text style={[styles.usChange, { color: s.up ? colors.success : colors.error }]}>
            {s.up ? '+' : '-'}
            {s.changePct.toFixed(2)}%
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
);

const StocksFeed = ({ navigation }: any) => {
  const {
    HOME_INTERESTED,
    HOME_TOP_MOVERS,
    HOME_MOST_BOUGHT,
    HOME_SIMILAR,
    HOME_TOP_INTRADAY,
    HOME_LARGE_CAP,
    HOME_AFFORDABLE,
    HOME_TOP_PERFORMERS,
    HOME_RSI_OVERSOLD,
    HOME_RSI_OVERBOUGHT,
    HOME_ACTIVE_VOLUME,
    HOME_ACTIVE_VALUE,
    HOME_POPULAR_COMPANIES,
    HOME_TRENDING_ETFS,
    HOME_ETFS_BY_ANGEL,
    HOME_MTF,
  } = useStockLists();
  return (
  <>
    <IndicesStrip />
    <SipBanner onPress={() => navigation.navigate('SipSetup', { name: MUTUAL_FUNDS[0].name, mode: 'SIP', minSip: MUTUAL_FUNDS[0].minSip, returns: MUTUAL_FUNDS[0].returns })} />

    <StockSection title="Stocks You're Interested In" stocks={HOME_INTERESTED} navigation={navigation} />

    {/* Top Movers */}
    <View style={styles.section}>
      <SectionHeader title="Top Movers" onViewAll={() => navigation.navigate('Watchlist')} />
      <View style={styles.filterTabs}>
        <TouchableOpacity style={[styles.filterTab, styles.activeFilter]}>
          <Text style={styles.activeFilterText}>Gainers</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.filterTab}>
          <Text style={styles.filterText}>Losers</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.filterTab}>
          <Text style={styles.filterText}>Large Cap</Text>
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {HOME_TOP_MOVERS.map((s, i) => (
          <StockCard key={`${s.symbol}-${i}`} stock={s} navigation={navigation} />
        ))}
      </ScrollView>
    </View>

    <StockSection title="Most Bought" stocks={HOME_MOST_BOUGHT} navigation={navigation} />
    <StockSection title="Similar to POLYCAB" stocks={HOME_SIMILAR} navigation={navigation} />

    {/* Products */}
    <View style={styles.section}>
      <SectionHeader title="Products" onViewAll={() => navigation.navigate('ProductDrawer')} />
      <View style={styles.productsRow}>
        {PRODUCT_ICONS.map(p => (
          <TouchableOpacity
            key={p.label}
            style={styles.productItem}
            onPress={() => {
              const dest = PRODUCT_ROUTES[p.label];
              if (dest) navigation.navigate(dest.route, dest.params);
            }}>
            <View style={styles.productIconWrap}>
              <Text style={styles.productIcon}>{p.icon}</Text>
              {!!p.badge && (
                <View style={[styles.productBadge, p.badge === 'New' && styles.productBadgeNew]}>
                  <Text style={styles.productBadgeText}>{p.badge}</Text>
                </View>
              )}
            </View>
            <Text style={styles.productLabel}>{p.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>

    <BondsSection navigation={navigation} />
    <UsStocksSection navigation={navigation} />

    <ProInsightBanner onPress={() => navigation.navigate('ProInsight')} />
    <StockSection title="Top Intraday" stocks={HOME_TOP_INTRADAY} navigation={navigation} />

    <ProPlusBanner onPress={() => navigation.navigate('BrokerageCharges')} />
    <ResearchSection navigation={navigation} />
    <StockSection title="Trending ETFs" stocks={HOME_TRENDING_ETFS} navigation={navigation} />
    <IposSection navigation={navigation} />
    <StockSection title="RSI Oversold" stocks={HOME_RSI_OVERSOLD} navigation={navigation} />
    <StockSection title="RSI Overbought" stocks={HOME_RSI_OVERBOUGHT} navigation={navigation} />
    <StockSection title="Most Active by Volume" stocks={HOME_ACTIVE_VOLUME} navigation={navigation} />
    <StockSection title="Most Active by Value" stocks={HOME_ACTIVE_VALUE} navigation={navigation} />

    <View style={styles.askAngelWrap}>
      <AskAngelBanner onPress={() => navigation.navigate('AskAngel')} />
    </View>

    <StockSection title="Large Cap Leaders" stocks={HOME_LARGE_CAP} navigation={navigation} />
    <StockSection title="Affordable Stocks" stocks={HOME_AFFORDABLE} navigation={navigation} />
    <StockSection title="Top Performers" stocks={HOME_TOP_PERFORMERS} navigation={navigation} />
    <NewsSection navigation={navigation} />
    <CommoditiesSection navigation={navigation} />
    <StockSection title="Popular Companies" stocks={HOME_POPULAR_COMPANIES} navigation={navigation} />
    <StockSection title="Buy Up to 5x with Pay Later (MTF)" stocks={HOME_MTF} navigation={navigation} />
    <BestEtfSection navigation={navigation} />
    <TradingSignalsSection navigation={navigation} />

    <RewardsRow navigation={navigation} />
    <StockSection title="ETFs By Angel One" stocks={HOME_ETFS_BY_ANGEL} navigation={navigation} />
    <PreMarketSection navigation={navigation} />
    <ToolsRow navigation={navigation} />
    <LearningSection navigation={navigation} />
    <SavingsFooter />
  </>
  );
};

/* -------------------------------------------------------------------------- */
/*                          F&O / MF / COMMODITY TABS                         */
/* -------------------------------------------------------------------------- */

const Fnofeed = ({ navigation }: any) => {
  const { HOME_TOP_INTRADAY, HOME_TOP_PERFORMERS, HOME_ACTIVE_VALUE } = useStockLists();
  return (
  <>
    <IndicesStrip />
    <View style={styles.section}>
      <SectionHeader title="Option Chain" onViewAll={() => navigation.navigate('OptionChain')} />
      <View style={styles.fnoQuickRow}>
        <TouchableOpacity style={styles.fnoQuickCard} onPress={() => navigation.navigate('OptionChain')}>
          <Text style={styles.fnoQuickIcon}>⛓️</Text>
          <Text style={styles.fnoQuickTitle}>Option Chain</Text>
          <Text style={styles.fnoQuickSubtitle}>NIFTY • 08 Dec expiry</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.fnoQuickCard} onPress={() => navigation.navigate('Chart')}>
          <Text style={styles.fnoQuickIcon}>📊</Text>
          <Text style={styles.fnoQuickTitle}>Charts</Text>
          <Text style={styles.fnoQuickSubtitle}>NIFTY • SENSEX live</Text>
        </TouchableOpacity>
      </View>
    </View>
    <TouchableOpacity
      style={styles.scalperBanner}
      activeOpacity={0.85}
      onPress={() => navigation.navigate('ScalperMode')}>
      <View style={{ flex: 1 }}>
        <Text style={styles.scalperBannerTitle}>⚡ Scalper Mode — Trade One</Text>
        <Text style={styles.scalperBannerSub}>
          One-click options trading with auto SL/TG, seconds charts & live P&L
        </Text>
      </View>
      <Text style={styles.scalperBannerCta}>OPEN ›</Text>
    </TouchableOpacity>
    <ResearchSection navigation={navigation} />
    <StockSection title="Top Intraday" stocks={HOME_TOP_INTRADAY} navigation={navigation} />
    <StockSection title="Top Performers" stocks={HOME_TOP_PERFORMERS} navigation={navigation} />
    <View style={styles.askAngelWrap}>
      <AskAngelBanner onPress={() => navigation.navigate('AskAngel')} />
    </View>
    <StockSection title="Most Active by Value" stocks={HOME_ACTIVE_VALUE} navigation={navigation} />
    <SavingsFooter />
  </>
  );
};

const MutualFundsFeed = ({ navigation }: any) => {
  const { HOME_TRENDING_ETFS, HOME_ETFS_BY_ANGEL } = useStockLists();
  return (
  <>
    <SipBanner onPress={() => navigation.navigate('SipSetup', { name: MUTUAL_FUNDS[0].name, mode: 'SIP', minSip: MUTUAL_FUNDS[0].minSip, returns: MUTUAL_FUNDS[0].returns })} />
    <View style={styles.section}>
      <SectionHeader title="Explore Mutual Funds" onViewAll={() => navigation.navigate('Search', { filter: 'Mutual Funds' })} />
      <View style={styles.mfListCard}>
        <View style={styles.mfListHeader}>
          <Text style={styles.mfListCount}>1,650 Funds</Text>
          <Text style={styles.mfSortText}>3Y Return ↔</Text>
        </View>
        {MUTUAL_FUNDS.map((fund, idx) => (
          <TouchableOpacity
            key={idx}
            style={[styles.mfRow, idx === MUTUAL_FUNDS.length - 1 && { borderBottomWidth: 0 }]}
            onPress={() =>
              navigation.navigate('MutualFundDetail', {
                name: fund.name,
                category: fund.category,
                minSip: fund.minSip,
                investors: fund.investors,
                returns: fund.returns,
              })
            }>
            <View style={styles.mfLogo}>
              <Text style={styles.mfLogoText}>{fund.name.charAt(0)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.mfCategory}>{fund.category}</Text>
              <Text style={styles.mfName}>{fund.name}</Text>
              <Text style={styles.mfMeta}>
                Min. SIP {fund.minSip} • {fund.investors}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.mfReturn}>{fund.returns}</Text>
              <Text style={styles.mfReturnSub}>per year</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
    <RewardsRow navigation={navigation} />
    <StockSection title="Trending ETFs" stocks={HOME_TRENDING_ETFS} navigation={navigation} />
    <StockSection title="ETFs By Angel One" stocks={HOME_ETFS_BY_ANGEL} navigation={navigation} />
    <SavingsFooter />
  </>
  );
};

const CommodityFeed = ({ navigation }: any) => {
  const { HOME_POPULAR_COMPANIES, HOME_TOP_PERFORMERS } = useStockLists();
  return (
  <>
    <TouchableOpacity
      style={styles.scalperBanner}
      activeOpacity={0.85}
      onPress={() => navigation.navigate('Currencies')}>
      <View style={{ flex: 1 }}>
        <Text style={styles.scalperBannerTitle}>💱 Currency Derivatives</Text>
        <Text style={styles.scalperBannerSub}>
          Trade USDINR, EURINR, GBPINR & JPYINR futures and options on NSE
        </Text>
      </View>
      <Text style={styles.scalperBannerCta}>TRADE ›</Text>
    </TouchableOpacity>
    <CommoditiesSection navigation={navigation} />
    <StockSection title="Popular Companies" stocks={HOME_POPULAR_COMPANIES} navigation={navigation} />
    <ProPlusBanner onPress={() => navigation.navigate('BrokerageCharges')} />
    <StockSection title="Top Performers" stocks={HOME_TOP_PERFORMERS} navigation={navigation} />
    <RewardsRow navigation={navigation} />
    <ToolsRow navigation={navigation} />
    <SavingsFooter />
  </>
  );
};

/* -------------------------------------------------------------------------- */
/*                                  SCREEN                                    */
/* -------------------------------------------------------------------------- */

const HomeScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Stocks');

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.headerSide}
            onPress={() => navigation.navigate('ProductDrawer')}>
            <Text style={styles.productsIcon}>▦</Text>
            <Text style={styles.headerSideLabel}>Products</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.searchBar}
            onPress={() => navigation.navigate('Search')}>
            <Text style={styles.searchIcon}>🔍</Text>
            <Text style={styles.searchText} numberOfLines={1}>
              Search for Niftybees, ITBEES
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerSide}
            onPress={() => navigation.navigate('Profile')}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarGlyph}>👤</Text>
              <View style={styles.notificationDot} />
            </View>
            <Text style={styles.headerSideLabel}>Profile</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabs}>
          {HOME_TABS.map(t => (
            <TouchableOpacity key={t} style={styles.tabItem} onPress={() => setTab(t)}>
              <View>
                <Text style={[styles.tabText, tab === t && styles.activeTab]}>{t}</Text>
                {t === 'Mutual Funds' && (
                  <View style={styles.tabBadge}>
                    <Text style={styles.tabBadgeText}>₹10</Text>
                  </View>
                )}
              </View>
              {tab === t && <View style={styles.activeIndicator} />}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {tab === 'Stocks' && <StocksFeed navigation={navigation} />}
        {tab === 'F&O' && <Fnofeed navigation={navigation} />}
        {tab === 'Mutual Funds' && <MutualFundsFeed navigation={navigation} />}
        {tab === 'Commodity' && <CommodityFeed navigation={navigation} />}
      </ScrollView>
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                                  STYLES                                    */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  header: { paddingHorizontal: 14, paddingTop: 8, backgroundColor: '#181b24', paddingBottom: 4 },
  headerTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  headerSide: { alignItems: 'center', width: 56 },
  productsIcon: { color: colors.text, fontSize: 22, lineHeight: 24 },
  headerSideLabel: { color: colors.secondaryText, fontSize: 11, marginTop: 2 },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1d212b',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    marginHorizontal: 8,
    borderWidth: 1,
    borderColor: '#2c3342',
  },
  searchIcon: { fontSize: 14, marginRight: 8 },
  searchText: { color: colors.secondaryText, fontSize: 14, flex: 1 },
  avatarCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#2b2f3a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGlyph: { fontSize: 15 },
  notificationDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.error,
    borderWidth: 1,
    borderColor: '#181b24',
  },
  tabs: { flexDirection: 'row', justifyContent: 'space-between' },
  tabItem: { alignItems: 'center', paddingHorizontal: 4 },
  tabText: { color: colors.secondaryText, fontSize: 15, paddingBottom: 8 },
  activeTab: { color: colors.accent, fontWeight: 'bold' },
  activeIndicator: { height: 2.5, backgroundColor: colors.accent, width: '100%', borderRadius: 2 },
  tabBadge: {
    position: 'absolute',
    top: -8,
    right: -18,
    backgroundColor: '#e8544f',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  tabBadgeText: { color: '#fff', fontSize: 9, fontWeight: 'bold' },
  scrollContent: { paddingBottom: 12 },

  /* Indices strip */
  indicesStrip: {
    flexDirection: 'row',
    backgroundColor: '#181b24',
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 2,
  },
  indexItem: { flex: 1 },
  indexBorder: { borderLeftWidth: 1, borderLeftColor: '#2c3342', paddingLeft: 12, marginLeft: 12 },
  indexTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  indexTitle: { color: colors.secondaryText, fontSize: 12, fontWeight: '600' },
  expiryPill: { backgroundColor: '#14342c', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  expiryText: { color: '#4fd1c5', fontSize: 9, fontWeight: '600' },
  indexValueRow: { fontSize: 12 },
  indexValue: { color: colors.text, fontSize: 13, fontWeight: '700' },
  indexUp: { color: '#2fd6a3', fontSize: 11 },

  /* SIP banner */
  sipBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    marginHorizontal: 14,
    marginVertical: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a3040',
  },
  sipIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: '#1d2540',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sipIconText: { color: '#f5c542', fontSize: 12, fontWeight: 'bold' },
  sipTitle: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 3 },
  sipLink: { color: colors.accent, fontSize: 12, fontWeight: '600' },

  /* Sections */
  section: { paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: 6, borderTopColor: '#181b24' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
  viewAll: { color: colors.accent, fontSize: 13, fontWeight: '500' },
  livePill: {
    backgroundColor: '#14342c',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginLeft: 10,
  },
  livePillText: { color: '#4fd1c5', fontSize: 10, fontWeight: 'bold' },

  /* Stock cards */
  stockCard: {
    backgroundColor: '#1b1f28',
    width: 142,
    padding: 14,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  stockLogo: { alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  stockLogoText: { fontWeight: 'bold', fontSize: 15 },
  stockLogoTextSmall: { fontSize: 9 },
  stockSymbol: { color: colors.text, fontWeight: '600', fontSize: 14, marginBottom: 8 },
  stockPrice: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  stockChange: { color: colors.secondaryText, fontSize: 11 },
  stockNote: { color: colors.secondaryText, fontSize: 11 },
  stockNoteValue: { color: colors.text, fontWeight: '700' },

  /* Filters */
  filterTabs: { flexDirection: 'row', marginBottom: 14 },
  filterTab: {
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#2c3342',
  },
  activeFilter: { borderColor: colors.accent, backgroundColor: '#1d2540' },
  activeFilterText: { color: colors.accent, fontWeight: '600', fontSize: 13 },
  filterText: { color: colors.secondaryText, fontSize: 13 },

  /* Ask Angel */
  askAngelWrap: { paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 6, borderTopColor: '#181b24' },
  askAngel: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#191c2e',
    borderWidth: 1,
    borderColor: '#5b5bd6',
  },
  askAngelIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2d2f6b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  askAngelIcon: { color: '#9d9dff', fontSize: 20 },
  askAngelTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold' },
  askAngelSubtitle: { color: colors.secondaryText, fontSize: 12, marginTop: 2 },

  /* Products */
  productsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  productItem: { width: '25%', alignItems: 'center', marginBottom: 18 },
  productIconWrap: { position: 'relative', marginBottom: 8 },
  productIcon: { fontSize: 28, color: colors.text },
  productBadge: {
    position: 'absolute',
    top: -6,
    right: -16,
    backgroundColor: colors.error,
    borderRadius: 9,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  productBadgeNew: { backgroundColor: '#f0564a', right: -22 },
  productBadgeText: { color: '#fff', fontSize: 9, fontWeight: 'bold' },
  productLabel: { color: colors.text, fontSize: 12, textAlign: 'center' },

  /* Pro Insight banner */
  proInsightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 14,
    marginVertical: 12,
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    padding: 16,
    overflow: 'hidden',
  },
  proInsightBlue: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '26%',
    backgroundColor: '#3d5afe',
  },
  proInsightCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  proInsightEmoji: { fontSize: 28 },
  proInsightTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', marginBottom: 4 },
  proInsightSubtitle: { color: colors.secondaryText, fontSize: 12, lineHeight: 17, marginBottom: 10 },
  proInsightBtn: {
    alignSelf: 'flex-end',
    backgroundColor: colors.accent,
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  proInsightBtnText: { color: colors.text, fontSize: 11, fontWeight: 'bold' },

  /* Pro Plus banner */
  proPlusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    marginHorizontal: 14,
    marginVertical: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a3040',
  },
  proPlusBadge: { width: 48, alignItems: 'center' },
  proPlusCrown: { fontSize: 26 },
  proPlusTag: {
    backgroundColor: '#5b3fd6',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginTop: -4,
  },
  proPlusTagText: { color: '#fff', fontSize: 7, fontWeight: 'bold' },
  proPlusTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', marginBottom: 3 },
  proPlusSubtitle: { color: colors.secondaryText, fontSize: 12 },
  chevron: { color: colors.accent, fontSize: 24, marginLeft: 8 },

  /* Research cards */
  researchCard: {
    backgroundColor: '#1b1f28',
    width: 142,
    padding: 14,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  researchSub: { color: colors.secondaryText, fontSize: 11, marginTop: -4, marginBottom: 8 },
  researchDivider: { height: 1, backgroundColor: '#2c3342', marginVertical: 10 },
  researchTarget: { color: colors.secondaryText, fontSize: 11 },

  /* IPO cards */
  ipoCard: {
    backgroundColor: '#1b1f28',
    width: 150,
    padding: 14,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  ipoName: { color: colors.text, fontSize: 14, fontWeight: '600', marginBottom: 8 },
  ipoTag: { alignSelf: 'flex-start', backgroundColor: '#252b37', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginBottom: 8 },
  ipoTagText: { color: colors.secondaryText, fontSize: 9, fontWeight: 'bold' },
  ipoSub: { color: colors.secondaryText, fontSize: 11, marginBottom: 12 },
  ipoSubValue: { color: colors.text, fontWeight: '700' },
  ipoFooter: { backgroundColor: '#12151c', borderRadius: 8, paddingVertical: 7, alignItems: 'center' },
  ipoClosing: { color: colors.text, fontSize: 10, fontWeight: '600' },

  /* Commodities */
  commodityCard: {
    backgroundColor: '#1b1f28',
    width: 150,
    padding: 14,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  commodityIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#dfe6f5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  commodityIcon: { fontSize: 20 },
  exchangePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#252b37',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: 8,
  },
  exchangePillText: { color: colors.secondaryText, fontSize: 9, fontWeight: 'bold' },
  commodityFooter: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#2c3342',
    paddingTop: 8,
  },
  commodityFooterText: { color: colors.text, fontSize: 10, fontWeight: '600' },

  /* News */
  newsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#232833',
  },
  newsSymbol: { color: colors.text, fontSize: 15, fontWeight: '700' },
  newsSource: { color: colors.secondaryText, fontSize: 11, marginTop: 2, marginBottom: 4 },
  newsHeadline: { color: colors.text, fontSize: 12, lineHeight: 17 },
  newsReadMore: { color: colors.accent, fontSize: 12, fontWeight: '600', marginTop: 6 },
  newsPrice: { fontSize: 14, fontWeight: '700', textAlign: 'right' },
  newsChange: { color: colors.secondaryText, fontSize: 11, marginTop: 4, textAlign: 'right' },

  /* Trading signals */
  signalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#232833',
  },
  signalIcon: {
    width: 54,
    height: 54,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signalStance: { fontSize: 9, fontWeight: '700', marginTop: 2 },
  signalSymbol: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 2 },
  signalPattern: { color: colors.secondaryText, fontSize: 12, marginBottom: 2 },
  signalFrame: { color: colors.secondaryText, fontSize: 11 },

  /* Rewards + Refer */
  rewardsRow: { flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 6, borderTopColor: '#181b24' },
  rewardCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    padding: 12,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  rewardIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2a2a52',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  rewardIcon: { fontSize: 18 },
  rewardBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardBadgeText: { color: '#fff', fontSize: 9, fontWeight: 'bold' },
  rewardTitle: { color: colors.text, fontSize: 12, fontWeight: '600', flex: 1 },

  /* Pre-market */
  giftRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
  },
  giftLabel: { color: colors.text, fontSize: 13, fontWeight: '700' },
  giftValue: { color: '#2fd6a3', fontSize: 13, fontWeight: '600' },
  preMarketCards: { flexDirection: 'row' },
  preMarketCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 10,
    padding: 12,
    marginRight: 8,
  },
  preMarketIcon: { fontSize: 18, marginRight: 8 },
  preMarketCardText: { color: colors.text, fontSize: 12, fontWeight: '600', flex: 1 },
  preMarketChevron: { color: colors.secondaryText, fontSize: 16 },

  /* Tools */
  toolsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderTopWidth: 6,
    borderTopColor: '#181b24',
  },
  toolItem: { alignItems: 'center', flex: 1 },
  toolIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1b1f28',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  toolIcon: { fontSize: 18 },
  toolLabel: { color: colors.text, fontSize: 11, textAlign: 'center' },

  /* Market learning */
  learningCard: {
    flexDirection: 'row',
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#252b37',
  },
  learningThumb: {
    width: 120,
    height: 150,
    backgroundColor: '#d9d2c7',
    justifyContent: 'space-between',
    padding: 8,
  },
  learningPlay: {
    alignSelf: 'flex-end',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#3d5afe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  learningPlayText: { color: '#fff', fontSize: 12 },
  learningStats: { flexDirection: 'row', justifyContent: 'space-between' },
  learningStatPill: { backgroundColor: '#fff', borderRadius: 5, paddingHorizontal: 5, paddingVertical: 2 },
  learningStatText: { color: '#111', fontSize: 9, fontWeight: '700' },
  learningContent: { flex: 1, padding: 14 },
  learningTitle: { color: colors.text, fontSize: 17, fontWeight: 'bold', lineHeight: 24, marginTop: 10 },
  learningWith: { color: colors.secondaryText, fontSize: 12, marginTop: 14 },
  learningInstructor: { color: colors.text, fontSize: 14, fontWeight: '600', marginTop: 4 },
  pagerDots: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  pagerDotActive: { width: 18, height: 4, borderRadius: 2, backgroundColor: colors.accent, marginRight: 6 },
  pagerDot: { width: 6, height: 4, borderRadius: 2, backgroundColor: '#3a4152' },

  /* Footer */
  savingsSection: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 14, borderTopWidth: 6, borderTopColor: '#181b24' },
  savingsLogo: { color: '#6b7280', fontSize: 26, fontWeight: 'bold' },
  savingsTagline: { color: '#6b7280', fontSize: 34, fontWeight: 'bold', fontStyle: 'italic', marginTop: -8 },
  savingsDivider: { height: 1, backgroundColor: '#2c3342', alignSelf: 'stretch', marginVertical: 16 },
  certText: { color: colors.secondaryText, fontSize: 11 },

  /* F&O quick cards */
  fnoQuickRow: { flexDirection: 'row' },
  fnoQuickCard: {
    flex: 1,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    padding: 14,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  fnoQuickIcon: { fontSize: 22, marginBottom: 8 },
  fnoQuickTitle: { color: colors.text, fontSize: 14, fontWeight: '700', marginBottom: 4 },
  fnoQuickSubtitle: { color: colors.secondaryText, fontSize: 11 },

  /* Mutual fund list (home tab) */
  mfListCard: { backgroundColor: '#1b1f28', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#252b37' },
  mfListHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  mfListCount: { color: colors.secondaryText, fontSize: 13 },
  mfSortText: { color: colors.accent, fontSize: 13 },
  mfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#2c3342',
  },
  mfLogo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e74c3c',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  mfLogoText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  mfCategory: { color: colors.secondaryText, fontSize: 11, marginBottom: 3 },
  mfName: { color: colors.text, fontSize: 14, fontWeight: '600', marginBottom: 4 },
  mfMeta: { color: colors.secondaryText, fontSize: 11 },
  mfReturn: { color: colors.text, fontSize: 15, fontWeight: 'bold' },
  mfReturnSub: { color: colors.secondaryText, fontSize: 10 },

  /* Wealth sections (bonds / US stocks / banners) */
  wealthSub: { color: colors.secondaryText, fontSize: 12, marginTop: -4, marginBottom: 10 },
  bondCard: {
    width: 210,
    backgroundColor: '#1b1f28',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 14,
    marginRight: 12,
  },
  bondCardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  bondLogo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#22303f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bondLogoText: { color: '#8fb8ff', fontSize: 13, fontWeight: 'bold' },
  bondName: { color: colors.text, fontSize: 13, fontWeight: '700' },
  bondIssuer: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
  bondYtm: { color: colors.success, fontSize: 24, fontWeight: 'bold' },
  bondYtmLabel: { color: colors.secondaryText, fontSize: 10, marginTop: 2, marginBottom: 10 },
  bondMetaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  bondMeta: { color: colors.text, fontSize: 10.5 },
  bondCta: { color: colors.accent, fontSize: 12, fontWeight: '700' },

  usBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  usBannerTitle: { color: colors.text, fontSize: 13, fontWeight: 'bold' },
  usBannerSub: { color: colors.secondaryText, fontSize: 11, marginTop: 3, lineHeight: 15 },
  usBannerArrow: { color: colors.secondaryText, fontSize: 22, marginLeft: 8 },
  usCard: {
    width: 122,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#252b37',
    padding: 12,
    marginRight: 10,
  },
  usLogo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  usLogoText: { fontSize: 14, fontWeight: 'bold' },
  usSymbol: { color: colors.text, fontSize: 13, fontWeight: 'bold' },
  usName: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
  usPrice: { color: colors.text, fontSize: 13, fontWeight: '700', marginTop: 8 },
  usChange: { fontSize: 11, fontWeight: '600', marginTop: 2 },

  scalperBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 14,
    marginBottom: 12,
    backgroundColor: '#221d12',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4a3b1a',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  scalperBannerTitle: { color: '#f5c542', fontSize: 13, fontWeight: 'bold' },
  scalperBannerSub: { color: colors.secondaryText, fontSize: 11, marginTop: 3, lineHeight: 15 },
  scalperBannerCta: { color: '#f5c542', fontSize: 12, fontWeight: 'bold', marginLeft: 10 },
});

export default HomeScreen;
