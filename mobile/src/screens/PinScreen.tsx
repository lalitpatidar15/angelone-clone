import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import AppIcon from '../components/Icon';
import { useSession } from '../store/SessionContext';

const PinScreen = ({ navigation }: any) => {
  const { token, user } = useSession();
  const signedIn = !!(token && user);
  const displayName = signedIn ? user!.name : 'Not signed in';
  const initials = signedIn
    ? user!.name
        .split(/\s+/)
        .map(w => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '--';

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.switchAccount} onPress={() => navigation.navigate('SwitchAccount')}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppIcon name="user" size={14} color={colors.text} style={{ marginRight: 6 }} />
            <Text style={styles.switchAccountText}>SWITCH ACCOUNT</Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.name}>{displayName}</Text>
        <Text style={styles.number}>
          {signedIn ? user?.phone || user?.client_id || '—' : '—'}
        </Text>
        <Text style={styles.subtitle}>
          {signedIn ? 'You are signed in to this account' : 'PIN unlock is not available'}
        </Text>
      </View>

      <View style={styles.content}>
        {signedIn ? (
          <>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.navigate('Main')}>
              <Text style={styles.primaryBtnText}>CONTINUE TO APP</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('ForgotPin')}>
              <Text style={styles.forgotPin}>Forgot Login PIN?</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.helperText}>
              This build signs in with Client ID and password only. PIN and biometric unlock are not
              implemented.
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.replace('ClientId')}>
              <Text style={styles.primaryBtnText}>SIGN IN WITH CLIENT ID</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'flex-end',
    marginBottom: 20,
    padding: 20,
  },
  switchAccount: {
    alignSelf: 'flex-end',
  },
  switchAccountText: {
    color: colors.text,
    fontWeight: 'bold',
    fontSize: 11,
  },
  profile: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3b2c35',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  avatarText: {
    color: '#e84c4c',
    fontSize: 20,
    fontWeight: 'bold',
  },
  name: {
    color: colors.text,
    fontSize: 20,
    fontWeight: 'bold',
  },
  number: {
    color: colors.secondaryText,
    fontSize: 14,
    marginBottom: 14,
  },
  subtitle: {
    color: colors.text,
    fontSize: 13,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  helperText: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 20,
  },
  primaryBtn: {
    backgroundColor: colors.accent,
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 18,
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  forgotPin: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default PinScreen;
