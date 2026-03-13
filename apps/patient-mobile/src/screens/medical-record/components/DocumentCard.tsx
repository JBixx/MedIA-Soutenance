import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';
import { formatBytes } from '../../../utils/formatters';
import type { MedicalDocument } from '../../../types';

interface DocumentCardProps {
  document: MedicalDocument;
  onPress?: () => void;
}

export default function DocumentCard({ document, onPress }: DocumentCardProps) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={styles.iconCircle}>
        <Feather name="file-text" size={24} color={colors.primary.DEFAULT} />
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {document.name}
      </Text>
      <Text style={styles.size}>{formatBytes(document.size)}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    ...shadows.card,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary.DEFAULT + '1A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  size: {
    fontSize: 13,
    color: colors.text.secondary,
  },
});
