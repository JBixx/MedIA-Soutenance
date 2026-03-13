import { User, EmergencyContact } from '../types';

export const mockUser: User = {
  id: '1',
  firstName: 'John',
  lastName: 'Doe',
  fullName: 'John Doe',
  email: 'patient@test.com',
  phone: '+1 234 567 8900',
  dateOfBirth: new Date('1985-05-15'),
  gender: 'Male',
  bloodGroup: 'A+',
  avatar: 'https://i.pravatar.cc/300?img=68',
  address: {
    street: '123 Health Street',
    city: 'Medical City',
    state: 'MC',
    zipCode: '12345',
    country: 'USA',
  },
  emergencyContact: {
    name: 'Jane Doe',
    relation: 'Wife',
    phone: '+1 234 567 8901',
  },
  stats: {
    consultations: 24,
    doctors: 8,
    documents: 15,
  },
};

export const mockEmergencyContacts: (EmergencyContact & { id: string; avatar: string })[] = [
  {
    id: '1',
    name: 'Jane Doe',
    relation: 'Wife',
    phone: '+1 234 567 8901',
    avatar: 'https://i.pravatar.cc/300?img=45',
  },
  {
    id: '2',
    name: 'Robert Doe',
    relation: 'Father',
    phone: '+1 234 567 8902',
    avatar: 'https://i.pravatar.cc/300?img=52',
  },
  {
    id: '3',
    name: 'Dr. Emergency Center',
    relation: 'Hospital',
    phone: '911',
    avatar: 'https://i.pravatar.cc/300?img=60',
  },
];
