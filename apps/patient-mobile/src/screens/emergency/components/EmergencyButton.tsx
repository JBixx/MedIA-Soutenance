import React, { useEffect, useRef } from 'react';
import { TouchableOpacity, View, Text, StyleSheet, Animated } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';

interface EmergencyButtonProps {
  onPress: () => void;
}

export default function EmergencyButton({ onPress }: EmergencyButtonProps) {
  const ring1Scale = useRef(new Animated.Value(1)).current;
  const ring1Opacity = useRef(new Animated.Value(0.3)).current;
  const ring2Scale = useRef(new Animated.Value(1)).current;
  const ring2Opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulseRing = (scale: Animated.Value, opacity: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(scale, { toValue: 1.3, duration: 1000, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: 1000, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(scale, { toValue: 1, duration: 1000, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0.3, duration: 1000, useNativeDriver: true }),
          ]),
        ])
      );

    pulseRing(ring1Scale, ring1Opacity, 0).start();
    pulseRing(ring2Scale, ring2Opacity, 500).start();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.ring,
          { transform: [{ scale: ring1Scale }], opacity: ring1Opacity },
        ]}
      />
      <Animated.View
        style={[
          styles.ring,
          { transform: [{ scale: ring2Scale }], opacity: ring2Opacity },
        ]}
      />
      <TouchableOpacity
        style={[styles.button, shadows.emergency]}
        onPress={onPress}
        activeOpacity={0.85}
      >
        <Feather name="alert-circle" size={80} color={colors.white} />
        <Text style={styles.sosText}>SOS</Text>
        <Text style={styles.hintText}>Tap for emergency</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 24,
  },
  ring: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.semantic.emergency,
  },
  button: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.semantic.emergency,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosText: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.white,
    marginTop: 4,
  },
  hintText: {
    fontSize: 14,
    color: colors.white + 'CC',
    marginTop: 4,
  },
});
