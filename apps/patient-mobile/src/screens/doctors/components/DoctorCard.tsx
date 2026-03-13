import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Dimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { Doctor } from '../../../types';
import { getDoctorImage, getCardBgColor } from '../../../utils/doctorImages';

const PRIMARY = '#1A56DB';

const SPECIALTY_FR: Record<string, string> = {
  Cardiologist: 'Cardiologue',
  Neurologist: 'Neurologue',
  Dermatologist: 'Dermatologue',
  Pediatrician: 'Pediatre',
  Orthopedist: 'Orthopediste',
  Ophthalmologist: 'Ophtalmologue',
  General: 'Generaliste',
  Gynecologist: 'Gynecologue',
};

interface DoctorCardProps {
  doctor: Doctor;
  onPress: () => void;
  index?: number;
  compact?: boolean;
}

export default function DoctorCard({ doctor, onPress, index = 0 }: DoctorCardProps) {
  const [isFav, setIsFav] = useState(false);
  const specialtyLabel = SPECIALTY_FR[doctor.specialty] ?? doctor.specialty;
  const localImage = getDoctorImage(doctor.id);
  const bgColor = getCardBgColor(index);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      {/* Image area with colored background */}
      <View style={[styles.imageArea, { backgroundColor: bgColor }]}>
        {localImage ? (
          <Image source={localImage} style={styles.doctorImage} resizeMode="cover" />
        ) : (
          <View style={styles.placeholderImage}>
            <Feather name="user" size={40} color="#D1D5DB" />
          </View>
        )}

        {/* Heart button */}
        <TouchableOpacity
          style={styles.heartBtn}
          onPress={() => setIsFav(!isFav)}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Feather name="heart" size={14} color={isFav ? '#EF4444' : '#EF4444'} />
        </TouchableOpacity>
      </View>

      {/* Info area */}
      <View style={styles.infoArea}>
        {/* Star + rating */}
        <View style={styles.ratingRow}>
          <Feather name="star" size={12} color="#FBBF24" />
          <Text style={styles.ratingText}>{doctor.rating}</Text>
        </View>

        {/* Name */}
        <Text style={styles.name} numberOfLines={1}>Dr.{doctor.firstName} {doctor.lastName}</Text>

        {/* Specialty + Price row */}
        <View style={styles.bottomRow}>
          <Text style={styles.specialty} numberOfLines={1}>{specialtyLabel}</Text>
          <Text style={styles.price}>${doctor.price}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  imageArea: {
    width: '100%',
    height: 140,
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
    overflow: 'hidden',
  },
  doctorImage: {
    width: '85%',
    height: '100%',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  infoArea: {
    padding: 10,
    paddingTop: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 4,
  },
  ratingText: { fontSize: 12, fontWeight: '700', color: '#111827' },
  name: { fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 4 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  specialty: { fontSize: 11, color: '#6B7280', flex: 1 },
  price: { fontSize: 13, fontWeight: '800', color: PRIMARY },
});
