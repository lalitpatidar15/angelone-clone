import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { useSession } from '../store/SessionContext';

const ClientIdScreen = ({ navigation }: any) => {
  const { login } = useSession();
  const [clientId, setClientId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (busy) return;
    if (!clientId.trim() || !password) {
      setError('Enter both Client ID and password.');
      return;
    }
    setBusy(true);
    setError('');
    const res = await login(clientId, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Login failed');
      return;
    }
    navigation.navigate('Main');
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <AppIcon name="←" style={styles.backArrow} />
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>Login with Client ID</Text>
      <Text style={styles.subtitle}>
        Your Client ID and password are verified against the secure server. Account data such as
        funds, holdings and orders is managed centrally.
      </Text>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Client ID</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. R123456"
          placeholderTextColor={colors.secondaryText}
          autoCapitalize="characters"
          autoCorrect={false}
          value={clientId}
          onChangeText={setClientId}
          editable={!busy}
        />
        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={colors.secondaryText}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          editable={!busy}
        />
        {!!error && <Text style={styles.errorText}>{error}</Text>}
        <Text style={styles.hint}>Demo user login: R123456 / user123</Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          By clicking Login, I agree to the <Text style={styles.link}>Angel One T&C</Text> and
          privacy policy.
        </Text>

        <TouchableOpacity style={styles.nextButton} onPress={submit} disabled={busy}>
          {busy ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.nextButtonText}>LOGIN</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    padding: 20,
    marginBottom: 10,
  },
  backArrow: {
    color: colors.text,
    fontSize: 20,
  },
  title: {
    color: colors.text,
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  subtitle: {
    color: colors.secondaryText,
    fontSize: 11,
    lineHeight: 17,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  inputContainer: {
    paddingHorizontal: 20,
  },
  label: {
    color: colors.secondaryText,
    fontSize: 10,
    marginBottom: 6,
    marginTop: 6,
  },
  input: {
    borderBottomWidth: 1,
    borderBottomColor: colors.accent,
    color: colors.text,
    fontSize: 15,
    paddingBottom: 8,
    marginBottom: 16,
  },
  errorText: {
    color: colors.error,
    fontSize: 11,
    marginBottom: 8,
  },
  hint: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 4,
  },
  footer: {
    marginTop: 'auto',
    padding: 20,
  },
  footerText: {
    color: colors.secondaryText,
    fontSize: 10,
    marginBottom: 20,
    lineHeight: 16,
  },
  link: {
    color: colors.accent,
  },
  nextButton: {
    backgroundColor: colors.primary,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  nextButtonText: {
    color: colors.text,
    fontWeight: 'bold',
    fontSize: 14,
  },
});

export default ClientIdScreen;
