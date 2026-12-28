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
/*                            ORDER CONFIRMATION                              */
/* -------------------------------------------------------------------------- */

const OrderConfirmedScreen = ({ navigation, route }: any) => {
  const p = route?.params || {};
  const side = p.side || 'BUY';
  const symbol = p.symbol || 'RELIANCE';
  const qty = p.qty || '1';
  const price = p.price || '₹2,945.50';
  const orderType = p.orderType || 'Market';
  const product = p.product || 'Delivery';
  const isBuy = side === 'BUY';
  const status = p.status || 'Executed';
  const isPending = status !== 'Executed';

  return (
    <SAFE navigation={navigation} title="Order Details">
      <View style={st.hero}>
        <View style={[st.heroIcon, { backgroundColor: isPending ? '#3a3020' : '#14342c' }]}>
          <Text style={{ fontSize: 40 }}>{isPending ? '⏳' : '✅'}</Text>
        </View>
        <Text style={st.heroTitle}>{isPending ? 'Order placed successfully' : 'Order executed successfully'}</Text>
        <Text style={st.heroSub}>
          {isPending
            ? 'Your order is pending and will be sent to the exchange when the price condition is met.'
            : 'Your order has been executed and will reflect in your portfolio shortly.'}
        </Text>
        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          <Pill label={side} tone={isBuy ? 'green' : 'red'} />
          <View style={{ marginLeft: 8 }}>
            <Pill label={status.toUpperCase()} tone={isPending ? 'gold' : 'green'} />
          </View>
        </View>
      </View>

      <Text style={ds.sectionTitle}>Order summary</Text>
      <DetailCard>
        <DetailRow label="Stock" value={symbol} />
        <DetailRow label="Exchange" value="NSE • EQ" />
        <DetailRow label="Product" value={product} />
        <DetailRow label="Order type" value={orderType} />
        <DetailRow label="Quantity" value={`${qty} share(s)`} />
        <DetailRow label="Price" value={price} />
        <DetailRow label="Order ID" value="AO0812260004817" />
        <DetailRow label="Valid till" value={isPending ? '08 Dec 2026' : 'Executed today'} last />
      </DetailCard>

      <PrimaryButton title="VIEW ORDERS" onPress={() => navigation.navigate('Main', { screen: 'Orders' })} />
      <OutlineButton title="PLACE ANOTHER ORDER" onPress={() => navigation.goBack()} />
      <Text style={ds.disclaimer}>
        Contract note for executed orders will be available under Reports → Download Reports by end
        of day.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                               MODIFY ORDER                                 */
/* -------------------------------------------------------------------------- */

const ModifyOrderScreen = ({ navigation, route }: any) => {
  const p = route?.params || {};
  const [symbol] = useState(p.symbol || 'POLYCAB');
  const [side] = useState(p.side || 'BUY');
  const [qty, setQty] = useState(p.qty || '1');
  const [price, setPrice] = useState(p.price || '7590.50');
  const [orderType, setOrderType] = useState(p.orderType || 'Limit');
  const [product, setProduct] = useState(p.product || 'Delivery');

  return (
    <SAFE navigation={navigation} title="Modify Order">
      <View style={st.modifyHead}>
        <Text style={[st.modifySymbol, { color: side === 'BUY' ? colors.success : colors.error }]}>
          {side} {symbol}
        </Text>
        <Text style={st.modifySub}>Order ID: {p.orderId || 'AO0812260004817'}</Text>
      </View>

      <Text style={ds.sectionTitle}>Product</Text>
      <View style={st.chipRow}>
        {['Delivery', 'Intraday', 'MTF'].map(x => (
          <Chip key={x} label={x} active={product === x} onPress={() => setProduct(x)} />
        ))}
      </View>

      <Text style={ds.sectionTitle}>Order type</Text>
      <View style={st.chipRow}>
        {['Market', 'Limit', 'SL', 'SL-M'].map(t => (
          <Chip key={t} label={t} active={orderType === t} onPress={() => setOrderType(t)} />
        ))}
      </View>

      <Text style={ds.sectionTitle}>Quantity & price</Text>
      <View style={st.twoCol}>
        <View style={st.col}>
          <Text style={st.fieldLabel}>Quantity</Text>
          <TextInput
            style={st.input}
            value={qty}
            onChangeText={setQty}
            keyboardType="numeric"
            placeholder="1"
            placeholderTextColor={colors.secondaryText}
          />
        </View>
        <View style={st.col}>
          <Text style={st.fieldLabel}>Price (₹)</Text>
          <TextInput
            style={st.input}
            value={price}
            onChangeText={setPrice}
            keyboardType="numeric"
            editable={orderType !== 'Market'}
            placeholder="0.00"
            placeholderTextColor={colors.secondaryText}
          />
        </View>
      </View>

      <DetailCard>
        <DetailRow label="Order value" value={`₹${((Number(qty) || 0) * (Number(price) || 0)).toLocaleString('en-IN')}`} />
        <DetailRow label="Validity" value="DAY" last />
      </DetailCard>

      <PrimaryButton
        title="UPDATE ORDER"
        onPress={() => {
          Alert.alert('Order updated', `${side} ${symbol} · ${qty} share(s) at ${orderType === 'Market' ? 'market price' : `₹${price}`} (${product}).`);
          navigation.goBack();
        }}
      />
      <OutlineButton
        title="CANCEL ORDER"
        onPress={() =>
          Alert.alert('Cancel order', `Cancel this ${side} order for ${symbol}?`, [
            { text: 'Keep order', style: 'cancel' },
            {
              text: 'CANCEL ORDER',
              style: 'destructive',
              onPress: () => {
                Alert.alert('Order cancelled', 'Your order has been cancelled.');
                navigation.goBack();
              },
            },
          ])
        }
      />
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                               BASKET ORDERS                                */
/* -------------------------------------------------------------------------- */

const BASKET_PRICES: Record<string, { price: string; up: boolean; change: string }> = {
  POLYCAB: { price: '₹7,590.50', up: true, change: '+3.85%' },
  TITAN: { price: '₹4,834.50', up: true, change: '+3.56%' },
  INFY: { price: '₹1,251.90', up: true, change: '+2.44%' },
  HCLTECH: { price: '₹1,542.10', up: true, change: '+2.80%' },
  LT: { price: '₹4,172.50', up: true, change: '+0.54%' },
  ITC: { price: '₹412.60', up: true, change: '+0.32%' },
  ONGC: { price: '₹248.40', up: false, change: '-0.18%' },
  COALINDIA: { price: '₹392.10', up: true, change: '+0.64%' },
  POWERGRID: { price: '₹318.75', up: true, change: '+0.41%' },
  BEL: { price: '₹2,430.00', up: true, change: '+2.45%' },
  HAL: { price: '₹4,620.30', up: true, change: '+1.72%' },
  DATAPATTNS: { price: '₹4,849.20', up: true, change: '+10.46%' },
  BEML: { price: '₹3,214.80', up: false, change: '-0.62%' },
  TATAMOTORS: { price: '₹742.30', up: true, change: '+2.54%' },
  'M&M': { price: '₹2,948.40', up: true, change: '+1.18%' },
  TVSMOTOR: { price: '₹2,182.60', up: false, change: '-0.24%' },
  'BAJAJ-AUTO': { price: '₹10,289.00', up: true, change: '+1.37%' },
};

const BasketOrdersScreen = ({ navigation, route }: any) => {
  const name = route?.params?.name || 'Top Gainers Basket';
  const stocks: string[] = route?.params?.stocks || ['POLYCAB', 'TITAN', 'INFY', 'HCLTECH', 'LT'];
  const [selected, setSelected] = useState<Record<string, boolean>>(
    stocks.reduce((acc, s) => ({ ...acc, [s]: true }), {}),
  );
  const [placed, setPlaced] = useState(false);

  const chosen = stocks.filter(s => selected[s]);
  const total = chosen.reduce((sum, s) => {
    const price = Number((BASKET_PRICES[s]?.price || '₹1000').replace(/[^0-9.]/g, '')) || 0;
    return sum + price;
  }, 0);

  if (placed) {
    return (
      <SAFE navigation={navigation} title="Basket Placed">
        <View style={st.hero}>
          <View style={[st.heroIcon, { backgroundColor: '#14342c' }]}>
            <Text style={{ fontSize: 40 }}>✅</Text>
          </View>
          <Text style={st.heroTitle}>Basket order placed</Text>
          <Text style={st.heroSub}>
            {chosen.length} order(s) in "{name}" have been placed.{'\n'}Estimated value ₹
            {total.toLocaleString('en-IN')}
          </Text>
        </View>
        <PrimaryButton title="VIEW ORDERS" onPress={() => navigation.navigate('Main', { screen: 'Orders' })} />
        <OutlineButton title="BACK TO COLLECTIONS" onPress={() => setPlaced(false)} />
      </SAFE>
    );
  }

  return (
    <SAFE navigation={navigation} title="Basket Order">
      <Text style={st.modifySub}>Basket: {name}</Text>
      <Text style={ds.intro}>
        Select the stocks you want to buy. Each stock is bought as 1 share at market price in a
        single basket order.
      </Text>

      <DetailCard style={{ paddingVertical: 4 }}>
        {stocks.map((s, i) => {
          const info = BASKET_PRICES[s] || { price: '₹1,000.00', up: true, change: '—' };
          const on = !!selected[s];
          return (
            <TouchableOpacity
              key={s}
              style={[st.basketRow, i === stocks.length - 1 && { borderBottomWidth: 0 }]}
              onPress={() => setSelected(prev => ({ ...prev, [s]: !prev[s] }))}>
              <View style={[st.checkbox, on && st.checkboxOn]}>
                <Text style={st.checkboxTick}>{on ? '✓' : ''}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.basketSymbol}>{s}</Text>
                <Text style={st.basketSub}>NSE • 1 share</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[st.basketPrice, { color: info.up ? colors.success : colors.error }]}>{info.price}</Text>
                <Text style={st.basketSub}>{info.change}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </DetailCard>

      <Text style={ds.sectionTitle}>Order summary</Text>
      <DetailCard>
        <DetailRow label="Selected stocks" value={`${chosen.length} of ${stocks.length}`} />
        <DetailRow label="Brokerage" value="₹0 (Delivery)" />
        <DetailRow label="Estimated value" value={`₹${total.toLocaleString('en-IN')}`} valueColor={colors.accent} last />
      </DetailCard>

      <PrimaryButton
        title={chosen.length ? `PLACE BASKET ORDER (${chosen.length})` : 'SELECT STOCKS'}
        onPress={() => {
          if (chosen.length === 0) {
            Alert.alert('No stocks selected', 'Select at least one stock to place the basket order.');
            return;
          }
          setPlaced(true);
        }}
      />
      <Text style={ds.disclaimer}>
        Basket orders are placed at market price. Actual execution price may differ slightly from
        the indicative price shown.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                               PRICE ALERTS                                 */
/* -------------------------------------------------------------------------- */

const INITIAL_ALERTS = [
  { id: 1, symbol: 'POLYCAB', type: 'Above', target: '₹7,800', active: true },
  { id: 2, symbol: 'TITAN', type: 'Below', target: '₹4,500', active: true },
  { id: 3, symbol: 'NIFTY', type: 'Above', target: '26,200', active: true },
];

const PriceAlertScreen = ({ navigation, route }: any) => {
  const [symbol, setSymbol] = useState(route?.params?.symbol || '');
  const [alertType, setAlertType] = useState('Above');
  const [target, setTarget] = useState('');
  const [alerts, setAlerts] = useState(INITIAL_ALERTS);

  const create = () => {
    if (!symbol.trim() || !target.trim()) {
      Alert.alert('Missing details', 'Enter the stock symbol and target price.');
      return;
    }
    setAlerts(prev => [
      { id: Date.now(), symbol: symbol.trim().toUpperCase(), type: alertType, target: `₹${target.trim()}`, active: true },
      ...prev,
    ]);
    setSymbol('');
    setTarget('');
    Alert.alert('Alert created', `We'll notify you when ${symbol.trim().toUpperCase()} goes ${alertType.toLowerCase()} ₹${target.trim()}.`);
  };

  return (
    <SAFE navigation={navigation} title="Price Alerts">
      <Text style={ds.intro}>Get notified when a stock or index hits your chosen price.</Text>

      <Text style={st.fieldLabel}>Stock / Index</Text>
      <TextInput
        style={st.input}
        placeholder="e.g. RELIANCE or NIFTY"
        placeholderTextColor={colors.secondaryText}
        value={symbol}
        onChangeText={setSymbol}
        autoCapitalize="characters"
      />

      <Text style={st.fieldLabel}>Alert me when price goes</Text>
      <View style={st.chipRow}>
        {['Above', 'Below'].map(t => (
          <Chip key={t} label={t} active={alertType === t} onPress={() => setAlertType(t)} />
        ))}
      </View>

      <Text style={st.fieldLabel}>Target price (₹)</Text>
      <TextInput
        style={st.input}
        placeholder="0.00"
        placeholderTextColor={colors.secondaryText}
        value={target}
        onChangeText={setTarget}
        keyboardType="numeric"
      />

      <PrimaryButton title="CREATE ALERT" onPress={create} />

      <Text style={ds.sectionTitle}>Your alerts</Text>
      {alerts.length === 0 ? (
        <EmptyState icon="🔔" title="No price alerts" subtitle="Create an alert to track a stock's price movement." />
      ) : (
        alerts.map(a => (
          <DetailCard key={a.id} style={{ paddingVertical: 12 }}>
            <View style={st.alertRow}>
              <View style={st.alertIcon}>
                <Text style={{ fontSize: 16 }}>🔔</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.basketSymbol}>{a.symbol}</Text>
                <Text style={st.basketSub}>
                  Price goes {a.type.toLowerCase()} {a.target}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setAlerts(prev => prev.filter(x => x.id !== a.id));
                  Alert.alert('Alert deleted', `${a.symbol} price alert removed.`);
                }}>
                <Text style={st.deleteText}>DELETE</Text>
              </TouchableOpacity>
            </View>
          </DetailCard>
        ))
      )}
      <View style={{ height: 20 }} />
    </SAFE>
  );
};

const st = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: 20, paddingBottom: 10, paddingHorizontal: 8 },
  heroIcon: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  heroTitle: { color: colors.text, fontSize: 21, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  heroSub: { color: colors.secondaryText, fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 12 },

  modifyHead: { marginBottom: 8 },
  modifySymbol: { fontSize: 19, fontWeight: 'bold' },
  modifySub: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  twoCol: { flexDirection: 'row', marginBottom: 6 },
  col: { flex: 1, marginRight: 10 },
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
    marginBottom: 10,
  },

  basketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#3a4152',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkboxOn: { borderColor: colors.accent, backgroundColor: '#1d2540' },
  checkboxTick: { color: colors.accent, fontSize: 13, fontWeight: 'bold' },
  basketSymbol: { color: colors.text, fontSize: 14, fontWeight: '700' },
  basketSub: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  basketPrice: { fontSize: 14, fontWeight: '700' },

  alertRow: { flexDirection: 'row', alignItems: 'center' },
  alertIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#20242e',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  deleteText: { color: colors.error, fontSize: 11, fontWeight: 'bold' },
});

export { OrderConfirmedScreen, ModifyOrderScreen, BasketOrdersScreen, PriceAlertScreen };
