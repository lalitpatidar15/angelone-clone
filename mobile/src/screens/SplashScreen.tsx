import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Text from '../components/AppText';
import { AngelOneBadge } from '../components/Brand';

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
          <AngelOneBadge size={92} markColor="#3B5AF1" showRings />
          <Text style={styles.brand}>AngelOne</Text>
          <Text style={styles.tagline}>Invest • Trade • Grow</Text>
        </Animated.View>
      </View>

      <View style={styles.footer}>
        <ActivityIndicator size="small" color="#ffffff" />
        <Text style={styles.footerText}>Trusted by 3.5 Crore+ Indians</Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#3B5AF1',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    alignItems: 'center',
  },
  brand: {
    color: '#ffffff',
    fontSize: 29,
    fontWeight: '800',
    marginTop: 22,
    letterSpacing: 0.2,
  },
  tagline: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 11,
    marginTop: 8,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 34,
  },
  footerText: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11,
    marginTop: 12,
  },
});

export default SplashScreen;
