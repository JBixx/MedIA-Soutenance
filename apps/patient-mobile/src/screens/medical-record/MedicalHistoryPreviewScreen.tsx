import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { shadows } from '../../theme/shadows';
import { useUserStore } from '../../store/userStore';
import { useMedicalHistoryStore } from '../../store/medicalHistoryStore';
import FadeInView from '../../components/animated/FadeInView';
import { formatDate } from '../../utils/formatters';
import { mockAISummary } from '../../mocks/aiSummary.mock';
import type { MedicalEntry } from '../../store/medicalHistoryStore';

const getTypeColor = (type: MedicalEntry['type']) => {
  switch (type) {
    case 'consultation':
      return colors.primary.DEFAULT;
    case 'emergency':
      return colors.semantic.danger;
    case 'lab':
      return colors.semantic.success;
    case 'prescription':
      return colors.semantic.warning;
    default:
      return colors.primary.DEFAULT;
  }
};

const getTypeLabel = (type: MedicalEntry['type']) => {
  switch (type) {
    case 'consultation':
      return 'Consultation';
    case 'emergency':
      return 'Urgence';
    case 'lab':
      return 'Laboratoire';
    case 'prescription':
      return 'Ordonnance';
    default:
      return type;
  }
};

const getTypeIcon = (type: MedicalEntry['type']) => {
  switch (type) {
    case 'consultation':
      return 'clipboard';
    case 'emergency':
      return 'alert-circle';
    case 'lab':
      return 'droplet';
    case 'prescription':
      return 'file-text';
    default:
      return 'file-text';
  }
};

const formatGender = (gender: string) => {
  switch (gender) {
    case 'Male':
      return 'Homme';
    case 'Female':
      return 'Femme';
    case 'Other':
      return 'Autre';
    default:
      return gender;
  }
};

export default function MedicalHistoryPreviewScreen() {
  const navigation = useNavigation<any>();
  const user = useUserStore((s) => s.user);
  const entries = useMedicalHistoryStore((s) => s.entries);

  const handlePrint = () => {
    Alert.alert('Impression', 'Impression en cours...');
  };

  const handleShare = () => {
    navigation.navigate('MedicalHistoryShare');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Gradient Header */}
      <LinearGradient
        colors={['#1A56DB', '#2563EB', '#1E40AF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <Text style={styles.headerTitle}>Mon Dossier Médical</Text>
        <Text style={styles.headerSubtitle}>{user.fullName}</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Patient Info Card */}
        <FadeInView delay={0}>
          <View style={[styles.patientCard, shadows.md]}>
            <Text style={styles.patientCardTitle}>Informations patient</Text>
            <View style={styles.patientRow}>
              <Feather name="user" size={18} color={colors.primary.DEFAULT} />
              <Text style={styles.patientText}>{user.fullName}</Text>
            </View>
            <View style={styles.patientRow}>
              <Feather name="calendar" size={18} color={colors.primary.DEFAULT} />
              <Text style={styles.patientText}>
                {formatDate(user.dateOfBirth, 'dd MMMM yyyy')}
              </Text>
            </View>
            <View style={styles.patientRow}>
              <Feather name="droplet" size={18} color={colors.primary.DEFAULT} />
              <Text style={styles.patientText}>Groupe sanguin : {user.bloodGroup}</Text>
            </View>
            <View style={styles.patientRow}>
              <Feather name="users" size={18} color={colors.primary.DEFAULT} />
              <Text style={styles.patientText}>{formatGender(user.gender)}</Text>
            </View>
          </View>
        </FadeInView>

        {/* AI Summary */}
        <FadeInView delay={100}>
          <View style={[styles.aiSummaryCard, shadows.card]}>
            <View style={styles.aiHeader}>
              <View style={styles.aiIconCircle}>
                <Feather name="zap" size={20} color={colors.primary.DEFAULT} />
              </View>
              <Text style={styles.aiTitle}>Résumé IA de Santé</Text>
            </View>
            <Text style={styles.aiText} numberOfLines={3}>
              {mockAISummary.shortText}
            </Text>
          </View>
        </FadeInView>

        {/* Medical History Timeline */}
        <FadeInView delay={150}>
          <Text style={styles.sectionTitle}>Historique Médical</Text>
          {entries.map((entry, index) => (
            <FadeInView key={entry.id} delay={200 + index * 50}>
              <View style={[styles.entryCard, shadows.card]}>
                <View style={[styles.entryBorder, { backgroundColor: getTypeColor(entry.type) }]} />
                <View style={styles.entryContent}>
                  <View style={styles.entryHeader}>
                    <View style={[styles.typeBadge, { backgroundColor: getTypeColor(entry.type) + '20' }]}>
                      <Feather
                        name={getTypeIcon(entry.type) as any}
                        size={14}
                        color={getTypeColor(entry.type)}
                      />
                      <Text style={[styles.typeBadgeText, { color: getTypeColor(entry.type) }]}>
                        {getTypeLabel(entry.type)}
                      </Text>
                    </View>
                    <Text style={styles.entryDate}>{formatDate(entry.date, 'dd MMM yyyy')}</Text>
                  </View>
                  <Text style={styles.entryTitle}>{entry.title}</Text>
                  {entry.doctorName && (
                    <View style={styles.doctorRow}>
                      <Feather name="user" size={14} color={colors.text.light} />
                      <Text style={styles.doctorText}>{entry.doctorName}</Text>
                    </View>
                  )}
                  {entry.description ? (
                    <Text style={styles.entryDescription}>{entry.description}</Text>
                  ) : null}
                </View>
              </View>
            </FadeInView>
          ))}
        </FadeInView>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={[styles.actionBar, shadows.lg]}>
        <TouchableOpacity style={styles.actionButton} onPress={handlePrint} activeOpacity={0.7}>
          <View style={styles.actionIconCircle}>
            <Feather name="printer" size={22} color={colors.primary.DEFAULT} />
          </View>
          <Text style={styles.actionLabel}>Imprimer</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleShare} activeOpacity={0.7}>
          <View style={styles.actionIconCircle}>
            <Feather name="share-2" size={22} color={colors.primary.DEFAULT} />
          </View>
          <Text style={styles.actionLabel}>Partager</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <View style={styles.actionIconCircle}>
            <Feather name="x" size={22} color={colors.text.secondary} />
          </View>
          <Text style={styles.actionLabel}>Fermer</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
  },
  headerGradient: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.white,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: colors.white + 'CC',
    fontWeight: '500',
  },
  scrollContent: {
    padding: 24,
    paddingTop: 24,
  },
  patientCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  patientCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 16,
  },
  patientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  patientText: {
    fontSize: 15,
    color: colors.text.secondary,
    flex: 1,
  },
  aiSummaryCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary.DEFAULT,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  aiIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary.DEFAULT + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  aiTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
  },
  aiText: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 20,
  },
  entryCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
  },
  entryBorder: {
    width: 4,
    borderRadius: 2,
  },
  entryContent: {
    flex: 1,
    padding: 16,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 6,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  entryDate: {
    fontSize: 12,
    color: colors.text.light,
  },
  entryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 6,
  },
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  doctorText: {
    fontSize: 13,
    color: colors.text.light,
  },
  entryDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    paddingHorizontal: 24,
    paddingBottom: 32,
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  actionButton: {
    alignItems: 'center',
  },
  actionIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary.DEFAULT + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.secondary,
  },
});
