import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { formatDate } from '../../../utils/formatters';
import { colors } from '../../../theme/colors';
import Card from '../../../components/ui/Card';
import type { MedicalHistoryItem } from '../../../types';

interface HistoryTimelineProps {
  items?: MedicalHistoryItem[];
}

const getDotColor = (type: MedicalHistoryItem['type']) => {
  switch (type) {
    case 'consultation':
      return colors.primary.DEFAULT;
    case 'emergency':
      return colors.semantic.danger;
    case 'lab':
      return colors.semantic.success;
    case 'prescription':
      return colors.semantic.warning;
    default:
      return colors.primary.DEFAULT;
  }
};

export default function HistoryTimeline({ items = [] }: HistoryTimelineProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Historique Médical</Text>
      {items.map((item, index) => (
        <View key={item.id} style={styles.item}>
          <View style={styles.timelineLeft}>
            <View
              style={[styles.dot, { backgroundColor: getDotColor(item.type) }]}
            />
            {index < items.length - 1 && <View style={styles.line} />}
          </View>
          <View style={styles.timelineRight}>
            <Card padding={16} variant="flat">
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDescription}>{item.description}</Text>
              <Text style={styles.cardDate}>
                {formatDate(item.date, 'dd MMM yyyy')}
              </Text>
            </Card>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 20,
  },
  item: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  timelineLeft: {
    width: 24,
    alignItems: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: colors.neutral.border,
    marginTop: 4,
    minHeight: 40,
  },
  timelineRight: {
    flex: 1,
    marginLeft: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 6,
  },
  cardDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  cardDate: {
    fontSize: 12,
    color: colors.text.light,
  },
});
