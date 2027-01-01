import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { colors } from '../theme/colors';
import AppIcon from './Icon';
import Text from './AppText';
import { LiveCandle, QuoteDepth } from '../api/market';

export const fmtPrice2 = (n?: number | null): string =>
  n !== null && n !== undefined && Number.isFinite(Number(n)) ? `₹${Number(n).toFixed(2)}` : '—';

export const fmtNum2 = (n?: number | null, decimals = 2): string =>
  n !== null && n !== undefined && Number.isFinite(Number(n))
    ? Number(n).toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : '—';

export const fmtCompact = (n?: number | null): string => {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
  const v = Number(n);
  if (Math.abs(v) >= 1e7) return `${(v / 1e7).toFixed(2)} Cr`;
  if (Math.abs(v) >= 1e5) return `${(v / 1e5).toFixed(2)} L`;
  if (Math.abs(v) >= 1e3) return `${(v / 1e3).toFixed(2)} K`;
  return `${Math.round(v)}`;
};

const fmtQty = (n?: number | null): string => {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
  return Math.round(Number(n)).toLocaleString('en-IN');
};

/* ------------------------------ OHLC columns ------------------------------ */

export const OhlcColumns = ({
  open,
  high,
  low,
  prevClose,
}: {
  open?: number | null;
  high?: number | null;
  low?: number | null;
  prevClose?: number | null;
}) => (
  <View style={styles.ohlcRow}>
    {[
      ['Open', open],
      ['High', high],
      ['Low', low],
      ['Prev. Close', prevClose],
    ].map(([label, value]) => (
      <View key={String(label)} style={styles.ohlcCell}>
        <Text style={styles.ohlcLabel}>{label}</Text>
        <Text style={styles.ohlcValue}>
          {value !== null && value !== undefined && Number.isFinite(Number(value))
            ? Number(value).toFixed(2)
            : '—'}
        </Text>
      </View>
    ))}
  </View>
);

/* ------------------------------ Market depth ------------------------------ */

export const DepthTable = ({ depth }: { depth?: QuoteDepth | null }) => {
  const buy = Array.isArray(depth?.buy) ? depth!.buy : [];
  const sell = Array.isArray(depth?.sell) ? depth!.sell : [];
  const hasDepth = buy.length > 0 || sell.length > 0;

  if (!hasDepth) {
    return (
      <View style={styles.depthEmpty}>
        <Text style={styles.depthEmptyText}>
          Live market depth is not provided by the current market feed.
        </Text>
      </View>
    );
  }

  const totalBuy = buy.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);
  const totalSell = sell.reduce((sum, l) => sum + (Number(l.qty) || 0), 0);

  return (
    <View>
      <View style={styles.depthHeader}>
        <Text style={styles.depthHeadCell}>Qty</Text>
        <Text style={styles.depthHeadCell}>Buy Price</Text>
        <Text style={styles.depthHeadCell}>Sell Price</Text>
        <Text style={styles.depthHeadCell}>Qty</Text>
      </View>
      {[0, 1, 2, 3, 4].map((i) => {
        const b = buy[i];
        const s = sell[i];
        return (
          <View key={i} style={styles.depthRow}>
            <Text style={styles.depthQty}>{b ? fmtQty(b.qty) : '—'}</Text>
            <Text style={[styles.depthPrice, styles.depthBuyPrice]}>
              {b && b.price > 0 ? `₹${Number(b.price).toFixed(2)}` : '—'}
            </Text>
            <Text style={[styles.depthPrice, styles.depthSellPrice]}>
              {s && s.price > 0 ? `₹${Number(s.price).toFixed(2)}` : '—'}
            </Text>
            <Text style={styles.depthQty}>{s ? fmtQty(s.qty) : '—'}</Text>
          </View>
        );
      })}
      <View style={styles.depthFooter}>
        <Text style={styles.depthTotalValue}>{fmtQty(totalBuy)}</Text>
        <Text style={styles.depthTotalLabel}>Total Quantity</Text>
        <Text style={styles.depthTotalValue}>{fmtQty(totalSell)}</Text>
      </View>
    </View>
  );
};

/* ------------------------------- Range bar -------------------------------- */

export const RangeBar = ({
  low,
  high,
  value,
}: {
  low?: number | null;
  high?: number | null;
  value?: number | null;
}) => {
  const lo = Number(low);
  const hi = Number(high);
  const val = Number(value);
  const valid = Number.isFinite(lo) && Number.isFinite(hi) && hi > lo;
  const pct = valid && Number.isFinite(val) ? Math.min(100, Math.max(0, ((val - lo) / (hi - lo)) * 100)) : 50;
  return (
    <View style={styles.barWrap}>
      <View style={styles.barTrack}>
        {['#f05a5a', '#f39a4a', '#f5d547', '#2fd6a3'].map((c) => (
          <View key={c} style={{ flex: 1, backgroundColor: c }} />
        ))}
      </View>
      {valid ? (
        <Text style={[styles.barMarker, { left: `${pct}%` }]}>▲</Text>
      ) : null}
    </View>
  );
};

/* ------------------------------- Line chart ------------------------------- */

export const LineChart = ({
  candles,
  color,
  height = 210,
  loading,
  error,
}: {
  candles: LiveCandle[];
  color: string;
  height?: number;
  loading?: boolean;
  error?: string | null;
}) => {
  const [width, setWidth] = useState(0);
  const pts = candles.length > 140
    ? candles.filter((_, i) => i % Math.ceil(candles.length / 140) === 0 || i === candles.length - 1)
    : candles;
  const closes = pts.map((c) => Number(c.c)).filter((n) => Number.isFinite(n) && n > 0);
  const min = closes.length ? Math.min(...closes) : 0;
  const max = closes.length ? Math.max(...closes) : 1;
  const span = max - min || 1;
  const w = Math.max(width, 1);
  const padY = 10;
  const usableH = Math.max(height - padY * 2, 1);
  const pointStr = closes
    .map((c, i) => {
      const x = closes.length > 1 ? (i / (closes.length - 1)) * w : w / 2;
      const y = padY + (1 - (c - min) / span) * usableH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {loading ? (
        <View style={styles.chartEmpty}>
          <ActivityIndicator size="small" color={colors.accent} />
        </View>
      ) : !closes.length ? (
        <View style={styles.chartEmpty}>
          <Text style={styles.chartEmptyText}>{error || 'Chart data unavailable'}</Text>
        </View>
      ) : (
        <Svg width={w} height={height}>
          <Polyline points={pointStr} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      )}
    </View>
  );
};

/* --------------------------- Bottom action footer ------------------------- */

export const DetailFooter = ({
  starred,
  onStar,
  onCharts,
  onAlert,
  onBasket,
  onBuy,
  onSell,
}: {
  starred?: boolean;
  onStar?: () => void;
  onCharts?: () => void;
  onAlert?: () => void;
  onBasket?: () => void;
  onBuy?: () => void;
  onSell?: () => void;
}) => (
  <View style={styles.footer}>
    <View style={styles.footerPills}>
      <TouchableOpacity style={styles.footerStar} onPress={onStar} activeOpacity={0.8}>
        <AppIcon name="star" size={18} color="#f5c542" />
      </TouchableOpacity>
      <TouchableOpacity style={styles.footerPill} onPress={onCharts} activeOpacity={0.8}>
        <AppIcon name="candles" size={15} color={colors.accent} />
        <Text style={styles.footerPillText}>Charts</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.footerPill} onPress={onAlert} activeOpacity={0.8}>
        <AppIcon name="bell" size={15} color={colors.accent} />
        <Text style={styles.footerPillText}>Alert</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.footerPill} onPress={onBasket} activeOpacity={0.8}>
        <AppIcon name="basket" size={15} color={colors.accent} />
        <Text style={styles.footerPillText}>Basket</Text>
      </TouchableOpacity>
    </View>
    <View style={styles.footerButtons}>
      <TouchableOpacity style={[styles.tradeBtn, styles.buyBtn]} onPress={onBuy} activeOpacity={0.85}>
        <Text style={styles.tradeBtnText}>BUY</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.tradeBtn, styles.sellBtn]} onPress={onSell} activeOpacity={0.85}>
        <Text style={styles.tradeBtnText}>SELL</Text>
      </TouchableOpacity>
    </View>
  </View>
);

/* ------------------------------ Section head ------------------------------ */

export const CollapsibleHeader = ({
  title,
  expanded,
  onToggle,
  info,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  info?: boolean;
}) => (
  <TouchableOpacity style={styles.sectionHead} onPress={onToggle} activeOpacity={0.8}>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {info ? <AppIcon name="info" size={14} color={colors.secondaryText} style={{ marginLeft: 6 }} /> : null}
    </View>
    <AppIcon name={expanded ? 'chevronUp' : 'chevronDown'} size={18} color={colors.text} />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  ohlcRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },
  ohlcCell: { flex: 1, alignItems: 'center' },
  ohlcLabel: { color: colors.secondaryText, fontSize: 11, marginBottom: 6 },
  ohlcValue: { color: colors.text, fontSize: 12.5, fontWeight: '600' },

  depthHeader: { flexDirection: 'row', paddingVertical: 11, paddingHorizontal: 4 },
  depthHeadCell: { flex: 1, color: colors.secondaryText, fontSize: 10.5, textAlign: 'center' },
  depthRow: { flexDirection: 'row', paddingVertical: 9, paddingHorizontal: 4 },
  depthQty: { flex: 1, color: colors.text, fontSize: 11.5, textAlign: 'center' },
  depthPrice: { flex: 1, fontSize: 11.5, textAlign: 'center', fontWeight: '600' },
  depthBuyPrice: { color: '#2fd6a3' },
  depthSellPrice: { color: '#f0575a' },
  depthFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
    paddingHorizontal: 4,
    borderTopWidth: 1,
    borderTopColor: '#252b37',
  },
  depthTotalLabel: { flex: 1, color: colors.secondaryText, fontSize: 11, textAlign: 'center' },
  depthTotalValue: { width: 70, color: colors.text, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  depthEmpty: { paddingVertical: 22, paddingHorizontal: 16, alignItems: 'center' },
  depthEmptyText: { color: colors.secondaryText, fontSize: 11, textAlign: 'center', lineHeight: 17 },

  barWrap: { height: 18, justifyContent: 'center', marginTop: 6 },
  barTrack: { flexDirection: 'row', height: 5, borderRadius: 3, overflow: 'hidden' },
  barMarker: {
    position: 'absolute',
    top: -1,
    color: '#0f131b',
    fontSize: 10,
    marginLeft: -5,
    width: 12,
    textAlign: 'center',
    fontWeight: 'bold',
  },

  chartEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  chartEmptyText: { color: colors.secondaryText, fontSize: 11 },

  footer: {
    backgroundColor: '#0f131b',
    borderTopWidth: 1,
    borderTopColor: '#1f2633',
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 10,
  },
  footerPills: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  footerStar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#181d27',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  footerPill: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#181d27',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  footerPillText: { color: colors.accent, fontSize: 12, fontWeight: '600', marginLeft: 5 },
  footerButtons: { flexDirection: 'row' },
  tradeBtn: { flex: 1, height: 46, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  buyBtn: { backgroundColor: '#22b79b', marginRight: 6 },
  sellBtn: { backgroundColor: '#ff5a5f', marginLeft: 6 },
  tradeBtnText: { color: '#0b1412', fontSize: 14, fontWeight: 'bold' },

  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
});
