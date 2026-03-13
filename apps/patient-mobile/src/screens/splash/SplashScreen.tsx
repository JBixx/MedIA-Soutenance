import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuthStore } from '../../store/authStore';
import type { RootStackParamList } from '../../navigation/types';

const { width, height } = Dimensions.get('window');

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export default function SplashScreen({ navigation }: Props) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasSeenOnboarding = useAuthStore((s) => s.hasSeenOnboarding);

  const logoScale = useRef(new Animated.Value(0.5)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOp = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.2)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, { toValue: 1, friction: 6, tension: 50, useNativeDriver: true }),
      Animated.timing(logoOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(ring1, { toValue: 1, duration: 1000, useNativeDriver: true }),
      Animated.timing(ring2, { toValue: 1, duration: 1400, useNativeDriver: true }),
    ]).start(() => {
      Animated.timing(textOp, { toValue: 1, duration: 400, useNativeDriver: true }).start();
    });

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.35, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.15, duration: 1200, useNativeDriver: true }),
      ])
    ).start();

    const timer = setTimeout(() => {
      if (isAuthenticated) navigation.replace('Main');
      else if (hasSeenOnboarding) navigation.replace('Auth');
      else navigation.replace('Onboarding');
    }, 2800);
    return () => clearTimeout(timer);
  }, [isAuthenticated, hasSeenOnboarding, navigation]);

  return (
    <LinearGradient colors={['#1A56DB', '#0F3A8E', '#0A2463']} style={styles.container}>
      {/* Pulse rings */}
      <Animated.View style={[styles.ring, styles.ringOuter, { opacity: ring2, transform: [{ scale: ring2 }] }]} />
      <Animated.View style={[styles.ring, styles.ringInner, { opacity: ring1, transform: [{ scale: ring1 }] }]} />

      {/* Heartbeat line decoration */}
      <Animated.View style={[styles.heartbeatLine, { opacity: pulseAnim }]}>
        <View style={styles.hLine} />
        <View style={styles.hPeak1} />
        <View style={styles.hPeak2} />
        <View style={styles.hLine} />
      </Animated.View>

      {/* Logo */}
      <Animated.View style={[styles.logoWrap, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
        <View style={styles.logoOuter}>
          <View style={styles.logoShield}>
            {/* Cross */}
            <View style={styles.crossV} />
            <View style={styles.crossH} />
          </View>
        </View>
      </Animated.View>

      {/* App Name */}
      <Animated.View style={{ opacity: textOp }}>
        <Text style={styles.appName}>MedIA Care</Text>
        <Text style={styles.tagline}>Votre sante, notre priorite</Text>
      </Animated.View>

      {/* Bottom decoration */}
      <View style={styles.bottomDeco}>
        <Animated.View style={[styles.bottomPulse, { opacity: pulseAnim }]}>
          <View style={[styles.pulseCircle, { width: 6, height: 6 }]} />
          <View style={[styles.pulseCircle, { width: 10, height: 10, opacity: 0.6 }]} />
          <View style={[styles.pulseCircle, { width: 6, height: 6 }]} />
        </Animated.View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  ring: { position: 'absolute', borderRadius: 9999, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.06)' },
  ringInner: { width: 280, height: 280 },
  ringOuter: { width: 420, height: 420 },
  heartbeatLine: {
    position: 'absolute',
    top: height * 0.18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  hLine: { width: 40, height: 2, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 1 },
  hPeak1: {
    width: 0, height: 0,
    borderLeftWidth: 8, borderRightWidth: 8, borderBottomWidth: 16,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
    borderBottomColor: 'rgba(255,255,255,0.15)', marginTop: -8,
  },
  hPeak2: {
    width: 0, height: 0,
    borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 12,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
    borderTopColor: 'rgba(255,255,255,0.15)', marginTop: -4,
  },
  logoWrap: { alignItems: 'center', marginBottom: 24 },
  logoOuter: {
    width: 110,
    height: 110,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  logoShield: {
    width: 70,
    height: 70,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossV: { width: 8, height: 32, borderRadius: 4, backgroundColor: '#1A56DB', position: 'absolute' },
  crossH: { width: 32, height: 8, borderRadius: 4, backgroundColor: '#1A56DB', position: 'absolute' },
  appName: { fontSize: 34, fontWeight: '800', color: '#FFFFFF', textAlign: 'center', letterSpacing: 1 },
  tagline: { fontSize: 14, color: 'rgba(255,255,255,0.7)', textAlign: 'center', marginTop: 8, letterSpacing: 0.5 },
  bottomDeco: { position: 'absolute', bottom: 60, alignItems: 'center' },
  bottomPulse: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pulseCircle: { borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.4)' },
});
