import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import FadeInView from '../../components/animated/FadeInView';
import AISummaryCard from './components/AISummaryCard';
import HistoryTimeline from './components/HistoryTimeline';
import DocumentCard from './components/DocumentCard';
import { useMedicalHistoryStore } from '../../store/medicalHistoryStore';
import {
  mockAISummary,
  mockDocuments,
} from '../../mocks/aiSummary.mock';

export default function MedicalRecordScreen() {
  const navigation = useNavigation<any>();
  const entries = useMedicalHistoryStore((s) => s.entries);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Dossier Médical</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.navigate('AddMedicalHistory')}
          >
            <Feather name="plus-circle" size={22} color={colors.primary.DEFAULT} />
            <Text style={styles.headerButtonText}>Ajouter</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.navigate('MedicalHistoryPreview')}
          >
            <Feather name="eye" size={22} color={colors.primary.DEFAULT} />
            <Text style={styles.headerButtonText}>Aperçu</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* AI Summary */}
        <FadeInView delay={0}>
          <AISummaryCard summary={mockAISummary} />
        </FadeInView>

        {/* Medical History Timeline */}
        <FadeInView delay={150} style={styles.section}>
          <HistoryTimeline items={entries} />
        </FadeInView>

        {/* Documents */}
        <FadeInView delay={300} style={styles.section}>
          <View style={styles.docsHeader}>
            <Text style={styles.sectionTitle}>Documents</Text>
          </View>
          <View style={styles.docsGrid}>
            {mockDocuments.map((doc) => (
              <DocumentCard key={doc.id} document={doc} />
            ))}
          </View>
        </FadeInView>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 16,
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary.DEFAULT,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  section: {
    marginTop: 24,
  },
  docsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  docsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});
