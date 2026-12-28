import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';

const PinScreen =  ({ navigation }: any) => {
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <TouchableOpacity style={styles.switchAccount} onPress={() => navigation.navigate('SwitchAccount')}>
          <Text style={styles.switchAccountText}>👤 SWITCH ACCOUNT</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>AP</Text>
        </View>
        <Text style={styles.name}>Ankit Patidar</Text>
        <Text style={styles.number}>7470360436</Text>
        <Text style={styles.subtitle}>Unlock using PIN</Text>
      </View>

      <View style={styles.dotsContainer}>
        {[1, 2, 3, 4].map((i) => <View key={i} style={styles.dot} />)}
      </View>

      <TouchableOpacity onPress={() => navigation.navigate('ForgotPin')}>
        <Text style={styles.forgotPin}>Forgot Login PIN?</Text>
      </TouchableOpacity>

      <View style={styles.keypad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((num, i) => (
          <TouchableOpacity key={i} style={styles.key} onPress={() => i === 11 ? null : navigation.navigate('Biometrics')}>
            <Text style={styles.keyText}>{num}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'flex-end',
    marginBottom: 40,
    padding: 20,
  },
  switchAccount: {
    alignSelf: 'flex-end',
  },
  switchAccountText: {
    color: colors.text,
    fontWeight: 'bold',
  },
  profile: {
    alignItems: 'center',
    marginBottom: 40,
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
    fontSize: 24,
    fontWeight: 'bold',
  },
  name: {
    color: colors.text,
    fontSize: 24,
    fontWeight: 'bold',
  },
  number: {
    color: colors.secondaryText,
    fontSize: 16,
    marginBottom: 20,
  },
  subtitle: {
    color: colors.text,
    fontSize: 16,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
  },
  dot: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#252932',
    marginHorizontal: 10,
  },
  forgotPin: {
    color: colors.accent,
    textAlign: 'center',
    marginBottom: 40,
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  key: {
    width: '30%',
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  keyText: {
    color: colors.text,
    fontSize: 28,
  },
});

export default PinScreen;