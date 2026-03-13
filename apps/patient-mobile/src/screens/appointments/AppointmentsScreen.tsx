import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { useAppointments } from '../../features/appointments/hooks/useAppointments';
import EmptyState from '../../components/common/EmptyState';
import AppointmentCard from './components/AppointmentCard';
import type { Appointment } from '../../types';
import Button from '../../components/ui/Button';
import Toast from '../../components/common/Toast';
import { fetchMobileAppointmentById } from '../../services/api/mobile';

type TabKey = 'upcoming' | 'completed' | 'cancelled';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'upcoming', label: 'À venir' },
  { key: 'completed', label: 'Terminés' },
  { key: 'cancelled', label: 'Annulés' },
];

const TAB_LABELS: Record<TabKey, string> = {
  upcoming: 'à venir',
  completed: 'terminés',
  cancelled: 'annulés',
};

export default function AppointmentsScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const {
    appointments,
    selectedTab,
    setSelectedTab,
    getFilteredAppointments,
    fetchAppointments,
  } = useAppointments();
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const previousStatusMapRef = useRef<Record<string, Appointment['requestStatus'] | undefined>>({});
  const initializedStatusRef = useRef(false);

  const filteredAppointments = getFilteredAppointments();

  useEffect(() => {
    void fetchAppointments();
    const interval = setInterval(() => {
      void fetchAppointments();
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchAppointments]);

  useFocusEffect(
    useCallback(() => {
      void fetchAppointments();
    }, [fetchAppointments])
  );

  useEffect(() => {
    const currentMap: Record<string, Appointment['requestStatus'] | undefined> = {};
    appointments.forEach((appointment) => {
      currentMap[appointment.id] = appointment.requestStatus;
    });

    if (!initializedStatusRef.current) {
      previousStatusMapRef.current = currentMap;
      initializedStatusRef.current = true;
      return;
    }

    for (const appointment of appointments) {
      const previousStatus = previousStatusMapRef.current[appointment.id];
      if (previousStatus !== 'accepted' && appointment.requestStatus === 'accepted') {
        setToastMessage(`Demande acceptée par ${appointment.doctor.fullName}.`);
        setToastVisible(true);
        break;
      }
    }

    previousStatusMapRef.current = currentMap;
  }, [appointments]);

  const handleBookAppointment = () => {
    navigation.navigate('BookAppointment', { doctorId: '4' });
  };

  const handleAppointmentPress = (appointment: Appointment) => {
    // Could navigate to appointment detail
  };

  const openJoinRoomModal = (appointment: Appointment) => {
    if (appointment.requestStatus !== 'accepted') {
      Alert.alert('Demande non validée', "Le médecin n'a pas encore accepté cette demande.");
      return;
    }
    if (!appointment.roomId) {
      Alert.alert(
        'Salle non prête',
        "La demande est acceptée mais la salle n'a pas encore été créée par le médecin."
      );
      return;
    }
    setSelectedAppointment(appointment);
  };

  const joinConsultation = () => {
    const run = async () => {
      if (!selectedAppointment) return;
      setIsJoining(true);
      try {
        const latest = await fetchMobileAppointmentById(selectedAppointment.id);
        const roomId = extractRoomId(latest.location) || selectedAppointment.roomId;
        if (latest.status !== 'confirmed' || !roomId) {
          Alert.alert(
            'Accès non autorisé',
            "La téléconsultation n'est pas encore confirmée par le médecin."
          );
          void fetchAppointments();
          return;
        }
        navigation.navigate('VideoConsultation', {
          appointmentId: selectedAppointment.id,
          doctorName: selectedAppointment.doctor.fullName,
          roomId,
        });
        setSelectedAppointment(null);
      } catch {
        Alert.alert('Erreur réseau', "Impossible de vérifier le statut de la consultation.");
      } finally {
        setIsJoining(false);
      }
    };
    void run();
  };

  const renderItem = ({ item }: { item: Appointment }) => (
    <AppointmentCard
      appointment={item}
      onPress={() => handleAppointmentPress(item)}
      onJoinConsultation={() => openJoinRoomModal(item)}
    />
  );

  const renderEmpty = () => (
    <EmptyState
      icon="calendar"
      title="Aucun rendez-vous"
      description={`Vous n'avez aucun rendez-vous ${TAB_LABELS[selectedTab]}.`}
      actionTitle={selectedTab === 'upcoming' ? 'Prendre rendez-vous' : undefined}
      onAction={selectedTab === 'upcoming' ? handleBookAppointment : undefined}
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={[styles.header, { paddingTop: insets.top || 16 }]}>
        <Text style={styles.title}>Rendez-vous</Text>
      </View>

      <View style={styles.tabsContainer}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              selectedTab === tab.key && styles.tabActive,
            ]}
            onPress={() => setSelectedTab(tab.key)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.tabText,
                selectedTab === tab.key && styles.tabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredAppointments}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.listContent,
          filteredAppointments.length === 0 && styles.listContentEmpty,
        ]}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
      />

      <TouchableOpacity
        style={[
          styles.fab,
          {
            bottom: 20 + (Platform.OS === 'ios' ? insets.bottom : 0),
          },
        ]}
        onPress={handleBookAppointment}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={[colors.primary.gradient.start, colors.primary.gradient.end]}
          style={styles.fabGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Feather name="plus" size={28} color={colors.white} />
        </LinearGradient>
      </TouchableOpacity>

      <Modal visible={Boolean(selectedAppointment)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rejoindre la téléconsultation</Text>
            <Text style={styles.modalDescription}>
              Votre médecin a validé la demande. Lancez la consultation en direct maintenant.
            </Text>
            <View style={styles.modalActions}>
              <Button
                title="Annuler"
                variant="secondary"
                onPress={() => {
                  setSelectedAppointment(null);
                }}
                fullWidth
              />
              <Button
                title={isJoining ? 'Vérification...' : 'Démarrer la visio'}
                onPress={joinConsultation}
                disabled={isJoining}
                fullWidth
              />
            </View>
          </View>
        </View>
      </Modal>

      <Toast
        visible={toastVisible}
        message={toastMessage}
        type="success"
        onHide={() => setToastVisible(false)}
      />
    </SafeAreaView>
  );
}

function extractRoomId(location?: string | null): string | undefined {
  if (!location) return undefined;
  const trimmed = location.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('room-')) return trimmed;
  const match = trimmed.match(/room-[a-zA-Z0-9-]+/);
  return match?.[0];
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    marginHorizontal: 24,
    borderRadius: 16,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  tabActive: {
    backgroundColor: colors.primary.DEFAULT,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  tabTextActive: {
    color: colors.white,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 100,
  },
  listContentEmpty: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
  },
  fabGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
  },
  modalDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  modalActions: {
    gap: 10,
    marginTop: 4,
  },
});
