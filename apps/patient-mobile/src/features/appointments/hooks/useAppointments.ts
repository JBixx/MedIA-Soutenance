import { useCallback } from 'react';
import { useAppointmentStore } from '../../../store/appointmentStore';

export function useAppointments() {
  const store = useAppointmentStore();

  const upcomingAppointments = store.appointments.filter((a) => a.status === 'upcoming');
  const completedAppointments = store.appointments.filter((a) => a.status === 'completed');
  const cancelledAppointments = store.appointments.filter((a) => a.status === 'cancelled');

  const handleCancel = useCallback(
    (id: string) => {
      store.cancelAppointment(id);
    },
    [store]
  );

  return {
    ...store,
    upcomingAppointments,
    completedAppointments,
    cancelledAppointments,
    handleCancel,
  };
}
