export interface TimeSlot {
  id: string;
  time: string;
  isAvailable: boolean;
}

export interface BookingData {
  doctorId: string;
  date: Date;
  timeSlot: string;
  type: string;
  notes: string;
}

export const AVAILABLE_TIME_SLOTS: TimeSlot[] = [
  { id: '1', time: '08:00 AM', isAvailable: true },
  { id: '2', time: '08:30 AM', isAvailable: false },
  { id: '3', time: '09:00 AM', isAvailable: true },
  { id: '4', time: '09:30 AM', isAvailable: true },
  { id: '5', time: '10:00 AM', isAvailable: false },
  { id: '6', time: '10:30 AM', isAvailable: true },
  { id: '7', time: '11:00 AM', isAvailable: true },
  { id: '8', time: '11:30 AM', isAvailable: false },
  { id: '9', time: '01:00 PM', isAvailable: true },
  { id: '10', time: '01:30 PM', isAvailable: true },
  { id: '11', time: '02:00 PM', isAvailable: true },
  { id: '12', time: '02:30 PM', isAvailable: false },
  { id: '13', time: '03:00 PM', isAvailable: true },
  { id: '14', time: '03:30 PM', isAvailable: true },
  { id: '15', time: '04:00 PM', isAvailable: true },
];
