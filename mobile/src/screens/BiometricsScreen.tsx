import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { useSession } from '../store/SessionContext';

const BiometricsScreen = ({ navigation }: any) => {
  const { token } = useSession();

  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Main')}>
          <AppIcon name="x" size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <AppIcon name="shieldCheck" size={38} color={colors.accent} />
        </View>
        <Text style={styles.title}>App permissions</Text>
        <Text style={styles.description}>
          The app requests only the permissions it needs on this device. Biometric or phone-lock
          unlock is not implemented in this build.
        </Text>

        <TouchableOpacity
          style={styles.enableButton}
          onPress={() => {
            if (!token) {
              Alert.alert('Sign in required', 'Sign in with your Client ID first.');
              navigation.navigate('ClientId');
              return;
            }
            navigation.navigate('Permission');
          }}>
          <Text style={styles.enableButtonText}>CONTINUE TO PERMISSIONS</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.skipButton}
          onPress={() => navigation.navigate('Main')}>
          <Text style={styles.skipButtonText}>
            {token ? 'CONTINUE TO APP' : 'LOGIN WITH CLIENT ID'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    padding: 20,
    alignItems: 'flex-end',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 32,
  },
  enableButton: {
    backgroundColor: colors.accent,
    width: '100%',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 14,
  },
  enableButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  skipButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  skipButtonText: {
    color: colors.accent,
    fontWeight: '600',
    fontSize: 12,
  },
});

export default BiometricsScreen;
