import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import AppIcon from '../components/Icon';
import { AngelOneWordmark, TrustedByBadge } from '../components/Brand';
import { sendOtpRequest } from '../api/account';

const OnboardingIllustration = () => (
  <View style={styles.illusWrap}>
    <View style={styles.illusGlow} />
    <View style={styles.clockOuter}>
      <View style={styles.clockInner}>
        <View style={styles.clockHandHour} />
        <View style={styles.clockHandMinute} />
        <View style={styles.clockCenter} />
      </View>
    </View>
    <View style={styles.phoneCard}>
      <AppIcon name="candles" size={22} color="#4D6BFF" />
    </View>
    <View style={styles.trendBadge}>
      <AppIcon name="trendingUp" size={16} color="#ffffff" />
    </View>
    <View style={styles.rupeeBadge}>
      <Text style={styles.rupeeBadgeText}>₹</Text>
    </View>
  </View>
);

const LoginScreen = ({ navigation }: any) => {
  const [mobile, setMobile] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = mobile.length === 10 && !busy;

  const submit = async () => {
    if (busy) return;
    if (!/^\d{10}$/.test(mobile)) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setBusy(true);
    setError('');
    const res = await sendOtpRequest({ mobile });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Could not send OTP');
      return;
    }
    navigation.navigate('Otp', {
      mobile: res.data.mobile,
      devOtp: res.data.dev_otp,
      pinSet: res.data.pin_set,
      name: res.data.name,
      clientId: res.data.client_id,
      mode: 'mobile',
    });
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <AngelOneWordmark size={22} color="#4D6BFF" />
            <TrustedByBadge />
          </View>

          <OnboardingIllustration />

          <Text style={styles.title}>100% Paperless KYC</Text>
          <Text style={styles.subtitle}>
            Invest & trade in Mutual Funds, Stocks, IPOs, ETFs, F&O, SGBs, Commodities & Currencies
          </Text>

          <View style={styles.dots}>
            <View style={[styles.dot, styles.activeDot]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>

          <Text style={styles.label}>Mobile Number</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter mobile number"
            placeholderTextColor="#7b8494"
            keyboardType="phone-pad"
            maxLength={10}
            value={mobile}
            onChangeText={t => setMobile(t.replace(/\D/g, '').slice(0, 10))}
            editable={!busy}
          />
          {!!error && <Text style={styles.errorText}>{error}</Text>}

          <View style={styles.spacer} />

          <Text style={styles.footerText}>
            By clicking Next, I agree to the{' '}
            <Text style={styles.link} onPress={() => navigation.navigate('RiskDisclosure')}>
              AOL T&C
            </Text>{' '}
            and{' '}
            <Text style={styles.link} onPress={() => navigation.navigate('RiskDisclosure')}>
              AFAPL T&C
            </Text>. This page...
            <Text style={styles.readMore} onPress={() => navigation.navigate('RiskDisclosure')}>
              {' '}
              READ MORE
            </Text>
          </Text>

          <TouchableOpacity
            style={[styles.nextButton, !canSubmit && styles.nextButtonDisabled]}
            onPress={submit}
            disabled={busy || mobile.length !== 10}
            activeOpacity={0.85}>
            {busy ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text
                style={[
                  styles.nextButtonText,
                  mobile.length !== 10 && styles.nextButtonTextDisabled,
                ]}>
                NEXT
              </Text>
            )}
          </TouchableOpacity>

          <Text style={styles.demoHint}>Demo account: 9876543210 (Client ID R123456)</Text>

          <TouchableOpacity onPress={() => navigation.navigate('ClientId')}>
            <Text style={styles.loginClientText}>Login Via Client ID</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 20,
  },
  illusWrap: {
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
    position: 'relative',
  },
  illusGlow: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#2a376b',
    opacity: 0.45,
  },
  clockOuter: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: '#1b2444',
    borderWidth: 4,
    borderColor: '#dbe4ff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4D6BFF',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  clockInner: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#f7f9ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockHandHour: {
    position: 'absolute',
    width: 4,
    height: 26,
    borderRadius: 2,
    backgroundColor: '#ff8a3d',
    top: 20,
    transform: [{ rotate: '35deg' }],
  },
  clockHandMinute: {
    position: 'absolute',
    width: 4,
    height: 34,
    borderRadius: 2,
    backgroundColor: '#ff8a3d',
    top: 14,
    transform: [{ rotate: '-35deg' }],
  },
  clockCenter: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4D6BFF',
  },
  phoneCard: {
    position: 'absolute',
    right: 56,
    top: 28,
    width: 46,
    height: 68,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ffffff',
    backgroundColor: '#1b2444',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '14deg' }],
  },
  trendBadge: {
    position: 'absolute',
    left: 60,
    bottom: 22,
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#4D6BFF',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-12deg' }],
  },
  rupeeBadge: {
    position: 'absolute',
    left: 88,
    top: 22,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#dbe4ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rupeeBadgeText: {
    color: '#4D6BFF',
    fontSize: 13,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 22,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4b5263',
    marginHorizontal: 4,
  },
  activeDot: {
    width: 22,
    backgroundColor: '#4D6BFF',
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1b1f28',
    color: colors.text,
    fontSize: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2c3342',
  },
  errorText: {
    color: colors.error,
    fontSize: 11,
    marginTop: 8,
  },
  spacer: {
    flex: 1,
    minHeight: 34,
  },
  footerText: {
    color: colors.secondaryText,
    fontSize: 10,
    lineHeight: 16,
    marginBottom: 16,
  },
  link: {
    color: '#6f82ea',
    textDecorationLine: 'underline',
  },
  readMore: {
    color: '#6f82ea',
    fontWeight: '700',
  },
  nextButton: {
    backgroundColor: '#4D6BFF',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  nextButtonDisabled: {
    backgroundColor: '#262b36',
  },
  nextButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  nextButtonTextDisabled: {
    color: '#7b8494',
  },
  demoHint: {
    color: '#7b8494',
    fontSize: 10,
    textAlign: 'center',
    marginBottom: 10,
  },
  loginClientText: {
    color: '#5b73e8',
    fontWeight: '700',
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 6,
  },
});

export default LoginScreen;