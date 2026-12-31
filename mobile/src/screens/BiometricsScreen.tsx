import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  PermissionsAndroid,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppIcon from '../components/Icon';
import Text from '../components/AppText';
import { AngelOneBadge } from '../components/Brand';
import { useSession } from '../store/SessionContext';

const BiometricsScreen = ({ navigation }: any) => {
  const { token } = useSession();
  const [busy, setBusy] = useState(false);

  const goToMain = () => {
    navigation.replace('Main');
  };

  const enable = async () => {
    if (!token) {
      navigation.replace('Login');
      return;
    }
    setBusy(true);
    try {
      if (Platform.OS === 'android') {
        const perm = (PermissionsAndroid.PERMISSIONS as any).USE_BIOMETRIC;
        if (perm) {
          await PermissionsAndroid.request(perm, {
            title: 'Enable Biometrics & Phone Lock',
            message:
              'Allow Angel One to use your device biometrics or phone lock to unlock the app.',
            buttonPositive: 'Allow',
            buttonNegative: 'Not now',
          });
        }
      }
    } catch {
      // If the device does not expose biometrics, continue to app permissions.
    } finally {
      setBusy(false);
    }
    navigation.navigate('Permission');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={goToMain} style={styles.closeBtn}>
          <AppIcon name="x" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <AngelOneBadge size={78} markColor="#3B5AF1" showRings />

        <View style={styles.phoneWrap}>
          <View style={styles.phoneBody}>
            <View style={styles.phoneNotch} />
            <AppIcon name="scan" size={30} color="#3B5AF1" />
            <View style={styles.faceRow}>
              <View style={styles.faceDot} />
              <View style={styles.faceDot} />
            </View>
            <View style={styles.faceSmile} />
          </View>
          <View style={styles.lockBadge}>
            <AppIcon name="lock" size={14} color="#ffffff" />
          </View>
        </View>

        <Text style={styles.title}>Enable Biometrics & Phone Lock</Text>
        <Text style={styles.description}>
          Use your fingerprint, face or phone lock to securely unlock Angel One every time.
        </Text>

        <TouchableOpacity
          style={[styles.enableButton, busy && { opacity: 0.75 }]}
          onPress={enable}
          disabled={busy}
          activeOpacity={0.85}>
          {busy ? (
            <ActivityIndicator size="small" color="#3B5AF1" />
          ) : (
            <Text style={styles.enableButtonText}>ENABLE NOW</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipButton} onPress={goToMain}>
          <Text style={styles.skipButtonText}>NOT NOW</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#3B5AF1',
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 8,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingBottom: 26,
  },
  phoneWrap: {
    marginTop: 30,
    marginBottom: 30,
  },
  phoneBody: {
    width: 92,
    height: 152,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
  },
  phoneNotch: {
    position: 'absolute',
    top: 8,
    width: 28,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#d7deff',
  },
  faceRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  faceDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#3B5AF1',
    marginHorizontal: 5,
  },
  faceSmile: {
    width: 18,
    height: 9,
    borderBottomLeftRadius: 9,
    borderBottomRightRadius: 9,
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: '#3B5AF1',
    marginTop: 6,
  },
  lockBadge: {
    position: 'absolute',
    right: -12,
    bottom: -10,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#1c2b6b',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 26,
    marginTop: 8,
  },
  description: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 30,
  },
  enableButton: {
    backgroundColor: '#ffffff',
    width: '100%',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  enableButtonText: {
    color: '#3B5AF1',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  skipButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  skipButtonText: {
    color: 'rgba(255,255,255,0.86)',
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.4,
  },
});

export default BiometricsScreen;