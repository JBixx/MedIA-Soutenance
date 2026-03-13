import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { MainStackParamList } from './types';
import TabNavigator from './TabNavigator';
import DoctorsListScreen from '../screens/doctors/DoctorsListScreen';
import DoctorDetailScreen from '../screens/doctors/DoctorDetailScreen';
import AppointmentDetailsScreen from '../screens/appointments/AppointmentDetailsScreen';
import PaymentMethodScreen from '../screens/appointments/PaymentMethodScreen';
import BookAppointmentScreen from '../screens/appointments/BookAppointmentScreen';
import VideoConsultationScreen from '../screens/consultation/VideoConsultationScreen';
import EmergencyScreen from '../screens/emergency/EmergencyScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import SettingsScreen from '../screens/profile/SettingsScreen';
import AddMedicalHistoryScreen from '../screens/medical-record/AddMedicalHistoryScreen';
import MedicalHistoryPreviewScreen from '../screens/medical-record/MedicalHistoryPreviewScreen';
import MedicalHistoryShareScreen from '../screens/medical-record/MedicalHistoryShareScreen';

const Stack = createNativeStackNavigator<MainStackParamList>();

export default function MainNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={TabNavigator} />
      <Stack.Screen name="DoctorsList" component={DoctorsListScreen} />
      <Stack.Screen name="DoctorDetail" component={DoctorDetailScreen} />
      <Stack.Screen name="AppointmentDetails" component={AppointmentDetailsScreen} />
      <Stack.Screen name="PaymentMethod" component={PaymentMethodScreen} />
      <Stack.Screen name="BookAppointment" component={BookAppointmentScreen} />
      <Stack.Screen name="VideoConsultation" component={VideoConsultationScreen} options={{ animation: 'fade' }} />
      <Stack.Screen name="Emergency" component={EmergencyScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="AddMedicalHistory" component={AddMedicalHistoryScreen} />
      <Stack.Screen name="MedicalHistoryPreview" component={MedicalHistoryPreviewScreen} />
      <Stack.Screen name="MedicalHistoryShare" component={MedicalHistoryShareScreen} />
    </Stack.Navigator>
  );
}
