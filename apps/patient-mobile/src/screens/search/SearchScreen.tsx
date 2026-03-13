import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import Avatar from '../../components/ui/Avatar';
import { mockDoctors } from '../../mocks/doctors.mock';
import DoctorCard from '../doctors/components/DoctorCard';
import type { Doctor } from '../../types';

const PRIMARY = '#1A56DB';
const SPECIALTIES = ['Neurologue', 'Pediatre', 'Generaliste', 'Cardiologue', 'Dermatologue'];

export default function SearchScreen() {
  const navigation = useNavigation<any>();
  const [activeSpec, setActiveSpec] = useState(0);
  const yourDoctors = mockDoctors.slice(0, 4);
  const recommended = mockDoctors.slice(2, 6);

  const handleDoctorPress = (doctor: Doctor) => {
    navigation.navigate('DoctorDetail', { doctorId: doctor.id });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Feather name="chevron-left" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Recherche</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Feather name="search" size={18} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Trouver le bon medecin pour vous"
            placeholderTextColor="#9CA3AF"
          />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Specialty Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
          {SPECIALTIES.map((spec, i) => (
            <TouchableOpacity
              key={spec}
              style={[styles.filterChip, activeSpec === i && styles.filterChipActive]}
              onPress={() => setActiveSpec(i)}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterText, activeSpec === i && styles.filterTextActive]}>{spec}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Your Doctors */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Vos Medecins</Text>
            <TouchableOpacity>
              <Text style={styles.seeAll}>Voir tout</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.avatarRow}>
            {yourDoctors.map((doc) => (
              <TouchableOpacity
                key={doc.id}
                style={styles.avatarItem}
                onPress={() => handleDoctorPress(doc)}
                activeOpacity={0.7}
              >
                <Avatar source={doc.avatar} name={doc.fullName} size={60} borderColor="#E5E7EB" borderWidth={2} />
                <Text style={styles.avatarName} numberOfLines={1}>Dr. {doc.firstName}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Recommended */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Medecins Recommandes</Text>
            <TouchableOpacity>
              <Text style={styles.seeAll}>Voir tout</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.grid}>
            {recommended.map((doc, i) => (
              <View key={doc.id} style={styles.gridItem}>
                <DoctorCard doctor={doc} onPress={() => handleDoctorPress(doc)} index={i + 2} />
              </View>
            ))}
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  searchWrap: { paddingHorizontal: 20, marginBottom: 16 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: { flex: 1, fontSize: 13, color: '#111827' },
  scrollContent: { paddingBottom: 24 },
  filtersRow: { paddingHorizontal: 20, gap: 10, marginBottom: 20 },
  filterChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterChipActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  filterText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  filterTextActive: { color: '#FFFFFF' },
  section: { marginBottom: 20, paddingHorizontal: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  seeAll: { fontSize: 13, fontWeight: '600', color: PRIMARY },
  avatarRow: { gap: 16 },
  avatarItem: { alignItems: 'center', width: 72 },
  avatarName: { fontSize: 11, fontWeight: '600', color: '#6B7280', marginTop: 6, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridItem: { width: '48%', marginBottom: 12 },
});
