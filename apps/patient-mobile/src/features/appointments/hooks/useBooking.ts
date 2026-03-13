import { useState, useCallback } from 'react';
import { AVAILABLE_TIME_SLOTS } from '../types/appointment.types';
import type { BookingData, TimeSlot } from '../types/appointment.types';
import { createMobileAppointment } from '../../../services/api/mobile';
import { useAppointmentStore } from '../../../store/appointmentStore';
import { mockDoctors } from '../../../mocks/doctors.mock';

function to24h(timeLabel: string): string {
  const normalized = timeLabel.replace(/\s+/g, ' ').trim();
  const [time, period] = normalized.split(' ');
  const [h, m] = time.split(':').map((v) => parseInt(v, 10));
  let hour = h;
  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;
  return `${String(hour).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function plus30Minutes(time24h: string): string {
  const [h, m] = time24h.split(':').map((v) => parseInt(v, 10));
  const minutes = h * 60 + m + 30;
  const nextH = Math.floor(minutes / 60) % 24;
  const nextM = minutes % 60;
  return `${String(nextH).padStart(2, '0')}:${String(nextM).padStart(2, '0')}`;
}

export function useBooking(doctorId: string) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [consultationType, setConsultationType] = useState('General Consultation');
  const [notes, setNotes] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const [isBooked, setIsBooked] = useState(false);
  const addAppointment = useAppointmentStore((s) => s.addAppointment);

  const timeSlots: TimeSlot[] = AVAILABLE_TIME_SLOTS;

  const handleBook = useCallback(async () => {
    if (!selectedSlot) return;
    setIsBooking(true);
    const _bookingData: BookingData = {
      doctorId,
      date: selectedDate,
      timeSlot: selectedSlot,
      type: consultationType,
      notes,
    };
    try {
      const startTime = to24h(selectedSlot);
      const endTime = plus30Minutes(startTime);
      const created = await createMobileAppointment({
        doctor_id: doctorId,
        date: selectedDate.toISOString(),
        start_time: startTime,
        end_time: endTime,
        type: consultationType.toLowerCase().includes('follow') ? 'followup' : 'teleconsultation',
        notes,
      });
      const doctor = mockDoctors.find((d) => d.id === doctorId);
      if (doctor) {
        addAppointment({
          id: created.id,
          doctor,
          date: new Date(created.date),
          time: created.start_time,
          type: consultationType,
          status: 'upcoming',
          requestStatus: 'pending',
          startsInMinutes: null,
          duration: 30,
          notes,
        });
      }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const doctor = mockDoctors.find((d) => d.id === doctorId);
      if (doctor) {
        addAppointment({
          id: `local-${Date.now()}`,
          doctor,
          date: selectedDate,
          time: selectedSlot,
          type: consultationType,
          status: 'upcoming',
          requestStatus: 'pending',
          startsInMinutes: null,
          duration: 30,
          notes,
        });
      }
    }
    setIsBooking(false);
    setIsBooked(true);
  }, [addAppointment, doctorId, selectedDate, selectedSlot, consultationType, notes]);

  return {
    selectedDate,
    setSelectedDate,
    selectedSlot,
    setSelectedSlot,
    consultationType,
    setConsultationType,
    notes,
    setNotes,
    timeSlots,
    isBooking,
    isBooked,
    handleBook,
  };
}
