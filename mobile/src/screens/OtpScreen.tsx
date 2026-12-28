import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TextInput,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';

const OtpScreen =  ({ navigation }: any) => {
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Blue Header Section */}
      <View style={styles.blueHeader}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={styles.iconContainer}>
          <Text style={styles.iconText}>A</Text>
        </View>
      </View>

      {/* Form Content */}
      <View style={styles.content}>
        <Text style={styles.title}>Verify Mobile Number with OTP</Text>
        <Text style={styles.subtitle}>We have sent an OTP to your mobile number and registered email address</Text>
        
        <Text style={styles.label}>Mobile Number</Text>
        <View style={styles.mobileInputContainer}>
          <Text style={styles.mobilePrefix}>+91 7470360436</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ChangeMobile')}>
            <Text style={styles.editIcon}>✎</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.otpHeader}>
          <Text style={styles.label}>Enter OTP</Text>
          <Text style={styles.resendText}>Resend in :<Text style={styles.timer}>00:27</Text></Text>
        </View>
        
        <View style={styles.otpContainer}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <TextInput key={i} style={styles.otpBox} maxLength={1} keyboardType="number-pad" />
          ))}
        </View>

        <Text style={styles.errorText}>! Didn't receive SMS? Check your registered email!</Text>

        <TouchableOpacity style={styles.nextButton} onPress={() => navigation.navigate('Pin')}>
          <Text style={styles.nextButtonText}>NEXT</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  blueHeader: {
    backgroundColor: colors.primary,
    height: 150,
    padding: 20,
    alignItems: 'center',
  },
  backButton: {
    alignSelf: 'flex-start',
  },
  backArrow: {
    color: colors.text,
    fontSize: 24,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.text,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  iconText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
  },
  content: {
    flex: 1,
    padding: 20,
    backgroundColor: colors.background,
    marginTop: -20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    color: colors.secondaryText,
    fontSize: 14,
    marginBottom: 30,
  },
  label: {
    color: colors.secondaryText,
    marginBottom: 5,
  },
  mobileInputContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    padding: 15,
    borderRadius: 10,
    marginBottom: 30,
  },
  mobilePrefix: {
    color: colors.text,
    fontSize: 16,
  },
  editIcon: {
    color: colors.accent,
    fontSize: 20,
  },
  otpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  resendText: {
    color: colors.secondaryText,
  },
  timer: {
    color: colors.error,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  otpBox: {
    width: 45,
    height: 45,
    backgroundColor: colors.card,
    borderRadius: 8,
    textAlign: 'center',
    color: colors.text,
    fontSize: 20,
  },
  errorText: {
    color: colors.error,
    marginBottom: 30,
  },
  nextButton: {
    backgroundColor: '#2d3340',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 'auto',
  },
  nextButtonText: {
    color: colors.secondaryText,
    fontWeight: 'bold',
  },
});

export default OtpScreen;