import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { shadows } from '../../theme/shadows';
import { useUserStore } from '../../store/userStore';
import QRCodeVisual from '../../components/ui/QRCodeVisual';
import Button from '../../components/ui/Button';

export default function MedicalHistoryShareScreen() {
  const navigation = useNavigation<any>();
  const user = useUserStore((s) => s.user);
  const [timestamp] = useState(() => Date.now().toString(36).toUpperCase());
  const uniqueCode = `MC-${user.id}-${timestamp}`;

  const handleCopyCode = () => {
    Alert.alert('Code copié', uniqueCode, [{ text: 'OK' }]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Partager Mon Dossier</Text>
      </View>

      <View style={styles.content}>
        {/* QR Code Card */}
        <View style={[styles.card, shadows.lg]}>
          <View style={styles.qrWrapper}>
            <QRCodeVisual data={uniqueCode} size={220} />
          </View>
          <Text style={styles.scanText}>
            Scannez ce QR code pour accéder au dossier médical
          </Text>
          <View style={styles.codeContainer}>
            <Text style={styles.codeLabel}>Code unique :</Text>
            <Text style={styles.codeValue}>{uniqueCode}</Text>
          </View>
        </View>

        {/* Info Text */}
        <Text style={styles.infoText}>
          Ce QR code permet à un professionnel de santé d'accéder à votre dossier médical de
          manière sécurisée.
        </Text>

        {/* Buttons */}
        <View style={styles.buttons}>
          <Button
            title="Copier le code"
            onPress={handleCopyCode}
            variant="primary"
            icon={<Feather name="copy" size={18} color={colors.white} />}
            fullWidth
          />
          <View style={{ height: 12 }} />
          <Button
            title="Retour"
            onPress={() => navigation.goBack()}
            variant="outline"
            icon={<Feather name="arrow-left" size={18} color={colors.text.primary} />}
            fullWidth
          />
        </View>
      </View>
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
  content: {
    flex: 1,
    padding: 24,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    marginBottom: 24,
  },
  qrWrapper: {
    marginBottom: 20,
  },
  scanText: {
    fontSize: 15,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 22,
  },
  codeContainer: {
    backgroundColor: colors.neutral.background,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  codeLabel: {
    fontSize: 12,
    color: colors.text.light,
    marginBottom: 4,
  },
  codeValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary.DEFAULT,
    letterSpacing: 1,
  },
  infoText: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  buttons: {
    marginTop: 'auto',
  },
});
