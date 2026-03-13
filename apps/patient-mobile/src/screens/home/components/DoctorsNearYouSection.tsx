import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { mockDoctors } from '../../../mocks/doctors.mock';
import DoctorCard from '../../doctors/components/DoctorCard';
import { colors } from '../../../theme/colors';
import type { Doctor } from '../../../types';

export default function DoctorsNearYouSection() {
  const navigation = useNavigation<any>();
  const doctors = mockDoctors.slice(0, 5);

  const handleViewAll = () => {
    navigation.navigate('DoctorsList');
  };

  const handleDoctorPress = (doctor: Doctor) => {
    navigation.navigate('DoctorDetail', { doctorId: doctor.id });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Meilleurs médecins près de vous</Text>
        <TouchableOpacity onPress={handleViewAll}>
          <Text style={styles.viewAll}>Voir tout</Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {doctors.map((doctor) => (
          <View key={doctor.id} style={styles.cardWrapper}>
            <DoctorCard
              doctor={doctor}
              onPress={() => handleDoctorPress(doctor)}
              compact
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  viewAll: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary.DEFAULT,
  },
  scrollContent: {
    gap: 16,
    paddingRight: 24,
  },
  cardWrapper: {
    width: 160,
  },
});
