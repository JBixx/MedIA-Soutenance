import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { SPECIALTIES } from '../../utils/constants';
import DoctorCard from './components/DoctorCard';
import type { Doctor } from '../../types';
import { useDoctors } from '../../features/doctors/hooks/useDoctors';

const { width } = Dimensions.get('window');
const GAP = 16;
const PADDING = 24;
const NUM_COLUMNS = 2;
const ITEM_WIDTH = (width - PADDING * 2 - GAP) / NUM_COLUMNS;

export default function DoctorsListScreen() {
  const navigation = useNavigation<any>();
  const {
    doctors,
    searchQuery,
    setSearchQuery,
    selectedSpecialty,
    setSelectedSpecialty,
    isLoading,
    apiError,
  } = useDoctors();

  const handleBack = () => {
    navigation.goBack();
  };

  const handleDoctorPress = (doctor: Doctor) => {
    navigation.navigate('DoctorDetail', { doctorId: doctor.id });
  };

  const renderDoctorItem = ({ item }: { item: Doctor }) => (
    <View style={styles.cardWrapper}>
      <DoctorCard
        doctor={item}
        onPress={() => handleDoctorPress(item)}
        compact={false}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Médecins</Text>
      </View>

      <View style={styles.searchContainer}>
        <Feather name="search" size={20} color={colors.text.secondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher un médecin..."
          placeholderTextColor={colors.text.light}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsContainer}
        style={styles.chipsScroll}
      >
        {SPECIALTIES.map((specialty) => {
          const isActive = selectedSpecialty === specialty;
          return (
            <TouchableOpacity
              key={specialty}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => setSelectedSpecialty(specialty)}
              activeOpacity={0.8}
            >
              <Text
                style={[styles.chipText, isActive && styles.chipTextActive]}
              >
                {specialty}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={doctors}
        keyExtractor={(item) => item.id}
        renderItem={renderDoctorItem}
        numColumns={NUM_COLUMNS}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loaderWrap}>
              <ActivityIndicator color={colors.primary.DEFAULT} />
              <Text style={styles.loaderText}>Chargement des médecins...</Text>
            </View>
          ) : (
            <View style={styles.loaderWrap}>
              <Text style={styles.loaderText}>
                {apiError || 'Aucun médecin trouvé pour cette recherche.'}
              </Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 16,
  },
  backButton: {
    padding: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginHorizontal: 24,
    marginBottom: 16,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text.primary,
    padding: 0,
  },
  chipsScroll: {
    maxHeight: 44,
    marginBottom: 20,
  },
  chipsContainer: {
    paddingHorizontal: 24,
    gap: 12,
    paddingRight: 24,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.white,
  },
  chipActive: {
    backgroundColor: colors.primary.DEFAULT,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  chipTextActive: {
    color: colors.white,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  row: {
    gap: GAP,
    marginBottom: GAP,
  },
  cardWrapper: {
    flex: 1,
    maxWidth: ITEM_WIDTH,
  },
  loaderWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  loaderText: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
