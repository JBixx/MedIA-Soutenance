import { create } from 'zustand';
import { mockAppointments } from '../mocks/appointments.mock';
import type { Appointment } from '../types';
import { fetchMobileAppointments, type MobileAppointment } from '../services/api/mobile';
import { mockDoctors } from '../mocks/doctors.mock';

type TabFilter = 'upcoming' | 'completed' | 'cancelled';

interface AppointmentState {
  appointments: Appointment[];
  selectedTab: TabFilter;
  isLoading: boolean;
  setSelectedTab: (tab: TabFilter) => void;
  fetchAppointments: () => Promise<void>;
  addAppointment: (appointment: Appointment) => void;
  attachRoomToAppointment: (appointmentId: string, roomId: string) => void;
  getFilteredAppointments: () => Appointment[];
  getUpcomingAppointment: () => Appointment | null;
  cancelAppointment: (id: string) => void;
}

function normalizeStatus(
  apiStatus: string
): { status: Appointment['status']; requestStatus?: Appointment['requestStatus'] } {
  if (apiStatus === 'completed') return { status: 'completed' };
  if (apiStatus === 'cancelled') return { status: 'cancelled', requestStatus: 'rejected' };
  if (apiStatus === 'confirmed') return { status: 'upcoming', requestStatus: 'accepted' };
  return { status: 'upcoming', requestStatus: 'pending' };
}

function extractRoomId(location?: string | null): string | undefined {
  if (!location) return undefined;
  const trimmed = location.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('room-')) return trimmed;
  const match = trimmed.match(/room-[a-zA-Z0-9-]+/);
  return match?.[0];
}

function mapApiAppointment(item: MobileAppointment): Appointment {
  const mappedStatus = normalizeStatus(item.status);
  const doctor = mockDoctors.find((d) => d.id === item.doctor_id) ?? {
    id: item.doctor_id,
    firstName: item.doctor_first_name,
    lastName: item.doctor_last_name,
    fullName: `${item.doctor_first_name} ${item.doctor_last_name}`,
    specialty: item.doctor_specialty || 'General',
    rating: 0,
    yearsExperience: 0,
    patientsCount: 0,
    avatar: item.doctor_avatar || '',
    coverPhoto: item.doctor_avatar || '',
    isAvailable: true,
    bio: '',
    schedule: [],
    reviewsCount: 0,
    price: 0,
  };

  return {
    id: item.id,
    doctor,
    date: new Date(item.date),
    time: item.start_time,
    type: item.type,
    status: mappedStatus.status,
    requestStatus: mappedStatus.requestStatus,
    roomId: extractRoomId(item.location),
    startsInMinutes: null,
    duration: 30,
    notes: item.notes || '',
  };
}

export const useAppointmentStore = create<AppointmentState>((set, get) => ({
  appointments: mockAppointments,
  selectedTab: 'upcoming',
  isLoading: false,

  setSelectedTab: (tab: TabFilter) => {
    set({ selectedTab: tab });
  },

  fetchAppointments: async () => {
    set({ isLoading: true });
    try {
      const data = await fetchMobileAppointments();
      set({ appointments: data.map(mapApiAppointment), isLoading: false });
      return;
    } catch {
      // Keep local data as fallback for demo mode
    }
    set({ appointments: mockAppointments, isLoading: false });
  },

  addAppointment: (appointment: Appointment) => {
    set((state) => ({ appointments: [appointment, ...state.appointments] }));
  },

  attachRoomToAppointment: (appointmentId: string, roomId: string) => {
    set((state) => ({
      appointments: state.appointments.map((appointment) =>
        appointment.id === appointmentId ? { ...appointment, roomId } : appointment
      ),
    }));
  },

  getFilteredAppointments: () => {
    const { appointments, selectedTab } = get();
    return appointments.filter((a) => a.status === selectedTab);
  },

  getUpcomingAppointment: () => {
    const { appointments } = get();
    const upcoming = appointments
      .filter((a) => a.status === 'upcoming')
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    return upcoming[0] || null;
  },

  cancelAppointment: (id: string) => {
    set((state) => ({
      appointments: state.appointments.map((a) =>
        a.id === id ? { ...a, status: 'cancelled' as const, requestStatus: 'rejected' } : a
      ),
    }));
  },
}));
