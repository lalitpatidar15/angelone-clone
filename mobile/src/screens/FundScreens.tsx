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
import { globalStyles } from '../theme/styles';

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

const YourAccountSummary = ({ navigation }: any) => (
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
            <Text style={styles.balanceValue}>₹0.00</Text>
          </View>
          <Text style={styles.balanceChevron}>›</Text>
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
            <Text style={{ fontSize: 18 }}>👤</Text>
          </View>
          <View>
            <Text style={styles.profileName}>Ankit Patidar</Text>
            <Text style={styles.profileId}>Client ID: A483704</Text>
          </View>
        </View>
        <Text style={styles.arrowIcon}>›</Text>
      </TouchableOpacity>

      {/* Refer & Earn */}
      <View style={styles.referCard}>
        <View style={styles.referInfo}>
          <View style={styles.referIconCircle}>
            <Text style={{ fontSize: 18 }}>🤝</Text>
          </View>
          <View>
            <Text style={styles.referTitle}>Refer & Earn ₹2250</Text>
            <Text style={styles.referSubtitle}>Get ₹750 for each referral</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.whatsappBtn}
          onPress={() => navigation.navigate('ReferAndEarn')}>
          <Text style={styles.whatsappIcon}>💬</Text>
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
            <Text style={styles.reportIcon}>{item.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.reportTitle}>{item.title}</Text>
              <Text style={styles.reportSubtitle}>{item.subtitle}</Text>
            </View>
            <Text style={styles.reportChevron}>›</Text>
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
        <Text style={styles.feedbackEmoji}>👍</Text>
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
  </SafeAreaView>
);

const QuickLink = ({ title, subtitle, icon, onPress }: any) => (
  <TouchableOpacity style={styles.quickLinkCard} onPress={onPress}>
    <View style={styles.quickLinkIconCircle}>
      <Text style={styles.quickLinkIcon}>{icon}</Text>
    </View>
    <Text style={styles.quickLinkTitle}>{title} ›</Text>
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
          <Text style={styles.backArrow}>←</Text>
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
              <Text style={{ color: amount === q ? colors.accent : colors.text, fontSize: 13 }}>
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
              <Text style={{ color: method === m ? colors.accent : colors.text, fontWeight: '600', fontSize: 13 }}>
                {m}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.subtitle}>
          Transfer funds instantly via {method}. Funds are credited to your trading balance
          immediately.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            const amt = Number(amount);
            if (!amt || amt < 100) {
              Alert.alert('Enter amount', 'Minimum amount to add is ₹100.');
              return;
            }
            Alert.alert(
              'Add Funds',
              `₹${amt.toLocaleString('en-IN')} will be added to your trading balance via ${method}.`,
            );
            setAmount('');
          }}>
          <Text style={styles.buttonText}>ADD FUNDS</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const WithdrawScreen = ({ navigation }: any) => {
  const [amount, setAmount] = useState('');
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.subHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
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
          Available to withdraw: ₹0.00{'\n'}Withdrawals are processed to your primary bank account
          (HDFC Bank ••••4521) within 24 hours.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            const amt = Number(amount);
            if (!amt) {
              Alert.alert('Enter amount', 'Enter an amount to withdraw.');
              return;
            }
            Alert.alert('Withdraw', `Withdrawal of ₹${amt.toLocaleString('en-IN')} requested. It will be credited within 24 hours.`);
            setAmount('');
          }}>
          <Text style={styles.buttonText}>WITHDRAW</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  title: { color: colors.text, fontSize: 24, fontWeight: 'bold' },

  balanceCard: { backgroundColor: '#181b24', marginHorizontal: 10, marginBottom: 10, padding: 16, borderRadius: 14 },
  balanceTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  balanceLabel: { color: colors.secondaryText, fontSize: 13, marginBottom: 6 },
  balanceValue: { color: colors.text, fontSize: 30, fontWeight: 'bold' },
  balanceChevron: { color: colors.accent, fontSize: 24 },
  balanceActions: { flexDirection: 'row', justifyContent: 'space-between' },
  withdrawBtn: {
    flex: 0.48,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
  },
  withdrawText: { color: colors.accent, fontWeight: 'bold', fontSize: 13 },
  addFundsBtn: {
    flex: 0.48,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.accent,
    alignItems: 'center',
  },
  addFundsText: { color: colors.text, fontWeight: 'bold', fontSize: 13 },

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
  quickLinkIcon: { fontSize: 17 },
  quickLinkTitle: { color: colors.accent, fontSize: 12, fontWeight: 'bold', marginBottom: 8 },
  quickLinkSubtitle: { color: colors.secondaryText, fontSize: 12, lineHeight: 17 },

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
  profileName: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
  profileId: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },
  arrowIcon: { color: colors.accent, fontSize: 22 },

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
  referTitle: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  referSubtitle: { color: colors.secondaryText, fontSize: 12, marginTop: 2 },
  whatsappBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#1fa855',
    justifyContent: 'center',
    alignItems: 'center',
  },
  whatsappIcon: { fontSize: 20 },

  reportsSection: { backgroundColor: '#181b24', marginHorizontal: 10, borderRadius: 14, padding: 16, marginBottom: 12 },
  reportsTitle: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
  reportsSubtitle: { color: colors.secondaryText, fontSize: 13, marginTop: 4, marginBottom: 8 },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#232833',
  },
  reportIcon: { fontSize: 20, marginRight: 14, width: 26, textAlign: 'center' },
  reportTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  reportSubtitle: { color: colors.secondaryText, fontSize: 12, marginTop: 3 },
  reportChevron: { color: colors.secondaryText, fontSize: 20, marginLeft: 8 },

  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2b2a5e',
    marginHorizontal: 10,
    borderRadius: 14,
    padding: 16,
  },
  feedbackTitle: { color: colors.text, fontSize: 16, fontWeight: 'bold', marginBottom: 6 },
  feedbackText: { color: '#c9c8e8', fontSize: 12, lineHeight: 17, marginBottom: 12 },
  feedbackBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  feedbackBtnText: { color: colors.text, fontSize: 12, fontWeight: 'bold' },
  feedbackEmoji: { fontSize: 40, marginLeft: 10 },

  subHeader: { paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center' },
  backArrow: { color: colors.text, fontSize: 24, marginRight: 16 },
  subTitle: { color: colors.text, fontSize: 20, fontWeight: 'bold' },
  paddingContainer: { padding: 20 },
  subtitle: { color: colors.secondaryText, marginBottom: 20, fontSize: 13 },
  inputContainer: { backgroundColor: colors.card, padding: 20, borderRadius: 10, marginBottom: 20 },
  label: { color: colors.secondaryText, marginBottom: 10 },
  input: { color: colors.text, fontSize: 24 },
  button: { backgroundColor: colors.primary, padding: 15, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: colors.text, fontWeight: 'bold' },
});

export { AddFundsScreen, WithdrawScreen, YourAccountSummary };
