import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';

/* -------------------------------------------------------------------------- */
/*                           TRADES AND CHARGES                               */
/* -------------------------------------------------------------------------- */

const TradesAndChargesScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Trade');

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Trades and Charges</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => navigation.navigate('DownloadReports')}>
            <Text style={styles.headerIcon}>⭳</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => navigation.navigate('BrokerageCharges')}>
            <Text style={styles.headerIcon}>ⓘ</Text>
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
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.periodRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.periodLabel}>Trades and Charges Summary for</Text>
              <Text style={styles.periodValue}>01 Dec 2026 - 07 Dec 2026</Text>
            </View>
            <TouchableOpacity style={styles.calendarBtn}>
              <Text style={styles.calendarIcon}>📅</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.summaryTopRow}>
              <View>
                <Text style={styles.summaryLabel}>Brokerage</Text>
                <Text style={styles.summaryValue}>₹0.00</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.summaryLabel}>Exchange Charges</Text>
                <Text style={styles.summaryValue}>₹0.00</Text>
              </View>
            </View>

            <View style={styles.totalPill}>
              <Text style={styles.totalLabel}>Total Charges ⓘ</Text>
              <Text style={styles.totalValue}>₹0.00 ›</Text>
            </View>

            <Text style={styles.summaryFooter}>
              You have placed <Text style={styles.summaryHighlight}>0</Text> orders in the selected
              duration
            </Text>
          </View>

          <View style={styles.searchBar}>
            <Text style={styles.searchIcon}>🔍</Text>
            <Text style={styles.searchPlaceholder}>Search for a company or a stock</Text>
            <Text style={styles.filterIcon}>⇅</Text>
          </View>

          <View style={styles.emptyBox}>
            <Text style={styles.noData}>No Trades</Text>
            <Text style={styles.noDataSubtitle}>Please change the duration to view trades</Text>
          </View>
        </ScrollView>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.periodRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.periodLabel}>Other Charges for</Text>
              <Text style={styles.periodValue}>01 Dec 2026 - 07 Dec 2026</Text>
            </View>
            <TouchableOpacity style={styles.calendarBtn}>
              <Text style={styles.calendarIcon}>📅</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.summaryCard, { paddingVertical: 18 }]}>
            <View style={styles.totalPill}>
              <Text style={styles.totalLabel}>Total Other Charges</Text>
              <Text style={styles.totalValue}>₹0.00 ›</Text>
            </View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

/* -------------------------------------------------------------------------- */
/*                                 STATEMENT                                  */
/* -------------------------------------------------------------------------- */

const StatementScreen = ({ navigation }: any) => {
  const [tab, setTab] = useState('Broking');

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Statement</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => navigation.navigate('CallUs')}>
            <Text style={styles.headerIcon}>❓</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => navigation.navigate('DownloadReports')}>
            <Text style={styles.headerIcon}>⭳</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity style={styles.tabItem} onPress={() => setTab('Broking')}>
          <Text style={[styles.tabText, tab === 'Broking' && styles.activeTab]}>Broking</Text>
          {tab === 'Broking' && <View style={styles.activeIndicator} />}
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabItem} onPress={() => setTab('MTF Borrowing')}>
          <View style={styles.tabLabelRow}>
            <Text style={[styles.tabText, tab === 'MTF Borrowing' && styles.activeTab]}>
              MTF Borrowing
            </Text>
            <View style={styles.newBadge}>
              <Text style={styles.newBadgeText}>New</Text>
            </View>
          </View>
          {tab === 'MTF Borrowing' && <View style={styles.activeIndicator} />}
        </TouchableOpacity>
      </View>

      <View style={styles.viewingRow}>
        <Text style={styles.viewingLabel}>Viewing for</Text>
        <TouchableOpacity style={styles.viewingDate}>
          <Text style={styles.viewingDateText}>02 Dec 2026 - 08 Dec 2026</Text>
          <Text style={styles.calendarIconSmall}>📅</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.divider} />

      <View style={styles.balanceRow}>
        <Text style={styles.balanceLabel}>Cash Balance ⓘ</Text>
        <Text style={styles.balanceValue}>₹0.00</Text>
      </View>
      <View style={styles.dividerBold} />

      <View style={styles.emptyBox}>
        <Text style={styles.statementEmptyText}>
          No transactions found for this period.{'\n'}Transactions done today will reflect tomorrow.
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center' },
  backArrow: { color: colors.text, fontSize: 24, marginRight: 16 },
  title: { color: colors.text, fontSize: 20, fontWeight: 'bold', flex: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  headerIconBtn: { marginLeft: 14, padding: 4 },
  headerIcon: { color: colors.text, fontSize: 20 },

  tabContainer: { flexDirection: 'row' },
  tabItem: { flex: 1, alignItems: 'center', paddingTop: 10 },
  tabLabelRow: { flexDirection: 'row', alignItems: 'center' },
  tabText: { color: colors.secondaryText, fontSize: 15 },
  activeTab: { color: colors.accent, fontWeight: 'bold' },
  activeIndicator: { height: 2, backgroundColor: colors.accent, width: '100%', marginTop: 12 },
  newBadge: {
    backgroundColor: '#14342c',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginLeft: 6,
  },
  newBadgeText: { color: '#4fd1c5', fontSize: 9, fontWeight: 'bold' },

  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
  },
  periodLabel: { color: colors.text, fontSize: 12, fontWeight: '600', marginBottom: 4 },
  periodValue: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  calendarBtn: { padding: 8 },
  calendarIcon: { fontSize: 18 },

  summaryCard: {
    backgroundColor: '#243247',
    marginHorizontal: 10,
    borderRadius: 10,
    padding: 12,
    paddingBottom: 16,
  },
  summaryTopRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, paddingVertical: 8 },
  summaryLabel: { color: colors.text, fontSize: 13, marginBottom: 6 },
  summaryValue: { color: colors.text, fontSize: 14, fontWeight: '700' },
  totalPill: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 16,
  },
  totalLabel: { color: colors.text, fontSize: 14, fontWeight: '600' },
  totalValue: { color: '#3fd0c9', fontSize: 17, fontWeight: 'bold' },
  summaryFooter: { color: colors.text, fontSize: 12, marginTop: 14, paddingHorizontal: 4 },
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
  searchIcon: { fontSize: 15, marginRight: 10 },
  searchPlaceholder: { flex: 1, color: colors.secondaryText, fontSize: 14 },
  filterIcon: { color: colors.secondaryText, fontSize: 16 },

  emptyBox: { alignItems: 'center', paddingTop: 70, paddingHorizontal: 32 },
  noData: { color: colors.text, fontSize: 19, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  noDataSubtitle: { color: colors.secondaryText, fontSize: 14, textAlign: 'center' },

  viewingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  viewingLabel: { color: colors.text, fontSize: 14 },
  viewingDate: { flexDirection: 'row', alignItems: 'center' },
  viewingDateText: { color: colors.text, fontSize: 14, fontWeight: '600', marginRight: 8 },
  calendarIconSmall: { fontSize: 14 },
  divider: { height: 1, backgroundColor: '#232833', marginHorizontal: 16 },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  balanceLabel: { color: colors.text, fontSize: 16, fontWeight: 'bold' },
  balanceValue: { color: '#f0564a', fontSize: 16, fontWeight: 'bold' },
  dividerBold: { height: 6, backgroundColor: '#181b24' },
  statementEmptyText: {
    color: colors.secondaryText,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
});

export { TradesAndChargesScreen, StatementScreen };
