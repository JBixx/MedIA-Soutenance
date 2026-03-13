import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import IconButton from '../../components/ui/IconButton';
import Avatar from '../../components/ui/Avatar';
import Input from '../../components/ui/Input';
import { useUserStore } from '../../store/userStore';
import { formatDate } from '../../utils/formatters';

const GENDERS = [
  { key: 'Male', label: 'Homme' },
  { key: 'Female', label: 'Femme' },
  { key: 'Other', label: 'Autre' },
] as const;
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function EditProfileScreen() {
  const navigation = useNavigation();
  const { user, updateProfile, isUpdating } = useUserStore();

  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [dateOfBirth, setDateOfBirth] = useState(
    formatDate(user.dateOfBirth, 'yyyy-MM-dd')
  );
  const [gender, setGender] = useState(user.gender);
  const [bloodGroup, setBloodGroup] = useState(user.bloodGroup);

  const handleSave = async () => {
    await updateProfile({
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      email,
      phone,
      dateOfBirth: new Date(dateOfBirth),
      gender,
      bloodGroup,
    });
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={() => navigation.goBack()} variant="ghost" />
        <Text style={styles.headerTitle}>Modifier le profil</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.avatarSection}>
          <View style={styles.avatarWrapper}>
            <Avatar source={user.avatar} name={user.fullName} size={100} />
            <TouchableOpacity style={styles.cameraButton} activeOpacity={0.7}>
              <Feather name="camera" size={18} color={colors.white} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.form}>
          <Input
            label="Prénom"
            value={firstName}
            onChangeText={setFirstName}
            leftIcon="user"
            placeholder="Prénom"
          />
          <Input
            label="Nom"
            value={lastName}
            onChangeText={setLastName}
            leftIcon="user"
            placeholder="Nom"
          />
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            leftIcon="mail"
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="Email"
          />
          <Input
            label="Téléphone"
            value={phone}
            onChangeText={setPhone}
            leftIcon="phone"
            keyboardType="phone-pad"
            placeholder="Téléphone"
          />
          <Input
            label="Date de naissance"
            value={dateOfBirth}
            onChangeText={setDateOfBirth}
            leftIcon="calendar"
            placeholder="AAAA-MM-JJ"
          />

          <View style={styles.selectorSection}>
            <Text style={styles.selectorLabel}>Genre</Text>
            <View style={styles.selectorRow}>
              {GENDERS.map(({ key, label }) => (
                <TouchableOpacity
                  key={key}
                  style={[styles.selectorChip, gender === key && styles.selectorChipActive]}
                  onPress={() => setGender(key)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.selectorChipText,
                      gender === key && styles.selectorChipTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.selectorSection}>
            <Text style={styles.selectorLabel}>Groupe sanguin</Text>
            <View style={styles.selectorRow}>
              {BLOOD_GROUPS.map((bg) => (
                <TouchableOpacity
                  key={bg}
                  style={[styles.selectorChip, bloodGroup === bg && styles.selectorChipActive]}
                  onPress={() => setBloodGroup(bg)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.selectorChipText,
                      bloodGroup === bg && styles.selectorChipTextActive,
                    ]}
                  >
                    {bg}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TouchableOpacity
            onPress={handleSave}
            activeOpacity={0.9}
            style={styles.saveButton}
            disabled={isUpdating}
          >
            <LinearGradient
              colors={['#1A56DB', '#2563EB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveGradient}
            >
              <Text style={styles.saveText}>
                {isUpdating ? 'Enregistrement...' : 'Enregistrer'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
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
    paddingHorizontal: 8,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  headerSpacer: {
    width: 44,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarWrapper: {
    position: 'relative',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  form: {
    marginBottom: 24,
  },
  selectorSection: {
    marginBottom: 24,
  },
  selectorLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
    marginBottom: 12,
  },
  selectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectorChip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.neutral.border + '80',
  },
  selectorChipActive: {
    backgroundColor: colors.primary.DEFAULT + '20',
    borderWidth: 1.5,
    borderColor: colors.primary.DEFAULT,
  },
  selectorChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  selectorChipTextActive: {
    color: colors.primary.DEFAULT,
  },
  saveButton: {
    marginTop: 16,
    borderRadius: 20,
    overflow: 'hidden',
  },
  saveGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.white,
  },
});
