import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal as RNModal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { colors } from '../../theme/colors';
import { shadows } from '../../theme/shadows';
import Avatar from '../../components/ui/Avatar';
import FadeInView from '../../components/animated/FadeInView';
import EmergencyButton from './components/EmergencyButton';
import { useEmergency } from '../../features/emergency/hooks/useEmergency';
import { mockEmergencyContacts } from '../../mocks/user.mock';
import { EMERGENCY_STEPS } from '../../utils/constants';

export default function EmergencyScreen() {
  const navigation = useNavigation<any>();
  const {
    isRequesting,
    isRequested,
    showConfirmModal,
    requestEmergency,
    openConfirmation,
    closeConfirmation,
  } = useEmergency();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Urgences</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <FadeInView delay={0}>
          <View style={styles.warningBanner}>
            <Feather name="alert-triangle" size={20} color={colors.semantic.danger} />
            <Text style={styles.warningText}>
              En cas d'urgence vitale, appelez le 15 (SAMU)
            </Text>
          </View>
        </FadeInView>

        <FadeInView delay={100}>
          <View style={styles.sosSection}>
            {isRequested ? (
              <View style={styles.requestedContainer}>
                <View style={styles.successCircle}>
                  <Feather name="check" size={60} color={colors.semantic.success} />
                </View>
                <Text style={styles.requestedTitle}>Aide en route !</Text>
                <Text style={styles.requestedSubtitle}>
                  L'équipe d'urgence a été prévenue. Restez calme.
                </Text>
              </View>
            ) : (
              <EmergencyButton onPress={openConfirmation} />
            )}
          </View>
        </FadeInView>

        <FadeInView delay={200}>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Étapes suivantes</Text>
            {EMERGENCY_STEPS.map((step, idx) => (
              <View key={idx} style={styles.stepRow}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{idx + 1}</Text>
                </View>
                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepDesc}>{step.desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </FadeInView>

        <FadeInView delay={300}>
          <Text style={styles.sectionTitle}>Contacts d'urgence</Text>
          {mockEmergencyContacts.map((contact) => (
            <TouchableOpacity key={contact.id} style={styles.contactCard}>
              <View style={styles.contactLeft}>
                <Avatar source={contact.avatar} name={contact.name} size={48} />
                <View style={styles.contactInfo}>
                  <Text style={styles.contactName}>{contact.name}</Text>
                  <Text style={styles.contactRelation}>{contact.relation}</Text>
                </View>
              </View>
              <View style={styles.callButton}>
                <Feather name="phone" size={20} color={colors.white} />
              </View>
            </TouchableOpacity>
          ))}
        </FadeInView>

        <View style={{ height: 40 }} />
      </ScrollView>

      <RNModal visible={showConfirmModal} transparent animationType="fade" statusBarTranslucent>
        <BlurView intensity={20} style={styles.modalOverlay} tint="dark">
          <View style={styles.modalContent}>
            <View style={styles.modalIconCircle}>
              <Feather name="alert-triangle" size={40} color={colors.semantic.danger} />
            </View>
            <Text style={styles.modalTitle}>Demander une urgence ?</Text>
            <Text style={styles.modalDescription}>
              Cela alertera l'équipe médicale d'urgence la plus proche et vos contacts d'urgence.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={closeConfirmation}
                disabled={isRequesting}
              >
                <Text style={styles.modalCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalConfirmButton]}
                onPress={requestEmergency}
                disabled={isRequesting}
              >
                {isRequesting ? (
                  <ActivityIndicator color={colors.white} size="small" />
                ) : (
                  <Text style={styles.modalConfirmText}>Confirmer SOS</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </BlurView>
      </RNModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FEF2F2',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backButton: { padding: 8 },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.semantic.danger + '20',
    borderWidth: 1,
    borderColor: colors.semantic.danger,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  warningText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '500',
    color: '#92400E',
  },
  sosSection: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  requestedContainer: {
    alignItems: 'center',
  },
  successCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.semantic.success + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  requestedTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 8,
  },
  requestedSubtitle: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 24,
    ...shadows.card,
    marginBottom: 24,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 20,
  },
  stepRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary.DEFAULT + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary.DEFAULT,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  stepDesc: {
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 2,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 12,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    ...shadows.card,
  },
  contactLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  contactInfo: {
    marginLeft: 12,
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  contactRelation: {
    fontSize: 14,
    color: colors.text.secondary,
    marginTop: 2,
  },
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.semantic.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: 28,
    padding: 24,
    width: '85%',
    alignItems: 'center',
  },
  modalIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.semantic.danger + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelButton: {
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  modalConfirmButton: {
    backgroundColor: colors.semantic.danger,
    marginLeft: 8,
  },
  modalCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  modalConfirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.white,
  },
});
