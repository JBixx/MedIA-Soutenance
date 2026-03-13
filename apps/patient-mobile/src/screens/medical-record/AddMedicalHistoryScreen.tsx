import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { shadows } from '../../theme/shadows';
import { useMedicalHistoryStore } from '../../store/medicalHistoryStore';
import Button from '../../components/ui/Button';

const TYPE_OPTIONS = [
  { key: 'consultation' as const, label: 'Consultation', icon: 'clipboard' },
  { key: 'emergency' as const, label: 'Urgence', icon: 'alert-circle' },
  { key: 'lab' as const, label: 'Laboratoire', icon: 'droplet' },
  { key: 'prescription' as const, label: 'Ordonnance', icon: 'file-text' },
];

function parseFrenchDate(dateStr: string): Date | null {
  const match = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const d = parseInt(day, 10);
  const m = parseInt(month, 10) - 1;
  const y = parseInt(year, 10);
  if (d < 1 || d > 31 || m < 0 || m > 11) return null;
  const date = new Date(y, m, d);
  if (date.getDate() !== d || date.getMonth() !== m) return null;
  return date;
}

export default function AddMedicalHistoryScreen() {
  const navigation = useNavigation<any>();
  const addEntry = useMedicalHistoryStore((s) => s.addEntry);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<'consultation' | 'emergency' | 'lab' | 'prescription'>('consultation');
  const [dateStr, setDateStr] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [description, setDescription] = useState('');

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir un titre.');
      return;
    }
    const parsedDate = parseFrenchDate(dateStr);
    if (!parsedDate) {
      Alert.alert('Erreur', 'Veuillez saisir une date valide au format JJ/MM/AAAA.');
      return;
    }

    addEntry({
      title: title.trim(),
      type,
      date: parsedDate,
      doctorName: doctorName.trim() || undefined,
      description: description.trim() || '',
    });
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>Ajouter un Historique Médical</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Titre */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Titre</Text>
            <View style={[styles.inputWrapper, shadows.sm]}>
              <Feather name="file-text" size={20} color={colors.text.light} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Ex: Consultation annuelle"
                placeholderTextColor={colors.text.light}
                value={title}
                onChangeText={setTitle}
                autoCapitalize="sentences"
              />
            </View>
          </View>

          {/* Type */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Type</Text>
            <View style={styles.chipsRow}>
              {TYPE_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => setType(opt.key)}
                  style={[styles.chip, type === opt.key && styles.chipSelected]}
                  activeOpacity={0.7}
                >
                  <Feather
                    name={opt.icon as any}
                    size={16}
                    color={type === opt.key ? colors.white : colors.text.secondary}
                  />
                  <Text style={[styles.chipText, type === opt.key && styles.chipTextSelected]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Date */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Date</Text>
            <View style={[styles.inputWrapper, shadows.sm]}>
              <Feather name="calendar" size={20} color={colors.text.light} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="JJ/MM/AAAA"
                placeholderTextColor={colors.text.light}
                value={dateStr}
                onChangeText={setDateStr}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
              />
            </View>
          </View>

          {/* Médecin */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Médecin</Text>
            <View style={[styles.inputWrapper, shadows.sm]}>
              <Feather name="user" size={20} color={colors.text.light} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Nom du médecin (facultatif)"
                placeholderTextColor={colors.text.light}
                value={doctorName}
                onChangeText={setDoctorName}
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Description */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Description</Text>
            <View style={[styles.inputWrapper, styles.textAreaWrapper, shadows.sm]}>
              <Feather name="edit-3" size={20} color={colors.text.light} style={styles.textAreaIcon} />
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Décrivez votre historique médical..."
                placeholderTextColor={colors.text.light}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
          </View>

          <View style={{ height: 32 }} />
        </ScrollView>

        {/* Save Button */}
        <View style={styles.footer}>
          <TouchableOpacity onPress={handleSave} activeOpacity={0.85} style={styles.saveButton}>
            <LinearGradient
              colors={['#1A56DB', '#2563EB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.saveGradient, shadows.button]}
            >
              <Feather name="check" size={20} color={colors.white} />
              <Text style={styles.saveText}>Enregistrer</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.background,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral.border,
    backgroundColor: colors.white,
  },
  backButton: {
    padding: 8,
    marginRight: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 24,
  },
  fieldGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
    marginBottom: 10,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.neutral.border,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: colors.text.primary,
  },
  textAreaWrapper: {
    alignItems: 'flex-start',
  },
  textAreaIcon: {
    marginRight: 12,
    marginTop: 16,
  },
  textArea: {
    minHeight: 120,
    paddingTop: 8,
    paddingBottom: 16,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.neutral.border,
    gap: 6,
  },
  chipSelected: {
    backgroundColor: colors.primary.DEFAULT,
    borderColor: colors.primary.DEFAULT,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  chipTextSelected: {
    color: colors.white,
  },
  footer: {
    padding: 24,
    paddingBottom: 32,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.neutral.border,
  },
  saveButton: {
    overflow: 'hidden',
    borderRadius: 20,
  },
  saveGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.white,
  },
});
