import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import AppIcon from '../components/Icon';
import Text from '../components/AppText';
import { AngelOneBadge } from '../components/Brand';
import { sendOtpRequest, verifyOtpRequest } from '../api/account';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

const OtpScreen = ({ navigation, route }: any) => {
  const params = route?.params || {};
  const [mobile, setMobile] = useState<string>(params.mobile || '');
  const clientId: string = params.clientId || '';
  const mode: 'mobile' | 'client' = params.mode || 'mobile';
  const [demoOtp, setDemoOtp] = useState<string>(params.devOtp || '');
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const inputs = useRef<any[]>([]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(s => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const otp = digits.join('');
  const canSubmit = otp.length === OTP_LENGTH && !busy;

  const submit = async () => {
    if (busy) return;
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit OTP');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    const res = await verifyOtpRequest(mobile, otp);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'OTP verification failed');
      return;
    }
    navigation.navigate('Pin', {
      pinToken: res.data.pin_token,
      pinSet: res.data.pin_set,
      name: res.data.user?.name || params.name || '',
      phone: res.data.mobile || mobile,
      mobile: res.data.mobile || mobile,
      clientId: res.data.user?.client_id || clientId,
    });
  };

  const resend = async () => {
    if (resending || seconds > 0) return;
    setResending(true);
    setError('');
    setNotice('');
    const res = await sendOtpRequest(
      mode === 'client' ? { client_id: clientId } : { mobile },
    );
    setResending(false);
    if (!res.ok) {
      setError(res.error || 'Could not resend OTP');
      return;
    }
    if (res.data.mobile) setMobile(res.data.mobile);
    setDemoOtp(res.data.dev_otp || '');
    setDigits(Array(OTP_LENGTH).fill(''));
    setSeconds(RESEND_SECONDS);
    setNotice('OTP resent successfully');
    inputs.current[0]?.focus();
  };

  const onChangeDigit = (text: string, index: number) => {
    const clean = text.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }
    const next = [...digits];
    if (clean.length > 1) {
      // Handle SMS autofill / paste of the full OTP.
      clean
        .slice(0, OTP_LENGTH)
        .split('')
        .forEach((ch, i) => {
          if (index + i < OTP_LENGTH) next[index + i] = ch;
        });
      setDigits(next);
      const focusAt = Math.min(index + clean.length, OTP_LENGTH - 1);
      inputs.current[focusAt]?.focus();
    } else {
      next[index] = clean;
      setDigits(next);
      if (index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus();
    }
    if (error) setError('');
  };

  const onKeyPress = (e: any, index: number) => {
    if (e?.nativeEvent?.key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const timerText = `00:${String(seconds).padStart(2, '0')}`;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.blueHeader}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <AppIcon name="arrowLeft" size={24} color="#ffffff" />
          </TouchableOpacity>
          <AngelOneBadge size={64} showRings />
        </View>

        <ScrollView
          style={styles.sheet}
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Verify Mobile Number with OTP</Text>
          <Text style={styles.subtitle}>
            We have sent an OTP to your mobile number and registered email address
          </Text>

          <Text style={styles.label}>Mobile Number</Text>
          <View style={styles.mobileBox}>
            <Text style={styles.mobileText}>+91 {mobile || '—'}</Text>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <AppIcon name="pencil" size={19} color="#6f82ea" />
            </TouchableOpacity>
          </View>

          <View style={styles.otpHeader}>
            <Text style={styles.otpLabel}>Enter OTP</Text>
            {seconds > 0 ? (
              <Text style={styles.resendText}>
                Resend in :<Text style={styles.timer}>{timerText}</Text>
              </Text>
            ) : (
              <TouchableOpacity onPress={resend} disabled={resending}>
                <Text style={styles.resendLink}>
                  {resending ? 'Sending...' : 'Resend OTP'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.otpContainer}>
            {digits.map((digit, i) => (
              <TextInput
                key={i}
                ref={ref => {
                  inputs.current[i] = ref;
                }}
                style={[styles.otpBox, digit ? styles.otpBoxFilled : null]}
                value={digit}
                onChangeText={text => onChangeDigit(text, i)}
                onKeyPress={e => onKeyPress(e, i)}
                keyboardType="number-pad"
                maxLength={i === 0 ? OTP_LENGTH : 1}
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                editable={!busy}
                selectTextOnFocus
              />
            ))}
          </View>

          {!!error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : (
            <Text style={styles.hintText}>
              ! Didn't receive SMS? Check your registered email!
            </Text>
          )}

          {!!demoOtp && (
            <View style={styles.demoBox}>
              <Text style={styles.demoText}>
                No SMS gateway on this demo server · OTP:{' '}
                <Text style={styles.demoOtp}>{demoOtp}</Text>
              </Text>
            </View>
          )}
          {!!notice && <Text style={styles.noticeText}>{notice}</Text>}

          <View style={styles.spacer} />

          <TouchableOpacity
            style={[styles.nextButton, !canSubmit && styles.nextButtonDisabled]}
            onPress={submit}
            disabled={!canSubmit}
            activeOpacity={0.85}>
            {busy ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text
                style={[
                  styles.nextButtonText,
                  otp.length !== OTP_LENGTH && styles.nextButtonTextDisabled,
                ]}>
                NEXT
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#3B5AF1',
  },
  blueHeader: {
    height: 176,
    alignItems: 'center',
    paddingTop: 6,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 22,
    paddingVertical: 10,
    marginBottom: 12,
  },
  sheet: {
    flex: 1,
    backgroundColor: '#181b24',
    marginTop: -22,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 22,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 10,
  },
  subtitle: {
    color: colors.secondaryText,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 26,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    marginBottom: 8,
    fontWeight: '500',
  },
  mobileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1f2330',
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderRadius: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#282e3d',
  },
  mobileText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '500',
  },
  otpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  otpLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '500',
  },
  resendText: {
    color: colors.secondaryText,
    fontSize: 12,
  },
  timer: {
    color: '#ff5d55',
    fontSize: 12,
  },
  resendLink: {
    color: '#6f82ea',
    fontSize: 12,
    fontWeight: '700',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  otpBox: {
    width: 46,
    height: 48,
    backgroundColor: '#1b1f28',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#2c3342',
    textAlign: 'center',
    color: colors.text,
    fontSize: 19,
    paddingVertical: 0,
  },
  otpBoxFilled: {
    borderColor: '#4D6BFF',
  },
  errorText: {
    color: colors.error,
    fontSize: 12,
    marginBottom: 8,
  },
  hintText: {
    color: '#ff5d55',
    fontSize: 11,
    marginBottom: 8,
  },
  demoBox: {
    backgroundColor: '#1f2540',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 2,
  },
  demoText: {
    color: '#aab4cc',
    fontSize: 11,
  },
  demoOtp: {
    color: '#8ea0ff',
    fontWeight: '700',
    fontSize: 13,
  },
  noticeText: {
    color: '#4fd1c5',
    fontSize: 11,
    marginTop: 8,
  },
  spacer: {
    flex: 1,
    minHeight: 26,
  },
  nextButton: {
    backgroundColor: '#4D6BFF',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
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
});

export default OtpScreen;
