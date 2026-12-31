import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { sendOtpRequest } from '../api/account';

const ClientIdScreen = ({ navigation }: any) => {
  const [clientId, setClientId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (busy) return;
    const id = clientId.trim().toUpperCase();
    if (!id) {
      setError('Enter your Client ID');
      return;
    }
    setBusy(true);
    setError('');
    const res = await sendOtpRequest({ client_id: id });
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
      mode: 'client',
    });
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.top}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <AppIcon name="arrowLeft" size={24} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.headerInner}>
            <Text style={styles.title}>Enter your Client Id</Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Client ID</Text>
            <TextInput
              style={styles.input}
              placeholder=""
              placeholderTextColor={colors.secondaryText}
              autoFocus
              autoCapitalize="characters"
              autoCorrect={false}
              value={clientId}
              onChangeText={t => {
                setClientId(t.toUpperCase());
                if (error) setError('');
              }}
              editable={!busy}
            />
            {!!error && <Text style={styles.errorText}>{error}</Text>}
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            By clicking Next, I agree to the{' '}
            <Text style={styles.link} onPress={() => navigation.navigate('RiskDisclosure')}>
              Angel One T&C
            </Text>
            , and Research Anal...
            <Text style={styles.readMore} onPress={() => navigation.navigate('RiskDisclosure')}>
              {' '}
              READ MORE
            </Text>
          </Text>
          <Text style={styles.demoHint}>Demo Client ID: R123456</Text>

          <TouchableOpacity
            style={[
              styles.nextButton,
              (!clientId.trim() || busy) && styles.nextButtonDisabled,
            ]}
            onPress={submit}
            disabled={busy || !clientId.trim()}
            activeOpacity={0.85}>
            {busy ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text
                style={[
                  styles.nextButtonText,
                  !clientId.trim() && styles.nextButtonTextDisabled,
                ]}>
                NEXT
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  top: {
    flex: 1,
  },
  backBtn: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 18,
    alignSelf: 'flex-start',
  },
  headerInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 0,
  },
  inputContainer: {
    paddingHorizontal: 20,
  },
  label: {
    color: colors.secondaryText,
    fontSize: 13,
    marginBottom: 8,
  },
  input: {
    borderBottomWidth: 1.5,
    borderBottomColor: '#4D6BFF',
    color: colors.text,
    fontSize: 19,
    paddingBottom: 8,
    paddingHorizontal: 2,
  },
  errorText: {
    color: colors.error,
    fontSize: 11,
    marginTop: 10,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#181b24',
  },
  footerText: {
    color: colors.secondaryText,
    fontSize: 11,
    marginBottom: 10,
    lineHeight: 17,
  },
  link: {
    color: '#6f82ea',
    textDecorationLine: 'underline',
  },
  readMore: {
    color: '#6f82ea',
    fontWeight: '700',
  },
  demoHint: {
    color: '#7b8494',
    fontSize: 10,
    marginBottom: 14,
  },
  nextButton: {
    backgroundColor: '#4D6BFF',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  nextButtonDisabled: {
    backgroundColor: '#262b36',
  },
  nextButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 0.4,
  },
  nextButtonTextDisabled: {
    color: '#7b8494',
  },
});

export default ClientIdScreen;