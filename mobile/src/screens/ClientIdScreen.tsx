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

const ClientIdScreen =  ({ navigation }: any) => {
  return (
    <SafeAreaView style={globalStyles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>Enter your Client Id</Text>
      
      <View style={styles.inputContainer}>
        <Text style={styles.label}>Client ID</Text>
        <TextInput
          style={styles.input}
          placeholder=""
          placeholderTextColor={colors.secondaryText}
          autoFocus={true}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          By clicking Next, I agree to the <Text style={styles.link}>Angel One T&C</Text>, and Research Anal...
          <Text style={styles.readMore}>READ MORE</Text>
        </Text>

        <TouchableOpacity style={styles.nextButton} onPress={() => navigation.navigate('Otp')}>
          <Text style={styles.nextButtonText}>NEXT</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    padding: 20,
    marginBottom: 20,
  },
  backArrow: {
    color: colors.text,
    fontSize: 24,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 40,
    paddingHorizontal: 20,
  },
  inputContainer: {
    paddingHorizontal: 20,
  },
  label: {
    color: colors.secondaryText,
    fontSize: 12,
    marginBottom: 5,
  },
  input: {
    borderBottomWidth: 1,
    borderBottomColor: colors.accent,
    color: colors.text,
    fontSize: 18,
    paddingBottom: 8,
    marginBottom: 30,
  },
  footer: {
    marginTop: 'auto',
    padding: 20,
  },
  footerText: {
    color: colors.secondaryText,
    fontSize: 12,
    marginBottom: 20,
    lineHeight: 18,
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
  },
  nextButtonText: {
    color: colors.secondaryText,
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default ClientIdScreen;