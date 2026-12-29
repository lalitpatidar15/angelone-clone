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
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import AppIcon from '../components/Icon';

const LoginScreen = ({ navigation }: any) => {
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.logo}>AngelOne</Text>
      </View>

      <View style={styles.heroArea}>
        <View style={styles.illustration}>
          <AppIcon name="lineChart" size={44} color={colors.accent} />
        </View>
        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.subtitle}>
          Live market data comes from the server (Angel One / public feeds). Sign in with your
          Client ID to view your account data.
        </Text>
      </View>

      <TouchableOpacity style={styles.nextButton} onPress={() => navigation.navigate('ClientId')}>
        <Text style={styles.nextButtonText}>LOGIN VIA CLIENT ID</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() =>
          Alert.alert(
            'New account',
            'Account opening and KYC are not available in this build.',
          )
        }>
        <Text style={styles.newAccountText}>New to Angel One? Open an account</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    padding: 20,
  },
  logo: {
    color: colors.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
  heroArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  illustration: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  nextButton: {
    backgroundColor: colors.accent,
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 16,
    marginHorizontal: 20,
  },
  nextButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  newAccountText: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 18,
  },
});

export default LoginScreen;
