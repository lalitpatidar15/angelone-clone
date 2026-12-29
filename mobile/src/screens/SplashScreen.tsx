import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  Animated,
  ActivityIndicator,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppIcon from '../components/Icon';
import { colors } from '../theme/colors';

const SPLASH_DURATION_MS = 1800;

const SplashScreen = ({ navigation }: any) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 70,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      navigation.replace('Login');
    }, SPLASH_DURATION_MS);
    return () => clearTimeout(timer);
  }, [navigation, opacity, scale]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.center}>
        <Animated.View style={[styles.logoWrap, { opacity, transform: [{ scale }] }]}>
          <View style={styles.logoBox}>
            <AppIcon name="candles" size={42} color="#ffffff" strokeWidth={2.2} />
          </View>
          <Text style={styles.brand}>Angel One</Text>
          <Text style={styles.tagline}>Invest • Trade • Grow</Text>
        </Animated.View>
      </View>

      <View style={styles.footer}>
        <ActivityIndicator size="small" color="#5e72e4" />
        <Text style={styles.footerText}>Trusted by 3.5 Crore+ Indians</Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#12151c',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    alignItems: 'center',
  },
  logoBox: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3b5af1',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  brand: {
    color: '#ffffff',
    fontSize: 27,
    fontWeight: '800',
    marginTop: 20,
    letterSpacing: 0.3,
  },
  tagline: {
    color: '#8a93a6',
    fontSize: 12,
    marginTop: 6,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 34,
  },
  footerText: {
    color: '#6f788b',
    fontSize: 11,
    marginTop: 12,
  },
});

export default SplashScreen;
