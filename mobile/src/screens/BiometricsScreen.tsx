import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';

const BiometricsScreen =  ({ navigation }: any) => {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Main')}>
          <Text style={styles.close}>✕</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.blueArea}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>A</Text>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.illustration}>
           <Text style={styles.illustrationIcon}>📱</Text>
        </View>
        <Text style={styles.title}>Enable Biometrics & Phone Lock</Text>
        <Text style={styles.description}>
          This step adds an extra layer of security to protect your account.
        </Text>
        
        <TouchableOpacity style={styles.enableButton} onPress={() => navigation.navigate('Permission')}>
          <Text style={styles.enableButtonText}>ENABLE NOW</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  header: {
    padding: 20,
  },
  close: {
    color: colors.text,
    fontSize: 24,
  },
  blueArea: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.text,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    fontSize: 30,
    fontWeight: 'bold',
    color: colors.primary,
  },
  content: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    alignItems: 'center',
  },
  illustration: {
    marginTop: 40,
    marginBottom: 30,
    width: 100,
    height: 100,
    backgroundColor: colors.card,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  illustrationIcon: {
    fontSize: 40,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  description: {
    color: colors.secondaryText,
    textAlign: 'center',
    marginBottom: 40,
    paddingHorizontal: 20,
  },
  enableButton: {
    backgroundColor: colors.primary,
    width: '100%',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 'auto',
  },
  enableButtonText: {
    color: colors.text,
    fontWeight: 'bold',
  },
});

export default BiometricsScreen;