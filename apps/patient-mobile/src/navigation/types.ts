export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainStackParamList = {
  MainTabs: undefined;
  DoctorsList: undefined;
  DoctorDetail: { doctorId: string };
  AppointmentDetails: { doctorId: string };
  PaymentMethod: { doctorId: string };
  BookAppointment: { doctorId: string };
  VideoConsultation: { appointmentId: string; doctorName: string; roomId?: string };
  Emergency: undefined;
  EditProfile: undefined;
  Settings: undefined;
  AddMedicalHistory: undefined;
  MedicalHistoryPreview: undefined;
  MedicalHistoryShare: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Favorites: undefined;
  Search: undefined;
  Appointments: undefined;
  Profile: undefined;
};
