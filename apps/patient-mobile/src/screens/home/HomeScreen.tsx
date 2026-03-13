import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import Avatar from '../../components/ui/Avatar';
import { useUserStore } from '../../store/userStore';
import { useAppointmentStore } from '../../store/appointmentStore';
import { mockDoctors } from '../../mocks/doctors.mock';
import DoctorCard from '../doctors/components/DoctorCard';
import type { Doctor } from '../../types';

const PRIMARY = '#1A56DB';
const SPECIALTIES = [
  { label: 'Neurologue', icon: 'activity' as const },
  { label: 'Pediatre', icon: 'heart' as const },
  { label: 'Cardiologue', icon: 'heart' as const },
  { label: 'Dermatologue', icon: 'sun' as const },
];

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const user = useUserStore((s) => s.user);
  const appointments = useAppointmentStore((s) => s.appointments);

  const nextAppointment = useMemo(() => {
    return appointments
      .filter((a) => a.status === 'upcoming')
      .sort((a, b) => a.date.getTime() - b.date.getTime())[0] || null;
  }, [appointments]);

  const popularDoctors = mockDoctors.slice(0, 4);

  const handleDoctorPress = (doctor: Doctor) => {
    navigation.navigate('DoctorDetail', { doctorId: doctor.id });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Avatar source={user.avatar} name={user.fullName} size={44} borderColor="#E5E7EB" borderWidth={2} />
            <View>
              <Text style={styles.helloText}>Bonjour</Text>
              <Text style={styles.userName}>{user.fullName}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.bellBtn}>
            <Feather name="bell" size={20} color="#111827" />
          </TouchableOpacity>
        </View>

        {/* ── Search Bar ── */}
        <View style={styles.searchBar}>
          <Feather name="search" size={18} color="#9CA3AF" />
          <Text style={styles.searchText}>Trouver le bon medecin pour vous</Text>
          <TouchableOpacity>
            <Feather name="search" size={18} color={PRIMARY} />
          </TouchableOpacity>
        </View>

        {/* ── My Appointments ── */}
        {nextAppointment && (
          <View style={styles.section}>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Mes Rendez-vous</Text>
              <TouchableOpacity><Text style={styles.seeAll}>Voir tout</Text></TouchableOpacity>
            </View>
            <View style={styles.apptCard}>
              <Avatar
                source={nextAppointment.doctor.avatar}
                name={nextAppointment.doctor.fullName}
                size={48}
                borderColor="#E5E7EB"
                borderWidth={1}
              />
              <View style={styles.apptInfo}>
                <Text style={styles.apptDate}>
                  {nextAppointment.date.toLocaleDateString('fr-FR', { month: 'short', day: 'numeric', year: 'numeric' })}
                </Text>
                <Text style={styles.apptName}>{nextAppointment.doctor.fullName}</Text>
                <Text style={styles.apptSpec}>
                  {nextAppointment.doctor.specialty}-{nextAppointment.doctor.yearsExperience} ans Exp
                </Text>
              </View>
              <View style={styles.apptRight}>
                <Text style={styles.apptTime}>{nextAppointment.time}</Text>
                <View style={styles.apptArrow}>
                  <Feather name="arrow-up-right" size={16} color={PRIMARY} />
                </View>
              </View>
            </View>
          </View>
        )}

        {/* ── Doctor Specialty ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Specialites Medicales</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow} style={{ marginTop: 12 }}>
            {SPECIALTIES.map((spec, i) => (
              <TouchableOpacity
                key={spec.label}
                style={[styles.chip, i === 0 && styles.chipActive]}
                activeOpacity={0.7}
              >
                <View style={[styles.chipIcon, i === 0 ? styles.chipIconActive : null]}>
                  <Feather name={spec.icon} size={14} color={i === 0 ? '#FFFFFF' : '#6B7280'} />
                </View>
                <Text style={[styles.chipText, i === 0 && styles.chipTextActive]}>{spec.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* ── Popular Doctors ── */}
        <View style={styles.section}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>Medecins Populaires</Text>
            <TouchableOpacity onPress={() => navigation.navigate('DoctorsList')}>
              <Text style={styles.seeAll}>Voir tout</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.grid}>
            {popularDoctors.map((doc, i) => (
              <View key={doc.id} style={styles.gridItem}>
                <DoctorCard doctor={doc} onPress={() => handleDoctorPress(doc)} index={i} />
              </View>
            ))}
          </View>
        </View>

        <View style={{ height: 90 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFAFA' },
  scroll: { paddingHorizontal: 20 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  helloText: { fontSize: 12, color: '#6B7280' },
  userName: { fontSize: 16, fontWeight: '700', color: '#111827' },
  bellBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#E5E7EB',
  },

  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 12,
    paddingHorizontal: 14, height: 46, gap: 10,
    borderWidth: 1, borderColor: '#E5E7EB', marginBottom: 20,
  },
  searchText: { flex: 1, fontSize: 13, color: '#9CA3AF' },

  section: { marginBottom: 22 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  seeAll: { fontSize: 13, fontWeight: '600', color: PRIMARY },

  apptCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#EDE9FE', borderRadius: 14,
    padding: 14,
  },
  apptInfo: { flex: 1, marginLeft: 12 },
  apptDate: { fontSize: 11, color: '#6B7280', marginBottom: 2 },
  apptName: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 2 },
  apptSpec: { fontSize: 11, color: '#6B7280' },
  apptRight: { alignItems: 'flex-end', gap: 6 },
  apptTime: { fontSize: 11, fontWeight: '600', color: '#6B7280' },
  apptArrow: {
    width: 30, height: 30, borderRadius: 10,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },

  chipRow: { gap: 10 },
  chip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 24, backgroundColor: '#FFFFFF',
    borderWidth: 1, borderColor: '#E5E7EB', gap: 6,
  },
  chipActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  chipIcon: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center',
  },
  chipIconActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  chipTextActive: { color: '#FFFFFF' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridItem: { width: '48%', marginBottom: 12 },
});
