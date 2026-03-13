import React, { ReactNode } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';

interface SettingsItemProps {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress?: () => void;
  rightComponent?: ReactNode;
  rightText?: string;
  showBadge?: boolean;
}

export default function SettingsItem({
  icon,
  label,
  onPress,
  rightComponent,
  rightText,
  showBadge = false,
}: SettingsItemProps) {
  const content = (
    <View style={styles.row}>
      <View style={styles.iconContainer}>
        <Feather name={icon} size={20} color={colors.primary.DEFAULT} />
      </View>
      <Text style={styles.label}>{label}</Text>
      {showBadge && <View style={styles.badge} />}
      <View style={styles.right}>
        {rightComponent ?? (
          <>
            {rightText ? <Text style={styles.rightText}>{rightText}</Text> : null}
            <Feather name="chevron-right" size={20} color={colors.text.light} />
          </>
        )}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        style={styles.container}
        onPress={onPress}
        activeOpacity={0.7}
        disabled={!onPress}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={styles.container}>{content}</View>;
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border + '80',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primary.DEFAULT + '1A',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  label: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: colors.text.primary,
  },
  badge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.semantic.danger,
    marginRight: 8,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rightText: {
    fontSize: 14,
    color: colors.text.secondary,
  },
});
