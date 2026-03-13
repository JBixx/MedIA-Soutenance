import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../../../theme/colors';
import type { TimeSlot } from '../../../features/appointments/types/appointment.types';

interface TimeSlotPickerProps {
  slots: TimeSlot[];
  selectedSlot: string | null;
  onSelect: (slot: string) => void;
}

export default function TimeSlotPicker({
  slots,
  selectedSlot,
  onSelect,
}: TimeSlotPickerProps) {
  return (
    <View style={styles.grid}>
      {slots.map((slot) => {
        const isSelected = selectedSlot === slot.time;
        const isDisabled = !slot.isAvailable;

        return (
          <TouchableOpacity
            key={slot.id}
            style={[
              styles.slot,
              isSelected && styles.slotSelected,
              isDisabled && styles.slotUnavailable,
            ]}
            onPress={() => !isDisabled && onSelect(slot.time)}
            disabled={isDisabled}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.slotText,
                isSelected && styles.slotTextSelected,
                isDisabled && styles.slotTextUnavailable,
              ]}
            >
              {slot.time}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  slot: {
    width: '30%',
    minWidth: 90,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.primary.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotSelected: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  slotUnavailable: {
    backgroundColor: colors.neutral.border,
    borderColor: colors.neutral.border,
  },
  slotText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary.DEFAULT,
  },
  slotTextSelected: {
    color: colors.white,
  },
  slotTextUnavailable: {
    color: colors.text.light,
  },
});
