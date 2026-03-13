import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import Avatar from '../../../components/ui/Avatar';
import { useAppointmentStore } from '../../../store/appointmentStore';

export default function UpcomingAppointmentCard() {
  const navigation = useNavigation<any>();
  const appointments = useAppointmentStore((s) => s.appointments);
  const appointment = useMemo(() => {
    const upcoming = appointments
      .filter((a) => a.status === 'upcoming')
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    return upcoming[0] || null;
  }, [appointments]);

  if (!appointment) return null;

  const handleJoinCall = () => {
    if (appointment.requestStatus !== 'accepted' || !appointment.roomId) return;
    navigation.navigate('VideoConsultation', {
      appointmentId: appointment.id,
      doctorName: appointment.doctor.fullName,
      roomId: appointment.roomId,
    });
  };

  const startsInText =
    appointment.startsInMinutes != null
      ? `Commence dans ${appointment.startsInMinutes} min`
      : null;

  return (
    <LinearGradient
      colors={['#1A56DB', '#2563EB']}
      style={styles.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <View style={styles.row}>
        <Avatar
          source={appointment.doctor.avatar}
          name={appointment.doctor.fullName}
          size={56}
          borderColor="rgba(255,255,255,0.8)"
          borderWidth={2}
        />
        <View style={styles.info}>
          <Text style={styles.doctorName}>{appointment.doctor.fullName}</Text>
          <Text style={styles.timeType}>
            {appointment.time} • {appointment.type}
          </Text>
        </View>
      </View>
      {startsInText && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{startsInText}</Text>
        </View>
      )}
      <TouchableOpacity
        style={styles.joinButton}
        onPress={handleJoinCall}
        disabled={appointment.requestStatus !== 'accepted' || !appointment.roomId}
        activeOpacity={0.8}
      >
        <Feather name="video" size={20} color="#1A56DB" />
        <Text style={styles.joinButtonText}>
          {appointment.requestStatus === 'accepted' && appointment.roomId
            ? "Rejoindre l'appel"
            : appointment.requestStatus === 'accepted'
              ? 'Salle en préparation'
              : 'En attente de validation médecin'}
        </Text>
      </TouchableOpacity>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    borderRadius: 24,
    padding: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  info: {
    marginLeft: 16,
    flex: 1,
  },
  doctorName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  timeType: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    marginBottom: 16,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  joinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    gap: 8,
  },
  joinButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A56DB',
  },
});
