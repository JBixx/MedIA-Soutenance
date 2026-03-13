import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import type { AISummary } from '../../../types';

interface AISummaryCardProps {
  summary: AISummary;
  onPress?: () => void;
}

export default function AISummaryCard({ summary, onPress }: AISummaryCardProps) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9}>
      <LinearGradient
        colors={['#EFF6FF', '#DBEAFE']}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Feather name="zap" size={20} color={colors.primary.DEFAULT} />
          </View>
          <Text style={styles.title}>Résumé IA de Santé</Text>
        </View>
        <Text style={styles.shortText} numberOfLines={2}>
          {summary.shortText}
        </Text>
        <View style={styles.keyPoints}>
          {summary.keyPoints.slice(0, 3).map((point, index) => (
            <View key={index} style={styles.keyPointRow}>
              <View style={styles.greenDot} />
              <Text style={styles.keyPointText} numberOfLines={1}>
                {point}
              </Text>
            </View>
          ))}
        </View>
        <View style={styles.footer}>
          <Text style={styles.confidence}>
            {summary.confidence}% confiance
          </Text>
          <Text style={styles.link}>Voir le résumé complet →</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  gradient: {
    borderRadius: 24,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary.DEFAULT + '1A',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
  },
  shortText: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  keyPoints: {
    marginBottom: 16,
  },
  keyPointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.semantic.success,
    marginRight: 10,
  },
  keyPointText: {
    flex: 1,
    fontSize: 14,
    color: colors.text.primary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  confidence: {
    fontSize: 13,
    color: colors.text.secondary,
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary.DEFAULT,
  },
});
