import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import TimeSlotPicker from './components/TimeSlotPicker';
import { useBooking } from '../../features/appointments/hooks/useBooking';
import { useDoctors } from '../../features/doctors/hooks/useDoctors';
import { formatDate } from '../../utils/formatters';
import type { MainStackParamList } from '../../types/navigation.types';

const CONSULTATION_TYPES = [
  { key: 'General', label: 'Général' },
  { key: 'Follow-up', label: 'Suivi' },
  { key: 'Checkup', label: 'Bilan' },
];

const getNext7Days = (): Date[] => {
  const days: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push(d);
  }
  return days;
};

export default function BookAppointmentScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<MainStackParamList, 'BookAppointment'>>();
  const insets = useSafeAreaInsets();
  const doctorId = route.params?.doctorId || '4';
  const { getDoctorById } = useDoctors();
  const doctor = getDoctorById(doctorId);

  const {
    selectedDate,
    setSelectedDate,
    selectedSlot,
    setSelectedSlot,
    consultationType,
    setConsultationType,
    notes,
    setNotes,
    timeSlots,
    isBooking,
    isBooked,
    handleBook,
  } = useBooking(doctorId);

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const days = getNext7Days();

  const handleConfirmBooking = async () => {
    if (!selectedSlot) return;
    await handleBook();
    setShowSuccessModal(true);
  };

  const handleCloseSuccessModal = () => {
    setShowSuccessModal(false);
    navigation.goBack();
  };

  if (!doctor) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Médecin introuvable</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Feather name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Prendre Rendez-vous</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.doctorCard}>
          <View style={styles.doctorRow}>
            <Avatar
              source={doctor.avatar}
              name={doctor.fullName}
              size={64}
            />
            <View style={styles.doctorInfo}>
              <Text style={styles.doctorName}>{doctor.fullName}</Text>
              <Text style={styles.specialty}>{doctor.specialty}</Text>
            </View>
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Choisir une date</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.datesRow}
        >
          {days.map((day) => {
            const isActive =
              selectedDate.toDateString() === day.toDateString();
            return (
              <TouchableOpacity
                key={day.toISOString()}
                style={[styles.dateCircle, isActive && styles.dateCircleActive]}
                onPress={() => setSelectedDate(day)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.dateDayNum,
                    isActive && styles.dateDayNumActive,
                  ]}
                >
                  {day.getDate()}
                </Text>
                <Text
                  style={[
                    styles.dateDayLabel,
                    isActive && styles.dateDayLabelActive,
                  ]}
                >
                  {formatDate(day, 'EEE')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={styles.sectionTitle}>Choisir un horaire</Text>
        <TimeSlotPicker
          slots={timeSlots}
          selectedSlot={selectedSlot}
          onSelect={setSelectedSlot}
        />

        <Text style={styles.sectionTitle}>Type de consultation</Text>
        <View style={styles.chipsRow}>
          {CONSULTATION_TYPES.map(({ key, label }) => (
            <TouchableOpacity
              key={key}
              style={[
                styles.chip,
                consultationType.toLowerCase().includes(key.toLowerCase()) &&
                  styles.chipActive,
              ]}
              onPress={() =>
                setConsultationType(
                  key === 'General'
                    ? 'General Consultation'
                    : key === 'Follow-up'
                      ? 'Follow-up'
                      : 'Routine Checkup'
                )
              }
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.chipText,
                  consultationType.toLowerCase().includes(key.toLowerCase()) &&
                    styles.chipTextActive,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Notes (facultatif)</Text>
        <TextInput
          style={styles.notesInput}
          placeholder="Ajoutez des notes pour votre médecin..."
          placeholderTextColor={colors.text.light}
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <View style={styles.buttonContainer}>
          <Button
            title="Confirmer le rendez-vous"
            onPress={handleConfirmBooking}
            isLoading={isBooking}
            disabled={!selectedSlot || isBooking}
            fullWidth
          />
        </View>
      </ScrollView>

      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.successIcon}>
              <Feather name="check-circle" size={64} color={colors.semantic.success} />
            </View>
            <Text style={styles.modalTitle}>Demande envoyée !</Text>
            <Text style={styles.modalDescription}>
              Votre demande a été envoyée au médecin. Dès validation, vous pourrez
              lancer la téléconsultation en direct depuis vos rendez-vous.
            </Text>
            <Button
              title="Terminé"
              onPress={handleCloseSuccessModal}
              fullWidth
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  doctorCard: {
    marginBottom: 24,
  },
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorInfo: {
    marginLeft: 16,
  },
  doctorName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 4,
  },
  specialty: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 12,
    marginTop: 8,
  },
  datesRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  dateCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.neutral.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCircleActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  dateDayNum: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
  },
  dateDayNumActive: {
    color: colors.white,
  },
  dateDayLabel: {
    fontSize: 11,
    color: colors.text.secondary,
    marginTop: 2,
  },
  dateDayLabelActive: {
    color: colors.white,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.neutral.border,
  },
  chipActive: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  chipTextActive: {
    color: colors.white,
  },
  notesInput: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.neutral.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: colors.text.primary,
    minHeight: 100,
    marginBottom: 24,
  },
  buttonContainer: {
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 32,
    width: '100%',
    maxWidth: 340,
  },
  successIcon: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 12,
  },
  modalDescription: {
    fontSize: 15,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
});
