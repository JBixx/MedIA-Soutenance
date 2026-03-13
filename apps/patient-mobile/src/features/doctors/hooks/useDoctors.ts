import { useState, useMemo, useCallback, useEffect } from 'react';
import { mockDoctors } from '../../../mocks/doctors.mock';
import type { Doctor } from '../../../types';
import { fetchMobileDoctors, type MobileDoctor } from '../../../services/api/mobile';

const SPECIALTY_TO_API: Record<string, string> = {
  All: '',
  Tous: '',
  Cardiologue: 'Cardio',
  Neurologue: 'Neuro',
  Dermatologue: 'Derma',
  Pédiatre: 'Pedi',
  Orthopédiste: 'Ortho',
  Ophtalmologue: 'Opht',
  Généraliste: 'General',
};

function toDoctor(item: MobileDoctor): Doctor {
  return {
    id: item.id,
    firstName: item.first_name || 'Dr.',
    lastName: item.last_name || 'Inconnu',
    fullName: `${item.first_name || 'Dr.'} ${item.last_name || 'Inconnu'}`,
    specialty: item.specialty || 'General',
    rating: item.rating || 0,
    yearsExperience: item.experience_years || 0,
    patientsCount: item.review_count || 0,
    avatar: item.avatar || '',
    coverPhoto: item.avatar || '',
    isAvailable: true,
    bio: item.bio || '',
    schedule: [],
    reviewsCount: item.review_count || 0,
    price: item.consultation_fee || 0,
  };
}

export function useDoctors() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('Tous');
  const [isLoading, setIsLoading] = useState(false);
  const [apiDoctors, setApiDoctors] = useState<Doctor[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadDoctors = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      const specialty = SPECIALTY_TO_API[selectedSpecialty] ?? selectedSpecialty;
      const response = await fetchMobileDoctors({
        search: searchQuery.trim() || undefined,
        specialty: specialty || undefined,
        page: 1,
        per_page: 50,
      });
      setApiDoctors(response.doctors.map(toDoctor));
    } catch {
      setApiError("Impossible de charger les médecins depuis l'API.");
      setApiDoctors([]);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, selectedSpecialty]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadDoctors();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadDoctors]);

  const filteredDoctors = useMemo(() => {
    const source = apiDoctors.length > 0 ? apiDoctors : mockDoctors;
    return source.filter((doctor) => {
      const matchesSearch =
        !searchQuery ||
        doctor.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doctor.specialty.toLowerCase().includes(searchQuery.toLowerCase());
      const mappedSpecialty = SPECIALTY_TO_API[selectedSpecialty] ?? selectedSpecialty;
      const matchesSpecialty =
        selectedSpecialty === 'All' ||
        selectedSpecialty === 'Tous' ||
        doctor.specialty.toLowerCase().includes(mappedSpecialty.toLowerCase());
      return matchesSearch && matchesSpecialty;
    });
  }, [apiDoctors, searchQuery, selectedSpecialty]);

  const getDoctorById = useCallback((id: string): Doctor | undefined => {
    return (apiDoctors.length > 0 ? apiDoctors : mockDoctors).find((d) => d.id === id);
  }, [apiDoctors]);

  const refreshDoctors = useCallback(async () => {
    await loadDoctors();
  }, [loadDoctors]);

  return {
    doctors: filteredDoctors,
    allDoctors: apiDoctors.length > 0 ? apiDoctors : mockDoctors,
    isLoading,
    apiError,
    searchQuery,
    setSearchQuery,
    selectedSpecialty,
    setSelectedSpecialty,
    getDoctorById,
    refreshDoctors,
  };
}
