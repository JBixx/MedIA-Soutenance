import { create } from 'zustand';
import { mockMedicalHistory } from '../mocks/aiSummary.mock';

export interface MedicalEntry {
  id: string;
  title: string;
  description: string;
  date: Date;
  type: 'consultation' | 'emergency' | 'lab' | 'prescription';
  doctorName?: string;
}

interface MedicalHistoryState {
  entries: MedicalEntry[];
  addEntry: (entry: Omit<MedicalEntry, 'id'>) => void;
  removeEntry: (id: string) => void;
}

export const useMedicalHistoryStore = create<MedicalHistoryState>((set) => ({
  entries: mockMedicalHistory.map((item) => ({
    ...item,
    date: item.date instanceof Date ? item.date : new Date(item.date),
  })),
  addEntry: (entry) =>
    set((state) => ({
      entries: [
        { ...entry, id: Date.now().toString() },
        ...state.entries,
      ],
    })),
  removeEntry: (id) =>
    set((state) => ({
      entries: state.entries.filter((e) => e.id !== id),
    })),
}));
