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
import { globalStyles } from '../theme/styles';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { fetchFunds, formatRupees } from '../api/account';
import { useAccountData, useSession } from '../store/SessionContext';

const ACCOUNT_REPORTS = [
  {
    title: 'Statement (Ledger)',
    subtitle: 'Your transactions with Angel One',
    icon: '📒',
    route: 'Statement',
  },
  {
    title: 'Trades and Charges',
    subtitle: 'All your charges in one place',
    icon: '📄',
    route: 'TradesAndCharges',
  },
  {
    title: 'Profit and Loss',
    subtitle: 'Profit and Loss by trade exit dates for tax reporting',
    icon: '📊',
    route: 'ProfitLoss',
  },
  {
    title: 'Fund Transactions',
    subtitle: 'History of funds added and withdrawn',
    icon: '💸',
    route: 'FundTransactions',
  },
  {
    title: 'Download Reports',
    subtitle: 'Reports in .xlsx and .pdf formats',
    icon: '⭳',
    route: 'DownloadReports',
  },
];

const YourAccountSummary = ({ navigation }: any) => {
  const { user } = useSession();
  const { data: funds, loading: fundsLoading, error: fundsError } = useAccountData(fetchFunds, []);
  const balanceText = fundsLoading
    ? 'Loading…'
    : fundsError || !funds
    ? 'Unavailable'
    : formatRupees(funds.funds_available);

  return (
  <SafeAreaView style={globalStyles.container}>
    <StatusBar barStyle="light-content" />
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Account</Text>
      </View>

      {/* Trading balance */}
      <View style={styles.balanceCard}>
        <View style={styles.balanceTopRow}>
          <View>
            <Text style={styles.balanceLabel}>Trading Balance</Text>
            <Text style={styles.balanceValue}>{balanceText}</Text>
            {funds && !fundsError && (
              <Text style={[styles.balanceLabel, { marginTop: 4 }]}>
                Funds blocked: {formatRupees(funds.funds_used)}
              </Text>
            )}
          </View>
          <AppIcon name="›" style={styles.balanceChevron} />
        </View>
        <View style={styles.balanceActions}>
          <TouchableOpacity
            style={styles.withdrawBtn}
            onPress={() => navigation.navigate('Withdraw')}>
            <Text style={styles.withdrawText}>WITHDRAW</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addFundsBtn}
            onPress={() => navigation.navigate('AddFunds')}>
            <Text style={styles.addFundsText}>ADD FUNDS</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Quick links */}
      <View style={styles.quickLinks}>
        <QuickLink
          title="PLEDGE HOLDINGS"
          subtitle="Pledge stocks or mutual funds you hold to increase trading balance"
          icon="🔗"
          onPress={() => navigation.navigate('PledgeHoldings')}
        />
        <QuickLink
          title="PAY LATER (MTF)"
          subtitle="View and analyse your MTF stocks"
          icon="％"
          onPress={() => navigation.navigate('PayLaterMTF')}
        />
      </View>

      {/* Profile */}
      <TouchableOpacity
        style={styles.profileSummary}
        onPress={() => navigation.navigate('Profile')}>
        <View style={styles.profileLeft}>
          <View style={styles.profileIcon}>
            <AppIcon name="👤" style={{ fontSize: 15 }} />
          </View>
          <View>
            <Text style={styles.profileName}>{user?.name || 'Not signed in'}</Text>
            <Text style={styles.profileId}>Client ID: {user?.client_id || '—'}</Text>
          </View>
        </View>
        <AppIcon name="›" style={styles.arrowIcon} />
      </TouchableOpacity>

      {/* Refer & Earn */}
      <View style={styles.referCard}>
        <View style={styles.referInfo}>
          <View style={styles.referIconCircle}>
            <AppIcon name="🤝" style={{ fontSize: 15 }} />
          </View>
          <View>
            <Text style={styles.referTitle}>Refer & Earn ₹2250</Text>
            <Text style={styles.referSubtitle}>For every friend who joins & trades</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.whatsappBtn}
          onPress={() => navigation.navigate('ReferAndEarn')}>
          <AppIcon name="💬" style={styles.whatsappIcon} />
        </TouchableOpacity>
      </View>

      {/* Reports & Statement */}
      <View style={styles.reportsSection}>
        <Text style={styles.reportsTitle}>Reports and Statement</Text>
        <Text style={styles.reportsSubtitle}>All your investments and trades in one place</Text>

        {ACCOUNT_REPORTS.map((item, idx) => (
          <TouchableOpacity
            key={item.title}
            style={[
              styles.reportRow,
              idx === ACCOUNT_REPORTS.length - 1 && { borderBottomWidth: 0 },
            ]}
            onPress={() => navigation.navigate(item.route)}>
            <AppIcon name={item.icon} style={styles.reportIcon} />
            <View style={{ flex: 1 }}>
              <Text style={styles.reportTitle}>{item.title}</Text>
              <Text style={styles.reportSubtitle}>{item.subtitle}</Text>
            </View>
            <AppIcon name="›" style={styles.reportChevron} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Feedback banner */}
      <View style={styles.feedbackBanner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.feedbackTitle}>Your Feedback Makes Us Better!</Text>
          <Text style={styles.feedbackText}>Your voice matters. Share your thoughts with us</Text>
          <TouchableOpacity
            style={styles.feedbackBtn}
            onPress={() => navigation.navigate('Feedback')}>
            <Text style={styles.feedbackBtnText}>Share Feedback</Text>
          </TouchableOpacity>
        </View>
        <AppIcon name="👍" style={styles.feedbackEmoji} />
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
  </SafeAreaView>
  );
};

const QuickLink = ({ title, subtitle, icon, onPress }: any) => (
  <TouchableOpacity style={styles.quickLinkCard} onPress={onPress}>
    <View style={styles.quickLinkIconCircle}>
      <AppIcon name={icon} style={styles.quickLinkIcon} />
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text style={styles.quickLinkTitle}>{title}</Text>
      <AppIcon name="chevronRight" size={13} color={colors.secondaryText} style={{ marginLeft: 2 }} />
    </View>
    <Text style={styles.quickLinkSubtitle}>{subtitle}</Text>
  </TouchableOpacity>
);

const AddFundsScreen = ({ navigation }: any) => {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('UPI');
  const quick = ['500', '1000', '5000', '10000'];

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.subHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <AppIcon name="←" style={styles.backArrow} />
        </TouchableOpacity>
        <Text style={styles.subTitle}>Add Funds</Text>
      </View>
      <ScrollView contentContainerStyle={styles.paddingContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Amount</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[styles.input, { marginRight: 6 }]}>₹</Text>
            <TextInput
              style={[styles.input, { flex: 1, paddingVertical: 0 }]}
              placeholder="0.00"
              placeholderTextColor={colors.secondaryText}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
          {quick.map(q => (
            <TouchableOpacity
              key={q}
              style={{
                borderWidth: 1,
                borderColor: amount === q ? colors.accent : '#2c3342',
                backgroundColor: amount === q ? '#1d2540' : 'transparent',
                borderRadius: 18,
                paddingHorizontal: 16,
                paddingVertical: 8,
                marginRight: 8,
                marginBottom: 8,
              }}
              onPress={() => setAmount(q)}>
              <Text style={{ color: amount === q ? colors.accent : colors.text, fontSize: 11 }}>
                ₹{Number(q).toLocaleString('en-IN')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { marginBottom: 10 }]}>Payment method</Text>
        <View style={{ flexDirection: 'row', marginBottom: 16 }}>
          {['UPI', 'Net Banking'].map(m => (
            <TouchableOpacity
              key={m}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: method === m ? colors.accent : '#2c3342',
                backgroundColor: method === m ? '#1d2540' : 'transparent',
                borderRadius: 10,
                paddingVertical: 12,
                alignItems: 'center',
                marginRight: m === 'UPI' ? 10 : 0,
              }}
              onPress={() => setMethod(m)}>
              <Text style={{ color: method === m ? colors.accent : colors.text, fontWeight: '600', fontSize: 11 }}>
                {m}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.subtitle}>
          Add Funds requests are not submitted from the app in this build. Your trading balance is
          managed by the administrator, so any funds credited from the admin panel appear here
          automatically.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            Alert.alert(
              'Not submitted',
              'Self-service add funds is not enabled. Your balance changes when the administrator credits funds to your account.',
            );
          }}>
          <Text style={styles.buttonText}>ADD FUNDS</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const WithdrawScreen = ({ navigation }: any) => {
  const [amount, setAmount] = useState('');
  const { data: funds, loading, error } = useAccountData(fetchFunds, []);
  const availableText = loading ? 'Loading…' : error || !funds ? 'Unavailable' : formatRupees(funds.funds_available);
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.subHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <AppIcon name="←" style={styles.backArrow} />
        </TouchableOpacity>
        <Text style={styles.subTitle}>Withdraw Funds</Text>
      </View>
      <View style={styles.paddingContainer}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Amount</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[styles.input, { marginRight: 6 }]}>₹</Text>
            <TextInput
              style={[styles.input, { flex: 1, paddingVertical: 0 }]}
              placeholder="0.00"
              placeholderTextColor={colors.secondaryText}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
          </View>
        </View>
        <Text style={styles.subtitle}>
          Available to withdraw: {availableText}{'\n'}Withdrawals are not submitted from the app in
          this build; your funds are managed centrally by the administrator.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            Alert.alert(
              'Not submitted',
              'Self-service withdrawals are not enabled. Your balance is managed by the administrator.',
            );
          }}>
          <Text style={styles.buttonText}>WITHDRAW</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  title: { color: colors.text, fontSize: 20, fontWeight: 'bold' },

  balanceCard: { backgroundColor: '#181b24', marginHorizontal: 10, marginBottom: 10, padding: 16, borderRadius: 14 },
  balanceTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  balanceLabel: { color: colors.secondaryText, fontSize: 11, marginBottom: 6 },
  balanceValue: { color: colors.text, fontSize: 26, fontWeight: 'bold' },
  balanceChevron: { color: colors.accent, fontSize: 20 },
  balanceActions: { flexDirection: 'row', justifyContent: 'space-between' },
  withdrawBtn: {
    flex: 0.48,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
  },
  withdrawText: { color: colors.accent, fontWeight: 'bold', fontSize: 11 },
  addFundsBtn: {
    flex: 0.48,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.accent,
    alignItems: 'center',
  },
  addFundsText: { color: colors.text, fontWeight: 'bold', fontSize: 11 },

  quickLinks: { flexDirection: 'row', paddingHorizontal: 10, marginBottom: 10 },
  quickLinkCard: { flex: 1, backgroundColor: '#181b24', marginHorizontal: 6, padding: 14, borderRadius: 12 },
  quickLinkIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#22303f',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  quickLinkIcon: { fontSize: 14 },
  quickLinkTitle: { color: colors.accent, fontSize: 10, fontWeight: 'bold', marginBottom: 8 },
  quickLinkSubtitle: { color: colors.secondaryText, fontSize: 10, lineHeight: 15 },

  profileSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#181b24',
    marginBottom: 8,
  },
  profileLeft: { flexDirection: 'row', alignItems: 'center' },
  profileIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#20242e',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  profileName: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  profileId: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  arrowIcon: { color: colors.accent, fontSize: 19 },

  referCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#181b24',
    marginBottom: 10,
  },
  referInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  referIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1c3b3a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  referTitle: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  referSubtitle: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
  whatsappBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1fa855',
    justifyContent: 'center',
    alignItems: 'center',
  },
  whatsappIcon: { fontSize: 17 },

  reportsSection: { backgroundColor: '#181b24', marginHorizontal: 10, borderRadius: 14, padding: 16, marginBottom: 12 },
  reportsTitle: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  reportsSubtitle: { color: colors.secondaryText, fontSize: 11, marginTop: 4, marginBottom: 8 },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#232833',
  },
  reportIcon: { fontSize: 17, marginRight: 14, width: 26, textAlign: 'center' },
  reportTitle: { color: colors.text, fontSize: 13, fontWeight: '600' },
  reportSubtitle: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  reportChevron: { color: colors.secondaryText, fontSize: 17, marginLeft: 8 },

  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2b2a5e',
    marginHorizontal: 10,
    borderRadius: 14,
    padding: 16,
  },
  feedbackTitle: { color: colors.text, fontSize: 14, fontWeight: 'bold', marginBottom: 6 },
  feedbackText: { color: '#c9c8e8', fontSize: 10, lineHeight: 15, marginBottom: 12 },
  feedbackBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  feedbackBtnText: { color: colors.text, fontSize: 10, fontWeight: 'bold' },
  feedbackEmoji: { fontSize: 34, marginLeft: 10 },

  subHeader: { paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center' },
  backArrow: { color: colors.text, fontSize: 20, marginRight: 16 },
  subTitle: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
  paddingContainer: { padding: 20 },
  subtitle: { color: colors.secondaryText, marginBottom: 20, fontSize: 11 },
  inputContainer: { backgroundColor: colors.card, padding: 20, borderRadius: 10, marginBottom: 20 },
  label: { color: colors.secondaryText, marginBottom: 10 },
  input: { color: colors.text, fontSize: 20 },
  button: { backgroundColor: colors.primary, padding: 15, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: colors.text, fontWeight: 'bold' },
});

export { AddFundsScreen, WithdrawScreen, YourAccountSummary };
