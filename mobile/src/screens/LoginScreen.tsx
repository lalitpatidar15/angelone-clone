import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';

const LoginScreen =  ({ navigation }: any) => {
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <Text style={styles.logo}>AngelOne</Text>
        <Text style={styles.trusted}>Trusted by 3.5 Crore+ Indians</Text>
      </View>

      <View style={styles.illustrationPlaceholder} />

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
        placeholderTextColor={colors.secondaryText}
        keyboardType="phone-pad"
      />

      <Text style={styles.footerText}>
        By clicking Next, I agree to the <Text style={styles.link}>AOL T&C</Text> and <Text style={styles.link}>AFAPL T&C</Text>. This page...
        <Text style={styles.readMore}>READ MORE</Text>
      </Text>

      <TouchableOpacity style={styles.nextButton} onPress={() => navigation.navigate('Otp')}>
        <Text style={styles.nextButtonText}>NEXT</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('ClientId')}>
        <Text style={styles.loginClientText}>Login Via Client ID</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 40,
    padding: 20,
  },
  logo: {
    color: colors.text,
    fontSize: 20,
    fontWeight: 'bold',
  },
  trusted: {
    color: colors.secondaryText,
    fontSize: 12,
  },
  illustrationPlaceholder: {
    height: 200,
    backgroundColor: colors.card,
    borderRadius: 20,
    marginBottom: 30,
    marginHorizontal: 20,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    color: colors.secondaryText,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 30,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#333',
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: colors.accent,
  },
  label: {
    color: colors.secondaryText,
    marginBottom: 10,
    marginHorizontal: 20,
  },
  input: {
    backgroundColor: colors.card,
    color: colors.text,
    padding: 15,
    borderRadius: 10,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#333',
    marginHorizontal: 20,
  },
  footerText: {
    color: colors.secondaryText,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  link: {
    color: colors.accent,
  },
  readMore: {
    color: colors.accent,
    fontWeight: 'bold',
  },
  nextButton: {
    backgroundColor: '#2d3340',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
    marginHorizontal: 20,
  },
  nextButtonText: {
    color: colors.secondaryText,
    fontWeight: 'bold',
  },
  loginClientText: {
    color: colors.accent,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default LoginScreen;