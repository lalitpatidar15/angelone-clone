import React from 'react';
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
/*                              PERMISSIONS                                   */
/* -------------------------------------------------------------------------- */
const PermissionScreen =  ({ navigation }: any) => (
  <SafeAreaView style={styles.permContainer}>
    <StatusBar barStyle="light-content" />

    <View style={styles.sheetHandle} />

    <Text style={styles.permTitle}>Allow us to take the following{'\n'}permissions</Text>

    <View style={styles.permCard}>
      <View style={styles.permCardHeader}>
        <View style={styles.permIconCircle}>
          <Text style={styles.permIcon}>💬</Text>
        </View>
        <Text style={styles.permCardTitle}>SMS</Text>
        <View style={styles.recommendedPill}>
          <Text style={styles.recommendedText}>Recommended</Text>
        </View>
      </View>
      <Text style={styles.permCardBody}>
        This app collects transactional SMS data to understand your financial position which helps us
        in the credit evaluation and facilitating higher limits, faster approval rates. We do not read
        any personal or OTP messages.
      </Text>
    </View>

    <View style={styles.permCard}>
      <View style={styles.permCardHeader}>
        <View style={styles.permIconCircle}>
          <Text style={styles.permIcon}>📍</Text>
        </View>
        <Text style={styles.permCardTitle}>Location</Text>
        <View style={styles.recommendedPill}>
          <Text style={styles.recommendedText}>Recommended</Text>
        </View>
      </View>
      <Text style={styles.permCardBody}>
        To verify your address and improve services, we request your permission to access location
        services.
      </Text>
    </View>

    <TouchableOpacity
      style={styles.denyBtn}
      onPress={() => navigation.navigate('RiskDisclosure')}>
      <Text style={styles.denyText}>DENY PERMISSIONS</Text>
    </TouchableOpacity>

    <TouchableOpacity
      style={styles.grantBtn}
      onPress={() => navigation.navigate('RiskDisclosure')}>
      <Text style={styles.grantText}>GRANT PERMISSION</Text>
    </TouchableOpacity>
  </SafeAreaView>
);

/* -------------------------------------------------------------------------- */
/*                           RISK DISCLOSURES                                 */
/* -------------------------------------------------------------------------- */
const RISK_POINTS = [
  '9 out of 10 individual traders in equity Futures and Options Segment, incurred net losses',
  'On an average, loss makers registered net trading loss close to ₹50,000',
  'Over and above the net trading losses incurred, loss makers expended an additional 28% of net trading losses as transaction costs',
  'Those making net trading profits, incurred between 15% to 50% of such profits as transaction cost',
];

const RiskDisclosureScreen =  ({ navigation }: any) => (
  <SafeAreaView style={globalStyles.container}>
    <StatusBar barStyle="light-content" />
    <ScrollView contentContainerStyle={styles.riskContent}>
      <Text style={styles.riskTitle}>Important Risk Disclosures from SEBI</Text>
      <Text style={styles.riskSubtitle}>
        Please read the following pointers before participating in the derivatives segments of the
        markets
      </Text>

      <View style={styles.riskCard}>
        <Text style={styles.riskCardTitle}>Risk disclosures on Derivatives</Text>
        {RISK_POINTS.map((point, idx) => (
          <View key={idx} style={styles.riskPointRow}>
            <View style={styles.riskNumberCircle}>
              <Text style={styles.riskNumber}>{idx + 1}</Text>
            </View>
            <Text style={styles.riskPointText}>{point}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={styles.understandBtn}
        onPress={() => navigation.navigate('Main')}>
        <Text style={styles.understandText}>I UNDERSTAND</Text>
      </TouchableOpacity>
    </ScrollView>
  </SafeAreaView>
);

const styles = StyleSheet.create({
  /* Permissions */
  permContainer: {
    flex: 1,
    backgroundColor: '#1d212b',
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3a4152',
    marginBottom: 24,
  },
  permTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 24,
    lineHeight: 30,
  },
  permCard: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  permCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  permIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  permIcon: { fontSize: 16 },
  permCardTitle: { color: colors.text, fontSize: 16, fontWeight: '600', marginRight: 12 },
  recommendedPill: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  recommendedText: { color: colors.text, fontSize: 11, fontWeight: '600' },
  permCardBody: { color: colors.text, fontSize: 13, lineHeight: 20 },
  denyBtn: { alignItems: 'center', paddingVertical: 16, marginTop: 'auto' },
  denyText: { color: colors.accent, fontSize: 14, fontWeight: 'bold' },
  grantBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  grantText: { color: colors.text, fontSize: 14, fontWeight: 'bold' },

  /* Risk disclosure */
  riskContent: {
    flex: 1,
    backgroundColor: '#1d212b',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
  },
  riskTitle: { color: colors.text, fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  riskSubtitle: { color: colors.secondaryText, fontSize: 14, lineHeight: 20, marginBottom: 20 },
  riskCard: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 12,
    padding: 16,
    flex: 1,
  },
  riskCardTitle: { color: colors.secondaryText, fontSize: 14, marginBottom: 16 },
  riskPointRow: { flexDirection: 'row', marginBottom: 18 },
  riskNumberCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#12151c',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  riskNumber: { color: colors.text, fontSize: 12, fontWeight: '600' },
  riskPointText: { color: colors.text, fontSize: 14, lineHeight: 21, flex: 1 },
  understandBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  understandText: { color: colors.text, fontSize: 14, fontWeight: 'bold' },
});

export { PermissionScreen, RiskDisclosureScreen };
