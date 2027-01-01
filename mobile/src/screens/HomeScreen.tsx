import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { HOME_TOOLS } from '../constants/data';
import {
  fetchBonds,
  fetchCommodities,
  fetchIpos,
  fetchMarketSummary,
  fetchMutualFunds,
  fetchNews,
  fetchResearch,
  fetchUsStocks,
} from '../api/content';
import { useContent } from '../store/useContent';
import { useMarketData } from '../store/MarketDataContext';
import { useStockLists } from '../store/useStockLists';
import {
  formatNumber,
  formatSigned,
  formatSignedPct,
  LiveQuote,
} from '../api/market';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { openInstrumentDetail } from '../utils/instrumentNav';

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
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><AppIcon name="dot" size={7} color={StyleSheet.flatten(styles.livePillText)?.color || colors.accent} style={{ marginRight: 4 }} /><Text style={styles.livePillText}>LIVE</Text></View>
        </View>
      )}
    </View>
    <TouchableOpacity onPress={onViewAll}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={styles.viewAll}>View All</Text><AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(styles.viewAll)?.color || colors.accent} /></View>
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
        openInstrumentDetail(navigation, {
          symbol: stock.symbol,
          exchange: stock.exchange || 'NSE',
          price: view.price,
          change: view.change,
          up: view.up,
          name: stock.name,
          segment: stock.segment,
        })
      }>
      <StockLogo text={stock.logo} bg={stock.bg} fg={stock.fg} />
      <Text style={styles.stockSymbol} numberOfLines={1}>
        {stock.symbol}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[styles.stockPrice, { color: view.up ? colors.success : colors.error }]}>{view.price}</Text><AppIcon name={view.up ? 'arrowUp' : 'arrowDown'} size={11} color={view.up ? colors.success : colors.error} style={{ marginLeft: 3 }} /></View>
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
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
        <Text style={styles.indexValue}>{value}</Text>
        <AppIcon
          name={up ? 'arrowUp' : 'arrowDown'}
          size={11}
          color={up ? '#2fd6a3' : colors.error}
          style={{ marginLeft: 6 }}
        />
        <Text style={[styles.indexUp, { color: up ? '#2fd6a3' : colors.error }, { marginLeft: 3 }]}>
          {formatSigned(change)} ({formatSignedPct(pct)})
        </Text>
      </View>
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

const SipBanner = ({ onPress, fund }: any) => (
  <TouchableOpacity style={styles.sipBanner} onPress={onPress}>
    <View style={styles.sipIconCircle}>
      <Text style={styles.sipIconText}>₹10</Text>
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.sipTitle} numberOfLines={1}>
        {fund ? `SIP in ${fund.name}` : 'Explore live Mutual Funds'}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={styles.sipLink}>{fund ? `${fund.returnsText?.y3 ?? '—'} 3Y return • Explore` : 'Explore More'}</Text><AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(styles.sipLink)?.color || colors.accent} /></View>
    </View>
  </TouchableOpacity>
);

const AskAngelBanner = ({ onPress }: any) => (
  <TouchableOpacity style={styles.askAngel} onPress={onPress}>
    <View style={styles.askAngelIconCircle}>
      <AppIcon name="✦" style={styles.askAngelIcon} />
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
      <AppIcon name="🎓" style={styles.proInsightEmoji} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.proInsightTitle}>Pro Insight</Text>
      <Text style={styles.proInsightSubtitle}>
        Live research insights derived from real option-chain and market data.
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
      <AppIcon name="👑" style={styles.proPlusCrown} />
      <View style={styles.proPlusTag}>
        <Text style={styles.proPlusTagText}>Premier Plus</Text>
      </View>
    </View>
    <View style={{ flex: 1, marginLeft: 12 }}>
      <Text style={styles.proPlusTitle}>Plans & Pricing</Text>
      <Text style={styles.proPlusSubtitle}>Plan details are managed centrally</Text>
    </View>
    <AppIcon name="›" style={styles.chevron} />
  </TouchableOpacity>
);

const RewardsRow = ({ navigation }: any) => (
  <View style={styles.rewardsRow}>
    <TouchableOpacity style={styles.rewardCard} onPress={() => navigation.navigate('RewardsOffers')}>
      <View style={styles.rewardIconWrap}>
        <AppIcon name="🎁" style={styles.rewardIcon} />
        <View style={styles.rewardBadge}>
          <Text style={styles.rewardBadgeText}>1</Text>
        </View>
      </View>
      <Text style={styles.rewardTitle}>Rewards and{'\n'}Offers</Text>
    </TouchableOpacity>
    <TouchableOpacity style={styles.rewardCard} onPress={() => navigation.navigate('ReferAndEarn')}>
      <View style={[styles.rewardIconWrap, { backgroundColor: '#1c3b3a' }]}>
        <AppIcon name="🤝" style={styles.rewardIcon} />
      </View>
      <Text style={styles.rewardTitle}>Refer and{'\n'}Earn</Text>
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
          <AppIcon name={tool.icon} style={styles.toolIcon} />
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
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      <AppIcon name="check" size={12} color={colors.secondaryText} style={{ marginRight: 5 }} />
      <Text style={styles.certText}>ISO 27001 certified  |  Trusted by 3.25 Cr+ Indians</Text>
    </View>
  </View>
);

/* -------------------------------------------------------------------------- */
/*                          STOCKS TAB SECTIONS                               */
/* -------------------------------------------------------------------------- */

const SectionState = ({ loading, error }: any) =>
  loading || error ? (
    <Text style={styles.stockChange}>{loading ? 'Loading live data…' : 'Live data unavailable right now'}</Text>
  ) : null;

const ResearchSection = ({ navigation }: any) => {
  const [tab, setTab] = useState('F&O');
  const { data, loading, error } = useContent(fetchResearch, []);
  const items =
    tab === 'Stocks'
      ? data?.stocks || []
      : tab === 'F&O'
      ? data?.options || []
      : [];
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
      <SectionState loading={loading} error={error} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {items.map(r => (
          <TouchableOpacity
            key={r.id}
            style={styles.researchCard}
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate('ResearchDetail', {
                call: r,
              })
            }>
            <StockLogo text={r.logo} bg={r.bg} fg={r.fg || '#fff'} />
            <Text style={styles.stockSymbol} numberOfLines={1}>
              {r.symbol}
            </Text>
            <Text style={styles.researchSub}>{r.sub}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[styles.stockPrice, { color: r.up ? colors.success : colors.error }]}>{r.price}</Text><AppIcon name={r.up ? 'arrowUp' : 'arrowDown'} size={11} color={r.up ? colors.success : colors.error} style={{ marginLeft: 3 }} /></View>
            <Text style={styles.stockChange}>{r.change}</Text>
            <View style={styles.researchDivider} />
            <Text style={styles.researchTarget}>
              {r.metaLabel}: <Text style={styles.stockNoteValue}>{r.metaValue}</Text>
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {tab === 'Baskets' && !loading && (
        <Text style={styles.stockChange}>Baskets are not offered by the live public feed.</Text>
      )}
    </View>
  );
};

const IposSection = ({ navigation }: any) => {
  const { data, loading, error } = useContent(fetchIpos, []);
  const open = (data?.ipos || []).filter(i => i.status === 'Open');
  const items = (open.length ? open : data?.ipos || []).slice(0, 5);
  return (
    <View style={styles.section}>
      <SectionHeader title="Open IPOs" onViewAll={() => navigation.navigate('IpoList')} />
      <SectionState loading={loading} error={error} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {items.map(ipo => (
          <TouchableOpacity
            key={ipo.id}
            style={styles.ipoCard}
            activeOpacity={0.8}
            onPress={() =>
              navigation.navigate('IpoDetail', { ipo })
            }>
            <StockLogo text={ipo.logo} bg={ipo.bg} fg={ipo.fg} />
            <Text style={styles.ipoName} numberOfLines={1}>
              {ipo.name}
            </Text>
            <View style={styles.ipoTag}>
              <Text style={styles.ipoTagText}>{ipo.tag}</Text>
            </View>
            <Text style={styles.ipoSub}>
              {ipo.sub}
            </Text>
            <View style={styles.ipoFooter}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <AppIcon name="clock" size={12} color={colors.secondaryText} style={{ marginRight: 4 }} />
                <Text style={styles.ipoClosing}>{ipo.closing}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const CommoditiesSection = ({ navigation, live = true }: any) => {
  const { data, loading, error } = useContent(fetchCommodities, []);
  const items = data || [];
  return (
  <View style={styles.section}>
    <SectionHeader title="Top Commodities" live={live} onViewAll={() => navigation.navigate('Watchlist')} />
    <SectionState loading={loading} error={error} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {items.map(c => (
        <TouchableOpacity
          key={`${c.name}-${c.exchange}`}
          style={styles.commodityCard}
          activeOpacity={0.8}
          onPress={() =>
            navigation.navigate('StockDetail', {
              symbol: c.symbol,
              exchange: c.exchange,
              price: c.price,
              change: c.change,
              up: c.up,
            })
          }>
          <View style={styles.commodityIconCircle}>
            <AppIcon name={c.icon} style={styles.commodityIcon} />
          </View>
          <Text style={styles.stockSymbol}>{c.name}</Text>
          <View style={styles.exchangePill}>
            <Text style={styles.exchangePillText}>{c.exchange}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[styles.stockPrice, { color: c.up ? colors.success : colors.error }]}>{c.price}</Text><AppIcon name={c.up ? 'arrowUp' : 'arrowDown'} size={11} color={c.up ? colors.success : colors.error} style={{ marginLeft: 3 }} /></View>
          <Text style={styles.stockChange}>{c.change}</Text>
          <View style={styles.commodityFooter}>
            <Text style={styles.commodityFooterText}>{c.footer}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
  );
};

const NEWS_LOGO_BG = ['#e02020', '#0f3d3e', '#1565c0', '#6a3fd6', '#159a5b', '#c9a227'];

const NewsSection = ({ navigation }: any) => {
  const { getQuote } = useMarketData();
  const { data: news, loading, error } = useContent(() => fetchNews(8), []);
  const items = (news || []).slice(0, 5);
  return (
    <View style={styles.section}>
      <SectionHeader title="Stocks in the News" onViewAll={() => navigation.navigate('TrendingNews')} />
      {loading && <Text style={styles.stockChange}>Loading live news…</Text>}
      {!loading && !!error && <Text style={styles.stockChange}>Live news unavailable right now</Text>}
      {items.map((item, idx) => {
        const symbol = String(item.symbol || '').toUpperCase();
        const q = symbol ? getQuote(symbol) : null;
        const up = q ? q.change_pct >= 0 : item.up;
        const price = q ? `₹${formatNumber(q.ltp)}` : item.price;
        const change = q
          ? `${formatSigned(q.change)} (${formatSignedPct(q.change_pct)})`
          : item.change;
        const title = item.headline || item.title || '';
        return (
          <TouchableOpacity
            key={item.id || `${symbol}-${idx}`}
            style={styles.newsRow}
            activeOpacity={0.85}
            onPress={() =>
              symbol
                ? openInstrumentDetail(navigation, { symbol, price, change, up, name: item.sourceName })
                : navigation.navigate('TrendingNews')
            }>
            <StockLogo
              text={(symbol || 'N').slice(0, 2)}
              bg={NEWS_LOGO_BG[idx % NEWS_LOGO_BG.length]}
              fg="#fff"
              size={44}
            />
            <View style={{ flex: 1, marginLeft: 12 }}>
              {!!symbol && <Text style={styles.newsSymbol}>{symbol}</Text>}
              <Text style={styles.newsSource}>{item.sourceName || item.publisher || 'Live market news'}</Text>
              <Text style={styles.newsHeadline} numberOfLines={2}>
                {title}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.newsReadMore}>Read More</Text>
                <AppIcon
                  name="chevronRight"
                  size={14}
                  color={StyleSheet.flatten(styles.newsReadMore)?.color || colors.accent}
                />
              </View>
            </View>
            {!!price && (
              <View style={{ alignItems: 'flex-end', marginLeft: 8, maxWidth: 110 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={[styles.newsPrice, { color: up ? colors.success : colors.error }]}>
                    {price}
                  </Text>
                  <AppIcon
                    name={up ? 'arrowUp' : 'arrowDown'}
                    size={11}
                    color={up ? colors.success : colors.error}
                    style={{ marginLeft: 3 }}
                  />
                </View>
                <Text style={styles.newsChange}>{change}</Text>
              </View>
            )}
          </TouchableOpacity>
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
              openInstrumentDetail(navigation, {
                symbol: sig.symbol,
                exchange: sig.exchange || 'NSE',
                price: view.price,
                change: view.change,
                up: view.up,
                name: sig.name,
                segment: sig.segment,
              })
            }>
            <View style={[styles.signalIcon, { backgroundColor: sig.iconBg }]}>
              <AppIcon name={sig.icon} style={{ color: sig.iconColor, fontSize: 15 }} />
              <Text style={[styles.signalStance, { color: sig.iconColor }]}>{sig.stance}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.signalSymbol}>{sig.symbol}</Text>
              <Text style={styles.signalPattern}>{sig.pattern}</Text>
              <Text style={styles.signalFrame}>{sig.frame}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[styles.stockPrice, { color: view.up ? '#2fd6a3' : colors.error }]}>{view.price}</Text><AppIcon name={view.up ? 'arrowUp' : 'arrowDown'} size={11} color={view.up ? colors.success : colors.error} style={{ marginLeft: 3 }} /></View>
              <Text style={styles.stockChange}>{view.change}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const PreMarketSection = ({ navigation }: any) => {
  const { data } = useContent(fetchMarketSummary, []);
  return (
  <View style={styles.section}>
    <SectionHeader title="Pre-Market Insights" onViewAll={() => navigation.navigate('PreMarketDetail')} />
    <View style={styles.giftRow}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={styles.giftLabel}>INDIA VIX</Text>
        <AppIcon name="dot" size={7} color={colors.accent} style={{ marginLeft: 5 }} />
      </View>
      <Text style={styles.giftValue}>
        {data?.vixText ? data.vixText : '—'}{' '}
        <Text style={[styles.indexUp, { color: (data?.vixChangePct ?? 0) >= 0 ? '#2fd6a3' : colors.error }]}>
          {data?.vixChange || '—'}
        </Text>
      </Text>
    </View>
    <View style={styles.preMarketCards}>
      <TouchableOpacity style={styles.preMarketCard} onPress={() => navigation.navigate('IndicesInsight')}>
        <AppIcon name="🧭" style={styles.preMarketIcon} />
        <Text style={styles.preMarketCardText}>Indices Insight</Text>
        <AppIcon name="›" style={styles.preMarketChevron} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.preMarketCard} onPress={() => navigation.navigate('TrendingNews')}>
        <AppIcon name="📰" style={styles.preMarketIcon} />
        <Text style={styles.preMarketCardText}>Trending News</Text>
        <AppIcon name="›" style={styles.preMarketChevron} />
      </TouchableOpacity>
    </View>
  </View>
  );
};

const LearningSection = ({ navigation }: any) => (
  <View style={styles.section}>
    <SectionHeader title="Market Learning Sessions" onViewAll={() => navigation.navigate('MarketLearning')} />
    <TouchableOpacity style={styles.learningCard} activeOpacity={0.85} onPress={() => navigation.navigate('MarketLearning')}>
      <View style={styles.learningThumb}>
        <View style={styles.learningPlay}>
          <AppIcon name="▶" style={styles.learningPlayText} />
        </View>
        <View style={styles.learningStats}>
          <View style={styles.learningStatPill}>
            <AppIcon name="eye" size={11} color={colors.text} style={{ marginRight: 4 }} />
            <Text style={styles.learningStatText}>27.2k</Text>
          </View>
          <View style={styles.learningStatPill}>
            <AppIcon name="message" size={11} color={colors.text} style={{ marginRight: 4 }} />
            <Text style={styles.learningStatText}>11.6k</Text>
          </View>
        </View>
      </View>
      <View style={styles.learningContent}>
        <View style={styles.livePill}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><AppIcon name="dot" size={7} color={StyleSheet.flatten(styles.livePillText)?.color || colors.accent} style={{ marginRight: 4 }} /><Text style={styles.livePillText}>LIVE</Text></View>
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

const BondsSection = ({ navigation }: any) => {
  const { data, loading, error } = useContent(fetchBonds, []);
  const bonds = (data || []).slice(0, 6);
  return (
  <View style={styles.section}>
    <SectionHeader title="Corporate Bonds" live onViewAll={() => navigation.navigate('Bonds')} />
    <Text style={styles.wealthSub}>
      Live listings from Groww Bonds • Indicative YTM & minimum investment
    </Text>
    <SectionState loading={loading} error={error} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {bonds.map(bond => (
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
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={styles.bondCta}>Invest Now</Text><AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(styles.bondCta)?.color || colors.accent} /></View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
  );
};

const UsStocksSection = ({ navigation }: any) => {
  const { data, loading, error } = useContent(fetchUsStocks, []);
  const stocks = (data?.stocks || []).slice(0, 6);
  return (
  <View style={styles.section}>
    <SectionHeader title="US Stocks" onViewAll={() => navigation.navigate('UsStocks')} />
    <TouchableOpacity
      style={styles.usBanner}
      activeOpacity={0.85}
      onPress={() => navigation.navigate('UsStocks')}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <AppIcon name="flag" size={16} color={colors.text} style={{ marginRight: 6 }} />
          <Text style={styles.usBannerTitle}>Invest in US Stocks from $1</Text>
        </View>
        <Text style={styles.usBannerSub}>
          Trending US stocks with live prices, sector and fundamentals
        </Text>
      </View>
      <AppIcon name="›" style={styles.usBannerArrow} />
    </TouchableOpacity>
    <SectionState loading={loading} error={error} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      {stocks.map(s => (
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
          <Text style={styles.usPrice}>{s.priceText}</Text>
          <Text style={[styles.usChange, { color: s.up ? colors.success : colors.error }]}>
            {s.up ? '+' : '-'}
            {Math.abs(s.changePct).toFixed(2)}%
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  </View>
  );
};

const TopMoversSection = ({ navigation }: any) => {
  const { HOME_TOP_MOVERS, HOME_TOP_MOVERS_LOSERS, HOME_TOP_MOVERS_LARGE } = useStockLists();
  const [tab, setTab] = useState('Gainers');
  const stocks = tab === 'Losers' ? HOME_TOP_MOVERS_LOSERS : tab === 'Large Cap' ? HOME_TOP_MOVERS_LARGE : HOME_TOP_MOVERS;
  return (
    <View style={styles.section}>
      <SectionHeader title="Top Movers" onViewAll={() => navigation.navigate('Watchlist')} />
      <View style={styles.filterTabs}>
        {['Gainers', 'Losers', 'Large Cap'].map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.filterTab, tab === t && styles.activeFilter]}
            onPress={() => setTab(t)}>
            <Text style={[styles.filterText, tab === t && styles.activeFilterText]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {stocks.map((s: any, i: number) => (
          <StockCard key={`${s.symbol}-${i}`} stock={s} navigation={navigation} />
        ))}
      </ScrollView>
    </View>
  );
};

const StocksFeed = ({ navigation }: any) => {
  const { data: topFunds } = useContent(() => fetchMutualFunds('', 1, '3y'), []);
  const sipFund = topFunds?.[0] || null;
  const openSip = () =>
    navigation.navigate('SipSetup', {
      name: sipFund?.name,
      code: sipFund?.code,
      mode: 'SIP',
      minSip: sipFund?.minSip,
      returns: sipFund?.returns,
    });
  const {
    HOME_INTERESTED,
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
    <SipBanner fund={sipFund} onPress={openSip} />

    <StockSection title="Stocks You're Interested In" stocks={HOME_INTERESTED} navigation={navigation} />
    <TopMoversSection navigation={navigation} />
    <StockSection title="Most Bought" stocks={HOME_MOST_BOUGHT} navigation={navigation} />
    <StockSection title="Similar Stocks" stocks={HOME_SIMILAR} navigation={navigation} />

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
              <AppIcon name={p.icon} style={styles.productIcon} />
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

    <StockSection title="Top Intraday" stocks={HOME_TOP_INTRADAY} navigation={navigation} />
    <ProInsightBanner onPress={() => navigation.navigate('ProInsight')} />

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

    <RewardsRow navigation={navigation} />
    <StockSection title="ETFs By Angel One" stocks={HOME_ETFS_BY_ANGEL} navigation={navigation} />
    <PreMarketSection navigation={navigation} />
    <BestEtfSection navigation={navigation} />
    <TradingSignalsSection navigation={navigation} />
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
          <AppIcon name="⛓️" style={styles.fnoQuickIcon} />
          <Text style={styles.fnoQuickTitle}>Option Chain</Text>
          <Text style={styles.fnoQuickSubtitle}>Live NIFTY / BANKNIFTY chain</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.fnoQuickCard} onPress={() => navigation.navigate('Chart')}>
          <AppIcon name="📊" style={styles.fnoQuickIcon} />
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
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <AppIcon name="zap" size={16} color="#f5c542" style={{ marginRight: 6 }} />
          <Text style={styles.scalperBannerTitle}>Scalper Mode — Trade One</Text>
        </View>
        <Text style={styles.scalperBannerSub}>
          One-click options trading with auto SL/TG, seconds charts & live P&L
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={styles.scalperBannerCta}>OPEN</Text><AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(styles.scalperBannerCta)?.color || colors.accent} /></View>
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
  const { data: fundsData, loading, error } = useContent(() => fetchMutualFunds('', 8, '3y'), []);
  const funds = fundsData || [];
  const sipFund = funds[0] || null;
  return (
  <>
    <SipBanner
      fund={sipFund}
      onPress={() =>
        navigation.navigate('SipSetup', {
          name: sipFund?.name,
          code: sipFund?.code,
          mode: 'SIP',
          minSip: sipFund?.minSip,
          returns: sipFund?.returns,
        })
      }
    />
    <View style={styles.section}>
      <SectionHeader title="Explore Mutual Funds" onViewAll={() => navigation.navigate('Search', { filter: 'Mutual Funds' })} />
      <View style={styles.mfListCard}>
        <View style={styles.mfListHeader}>
          <Text style={styles.mfListCount}>{loading ? 'Loading…' : `${funds.length} Direct Growth funds`}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.mfSortText}>3Y Return</Text>
            <AppIcon name="swap" size={12} color={colors.secondaryText} style={{ marginLeft: 4 }} />
          </View>
        </View>
        <SectionState loading={loading} error={error} />
        {funds.map((fund, idx) => (
          <TouchableOpacity
            key={fund.code}
            style={[styles.mfRow, idx === funds.length - 1 && { borderBottomWidth: 0 }]}
            onPress={() =>
              navigation.navigate('MutualFundDetail', {
                code: fund.code,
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
                NAV {fund.navText} • {fund.navDate}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.mfReturn}>{fund.returnsText?.y3 ?? '—'}</Text>
              <Text style={styles.mfReturnSub}>3Y return</Text>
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
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <AppIcon name="swap" size={16} color={colors.text} style={{ marginRight: 6 }} />
          <Text style={styles.scalperBannerTitle}>Currency Derivatives</Text>
        </View>
        <Text style={styles.scalperBannerSub}>
          Trade USDINR, EURINR, GBPINR & JPYINR futures and options on NSE
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={styles.scalperBannerCta}>TRADE</Text><AppIcon name="chevronRight" size={14} color={StyleSheet.flatten(styles.scalperBannerCta)?.color || colors.accent} /></View>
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
            <AppIcon name="▦" style={styles.productsIcon} />
            <Text style={styles.headerSideLabel}>Products</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.searchBar}
            onPress={() => navigation.navigate('Search')}>
            <AppIcon name="🔍" style={styles.searchIcon} />
            <Text style={styles.searchText} numberOfLines={1}>
              Search for Niftybees, ITBEES
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerSide}
            onPress={() => navigation.navigate('Profile')}>
            <View style={styles.avatarCircle}>
              <AppIcon name="👤" style={styles.avatarGlyph} />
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
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  brandRight: { flexDirection: 'row', alignItems: 'center' },
  bellBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#1d212b',
    borderWidth: 1,
    borderColor: '#2c3342',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  headerSide: { alignItems: 'center', width: 56 },
  productsIcon: { color: colors.text, fontSize: 19, lineHeight: 21 },
  headerSideLabel: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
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
  searchIcon: { fontSize: 12, marginRight: 8 },
  searchText: { color: colors.secondaryText, fontSize: 12, flex: 1 },
  avatarCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#2b2f3a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGlyph: { fontSize: 13 },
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
  tabText: { color: colors.secondaryText, fontSize: 13, paddingBottom: 8 },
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
  tabBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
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
  indexTitle: { color: colors.secondaryText, fontSize: 10, fontWeight: '600' },
  expiryPill: { backgroundColor: '#14342c', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  expiryText: { color: '#4fd1c5', fontSize: 10, fontWeight: '600' },
  indexValueRow: { fontSize: 10 },
  indexValue: { color: colors.text, fontSize: 11, fontWeight: '700' },
  indexUp: { color: '#2fd6a3', fontSize: 10 },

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
  sipIconText: { color: '#f5c542', fontSize: 10, fontWeight: 'bold' },
  sipTitle: { color: colors.text, fontSize: 11, fontWeight: '700', marginBottom: 3 },
  sipLink: { color: colors.accent, fontSize: 10, fontWeight: '600' },

  /* Sections */
  section: { paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: 6, borderTopColor: '#181b24' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  viewAll: { color: colors.accent, fontSize: 11, fontWeight: '500' },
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
  stockLogoText: { fontWeight: 'bold', fontSize: 13 },
  stockLogoTextSmall: { fontSize: 10 },
  stockSymbol: { color: colors.text, fontWeight: '600', fontSize: 12, marginBottom: 8 },
  stockPrice: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  stockChange: { color: colors.secondaryText, fontSize: 10 },
  stockNote: { color: colors.secondaryText, fontSize: 10 },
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
  activeFilterText: { color: colors.accent, fontWeight: '600', fontSize: 11 },
  filterText: { color: colors.secondaryText, fontSize: 11 },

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
  askAngelIcon: { color: '#9d9dff', fontSize: 17 },
  askAngelTitle: { color: colors.text, fontSize: 13, fontWeight: 'bold' },
  askAngelSubtitle: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },

  /* Products */
  productsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  productItem: { width: '25%', alignItems: 'center', marginBottom: 18 },
  productIconWrap: { position: 'relative', marginBottom: 8 },
  productIcon: { fontSize: 24, color: colors.text },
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
  productBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  productLabel: { color: colors.text, fontSize: 10, textAlign: 'center' },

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
  proInsightEmoji: { fontSize: 24 },
  proInsightTitle: { color: colors.text, fontSize: 13, fontWeight: 'bold', marginBottom: 4 },
  proInsightSubtitle: { color: colors.secondaryText, fontSize: 10, lineHeight: 15, marginBottom: 10 },
  proInsightBtn: {
    alignSelf: 'flex-end',
    backgroundColor: colors.accent,
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  proInsightBtnText: { color: colors.text, fontSize: 10, fontWeight: 'bold' },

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
  proPlusCrown: { fontSize: 22 },
  proPlusTag: {
    backgroundColor: '#5b3fd6',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
    marginTop: -4,
  },
  proPlusTagText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  proPlusTitle: { color: colors.text, fontSize: 13, fontWeight: 'bold', marginBottom: 3 },
  proPlusSubtitle: { color: colors.secondaryText, fontSize: 10 },
  chevron: { color: colors.accent, fontSize: 20, marginLeft: 8 },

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
  researchSub: { color: colors.secondaryText, fontSize: 10, marginTop: -4, marginBottom: 8 },
  researchDivider: { height: 1, backgroundColor: '#2c3342', marginVertical: 10 },
  researchTarget: { color: colors.secondaryText, fontSize: 10 },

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
  ipoName: { color: colors.text, fontSize: 12, fontWeight: '600', marginBottom: 8 },
  ipoTag: { alignSelf: 'flex-start', backgroundColor: '#252b37', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, marginBottom: 8 },
  ipoTagText: { color: colors.secondaryText, fontSize: 10, fontWeight: 'bold' },
  ipoSub: { color: colors.secondaryText, fontSize: 10, marginBottom: 12 },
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
  commodityIcon: { fontSize: 17 },
  exchangePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#252b37',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: 8,
  },
  exchangePillText: { color: colors.secondaryText, fontSize: 10, fontWeight: 'bold' },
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
  newsSymbol: { color: colors.text, fontSize: 13, fontWeight: '700' },
  newsSource: { color: colors.secondaryText, fontSize: 10, marginTop: 2, marginBottom: 4 },
  newsHeadline: { color: colors.text, fontSize: 10, lineHeight: 15 },
  newsReadMore: { color: colors.accent, fontSize: 10, fontWeight: '600', marginTop: 6 },
  newsPrice: { fontSize: 12, fontWeight: '700', textAlign: 'right' },
  newsChange: { color: colors.secondaryText, fontSize: 10, marginTop: 4, textAlign: 'right' },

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
  signalStance: { fontSize: 10, fontWeight: '700', marginTop: 2 },
  signalSymbol: { color: colors.text, fontSize: 14, fontWeight: '700', marginBottom: 2 },
  signalPattern: { color: colors.secondaryText, fontSize: 10, marginBottom: 2 },
  signalFrame: { color: colors.secondaryText, fontSize: 10 },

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
  rewardIcon: { fontSize: 15 },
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
  rewardBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  rewardTitle: { color: colors.text, fontSize: 10, fontWeight: '600', flex: 1 },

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
  giftLabel: { color: colors.text, fontSize: 11, fontWeight: '700' },
  giftValue: { color: '#2fd6a3', fontSize: 11, fontWeight: '600' },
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
  preMarketIcon: { fontSize: 15, marginRight: 8 },
  preMarketCardText: { color: colors.text, fontSize: 10, fontWeight: '600', flex: 1 },
  preMarketChevron: { color: colors.secondaryText, fontSize: 14 },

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
  toolIcon: { fontSize: 15 },
  toolLabel: { color: colors.text, fontSize: 10, textAlign: 'center' },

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
  learningPlayText: { color: '#fff', fontSize: 10 },
  learningStats: { flexDirection: 'row', justifyContent: 'space-between' },
  learningStatPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 5, paddingHorizontal: 5, paddingVertical: 2 },
  learningStatText: { color: '#111', fontSize: 10, fontWeight: '700' },
  learningContent: { flex: 1, padding: 14 },
  learningTitle: { color: colors.text, fontSize: 14, fontWeight: 'bold', lineHeight: 21, marginTop: 10 },
  learningWith: { color: colors.secondaryText, fontSize: 10, marginTop: 14 },
  learningInstructor: { color: colors.text, fontSize: 12, fontWeight: '600', marginTop: 4 },
  pagerDots: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
  pagerDotActive: { width: 18, height: 4, borderRadius: 2, backgroundColor: colors.accent, marginRight: 6 },
  pagerDot: { width: 6, height: 4, borderRadius: 2, backgroundColor: '#3a4152' },

  /* Footer */
  savingsSection: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 14, borderTopWidth: 6, borderTopColor: '#181b24' },
  savingsLogo: { color: '#6b7280', fontSize: 22, fontWeight: 'bold' },
  savingsTagline: { color: '#6b7280', fontSize: 29, fontWeight: 'bold', fontStyle: 'italic', marginTop: -8 },
  savingsDivider: { height: 1, backgroundColor: '#2c3342', alignSelf: 'stretch', marginVertical: 16 },
  certText: { color: colors.secondaryText, fontSize: 10 },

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
  fnoQuickIcon: { fontSize: 19, marginBottom: 8 },
  fnoQuickTitle: { color: colors.text, fontSize: 12, fontWeight: '700', marginBottom: 4 },
  fnoQuickSubtitle: { color: colors.secondaryText, fontSize: 10 },

  /* Mutual fund list (home tab) */
  mfListCard: { backgroundColor: '#1b1f28', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#252b37' },
  mfListHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  mfListCount: { color: colors.secondaryText, fontSize: 11 },
  mfSortText: { color: colors.accent, fontSize: 11 },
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
  mfLogoText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  mfCategory: { color: colors.secondaryText, fontSize: 10, marginBottom: 3 },
  mfName: { color: colors.text, fontSize: 12, fontWeight: '600', marginBottom: 4 },
  mfMeta: { color: colors.secondaryText, fontSize: 10 },
  mfReturn: { color: colors.text, fontSize: 13, fontWeight: 'bold' },
  mfReturnSub: { color: colors.secondaryText, fontSize: 10 },

  /* Wealth sections (bonds / US stocks / banners) */
  wealthSub: { color: colors.secondaryText, fontSize: 10, marginTop: -4, marginBottom: 10 },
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
  bondLogoText: { color: '#8fb8ff', fontSize: 11, fontWeight: 'bold' },
  bondName: { color: colors.text, fontSize: 11, fontWeight: '700' },
  bondIssuer: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
  bondYtm: { color: colors.success, fontSize: 20, fontWeight: 'bold' },
  bondYtmLabel: { color: colors.secondaryText, fontSize: 10, marginTop: 2, marginBottom: 10 },
  bondMetaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  bondMeta: { color: colors.text, fontSize: 10 },
  bondCta: { color: colors.accent, fontSize: 10, fontWeight: '700' },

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
  usBannerTitle: { color: colors.text, fontSize: 11, fontWeight: 'bold' },
  usBannerSub: { color: colors.secondaryText, fontSize: 10, marginTop: 3, lineHeight: 13 },
  usBannerArrow: { color: colors.secondaryText, fontSize: 19, marginLeft: 8 },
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
  usLogoText: { fontSize: 12, fontWeight: 'bold' },
  usSymbol: { color: colors.text, fontSize: 11, fontWeight: 'bold' },
  usName: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
  usPrice: { color: colors.text, fontSize: 11, fontWeight: '700', marginTop: 8 },
  usChange: { fontSize: 10, fontWeight: '600', marginTop: 2 },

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
  scalperBannerTitle: { color: '#f5c542', fontSize: 11, fontWeight: 'bold' },
  scalperBannerSub: { color: colors.secondaryText, fontSize: 10, marginTop: 3, lineHeight: 13 },
  scalperBannerCta: { color: '#f5c542', fontSize: 10, fontWeight: 'bold', marginLeft: 10 },
});

export default HomeScreen;
