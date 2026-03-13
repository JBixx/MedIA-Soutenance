import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

interface BadgeProps {
  text: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
  size?: 'sm' | 'md';
}

export default function Badge({ text, variant = 'primary', size = 'md' }: BadgeProps) {
  const variantColors = {
    primary: { bg: colors.primary.DEFAULT + '15', text: colors.primary.DEFAULT },
    success: { bg: colors.semantic.success + '15', text: colors.semantic.success },
    warning: { bg: colors.semantic.warning + '15', text: colors.semantic.warning },
    danger: { bg: colors.semantic.danger + '15', text: colors.semantic.danger },
    info: { bg: colors.semantic.info + '15', text: colors.semantic.info },
  };

  const c = variantColors[variant];

  return (
    <View style={[styles.base, size === 'sm' && styles.sm, { backgroundColor: c.bg }]}>
      <Text style={[styles.text, size === 'sm' && styles.textSm, { color: c.text }]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  sm: { paddingHorizontal: 8, paddingVertical: 3 },
  text: { fontSize: 14, fontWeight: '600' },
  textSm: { fontSize: 12 },
});
