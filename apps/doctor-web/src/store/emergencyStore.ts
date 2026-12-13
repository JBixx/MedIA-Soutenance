import { create } from 'zustand';
import { Emergency } from '@/types';

interface EmergencyState {
  emergencies: Emergency[];
  activeCount: number;
  criticalCount: number;
  updateStatus: (id: string, status: Emergency['status']) => void;
  assignEmergency: (id: string, doctorId: string) => void;
}

export const useEmergencyStore = create<EmergencyState>((set) => ({
  emergencies: [],
  activeCount: 0,
  criticalCount: 0,

  updateStatus: (id, status) => {
    set((state) => {
      const emergencies = state.emergencies.map((e) =>
        e.id === id ? { ...e, status } : e
      );
      return {
        emergencies,
        activeCount: emergencies.filter((e) => e.status !== 'resolved').length,
        criticalCount: emergencies.filter((e) => e.severity === 'critical' && e.status !== 'resolved').length,
      };
    });
  },

  assignEmergency: (id, doctorId) => {
    set((state) => {
      const emergencies = state.emergencies.map((e) =>
        e.id === id ? { ...e, assignedTo: doctorId, status: 'assigned' as const } : e
      );
      return {
        emergencies,
        activeCount: emergencies.filter((e) => e.status !== 'resolved').length,
        criticalCount: emergencies.filter((e) => e.severity === 'critical' && e.status !== 'resolved').length,
      };
    });
  },
}));
