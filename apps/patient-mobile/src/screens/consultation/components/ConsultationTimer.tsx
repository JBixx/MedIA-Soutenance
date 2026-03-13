import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { formatCallDuration } from '../../../utils/formatters';
import { colors } from '../../../theme/colors';

interface ConsultationTimerProps {
  isRunning: boolean;
}

export default function ConsultationTimer({ isRunning }: ConsultationTimerProps) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  return (
    <View style={styles.badge}>
      <Text style={styles.text}>{formatCallDuration(seconds)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: colors.semantic.danger,
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.white,
    fontVariant: ['tabular-nums'],
  },
});
