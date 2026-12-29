import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import Text from './AppText';

/**
 * Angel One inspired triangle-mosaic mark used across the app (splash, login,
 * OTP, biometrics, home header). Drawn as vector polygons so it stays crisp
 * at every size.
 */
const TRIANGLES = [
  '50,26 44,37 56,37',
  '44,38 38,49 50,49',
  '56,38 50,49 62,49',
  '38,50 32,61 44,61',
  '50,50 44,61 56,61',
  '62,50 56,61 68,61',
  '32,62 26,73 38,73',
  '44,62 38,73 50,73',
  '56,62 50,73 62,73',
  '68,62 62,73 74,73',
];

export const ANGEL_BLUE = '#3B5AF1';

export const AngelOneMark = ({
  size = 28,
  color = ANGEL_BLUE,
}: {
  size?: number;
  color?: string;
}) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    {TRIANGLES.map((points, i) => (
      <Polygon key={i} points={points} fill={color} />
    ))}
  </Svg>
);

/** White circular badge containing the Angel One mark. */
export const AngelOneBadge = ({
  size = 84,
  markColor = ANGEL_BLUE,
  showRings = false,
}: {
  size?: number;
  markColor?: string;
  showRings?: boolean;
}) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    {showRings && (
      <>
        <View
          style={[
            styles.ring,
            {
              width: size + 26,
              height: size + 26,
              borderRadius: (size + 26) / 2,
              opacity: 0.18,
            },
          ]}
        />
        <View
          style={[
            styles.ring,
            {
              width: size + 12,
              height: size + 12,
              borderRadius: (size + 12) / 2,
              opacity: 0.32,
            },
          ]}
        />
      </>
    )}
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#ffffff',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <AngelOneMark size={size * 0.58} color={markColor} />
    </View>
  </View>
);

/** Mark + "AngelOne" wordmark. */
export const AngelOneWordmark = ({
  size = 22,
  color = '#4D6BFF',
  markColor,
}: {
  size?: number;
  color?: string;
  markColor?: string;
}) => (
  <View style={styles.wordmarkRow}>
    <AngelOneMark size={size * 1.35} color={markColor || color} />
    <Text
      style={{
        color,
        fontSize: size,
        fontWeight: '800',
        marginLeft: size * 0.22,
        letterSpacing: -0.2,
      }}>
      AngelOne
    </Text>
  </View>
);

/** "Trusted by 3.5 Crore+ Indians" badge shown on login / onboarding. */
export const TrustedByBadge = () => (
  <View style={styles.trustedWrap}>
    <Text style={styles.trustedSmall}>Trusted by</Text>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      <Text style={styles.trustedBig}>3.5 Crore+</Text>
      <Text style={[styles.trustedSmall, { marginLeft: 3, marginBottom: 1 }]}>Indians</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  ring: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trustedWrap: {
    alignItems: 'flex-end',
  },
  trustedSmall: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '600',
    lineHeight: 11,
  },
  trustedBig: {
    color: '#FF8A3D',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 19,
    letterSpacing: -0.4,
  },
});

export default AngelOneWordmark;
