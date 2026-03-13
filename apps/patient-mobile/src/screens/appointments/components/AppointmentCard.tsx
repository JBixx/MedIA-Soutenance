import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';
import Avatar from '../../../components/ui/Avatar';
import Badge from '../../../components/ui/Badge';
import { formatDate } from '../../../utils/formatters';
import type { Appointment } from '../../../types';

interface AppointmentCardProps {
  appointment: Appointment;
  onPress: () => void;
  onJoinConsultation?: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  upcoming: 'À venir',
  completed: 'Terminé',
  cancelled: 'Annulé',
};

const REQUEST_STATUS_LABELS: Record<string, string> = {
  pending: 'En attente de validation du médecin',
  accepted: 'Accepté par le médecin',
  rejected: 'Refusé',
};

export default function AppointmentCard({
  appointment,
  onPress,
  onJoinConsultation,
}: AppointmentCardProps) {
  const statusVariant =
    appointment.status === 'upcoming'
      ? 'primary'
      : appointment.status === 'completed'
        ? 'success'
        : 'danger';

  const statusLabel =
    STATUS_LABELS[appointment.status] ??
    (appointment.status === 'upcoming'
      ? 'À venir'
      : appointment.status === 'completed'
        ? 'Terminé'
        : 'Annulé');

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={styles.left}>
        <Avatar
          source={appointment.doctor.avatar}
          name={appointment.doctor.fullName}
          size={64}
        />
      </View>
      <View style={styles.center}>
        <Text style={styles.doctorName}>{appointment.doctor.fullName}</Text>
        <Text style={styles.specialty}>{appointment.doctor.specialty}</Text>
        <View style={styles.dateTimeRow}>
          <Feather name="calendar" size={14} color={colors.text.secondary} />
          <Text style={styles.dateTimeText}>
            {formatDate(appointment.date, 'dd MMM')}
          </Text>
          <Feather
            name="clock"
            size={14}
            color={colors.text.secondary}
            style={styles.clockIcon}
          />
          <Text style={styles.dateTimeText}>{appointment.time}</Text>
        </View>
        {appointment.requestStatus && (
          <Text
            style={[
              styles.requestStatus,
              appointment.requestStatus === 'accepted'
                ? styles.requestAccepted
                : appointment.requestStatus === 'rejected'
                  ? styles.requestRejected
                  : styles.requestPending,
            ]}
          >
            {REQUEST_STATUS_LABELS[appointment.requestStatus]}
          </Text>
        )}
        {appointment.requestStatus === 'accepted' && (
          appointment.roomId && onJoinConsultation ? (
            <TouchableOpacity style={styles.joinButton} onPress={onJoinConsultation}>
              <Feather name="video" size={14} color={colors.white} />
              <Text style={styles.joinButtonText}>Rejoindre la visio</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.roomPendingText}>Salle en cours de création par le médecin...</Text>
          )
        )}
      </View>
      <View style={styles.right}>
        <Badge text={statusLabel} variant={statusVariant} size="sm" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    ...shadows.card,
  },
  left: {
    marginRight: 16,
  },
  center: {
    flex: 1,
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  specialty: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: 8,
  },
  dateTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateTimeText: {
    fontSize: 13,
    color: colors.text.secondary,
    marginLeft: 4,
  },
  clockIcon: {
    marginLeft: 12,
  },
  right: {},
  requestStatus: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
  },
  requestPending: {
    color: '#C2410C',
  },
  requestAccepted: {
    color: '#059669',
  },
  requestRejected: {
    color: '#DC2626',
  },
  joinButton: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: colors.primary.DEFAULT,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  joinButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  roomPendingText: {
    marginTop: 8,
    color: '#92400E',
    fontSize: 12,
    fontWeight: '600',
  },
});
