import React from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { shadows } from '../../theme/shadows';
import { colors } from '../../theme/colors';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'flat';
  padding?: number;
}

export default function Card({
  children,
  onPress,
  style,
  variant = 'default',
  padding = 20,
}: CardProps) {
  const cardStyle = [
    styles.base,
    variant === 'elevated' && shadows.md,
    variant === 'default' && shadows.card,
    { padding },
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={cardStyle}>
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.neutral.card,
    borderRadius: 24,
  },
});
