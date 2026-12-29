import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { fetchLedger, fetchPortfolioSummary, formatRupees, LedgerRow } from '../api/account';
import { useAccountData, useSession } from '../store/SessionContext';

/* -------------------------------------------------------------------------- */
/*                              SHARED HEADER                                 */
/* -------------------------------------------------------------------------- */

const DetailHeader = ({ navigation, title }: any) => (
  <View style={styles.header}>
    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
      <AppIcon name="←" style={styles.backArrow} />
    </TouchableOpacity>
    <Text style={styles.headerTitle}>{title}</Text>
  </View>
);

const InfoRow = ({ label, value, onPress }: any) => (
  <TouchableOpacity style={styles.infoRow} onPress={onPress}>
    <Text style={styles.infoLabel}>{label}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Text style={styles.infoValue}>{value}</Text>
      <AppIcon name="chevronRight" size={14} color={colors.secondaryText} style={{ marginLeft: 3 }} />
    </View>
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
      <AppIcon name="📋" style={styles.emptyIcon} />
      <Text style={styles.emptyTitle}>No requests found</Text>
      <Text style={styles.emptySubtitle}>
        Profile modification requests are not stored by the server in this build, so there are no
        requests to show here.
      </Text>
      <TouchableOpacity
        style={styles.outlineBtn}
        onPress={() =>
          Alert.alert(
            'Not available',
            'Profile modification requests are not submitted from the app in this build.',
          )
        }>
        <Text style={styles.outlineBtnText}>VIEW PROFILE MODIFICATION REQUESTS</Text>
      </TouchableOpacity>
    </View>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                          ACCOUNT OPENING FORM                              */
/* -------------------------------------------------------------------------- */

const AccountOpeningFormScreen = ({ navigation }: any) => {
  const { token, user } = useSession();
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <DetailHeader navigation={navigation} title="Account Opening Form" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageIntro}>Signed account opening form</Text>

        <View style={styles.docCard}>
          <View style={styles.docIconWrap}>
            <AppIcon name="📄" style={styles.docIcon} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.docTitle}>Account Opening Form</Text>
            <Text style={styles.docMeta}>
              {token && user ? `${user.name} • Client ID: ${user.client_id || '—'}` : 'Not signed in'}
            </Text>
            <Text style={styles.docMeta}>Not available for download in this build</Text>
          </View>
        </View>

        <View style={styles.detailCard}>
          <InfoRow label="Name" value={(token && user?.name) || '—'} />
          <InfoRow label="Client ID" value={(token && user?.client_id) || '—'} />
          <InfoRow label="Account status" value={(token && user?.status) || '—'} />
          <InfoRow label="Segments" value="Not available" />
        </View>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() =>
            Alert.alert('Not available', 'Account opening form download is not available from the app in this build.')
          }>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
            <AppIcon name="download" size={16} color={colors.text} style={{ marginRight: 6 }} />
            <Text style={styles.primaryBtnText}>DOWNLOAD FORM</Text>
          </View>
        </TouchableOpacity>
        <Text style={styles.noteText}>
          Account and segment details are managed centrally by the administrator.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                            BROKERAGE CHARGES                               */
/* -------------------------------------------------------------------------- */

const BrokerageChargesScreen = ({ navigation }: any) => (
  <SafeAreaView style={globalStyles.container}>
    <StatusBar barStyle="light-content" />
    <DetailHeader navigation={navigation} title="Brokerage Charges" />
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.emptyBox}>
        <AppIcon name="🧾" style={styles.emptyIcon} />
        <Text style={styles.emptyTitle}>Brokerage plan unavailable</Text>
        <Text style={styles.emptySubtitle}>
          Your brokerage plan and charges are managed centrally by the administrator and are not
          available from the server in this build.
        </Text>
      </View>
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
            value="Not available"
            onPress={() =>
              Alert.alert('Manage Devices', 'Device management is not available from the server in this build.')
            }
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
        <Text style={styles.aboutVersion}>Angel One Clone • Mobile App</Text>
      </View>

      <Text style={styles.aboutBody}>
        Angel One Clone offers market data, mutual funds, IPOs, ETFs, F&O and commodity information
        in a single app. Market prices come from live public feeds; account data comes from the
        server.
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

const FundTransactionsScreen = ({ navigation }: any) => {
  const { token } = useSession();
  const { data: ledger, loading, error } = useAccountData(fetchLedger, []);

  if (!token) {
    return (
      <SafeAreaView style={globalStyles.container}>
        <StatusBar barStyle="light-content" />
        <DetailHeader navigation={navigation} title="Fund Transactions" />
        <View style={styles.emptyBox}>
          <AppIcon name="💸" style={styles.emptyIcon} />
          <Text style={styles.emptyTitle}>Sign in to view fund transactions</Text>
          <Text style={styles.emptySubtitle}>
            Fund ledger entries are saved against your account on the server.
          </Text>
          <TouchableOpacity style={styles.outlineBtn} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.outlineBtnText}>SIGN IN</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const rows: LedgerRow[] = ledger || [];
  const added = rows
    .filter(r => /CREDIT/i.test(r.type))
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const withdrawn = rows
    .filter(r => /DEBIT|WITHDRAW/i.test(r.type))
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <DetailHeader navigation={navigation} title="Fund Transactions" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageIntro}>History of funds added and withdrawn</Text>
        <View style={styles.fundSummaryRow}>
          <View style={styles.fundSummaryCard}>
            <Text style={styles.fundSummaryLabel}>Funds Added</Text>
            <Text style={styles.fundSummaryValue}>
              {loading ? 'Loading…' : error ? 'Unavailable' : formatRupees(added)}
            </Text>
          </View>
          <View style={styles.fundSummaryCard}>
            <Text style={styles.fundSummaryLabel}>Funds Withdrawn</Text>
            <Text style={styles.fundSummaryValue}>
              {loading ? 'Loading…' : error ? 'Unavailable' : formatRupees(withdrawn)}
            </Text>
          </View>
        </View>

        {loading && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptySubtitle}>Loading your fund ledger from the server…</Text>
          </View>
        )}
        {error && !loading && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptySubtitle}>Fund transactions could not be loaded from the server right now.</Text>
          </View>
        )}
        {!loading && !error && rows.length === 0 && (
          <View style={styles.emptyBox}>
            <AppIcon name="💸" style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>No fund transactions yet</Text>
            <Text style={styles.emptySubtitle}>
              Your fund add and withdrawal history will appear here.
            </Text>
          </View>
        )}
        {!loading && !error && rows.length > 0 && (
          <View style={styles.detailCard}>
            {rows.map((r, idx) => {
              const credit = /CREDIT/i.test(r.type);
              return (
                <View
                  key={r.id}
                  style={[styles.infoRow, idx === rows.length - 1 && { borderBottomWidth: 0 }]}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.infoLabel}>{r.note || r.type}</Text>
                    <Text style={styles.reportSubtitle}>
                      {String(r.created_at || '').slice(0, 10)} • {r.type}
                      {r.balance_after != null ? ` • Balance ${formatRupees(r.balance_after)}` : ''}
                    </Text>
                  </View>
                  <Text style={[styles.infoValue, { color: credit ? colors.success : colors.error }]}>
                    {credit ? '+' : '-'}
                    {formatRupees(Math.abs(Number(r.amount) || 0))}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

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
            onPress={() =>
              Alert.alert(
                'Not available',
                `${r.title} downloads are not available from the app in this build.`,
              )
            }>
            <View style={styles.reportLeft}>
              <AppIcon name={r.icon} style={styles.reportIcon} />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>{r.title}</Text>
                <Text style={styles.reportSubtitle}>{r.subtitle}</Text>
              </View>
            </View>
            <AppIcon name="⭳" style={styles.downloadIcon} />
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
  const { token } = useSession();
  const { data: summary, loading, error } = useAccountData(fetchPortfolioSummary, []);

  if (!token) {
    return (
      <SafeAreaView style={globalStyles.container}>
        <StatusBar barStyle="light-content" />
        <DetailHeader navigation={navigation} title="Profit and Loss" />
        <View style={styles.emptyBox}>
          <AppIcon name="📊" style={styles.emptyIcon} />
          <Text style={styles.emptyTitle}>Sign in to view your P&L</Text>
          <Text style={styles.emptySubtitle}>
            Profit and loss is calculated from trades and positions saved on the server.
          </Text>
          <TouchableOpacity style={styles.outlineBtn} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.outlineBtnText}>SIGN IN</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const positions = summary?.positions || [];
  const holdings = summary?.holdings || [];
  const realised = positions.reduce((sum, p) => sum + (Number(p.realized_pnl) || 0), 0);
  const unrealised =
    Number(summary?.totals?.holdingsPnl || 0) + Number(summary?.totals?.positionsPnl || 0);

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <DetailHeader navigation={navigation} title="Profit and Loss" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.plGrid}>
          <View style={styles.plCard}>
            <Text style={styles.plLabel}>Realised P&L</Text>
            <Text style={[styles.plValue, { color: realised >= 0 ? colors.success : colors.error }]}>
              {loading ? 'Loading…' : error ? 'Unavailable' : formatRupees(realised)}
            </Text>
          </View>
          <View style={styles.plCard}>
            <Text style={styles.plLabel}>Unrealised P&L</Text>
            <Text style={[styles.plValue, { color: unrealised >= 0 ? colors.success : colors.error }]}>
              {loading ? 'Loading…' : error ? 'Unavailable' : formatRupees(unrealised)}
            </Text>
          </View>
        </View>

        {error && !loading && (
          <View style={styles.emptyBox}>
            <Text style={styles.emptySubtitle}>Profit and loss could not be loaded from the server right now.</Text>
          </View>
        )}
        {!loading && !error && positions.length === 0 && holdings.length === 0 && (
          <View style={styles.emptyBox}>
            <AppIcon name="📊" style={styles.emptyIcon} />
            <Text style={styles.emptyTitle}>No trades to show</Text>
            <Text style={styles.emptySubtitle}>
              Your realised and unrealised profit and loss will appear here once you hold positions or stocks.
            </Text>
          </View>
        )}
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
  backArrow: { color: colors.text, fontSize: 20 },
  headerTitle: { color: colors.text, fontSize: 17, fontWeight: 'bold' },
  content: { paddingHorizontal: 16, paddingBottom: 32 },

  pageIntro: { color: colors.secondaryText, fontSize: 11, marginBottom: 16 },
  sectionTitle: { color: colors.text, fontSize: 13, fontWeight: 'bold', marginTop: 18, marginBottom: 10 },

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
  infoLabel: { color: colors.text, fontSize: 12, flex: 1, paddingRight: 8 },
  infoValue: { color: colors.secondaryText, fontSize: 11, fontWeight: '600' },

  emptyBox: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 12 },
  emptyIcon: { fontSize: 37, marginBottom: 16 },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  emptySubtitle: { color: colors.secondaryText, fontSize: 11, textAlign: 'center', lineHeight: 18 },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginTop: 24,
  },
  outlineBtnText: { color: colors.accent, fontSize: 10, fontWeight: 'bold' },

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
  docIcon: { fontSize: 19 },
  docTitle: { color: colors.text, fontSize: 13, fontWeight: 'bold', marginBottom: 4 },
  docMeta: { color: colors.secondaryText, fontSize: 10, marginTop: 2 },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnText: { color: colors.text, fontSize: 12, fontWeight: 'bold' },
  noteText: { color: colors.secondaryText, fontSize: 10, lineHeight: 16, marginTop: 16 },

  planCard: {
    backgroundColor: '#243247',
    borderRadius: 12,
    padding: 18,
    marginBottom: 8,
  },
  planLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 6 },
  planName: { color: colors.text, fontSize: 17, fontWeight: 'bold', marginBottom: 14 },
  upgradePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#f5c542',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  upgradePillText: { color: '#1b1f28', fontSize: 11, fontWeight: 'bold' },

  aboutHero: { alignItems: 'center', paddingVertical: 26 },
  aboutLogo: { color: colors.text, fontSize: 24, fontWeight: 'bold' },
  aboutTagline: { color: colors.accent, fontSize: 15, fontStyle: 'italic', marginTop: -2 },
  aboutVersion: { color: colors.secondaryText, fontSize: 10, marginTop: 10 },
  aboutBody: { color: colors.secondaryText, fontSize: 11, lineHeight: 18, marginBottom: 16 },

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
  fundSummaryLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 6 },
  fundSummaryValue: { color: colors.text, fontSize: 15, fontWeight: 'bold' },

  reportLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  reportIcon: { fontSize: 17, marginRight: 12 },
  reportSubtitle: { color: colors.secondaryText, fontSize: 10, marginTop: 3 },
  downloadIcon: { color: colors.accent, fontSize: 19, marginLeft: 8 },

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
  plLabel: { color: colors.secondaryText, fontSize: 10, marginBottom: 6 },
  plValue: { color: colors.text, fontSize: 15, fontWeight: 'bold' },
  chip: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 10,
  },
  chipActive: { borderColor: colors.accent, backgroundColor: '#1d2540' },
  chipText: { color: colors.secondaryText, fontSize: 11 },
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
