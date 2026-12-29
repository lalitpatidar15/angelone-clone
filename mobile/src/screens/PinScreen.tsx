import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import Text from '../components/AppText';
import AppIcon from '../components/Icon';
import { setPinRequest, verifyPinRequest } from '../api/account';
import { useSession } from '../store/SessionContext';

const PIN_LENGTH = 4;
const KEYS: string[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'del'],
];

const PinScreen = ({ navigation, route }: any) => {
  const params = route?.params || {};
  const pinToken: string = params.pinToken || '';
  const pinSet: boolean = !!params.pinSet;
  const name: string = params.name || '';
  const phone: string = params.phone || params.mobile || '';
  const clientId: string = params.clientId || '';

  const { applySession, logout } = useSession();

  // 'unlock' when the account already has a login PIN, otherwise first-time
  // 'set' followed by 'confirm'.
  const [phase, setPhase] = useState<'unlock' | 'set' | 'confirm'>(
    pinSet ? 'unlock' : 'set',
  );
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const initials = useMemo(
    () =>
      (name || 'User')
        .split(/\s+/)
        .map(w => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
    [name],
  );

  const finishWith = useCallback(
    (token: string, user: any) => {
      applySession(token, user);
      navigation.replace('Biometrics');
    },
    [applySession, navigation],
  );

  const submitPin = useCallback(
    async (value: string) => {
      setBusy(true);
      setError('');
      if (phase === 'set') {
        setFirstPin(value);
        setPin('');
        setPhase('confirm');
        setBusy(false);
        return;
      }
      if (phase === 'confirm') {
        if (value !== firstPin) {
          setError('PINs do not match. Please try again.');
          setFirstPin('');
          setPin('');
          setPhase('set');
          setBusy(false);
          return;
        }
        const res = await setPinRequest(pinToken, value);
        setBusy(false);
        if (!res.ok) {
          setError(res.error || 'Could not set PIN');
          setPin('');
          setFirstPin('');
          setPhase('set');
          return;
        }
        finishWith(res.data.token, res.data.user);
        return;
      }
      // unlock with existing PIN
      const res = await verifyPinRequest(pinToken, value);
      setBusy(false);
      if (!res.ok) {
        setError(res.error || 'Incorrect PIN');
        setPin('');
        return;
      }
      finishWith(res.data.token, res.data.user);
    },
    [phase, firstPin, pinToken, finishWith],
  );

  const onKey = (key: string) => {
    if (busy || !pinToken) return;
    if (key === 'del') {
      setPin(p => p.slice(0, -1));
      if (error) setError('');
      return;
    }
    if (key === '' || pin.length >= PIN_LENGTH) return;
    const next = pin + key;
    setPin(next);
    if (error) setError('');
    if (next.length === PIN_LENGTH) {
      // let the last dot render, then submit
      setBusy(true);
      setTimeout(() => submitPin(next), 120);
    }
  };

  const title =
    phase === 'unlock'
      ? 'Unlock using PIN'
      : phase === 'set'
      ? 'Set your Login PIN'
      : 'Confirm your Login PIN';
  const subtitle =
    phase === 'unlock'
      ? 'Enter your 4-digit Login PIN to continue'
      : phase === 'set'
      ? 'Create a 4-digit PIN to unlock the app'
      : 'Re-enter the 4-digit PIN you just created';

  const switchAccount = () => {
    logout();
    navigation.replace('Login');
  };

  if (!pinToken) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.blueHeader}>
          <TouchableOpacity style={styles.switchBtn} onPress={switchAccount}>
            <Text style={styles.switchText}>SWITCH ACCOUNT</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.noTokenBody}>
          <AppIcon name="lock" size={38} color="#6f82ea" />
          <Text style={styles.noTokenTitle}>Verify your mobile OTP first</Text>
          <Text style={styles.noTokenSub}>
            Your verification expired. Sign in again with your mobile number or Client ID.
          </Text>
          <TouchableOpacity
            style={styles.noTokenBtn}
            onPress={() => navigation.replace('Login')}>
            <Text style={styles.noTokenBtnText}>BACK TO LOGIN</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.blueHeader}>
        <TouchableOpacity style={styles.switchBtn} onPress={switchAccount}>
          <Text style={styles.switchText}>SWITCH ACCOUNT</Text>
        </TouchableOpacity>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{name || 'Angel One user'}</Text>
        <Text style={styles.phone}>
          {phone ? `+91 ${phone}` : clientId ? `Client ID ${clientId}` : '—'}
        </Text>
      </View>

      <View style={styles.sheet}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        <View style={styles.dotsRow}>
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i < pin.length ? styles.dotFilled : null]}
            />
          ))}
        </View>

        <View style={styles.messageWrap}>
          {busy ? (
            <ActivityIndicator size="small" color="#6f82ea" />
          ) : !!error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : null}
        </View>

        <TouchableOpacity
          style={styles.forgotBtn}
          onPress={() => navigation.navigate('ForgotPin')}>
          <Text style={styles.forgotText}>Forgot Login PIN?</Text>
        </TouchableOpacity>

        <View style={styles.keypad}>
          {KEYS.map((row, r) => (
            <View key={r} style={styles.keyRow}>
              {row.map((key, c) => {
                if (key === '') {
                  return <View key={c} style={styles.key} />;
                }
                if (key === 'del') {
                  return (
                    <TouchableOpacity
                      key={c}
                      style={styles.key}
                      onPress={() => onKey('del')}
                      activeOpacity={0.55}
                      disabled={busy}>
                      <AppIcon name="delete" size={24} color="#cfd5e3" />
                    </TouchableOpacity>
                  );
                }
                return (
                  <TouchableOpacity
                    key={c}
                    style={styles.key}
                    onPress={() => onKey(key)}
                    activeOpacity={0.55}
                    disabled={busy}>
                    <Text style={styles.keyText}>{key}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#3B5AF1',
  },
  blueHeader: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 44,
  },
  switchBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginBottom: 8,
  },
  switchText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: '#3B5AF1',
    fontSize: 24,
    fontWeight: '800',
  },
  name: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  phone: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    marginTop: 4,
  },
  sheet: {
    flex: 1,
    backgroundColor: '#181b24',
    marginTop: -24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 26,
  },
  title: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.secondaryText,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 26,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#4d5771',
    backgroundColor: 'transparent',
    marginHorizontal: 12,
  },
  dotFilled: {
    backgroundColor: '#4D6BFF',
    borderColor: '#4D6BFF',
  },
  messageWrap: {
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 12,
    textAlign: 'center',
  },
  forgotBtn: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
  forgotText: {
    color: '#6f82ea',
    fontSize: 12,
    fontWeight: '600',
  },
  keypad: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 12,
  },
  keyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  key: {
    width: '30%',
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  keyText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '500',
  },
  noTokenBody: {
    flex: 1,
    backgroundColor: '#181b24',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  noTokenTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
    textAlign: 'center',
  },
  noTokenSub: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  noTokenBtn: {
    backgroundColor: '#4D6BFF',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 8,
  },
  noTokenBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});

export default PinScreen;
