import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';

/* -------------------------------------------------------------------------- */
/*                              SHARED HEADER                                 */
/* -------------------------------------------------------------------------- */

const DetailHeader = ({ navigation, title }: any) => (
  <View style={styles.header}>
    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
      <Text style={styles.backArrow}>←</Text>
    </TouchableOpacity>
    <Text style={styles.headerTitle}>{title}</Text>
  </View>
);

const InfoRow = ({ label, value, onPress }: any) => (
  <TouchableOpacity style={styles.infoRow} onPress={onPress}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value} ›</Text>
  </TouchableOpacity>
);

/* -------------------------------------------------------------------------- */
/*                             TRACK REQUESTS                                 */
/* -------------------------------------------------------------------------- */

const TrackRequestsScreen = ({ navigation }: any) => (
  <SafeAreaView style={globalStyles.container}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title="Track Requests" />
    <View style={styles.emptyBox}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={styles.emptyTitle}>No requests found</Text>
      <Text style={styles.emptySubtitle}>
        View your profile modification requests here. Any change you request to your account will
        appear on this page with its latest status.
      </Text>
      <TouchableOpacity
        style={styles.outlineBtn}
        onPress={() => Alert.alert('Track Requests', 'No pending profile modification requests.')}>
        <Text style={styles.outlineBtnText}>VIEW PROFILE MODIFICATION REQUESTS</Text>
      </TouchableOpacity>
    </View>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                          ACCOUNT OPENING FORM                              */
/* -------------------------------------------------------------------------- */

const AccountOpeningFormScreen = ({ navigation }: any) => (
  <SafeAreaView style={globalStyles.container}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title="Account Opening Form" />
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.pageIntro}>Download your signed form</Text>

      <View style={styles.docCard}>
        <View style={styles.docIconWrap}>
          <Text style={styles.docIcon}>📄</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.docTitle}>Account Opening Form</Text>
          <Text style={styles.docMeta}>ANKIT PATIDAR • Client ID: A483704</Text>
          <Text style={styles.docMeta}>PDF • 2 pages • Signed digitally</Text>
        </View>
      </View>

      <View style={styles.detailCard}>
        <InfoRow label="Name" value="ANKIT PATIDAR" />
        <InfoRow label="Client ID" value="A483704" />
        <InfoRow label="Segments" value="Equity, F&O, Commodity" />
        <InfoRow label="Demat Account" value="Active" />
      </View>

      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={() => Alert.alert('Download', 'Your signed Account Opening Form download has started.')}>
        <Text style={styles.primaryBtnText}>⭳  DOWNLOAD FORM</Text>
      </TouchableOpacity>
      <Text style={styles.noteText}>
        The form is password protected. Use your PAN in uppercase as the password to open it.
      </Text>
    </ScrollView>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                            BROKERAGE CHARGES                               */
/* -------------------------------------------------------------------------- */

const BROKERAGE_PLANS = [
  { label: 'Equity Delivery', value: '₹0' },
  { label: 'Equity Intraday', value: '₹20 or 0.05%' },
  { label: 'F&O Futures', value: '₹20 per order' },
  { label: 'F&O Options', value: '₹20 per order' },
  { label: 'Currency Futures', value: '₹20 per order' },
  { label: 'Commodity', value: '₹20 per order' },
  { label: 'MTF Interest', value: '12.99% p.a.' },
  { label: 'AMC', value: '₹0 for first year' },
];

const BrokerageChargesScreen = ({ navigation }: any) => (
  <SafeAreaView style={globalStyles.container}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title="Brokerage Charges" />
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.planCard}>
        <Text style={styles.planLabel}>Current Plan</Text>
        <Text style={styles.planName}>iTrade Premier Plus</Text>
        <TouchableOpacity
          style={styles.upgradePill}
          onPress={() => Alert.alert('Upgrade', 'Pro Plus upgrade will be available soon.')}>
          <Text style={styles.upgradePillText}>Upgrade to Pro Plus</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Your brokerage plan</Text>
      <View style={styles.detailCard}>
        {BROKERAGE_PLANS.map((p, idx) => (
          <View
            key={p.label}
            style={[styles.infoRow, idx === BROKERAGE_PLANS.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={styles.infoLabel}>{p.label}</Text>
            <Text style={styles.infoValue}>{p.value}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.noteText}>
        Brokerage is charged per executed order. Taxes and statutory charges are levied as per
        exchange and SEBI guidelines.
      </Text>
    </ScrollView>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                                 SETTINGS                                   */
/* -------------------------------------------------------------------------- */

const SettingsScreen = ({ navigation }: any) => {
  const [notifications, setNotifications] = useState(true);
  const [priceAlerts, setPriceAlerts] = useState(true);
  const [biometric, setBiometric] = useState(false);

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <DetailHeader navigation={navigation} title="Settings" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.detailCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Push Notifications</Text>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: '#2c3342', true: colors.accent }}
              thumbColor="#fff"
            />
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Price Alerts</Text>
            <Switch
              value={priceAlerts}
              onValueChange={setPriceAlerts}
              trackColor={{ false: '#2c3342', true: colors.accent }}
              thumbColor="#fff"
            />
          </View>
          <InfoRow
            label="Language"
            value="English"
            onPress={() => Alert.alert('Language', 'English • हिंदी • ગુજરાતી\nMore languages coming soon.')}
          />
          <InfoRow
            label="Theme"
            value="Dark"
            onPress={() => Alert.alert('Theme', 'Dark theme is active for Angel One.')}
          />
        </View>

        <Text style={styles.sectionTitle}>Security</Text>
        <View style={styles.detailCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Biometric Login</Text>
            <Switch
              value={biometric}
              onValueChange={setBiometric}
              trackColor={{ false: '#2c3342', true: colors.accent }}
              thumbColor="#fff"
            />
          </View>
          <InfoRow label="Change PIN" value="" onPress={() => navigation.navigate('Pin')} />
          <InfoRow
            label="Manage Devices"
            value="1 device"
            onPress={() => Alert.alert('Manage Devices', 'Android device • This phone\nLast active: Today, 10:42 AM')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                                 ABOUT US                                   */
/* -------------------------------------------------------------------------- */

const AboutUsScreen = ({ navigation }: any) => (
  <SafeAreaView style={globalStyles.container}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title="About Us" />
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.aboutHero}>
        <Text style={styles.aboutLogo}>Angel One</Text>
        <Text style={styles.aboutTagline}>for savings</Text>
        <Text style={styles.aboutVersion}>App Version 126.11.1 (1504)</Text>
      </View>

      <Text style={styles.aboutBody}>
        Angel One is a leading fintech company offering broking, mutual funds, IPOs, ETFs, F&O and
        commodity trading. Trusted by 3.5 Crore+ Indians, we make investing simple, transparent and
        paperless.
      </Text>

      <View style={styles.detailCard}>
        <InfoRow
          label="Terms & Conditions"
          value=""
          onPress={() => Alert.alert('Terms & Conditions', 'By using Angel One you agree to the exchange and SEBI terms of use.')}
        />
        <InfoRow
          label="Privacy Policy"
          value=""
          onPress={() => Alert.alert('Privacy Policy', 'Your data is stored securely and never shared without consent.')}
        />
        <InfoRow
          label="Investor Charter"
          value=""
          onPress={() => Alert.alert('Investor Charter', 'Angel One is committed to fair and transparent dealings with investors.')}
        />
        <InfoRow
          label="Grievance Redressal"
          value=""
          onPress={() => Alert.alert('Grievance Redressal', 'Write to support@angelone.in or call 1800 1020.')}
        />
        <InfoRow label="SEBI Registration" value="INZ000161534" />
      </View>
      <Text style={styles.noteText}>© Angel One Limited. All rights reserved.</Text>
    </ScrollView>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                            FUND TRANSACTIONS                               */
/* -------------------------------------------------------------------------- */

const FundTransactionsScreen = ({ navigation }: any) => (
  <SafeAreaView style={globalStyles.container}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title="Fund Transactions" />
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.pageIntro}>History of funds added and withdrawn</Text>
      <View style={styles.fundSummaryRow}>
        <View style={styles.fundSummaryCard}>
          <Text style={styles.fundSummaryLabel}>Funds Added</Text>
          <Text style={styles.fundSummaryValue}>₹0.00</Text>
        </View>
        <View style={styles.fundSummaryCard}>
          <Text style={styles.fundSummaryLabel}>Funds Withdrawn</Text>
          <Text style={styles.fundSummaryValue}>₹0.00</Text>
        </View>
      </View>
      <View style={styles.emptyBox}>
        <Text style={styles.emptyIcon}>💸</Text>
        <Text style={styles.emptyTitle}>No fund transactions yet</Text>
        <Text style={styles.emptySubtitle}>
          Your fund add and withdrawal history will appear here.
        </Text>
      </View>
    </ScrollView>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                             DOWNLOAD REPORTS                               */
/* -------------------------------------------------------------------------- */

const REPORTS = [
  { title: 'Statement (Ledger)', subtitle: 'Your transactions with Angel One', icon: '📒' },
  { title: 'Profit & Loss', subtitle: 'Profit and loss by trade exit dates', icon: '📊' },
  { title: 'Tax P&L', subtitle: 'Capital gains statement for tax filing', icon: '🧾' },
  { title: 'Trade Book', subtitle: 'All executed trades for the period', icon: '📈' },
  { title: 'Contract Notes', subtitle: 'Download contract notes for executed orders', icon: '📝' },
  { title: 'Holdings Statement', subtitle: 'Your current demat holdings', icon: '💼' },
];

const DownloadReportsScreen = ({ navigation }: any) => (
  <SafeAreaView style={globalStyles.container}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title="Download Reports" />
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.pageIntro}>Reports in .xlsx and .pdf formats</Text>
      <View style={styles.detailCard}>
        {REPORTS.map((r, idx) => (
          <TouchableOpacity
            key={r.title}
            style={[styles.infoRow, idx === REPORTS.length - 1 && { borderBottomWidth: 0 }]}
            onPress={() => Alert.alert('Download', `${r.title} will be sent to your registered email.`)}>
            <View style={styles.reportLeft}>
              <Text style={styles.reportIcon}>{r.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>{r.title}</Text>
                <Text style={styles.reportSubtitle}>{r.subtitle}</Text>
              </View>
            </View>
            <Text style={styles.downloadIcon}>⭳</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                             PROFIT AND LOSS                                */
/* -------------------------------------------------------------------------- */

const ProfitLossScreen = ({ navigation }: any) => {
  const [segment, setSegment] = useState('Equity');
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <DetailHeader navigation={navigation} title="Profit and Loss" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.plGrid}>
          <View style={styles.plCard}>
            <Text style={styles.plLabel}>Realised P&L</Text>
            <Text style={styles.plValue}>₹0.00</Text>
          </View>
          <View style={styles.plCard}>
            <Text style={styles.plLabel}>Unrealised P&L</Text>
            <Text style={styles.plValue}>₹0.00</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          {['Equity', 'F&O', 'Commodity', 'Currency'].map(s => (
            <TouchableOpacity
              key={s}
              style={[styles.chip, segment === s && styles.chipActive]}
              onPress={() => setSegment(s)}>
              <Text style={[styles.chipText, segment === s && styles.chipTextActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyTitle}>No trades to show</Text>
          <Text style={styles.emptySubtitle}>
            Your {segment} profit and loss will appear here once you start trading.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  backBtn: { paddingRight: 14 },
  backArrow: { color: colors.text, fontSize: 24 },
  headerTitle: { color: colors.text, fontSize: 20, fontWeight: 'bold' },
  content: { paddingHorizontal: 16, paddingBottom: 32 },

  pageIntro: { color: colors.secondaryText, fontSize: 13, marginBottom: 16 },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', marginTop: 18, marginBottom: 10 },

  detailCard: {
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#252b37',
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#252b37',
  },
  infoLabel: { color: colors.text, fontSize: 14, flex: 1, paddingRight: 8 },
  infoValue: { color: colors.secondaryText, fontSize: 13, fontWeight: '600' },

  emptyBox: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 12 },
  emptyIcon: { fontSize: 44, marginBottom: 16 },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  emptySubtitle: { color: colors.secondaryText, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginTop: 24,
  },
  outlineBtnText: { color: colors.accent, fontSize: 12, fontWeight: 'bold' },

  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  docIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#1d2540',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  docIcon: { fontSize: 22 },
  docTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', marginBottom: 4 },
  docMeta: { color: colors.secondaryText, fontSize: 12, marginTop: 2 },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnText: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  noteText: { color: colors.secondaryText, fontSize: 12, lineHeight: 18, marginTop: 16 },

  planCard: {
    backgroundColor: '#243247',
    borderRadius: 12,
    padding: 18,
    marginBottom: 8,
  },
  planLabel: { color: colors.secondaryText, fontSize: 12, marginBottom: 6 },
  planName: { color: colors.text, fontSize: 20, fontWeight: 'bold', marginBottom: 14 },
  upgradePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#f5c542',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  upgradePillText: { color: '#1b1f28', fontSize: 13, fontWeight: 'bold' },

  aboutHero: { alignItems: 'center', paddingVertical: 26 },
  aboutLogo: { color: colors.text, fontSize: 28, fontWeight: 'bold' },
  aboutTagline: { color: colors.accent, fontSize: 18, fontStyle: 'italic', marginTop: -2 },
  aboutVersion: { color: colors.secondaryText, fontSize: 12, marginTop: 10 },
  aboutBody: { color: colors.secondaryText, fontSize: 13, lineHeight: 20, marginBottom: 16 },

  fundSummaryRow: { flexDirection: 'row', marginBottom: 8 },
  fundSummaryCard: {
    flex: 1,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    padding: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  fundSummaryLabel: { color: colors.secondaryText, fontSize: 12, marginBottom: 6 },
  fundSummaryValue: { color: colors.text, fontSize: 18, fontWeight: 'bold' },

  reportLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  reportIcon: { fontSize: 20, marginRight: 12 },
  reportSubtitle: { color: colors.secondaryText, fontSize: 11, marginTop: 3 },
  downloadIcon: { color: colors.accent, fontSize: 22, marginLeft: 8 },

  plGrid: { flexDirection: 'row', marginBottom: 16 },
  plCard: {
    flex: 1,
    backgroundColor: '#1b1f28',
    borderRadius: 12,
    padding: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#252b37',
  },
  plLabel: { color: colors.secondaryText, fontSize: 12, marginBottom: 6 },
  plValue: { color: colors.text, fontSize: 18, fontWeight: 'bold' },
  chip: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 10,
  },
  chipActive: { borderColor: colors.accent, backgroundColor: '#1d2540' },
  chipText: { color: colors.secondaryText, fontSize: 13 },
  chipTextActive: { color: colors.accent, fontWeight: 'bold' },
});

export {
  TrackRequestsScreen,
  AccountOpeningFormScreen,
  BrokerageChargesScreen,
  SettingsScreen,
  AboutUsScreen,
  FundTransactionsScreen,
  DownloadReportsScreen,
  ProfitLossScreen,
};
