import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { fetchFunds, fetchLedger, fetchTrades, formatRupees } from '../api/account';
import { useAccountData, useSession } from '../store/SessionContext';

const formatDate = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const periodRange = (rows: { created_at?: string }[]) => {
  const dates = rows
    .map(r => new Date(String(r.created_at || '')))
    .filter(d => !Number.isNaN(d.getTime()))
    .sort((a, b) => a.getTime() - b.getTime());
  if (dates.length === 0) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return `${formatDate(start.toISOString())} - ${formatDate(now.toISOString())}`;
  }
  return `${formatDate(dates[0].toISOString())} - ${formatDate(dates[dates.length - 1].toISOString())}`;
};

const SignedOut = ({ navigation, title }: any) => (
  <View style={styles.emptyBox}>
    <Text style={styles.noData}>Not signed in</Text>
    <Text style={styles.noDataSubtitle}>
      Sign in with your Client ID to view data saved against your account on the server.
    </Text>
    <TouchableOpacity
      style={{
        marginTop: 14,
        borderWidth: 1,
        borderColor: colors.accent,
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
      }}
      onPress={() => navigation.navigate('Login')}>
      <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '700' }}>SIGN IN</Text>
    </TouchableOpacity>
  </View>
);

/* -------------------------------------------------------------------------- */
/*                           TRADES AND CHARGES                               */
/* -------------------------------------------------------------------------- */

const TradesAndChargesScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Trade');
  const { token } = useSession();
  const { data: trades, loading, error } = useAccountData(fetchTrades, []);
  const rows = trades || [];

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <AppIcon name="←" style={styles.backArrow} />
        </TouchableOpacity>
        <Text style={styles.title}>Trades and Charges</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => navigation.navigate('DownloadReports')}>
            <AppIcon name="⭳" style={styles.headerIcon} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => navigation.navigate('BrokerageCharges')}>
            <AppIcon name="ⓘ" style={styles.headerIcon} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabContainer}>
        {['Trade', 'Other Charges'].map(t => (
          <TouchableOpacity
            key={t}
            style={styles.tabItem}
            onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.activeTab]}>{t}</Text>
            {tab === t && <View style={styles.activeIndicator} />}
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'Trade' ? (
        !token ? (
          <SignedOut navigation={navigation} title="Trades" />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.periodRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.periodLabel}>Trades Summary for</Text>
                <Text style={styles.periodValue}>{loading ? 'Loading…' : periodRange(rows)}</Text>
              </View>
              <View style={styles.calendarBtn}>
                <AppIcon name="📅" style={styles.calendarIcon} />
              </View>
            </View>

            <View style={styles.summaryCard}>
              <View style={styles.totalPill}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.totalLabel}>Executed trades</Text>
                </View>
                <Text style={styles.totalValue}>
                  {loading ? '…' : error ? 'Unavailable' : rows.length}
                </Text>
              </View>
              <Text style={styles.summaryFooter}>
                Brokerage and statutory charge breakdown is not available from the server in this
                build.
              </Text>
            </View>

            {loading && (
              <View style={styles.emptyBox}>
                <Text style={styles.noData}>Loading…</Text>
                <Text style={styles.noDataSubtitle}>Loading your trades from the server.</Text>
              </View>
            )}
            {error && !loading && (
              <View style={styles.emptyBox}>
                <Text style={styles.noData}>Unavailable</Text>
                <Text style={styles.noDataSubtitle}>
                  Your trades could not be loaded from the server right now.
                </Text>
              </View>
            )}
            {!loading && !error && rows.length === 0 && (
              <View style={styles.emptyBox}>
                <Text style={styles.noData}>No Trades</Text>
                <Text style={styles.noDataSubtitle}>
                  Executed trades saved against your account will appear here.
                </Text>
              </View>
            )}
            {!loading && !error && rows.length > 0 && (
              <View style={styles.summaryCard}>
                {rows.map((t, idx) => (
                  <View
                    key={t.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 10,
                      borderBottomWidth: idx === rows.length - 1 ? 0 : 1,
                      borderBottomColor: '#252b37',
                    }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.totalLabel}>
                        {t.symbol || t.name || 'Trade'} • {t.side || ''} {t.qty}
                      </Text>
                      <Text style={{ color: colors.secondaryText, fontSize: 10, marginTop: 3 }}>
                        ₹{Number(t.price || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })} •{' '}
                        {formatDate(t.created_at)} {String(t.created_at || '').slice(11, 16)}
                      </Text>
                    </View>
                    <Text style={styles.totalValue}>
                      {formatRupees((Number(t.qty) || 0) * (Number(t.price) || 0))}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        )
      ) : (
        <View style={styles.emptyBox}>
          <Text style={styles.noData}>Charge breakdown unavailable</Text>
          <Text style={styles.noDataSubtitle}>
            Other charges (statutory charges, DP charges, etc.) are not exposed by the server in this
            build.
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                                 STATEMENT                                  */
/* -------------------------------------------------------------------------- */

const StatementScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Broking');
  const { token } = useSession();
  const { data: funds, loading: fundsLoading, error: fundsError } = useAccountData(fetchFunds, []);
  const { data: ledger, loading: ledgerLoading, error: ledgerError } = useAccountData(fetchLedger, []);
  const rows = ledger || [];

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <AppIcon name="←" style={styles.backArrow} />
        </TouchableOpacity>
        <Text style={styles.title}>Statement</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => navigation.navigate('CallUs')}>
            <AppIcon name="❓" style={styles.headerIcon} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => navigation.navigate('DownloadReports')}>
            <AppIcon name="⭳" style={styles.headerIcon} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity style={styles.tabItem} onPress={() => setTab('Broking')}>
          <Text style={[styles.tabText, tab === 'Broking' && styles.activeTab]}>Broking</Text>
          {tab === 'Broking' && <View style={styles.activeIndicator} />}
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabItem} onPress={() => setTab('MTF Borrowing')}>
          <Text style={[styles.tabText, tab === 'MTF Borrowing' && styles.activeTab]}>
            MTF Borrowing
          </Text>
          {tab === 'MTF Borrowing' && <View style={styles.activeIndicator} />}
        </TouchableOpacity>
      </View>

      {tab === 'MTF Borrowing' ? (
        <View style={styles.emptyBox}>
          <Text style={styles.noData}>MTF statement unavailable</Text>
          <Text style={styles.noDataSubtitle}>
            MTF borrowing details are not exposed by the server in this build.
          </Text>
        </View>
      ) : !token ? (
        <SignedOut navigation={navigation} title="Statement" />
      ) : (
        <>
          <View style={styles.viewingRow}>
            <Text style={styles.viewingLabel}>Viewing for</Text>
            <View style={styles.viewingDate}>
              <Text style={styles.viewingDateText}>
                {ledgerLoading ? 'Loading…' : periodRange(rows)}
              </Text>
              <AppIcon name="📅" style={styles.calendarIconSmall} />
            </View>
          </View>
          <View style={styles.divider} />

          <View style={styles.balanceRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.balanceLabel}>Cash Balance</Text>
              <AppIcon name="info" size={12} color={colors.secondaryText} style={{ marginLeft: 4 }} />
            </View>
            <Text style={styles.balanceValue}>
              {fundsLoading
                ? '…'
                : fundsError || !funds
                ? 'Unavailable'
                : formatRupees(funds.funds_available)}
            </Text>
          </View>
          <View style={styles.dividerBold} />

          {ledgerLoading && (
            <View style={styles.emptyBox}>
              <Text style={styles.noData}>Loading…</Text>
              <Text style={styles.noDataSubtitle}>Loading your ledger from the server.</Text>
            </View>
          )}
          {ledgerError && !ledgerLoading && (
            <View style={styles.emptyBox}>
              <Text style={styles.noData}>Unavailable</Text>
              <Text style={styles.noDataSubtitle}>
                Your ledger could not be loaded from the server right now.
              </Text>
            </View>
          )}
          {!ledgerLoading && !ledgerError && rows.length === 0 && (
            <View style={styles.emptyBox}>
              <Text style={styles.statementEmptyText}>
                No transactions found.{'\n'}Funds credited or debited by the administrator will
                appear here.
              </Text>
            </View>
          )}
          {!ledgerLoading && !ledgerError && rows.length > 0 && (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.summaryCard}>
                {rows.map((r, idx) => {
                  const credit = /CREDIT/i.test(r.type);
                  return (
                    <View
                      key={r.id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: 10,
                        borderBottomWidth: idx === rows.length - 1 ? 0 : 1,
                        borderBottomColor: '#252b37',
                      }}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.totalLabel}>{r.note || r.type}</Text>
                        <Text style={{ color: colors.secondaryText, fontSize: 10, marginTop: 3 }}>
                          {formatDate(r.created_at)} • {r.type}
                          {r.balance_after != null ? ` • Bal ${formatRupees(r.balance_after)}` : ''}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.totalValue,
                          { color: credit ? colors.success : colors.error },
                        ]}>
                        {credit ? '+' : '-'}
                        {formatRupees(Math.abs(Number(r.amount) || 0))}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <View style={{ height: 30 }} />
            </ScrollView>
          )}
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center' },
  backArrow: { color: colors.text, fontSize: 20, marginRight: 16 },
  title: { color: colors.text, fontSize: 17, fontWeight: 'bold', flex: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  headerIconBtn: { marginLeft: 14, padding: 4 },
  headerIcon: { color: colors.text, fontSize: 17 },

  tabContainer: { flexDirection: 'row' },
  tabItem: { flex: 1, alignItems: 'center', paddingTop: 10 },
  tabLabelRow: { flexDirection: 'row', alignItems: 'center' },
  tabText: { color: colors.secondaryText, fontSize: 13 },
  activeTab: { color: colors.accent, fontWeight: 'bold' },
  activeIndicator: { height: 2, backgroundColor: colors.accent, width: '100%', marginTop: 12 },
  newBadge: {
    backgroundColor: '#14342c',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginLeft: 6,
  },
  newBadgeText: { color: '#4fd1c5', fontSize: 10, fontWeight: 'bold' },

  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
  },
  periodLabel: { color: colors.text, fontSize: 10, fontWeight: '600', marginBottom: 4 },
  periodValue: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  calendarBtn: { padding: 8 },
  calendarIcon: { fontSize: 15 },

  summaryCard: {
    backgroundColor: '#243247',
    marginHorizontal: 10,
    borderRadius: 10,
    padding: 12,
    paddingBottom: 16,
  },
  summaryTopRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, paddingVertical: 8 },
  summaryLabel: { color: colors.text, fontSize: 11, marginBottom: 6 },
  summaryValue: { color: colors.text, fontSize: 12, fontWeight: '700' },
  totalPill: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 16,
  },
  totalLabel: { color: colors.text, fontSize: 12, fontWeight: '600' },
  totalValue: { color: '#3fd0c9', fontSize: 14, fontWeight: 'bold' },
  summaryFooter: { color: colors.text, fontSize: 10, marginTop: 14, paddingHorizontal: 4 },
  summaryHighlight: { color: '#3fd0c9', fontWeight: 'bold' },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 8,
    marginHorizontal: 16,
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  searchIcon: { fontSize: 13, marginRight: 10 },
  searchPlaceholder: { flex: 1, color: colors.secondaryText, fontSize: 12 },
  filterIcon: { color: colors.secondaryText, fontSize: 14 },

  emptyBox: { alignItems: 'center', paddingTop: 70, paddingHorizontal: 32 },
  noData: { color: colors.text, fontSize: 16, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  noDataSubtitle: { color: colors.secondaryText, fontSize: 12, textAlign: 'center' },

  viewingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  viewingLabel: { color: colors.text, fontSize: 12 },
  viewingDate: { flexDirection: 'row', alignItems: 'center' },
  viewingDateText: { color: colors.text, fontSize: 12, fontWeight: '600', marginRight: 8 },
  calendarIconSmall: { fontSize: 12 },
  divider: { height: 1, backgroundColor: '#232833', marginHorizontal: 16 },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  balanceLabel: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
  balanceValue: { color: '#f0564a', fontSize: 14, fontWeight: 'bold' },
  dividerBold: { height: 6, backgroundColor: '#181b24' },
  statementEmptyText: {
    color: colors.secondaryText,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },
});

export { TradesAndChargesScreen, StatementScreen };
