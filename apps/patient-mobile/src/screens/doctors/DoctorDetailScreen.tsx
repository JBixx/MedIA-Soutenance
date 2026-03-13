import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  Platform,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useDoctors } from '../../features/doctors/hooks/useDoctors';
import { getDoctorImage } from '../../utils/doctorImages';

const { width } = Dimensions.get('window');
const PRIMARY = '#1A56DB';
const IMAGE_H = 340;

type RouteParams = { DoctorDetail: { doctorId: string } };

const SPECIALTY_FR: Record<string, string> = {
  Cardiologist: 'Cardiologue', Neurologist: 'Neurologue', Dermatologist: 'Dermatologue',
  Pediatrician: 'Pediatre', Orthopedist: 'Orthopediste', Ophthalmologist: 'Ophtalmologue',
  General: 'Generaliste', Gynecologist: 'Gynecologue',
};

const DAYS = [
  { short: 'Dim', num: 23 },
  { short: 'Lun', num: 24 },
  { short: 'Mer', num: 25 },
  { short: 'Jeu', num: 26 },
  { short: 'Ven', num: 27 },
];

const TIME_SLOTS = ['10:00 AM', '11:00 AM', '12:00 PM', '12:00 PM'];

export default function DoctorDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<RouteParams, 'DoctorDetail'>>();
  const insets = useSafeAreaInsets();
  const { getDoctorById } = useDoctors();

  const doctorId = route.params?.doctorId ?? '';
  const doctor = getDoctorById(doctorId);

  const [selectedDay, setSelectedDay] = useState(2);
  const [selectedTime, setSelectedTime] = useState(1);
  const [showMore, setShowMore] = useState(false);

  if (!doctor) {
    return (
      <View style={styles.container}>
        <Text style={{ textAlign: 'center', marginTop: 100, color: '#6B7280' }}>Medecin introuvable</Text>
      </View>
    );
  }

  const localImage = getDoctorImage(doctor.id);
  const specFr = SPECIALTY_FR[doctor.specialty] ?? doctor.specialty;
  const bioText = doctor.bio || '';
  const shortBio = bioText.length > 120 ? bioText.slice(0, 120) + '...' : bioText;

  const handleBook = () => {
    navigation.navigate('AppointmentDetails', { doctorId: doctor.id });
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* ── Doctor Image Section ── */}
        <View style={styles.imageSection}>
          {localImage ? (
            <Image source={localImage} style={styles.doctorImg} resizeMode="cover" />
          ) : (
            <Image source={{ uri: doctor.avatar }} style={styles.doctorImg} resizeMode="cover" />
          )}

          {/* Top buttons */}
          <View style={[styles.topBar, { paddingTop: Platform.OS === 'ios' ? insets.top : 30 }]}>
            <TouchableOpacity style={styles.circleBtn} onPress={() => navigation.goBack()}>
              <Feather name="chevron-left" size={22} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.circleBtn}>
              <Feather name="more-horizontal" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Available badge */}
          <View style={styles.availBadge}>
            <View style={styles.availDot} />
            <Text style={styles.availText}>Disponible</Text>
          </View>
        </View>

        {/* ── Info Card ── */}
        <View style={styles.infoCard}>
          <Text style={styles.doctorName}>{doctor.fullName}</Text>
          <Text style={styles.specialty}>{specFr} - MedIA Care Hospital</Text>

          {/* Rating + Years */}
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Feather name="star" size={14} color="#FBBF24" />
              <Text style={styles.metaText}>{doctor.rating} ({doctor.reviewsCount} Avis)</Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="briefcase" size={14} color="#6B7280" />
              <Text style={styles.metaText}>{doctor.yearsExperience} Ans</Text>
            </View>
          </View>

          {/* Bio */}
          <Text style={styles.bio}>
            {showMore ? bioText : shortBio}
            {bioText.length > 120 && (
              <Text style={styles.readMore} onPress={() => setShowMore(!showMore)}>
                {showMore ? ' Voir moins' : 'Lire la suite'}
              </Text>
            )}
          </Text>

          {/* ── Create Schedule ── */}
          <View style={styles.schedSection}>
            <View style={styles.schedHeader}>
              <Text style={styles.schedTitle}>Planifier un rendez-vous</Text>
              <TouchableOpacity style={styles.datePicker}>
                <Text style={styles.datePickerText}>Sep 25</Text>
                <Feather name="chevron-down" size={14} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.schedSub}>Planifiez facilement votre consultation</Text>

            {/* Day selector */}
            <View style={styles.daysRow}>
              {DAYS.map((d, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.dayItem, selectedDay === i && styles.dayItemActive]}
                  onPress={() => setSelectedDay(i)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.dayShort, selectedDay === i && styles.dayTextActive]}>{d.short}</Text>
                  <Text style={[styles.dayNum, selectedDay === i && styles.dayTextActive]}>{d.num}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Time slots */}
            <View style={styles.timesRow}>
              {TIME_SLOTS.map((t, i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.timeChip, selectedTime === i && styles.timeChipActive]}
                  onPress={() => setSelectedTime(i)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.timeText, selectedTime === i && styles.timeTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* ── Bottom Book Button ── */}
      <View style={[styles.footer, { paddingBottom: Platform.OS === 'ios' ? insets.bottom + 8 : 16 }]}>
        <TouchableOpacity style={styles.arrowBtn}>
          <Feather name="arrow-right" size={20} color={PRIMARY} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.bookBtn} onPress={handleBook} activeOpacity={0.85}>
          <Text style={styles.bookBtnText}>Prendre Rendez-vous</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },

  imageSection: { width, height: IMAGE_H, backgroundColor: '#E5E7EB', position: 'relative' },
  doctorImg: { width: '100%', height: '100%' },
  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: 44,
  },
  circleBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center',
  },
  availBadge: {
    position: 'absolute', bottom: 16, left: 16,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
  },
  availDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' },
  availText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },

  infoCard: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    marginTop: -24, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 16,
  },
  doctorName: { fontSize: 22, fontWeight: '800', color: '#111827', marginBottom: 4 },
  specialty: { fontSize: 13, color: '#6B7280', marginBottom: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 16 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  bio: { fontSize: 13, color: '#6B7280', lineHeight: 20, marginBottom: 20 },
  readMore: { color: PRIMARY, fontWeight: '600' },

  schedSection: { marginTop: 4 },
  schedHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  schedTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  datePicker: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  datePickerText: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  schedSub: { fontSize: 12, color: '#9CA3AF', marginBottom: 16 },

  daysRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  dayItem: {
    width: 52, height: 68, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F3F4F6', gap: 4,
  },
  dayItemActive: { backgroundColor: PRIMARY },
  dayShort: { fontSize: 11, fontWeight: '600', color: '#6B7280' },
  dayNum: { fontSize: 18, fontWeight: '700', color: '#111827' },
  dayTextActive: { color: '#FFFFFF' },

  timesRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  timeChip: {
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 12, borderWidth: 1.5, borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  timeChipActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  timeText: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  timeTextActive: { color: '#FFFFFF' },

  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingTop: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1, borderTopColor: '#F3F4F6',
  },
  arrowBtn: {
    width: 48, height: 48, borderRadius: 16,
    backgroundColor: PRIMARY + '10', alignItems: 'center', justifyContent: 'center',
  },
  bookBtn: {
    flex: 1, height: 48, borderRadius: 16,
    backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center',
  },
  bookBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});
