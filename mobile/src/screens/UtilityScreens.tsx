import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  PermissionsAndroid,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';

/* -------------------------------------------------------------------------- */
/*                              PERMISSIONS                                   */
/* -------------------------------------------------------------------------- */
type PermissionState = 'idle' | 'granted' | 'denied' | 'blocked';

const toPermissionState = (result: string): PermissionState => {
  if (result === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
  if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'blocked';
  return 'denied';
};

const stateLabel = (state: PermissionState) => {
  if (state === 'granted') return 'Allowed';
  if (state === 'denied') return 'Denied';
  if (state === 'blocked') return 'Blocked';
  return 'Recommended';
};

const statePillStyle = (state: PermissionState) => {
  if (state === 'granted') return { backgroundColor: '#14342c' };
  if (state === 'denied' || state === 'blocked') return { backgroundColor: '#3a1f22' };
  return { backgroundColor: colors.accent };
};

const statePillTextStyle = (state: PermissionState) => {
  if (state === 'granted') return { color: '#4fd1c5' };
  if (state === 'denied' || state === 'blocked') return { color: '#ff8a80' };
  return { color: colors.text };
};

const PermissionScreen = ({ navigation }: any) => {
  const [smsState, setSmsState] = useState<PermissionState>('idle');
  const [locationState, setLocationState] = useState<PermissionState>('idle');
  const [requesting, setRequesting] = useState(false);
  const [notice, setNotice] = useState('');

  const requestPermissions = async () => {
    if (Platform.OS !== 'android') {
      navigation.navigate('RiskDisclosure');
      return;
    }
    setRequesting(true);
    setNotice('');
    try {
      const smsResult = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_SMS,
        {
          title: 'Allow Angel One to read SMS',
          message:
            'Transactional SMS is used only to understand your financial position. Personal and OTP messages are not read.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        },
      );
      setSmsState(toPermissionState(smsResult));

      const locationResult = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Allow Angel One to access location',
          message: 'Location is used to verify your address and improve our services.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        },
      );
      setLocationState(toPermissionState(locationResult));

      const smsAllowed = smsResult === PermissionsAndroid.RESULTS.GRANTED;
      const locationAllowed = locationResult === PermissionsAndroid.RESULTS.GRANTED;
      if (smsAllowed || locationAllowed) {
        navigation.navigate('RiskDisclosure');
      } else {
        setNotice('Permissions were not granted. You can try again or continue without them.');
      }
    } catch (e: any) {
      setNotice(e?.message || 'Could not request permissions. Please try again.');
    } finally {
      setRequesting(false);
    }
  };

  return (
    <SafeAreaView style={styles.permContainer}>
      <StatusBar barStyle="light-content" />

      <View style={styles.sheetHandle} />

      <Text style={styles.permTitle}>Allow us to take the following{'\n'}permissions</Text>

      <View style={styles.permCard}>
        <View style={styles.permCardHeader}>
          <View style={styles.permIconCircle}>
            <AppIcon name="messageSquare" size={18} color="#12151c" />
          </View>
          <Text style={styles.permCardTitle}>SMS</Text>
          <View style={[styles.recommendedPill, statePillStyle(smsState)]}>
            <Text style={[styles.recommendedText, statePillTextStyle(smsState)]}>
              {stateLabel(smsState)}
            </Text>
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
            <AppIcon name="mapPin" size={18} color="#12151c" />
          </View>
          <Text style={styles.permCardTitle}>Location</Text>
          <View style={[styles.recommendedPill, statePillStyle(locationState)]}>
            <Text style={[styles.recommendedText, statePillTextStyle(locationState)]}>
              {stateLabel(locationState)}
            </Text>
          </View>
        </View>
        <Text style={styles.permCardBody}>
          To verify your address and improve services, we request your permission to access location
          services.
        </Text>
      </View>

      {!!notice && <Text style={styles.permNotice}>{notice}</Text>}

      <TouchableOpacity
        style={styles.denyBtn}
        disabled={requesting}
        onPress={() => navigation.navigate('RiskDisclosure')}>
        <Text style={styles.denyText}>DENY PERMISSIONS</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.grantBtn, requesting && { opacity: 0.7 }]}
        disabled={requesting}
        onPress={requestPermissions}>
        {requesting ? (
          <ActivityIndicator size="small" color={colors.text} />
        ) : (
          <Text style={styles.grantText}>GRANT PERMISSION</Text>
        )}
      </TouchableOpacity>
    </SafeAreaView>
  );
};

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
    fontSize: 19,
    fontWeight: '600',
    marginBottom: 24,
    lineHeight: 26,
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
  permIcon: { fontSize: 14 },
  permCardTitle: { color: colors.text, fontSize: 14, fontWeight: '600', marginRight: 12 },
  recommendedPill: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  recommendedText: { color: colors.text, fontSize: 10, fontWeight: '600' },
  permCardBody: { color: colors.text, fontSize: 11, lineHeight: 18 },
  permNotice: { color: '#ff8a80', fontSize: 12, lineHeight: 17, marginBottom: 8 },
  denyBtn: { alignItems: 'center', paddingVertical: 16, marginTop: 'auto' },
  denyText: { color: colors.accent, fontSize: 12, fontWeight: 'bold' },
  grantBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  grantText: { color: colors.text, fontSize: 12, fontWeight: 'bold' },

  /* Risk disclosure */
  riskContent: {
    flex: 1,
    backgroundColor: '#1d212b',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
  },
  riskTitle: { color: colors.text, fontSize: 17, fontWeight: 'bold', marginBottom: 10 },
  riskSubtitle: { color: colors.secondaryText, fontSize: 12, lineHeight: 18, marginBottom: 20 },
  riskCard: {
    borderWidth: 1,
    borderColor: '#2c3342',
    borderRadius: 12,
    padding: 16,
    flex: 1,
  },
  riskCardTitle: { color: colors.secondaryText, fontSize: 12, marginBottom: 16 },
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
  riskNumber: { color: colors.text, fontSize: 10, fontWeight: '600' },
  riskPointText: { color: colors.text, fontSize: 12, lineHeight: 18, flex: 1 },
  understandBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  understandText: { color: colors.text, fontSize: 12, fontWeight: 'bold' },
});

export { PermissionScreen, RiskDisclosureScreen };
