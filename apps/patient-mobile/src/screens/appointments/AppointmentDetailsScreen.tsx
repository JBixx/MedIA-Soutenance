import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import Avatar from '../../components/ui/Avatar';
import { useDoctors } from '../../features/doctors/hooks/useDoctors';
import { useUserStore } from '../../store/userStore';

const PRIMARY = '#1A56DB';

type RouteParams = { AppointmentDetails: { doctorId: string } };

const SPECIALTY_FR: Record<string, string> = {
  Cardiologist: 'Cardiologue', Neurologist: 'Neurologue', Dermatologist: 'Dermatologue',
  Pediatrician: 'Pediatre', Orthopedist: 'Orthopediste', Ophthalmologist: 'Ophtalmologue',
  General: 'Generaliste', Gynecologist: 'Gynecologue',
};

export default function AppointmentDetailsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<RouteParams, 'AppointmentDetails'>>();
  const insets = useSafeAreaInsets();
  const { getDoctorById } = useDoctors();
  const user = useUserStore((s) => s.user);

  const doctor = getDoctorById(route.params?.doctorId ?? '');
  const specFr = doctor ? (SPECIALTY_FR[doctor.specialty] ?? doctor.specialty) : '';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Feather name="chevron-left" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Details du Rendez-vous</Text>
        <TouchableOpacity>
          <Feather name="bell" size={20} color="#111827" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Doctor card */}
        {doctor && (
          <View style={styles.doctorCard}>
            <Avatar source={doctor.avatar} name={doctor.fullName} size={52} borderColor="#E5E7EB" borderWidth={1} />
            <View style={styles.doctorInfo}>
              <View style={styles.doctorNameRow}>
                <Text style={styles.doctorName}>{doctor.fullName}</Text>
                <Feather name="check-circle" size={16} color={PRIMARY} />
              </View>
              <Text style={styles.doctorSpec}>{specFr}</Text>
              <View style={styles.ratingRow}>
                <Feather name="star" size={12} color="#FBBF24" />
                <Text style={styles.ratingText}>{doctor.rating} ({doctor.reviewsCount} Avis)</Text>
              </View>
            </View>
            <TouchableOpacity>
              <Feather name="chevron-down" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          </View>
        )}

        {/* Patient Details */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Details du Patient</Text>
            <TouchableOpacity>
              <Feather name="edit-2" size={16} color="#9CA3AF" />
            </TouchableOpacity>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Nom:</Text>
            <Text style={styles.detailValue}>{user.fullName}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Genre:</Text>
            <Text style={styles.detailValue}>{user.gender === 'Male' ? 'Homme' : user.gender === 'Female' ? 'Femme' : user.gender}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Age:</Text>
            <Text style={styles.detailValue}>23</Text>
          </View>
        </View>

        {/* Fix Appointment */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Rendez-vous Fixe</Text>
            <TouchableOpacity>
              <Feather name="edit-2" size={16} color="#9CA3AF" />
            </TouchableOpacity>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date:</Text>
            <Text style={styles.detailValue}>Sep 25, 2025</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Heure:</Text>
            <Text style={styles.detailValue}>11:00 AM - 11:30 AM</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Duree:</Text>
            <Text style={styles.detailValue}>30 Minutes</Text>
          </View>
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: Platform.OS === 'ios' ? insets.bottom + 8 : 16 }]}>
        <TouchableOpacity style={styles.arrowBtn}>
          <Feather name="arrow-right" size={20} color={PRIMARY} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.payBtn}
          onPress={() => navigation.navigate('PaymentMethod', { doctorId: route.params?.doctorId })}
          activeOpacity={0.85}
        >
          <Text style={styles.payBtnText}>Payer Maintenant</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  scroll: { paddingHorizontal: 20, paddingBottom: 120 },

  doctorCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14,
    marginBottom: 20, borderWidth: 1, borderColor: '#F3F4F6',
  },
  doctorInfo: { flex: 1, marginLeft: 12 },
  doctorNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  doctorName: { fontSize: 15, fontWeight: '700', color: '#111827' },
  doctorSpec: { fontSize: 12, color: '#6B7280', marginBottom: 4 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 12, color: '#6B7280' },

  sectionCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18,
    marginBottom: 16, borderWidth: 1, borderColor: '#F3F4F6',
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  detailRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F9FAFB',
  },
  detailLabel: { fontSize: 14, color: '#9CA3AF', fontWeight: '500' },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#111827' },

  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingTop: 14,
    backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#F3F4F6',
  },
  arrowBtn: {
    width: 48, height: 48, borderRadius: 16,
    backgroundColor: PRIMARY + '10', alignItems: 'center', justifyContent: 'center',
  },
  payBtn: {
    flex: 1, height: 48, borderRadius: 16,
    backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center',
  },
  payBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});
