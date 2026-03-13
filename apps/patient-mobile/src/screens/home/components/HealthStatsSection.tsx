import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';

const STATS = [
  {
    label: 'Pas',
    value: '8 432',
    icon: 'activity' as const,
    iconColor: colors.primary.DEFAULT,
  },
  {
    label: 'Rythme Cardiaque',
    value: '72 bpm',
    icon: 'heart' as const,
    iconColor: colors.semantic.danger,
  },
];

export default function HealthStatsSection() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Votre Santé Aujourd'hui</Text>
      <View style={styles.row}>
        {STATS.map((stat) => (
          <View key={stat.label} style={styles.card}>
            <View
              style={[
                styles.iconWrapper,
                { backgroundColor: stat.iconColor + '20' },
              ]}
            >
              <Feather name={stat.icon} size={24} color={stat.iconColor} />
            </View>
            <Text style={styles.value}>{stat.value}</Text>
            <Text style={styles.label}>{stat.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 16,
  },
  card: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    ...shadows.card,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  value: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 4,
  },
  label: {
    fontSize: 14,
    color: colors.text.secondary,
  },
});
