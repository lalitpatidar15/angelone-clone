import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import AppIcon from '../components/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';

const OtpScreen = ({ navigation }: any) => {
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <AppIcon name="arrowLeft" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>OTP verification</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <AppIcon name="shield" size={36} color={colors.accent} />
        </View>
        <Text style={styles.title}>OTP login unavailable</Text>
        <Text style={styles.subtitle}>
          This build does not send SMS or email OTPs. Sign in with your Client ID and password on
          the Client ID screen instead.
        </Text>
        <TouchableOpacity
          style={styles.nextButton}
          onPress={() => navigation.replace('ClientId')}>
          <Text style={styles.nextButtonText}>LOGIN WITH CLIENT ID</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  backButton: {
    marginRight: 14,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 28,
  },
  nextButton: {
    backgroundColor: colors.accent,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  nextButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
});

export default OtpScreen;
