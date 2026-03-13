import { Doctor } from '../../../types';

export interface DoctorFilters {
  specialty: string;
  searchQuery: string;
  availableOnly: boolean;
}

export interface DoctorListState {
  doctors: Doctor[];
  isLoading: boolean;
  filters: DoctorFilters;
}
