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
import { useSession } from '../store/SessionContext';
import { cancelOrderRequest } from '../api/account';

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
  const symbol = p.symbol || '—';
  const qty = p.qty || '—';
  const price = p.price || '—';
  const orderType = p.orderType || '—';
  const product = p.product || '—';
  const exchange = p.exchange || 'NSE';
  const orderId = p.orderId || '—';
  const isBuy = side === 'BUY';
  const status = String(p.status || 'EXECUTED').toUpperCase();
  const isPending = !/EXEC|FILL|COMPLETE/.test(status);

  return (
    <SAFE navigation={navigation} title="Order Details">
      <View style={st.hero}>
        <View style={[st.heroIcon, { backgroundColor: isPending ? '#3a3020' : '#14342c' }]}>
          <AppIcon
            name={isPending ? 'hourglass' : 'circleCheck'}
            size={30}
            color={isPending ? '#f5c542' : colors.success}
          />
        </View>
        <Text style={st.heroTitle}>{isPending ? 'Order recorded' : 'Order executed'}</Text>
        <Text style={st.heroSub}>
          {isPending
            ? 'Your order is recorded on the server with this status.'
            : 'Your order was executed on the server and reflects in your portfolio.'}
        </Text>
        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          <Pill label={side} tone={isBuy ? 'green' : 'red'} />
          <View style={{ marginLeft: 8 }}>
            <Pill label={status} tone={isPending ? 'gold' : 'green'} />
          </View>
        </View>
      </View>

      <Text style={ds.sectionTitle}>Order summary</Text>
      <DetailCard>
        <DetailRow label="Stock" value={symbol} />
        <DetailRow label="Exchange" value={exchange} />
        <DetailRow label="Product" value={product} />
        <DetailRow label="Order type" value={orderType} />
        <DetailRow label="Quantity" value={`${qty} share(s)`} />
        <DetailRow label="Price" value={price} />
        <DetailRow label="Order ID" value={orderId} />
        <DetailRow label="Validity" value="DAY" last />
      </DetailCard>

      <PrimaryButton title="VIEW ORDERS" onPress={() => navigation.navigate('Main', { screen: 'Orders' })} />
      <OutlineButton title="PLACE ANOTHER ORDER" onPress={() => navigation.goBack()} />
      <Text style={ds.disclaimer}>
        Orders are stored on the Angel One clone server. Contract notes are not generated.
      </Text>
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                               MODIFY ORDER                                 */
/* -------------------------------------------------------------------------- */

const ModifyOrderScreen = ({ navigation, route }: any) => {
  const p = route?.params || {};
  const { token } = useSession();
  const orderId = p.orderId;
  const [busy, setBusy] = useState(false);

  const cancel = () => {
    if (!orderId) {
      Alert.alert('Cancel order', 'Open Orders to cancel an order.');
      return;
    }
    if (!token) {
      Alert.alert('Sign in required', 'Sign in with your Client ID to cancel orders.');
      return;
    }
    Alert.alert('Cancel order', `Cancel order ${orderId}?`, [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'CANCEL ORDER',
        style: 'destructive',
        onPress: async () => {
          if (busy) return;
          setBusy(true);
          const res = await cancelOrderRequest(token, String(orderId));
          setBusy(false);
          if (!res.ok) {
            Alert.alert('Not cancelled', res.error || 'The server rejected the request.');
            return;
          }
          Alert.alert('Order cancelled', 'The order was cancelled on the server.');
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <SAFE navigation={navigation} title="Modify Order">
      <View style={st.modifyHead}>
        <Text style={[st.modifySymbol, { color: (p.side || 'BUY') === 'BUY' ? colors.success : colors.error }]}>
          {p.side || 'BUY'} {p.symbol || '—'}
        </Text>
        <Text style={st.modifySub}>Order ID: {orderId || '—'}</Text>
      </View>

      <DetailCard>
        <DetailRow label="Quantity" value={p.qty ? `${p.qty} share(s)` : '—'} />
        <DetailRow label="Price" value={p.price || '—'} />
        <DetailRow label="Order type" value={p.orderType || '—'} />
        <DetailRow label="Product" value={p.product || '—'} />
        <DetailRow label="Status" value={p.status || '—'} last />
      </DetailCard>

      <EmptyState
        icon="✎"
        title="Modification not available"
        subtitle="The server supports placing and cancelling orders, not modifying them. Cancel the order and place a new one instead."
      />

      <OutlineButton title={busy ? 'CANCELLING…' : 'CANCEL ORDER'} onPress={cancel} />
    </SAFE>
  );
};

/* -------------------------------------------------------------------------- */
/*                               BASKET ORDERS                                */
/* -------------------------------------------------------------------------- */

const BasketOrdersScreen = ({ navigation }: any) => (
  <SAFE navigation={navigation} title="Basket Order">
    <EmptyState
      icon="📦"
      title="Basket orders unavailable"
      subtitle="The server does not support multi-leg basket orders yet. Place orders individually from any stock page."
    />
    <PrimaryButton title="VIEW ORDERS" onPress={() => navigation.navigate('Main', { screen: 'Orders' })} />
  </SAFE>
);

/* -------------------------------------------------------------------------- */
/*                               PRICE ALERTS                                 */
/* -------------------------------------------------------------------------- */

const PriceAlertScreen = ({ navigation, route }: any) => {
  const [symbol, setSymbol] = useState(route?.params?.symbol || '');
  const [alertType, setAlertType] = useState('Above');
  const [target, setTarget] = useState('');
  const [alerts, setAlerts] = useState<
    { id: number; symbol: string; type: string; target: string }[]
  >([]);

  const create = () => {
    if (!symbol.trim() || !target.trim()) {
      Alert.alert('Missing details', 'Enter the stock symbol and target price.');
      return;
    }
    setAlerts(prev => [
      { id: Date.now(), symbol: symbol.trim().toUpperCase(), type: alertType, target: `₹${target.trim()}` },
      ...prev,
    ]);
    setSymbol('');
    setTarget('');
    Alert.alert(
      'Alert saved on this device',
      `Local reminder for ${symbol.trim().toUpperCase()} going ${alertType.toLowerCase()} ₹${target.trim()}. The server does not send push notifications.`,
    );
  };

  return (
    <SAFE navigation={navigation} title="Price Alerts">
      <Text style={ds.intro}>
        Alerts are kept only in this screen's memory on your device. The server does not provide
        push notifications.
      </Text>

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

      <PrimaryButton title="SAVE ALERT" onPress={create} />

      <Text style={ds.sectionTitle}>Your alerts</Text>
      {alerts.length === 0 ? (
        <EmptyState icon="🔔" title="No price alerts" subtitle="Create a local alert to keep track of a price level." />
      ) : (
        alerts.map(a => (
          <DetailCard key={a.id} style={{ paddingVertical: 12 }}>
            <View style={st.alertRow}>
              <View style={st.alertIcon}>
                <AppIcon name="🔔" style={{ fontSize: 14 }} />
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
                  Alert.alert('Alert removed', `${a.symbol} alert removed from this device.`);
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
  heroTitle: { color: colors.text, fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  heroSub: { color: colors.secondaryText, fontSize: 11, textAlign: 'center', lineHeight: 18, marginBottom: 12 },

  modifyHead: { marginBottom: 8 },
  modifySymbol: { fontSize: 16, fontWeight: 'bold' },
  modifySub: { color: colors.secondaryText, fontSize: 10, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  twoCol: { flexDirection: 'row', marginBottom: 6 },
  col: { flex: 1, marginRight: 10 },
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
  checkboxTick: { color: colors.accent, fontSize: 11, fontWeight: 'bold' },
  basketSymbol: { color: colors.text, fontSize: 12, fontWeight: '700' },
  basketSub: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  basketPrice: { fontSize: 12, fontWeight: '700' },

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
  deleteText: { color: colors.error, fontSize: 10, fontWeight: 'bold' },
});

export { OrderConfirmedScreen, ModifyOrderScreen, BasketOrdersScreen, PriceAlertScreen };
