import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { shadows } from '../../theme/shadows';
import Avatar from '../../components/ui/Avatar';
import Card from '../../components/ui/Card';
import SettingsItem from './components/SettingsItem';
import { useUserStore } from '../../store/userStore';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { APP_VERSION } from '../../utils/constants';

export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const user = useUserStore((s) => s.user);
  const notificationCount = useUserStore((s) => s.notificationCount);
  const isDarkMode = useThemeStore((s) => s.isDarkMode);
  const toggleDarkMode = useThemeStore((s) => s.toggleDarkMode);
  const logout = useAuthStore((s) => s.logout);

  const handleLogout = () => {
    logout();
    const root = navigation.getParent();
    const main = root?.getParent();
    const appNav = main?.getParent();
    appNav?.reset({
      index: 0,
      routes: [{ name: 'Auth' }],
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={['#1A56DB', '#2563EB', '#1E40AF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerTop}>
            <Text style={styles.headerTitle}>Mon Profil</Text>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => navigation.navigate('EditProfile')}
            >
              <Feather name="edit-2" size={18} color={colors.white} />
            </TouchableOpacity>
          </View>
          <Avatar
            source={user.avatar}
            name={user.fullName}
            size={100}
            borderColor={colors.white}
            borderWidth={3}
          />
          <Text style={styles.userName}>{user.fullName}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          <View style={styles.memberBadge}>
            <Feather name="award" size={12} color="#FFD700" />
            <Text style={styles.memberText}>Membre depuis 2025</Text>
          </View>
        </LinearGradient>

        <View style={styles.statsCard}>
          <Card padding={20} style={[styles.statsCardInner, shadows.lg]}>
            <View style={styles.statsRow}>
              <View style={styles.statColumn}>
                <View style={[styles.statIcon, { backgroundColor: colors.primary.DEFAULT + '15' }]}>
                  <Feather name="video" size={18} color={colors.primary.DEFAULT} />
                </View>
                <Text style={styles.statValue}>{user.stats.consultations}</Text>
                <Text style={styles.statLabel}>Consultations</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statColumn}>
                <View style={[styles.statIcon, { backgroundColor: colors.semantic.success + '15' }]}>
                  <Feather name="users" size={18} color={colors.semantic.success} />
                </View>
                <Text style={styles.statValue}>{user.stats.doctors}</Text>
                <Text style={styles.statLabel}>Medecins</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statColumn}>
                <View style={[styles.statIcon, { backgroundColor: colors.semantic.info + '15' }]}>
                  <Feather name="file-text" size={18} color={colors.semantic.info} />
                </View>
                <Text style={styles.statValue}>{user.stats.documents}</Text>
                <Text style={styles.statLabel}>Documents</Text>
              </View>
            </View>
          </Card>
        </View>

        <View style={styles.sections}>
          <Text style={styles.sectionTitle}>COMPTE</Text>
          <View style={styles.sectionCard}>
            <SettingsItem
              icon="user"
              label="Modifier le profil"
              onPress={() => navigation.navigate('EditProfile')}
            />
            <SettingsItem
              icon="bell"
              label="Notifications"
              onPress={() => {}}
              showBadge={notificationCount > 0}
              rightText={notificationCount > 0 ? `${notificationCount}` : undefined}
            />
            <SettingsItem
              icon="shield"
              label="Confidentialite et securite"
              onPress={() => navigation.navigate('Settings')}
            />
            <SettingsItem
              icon="credit-card"
              label="Paiements"
              onPress={() => {}}
            />
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>PREFERENCES</Text>
          <View style={styles.sectionCard}>
            <SettingsItem
              icon="moon"
              label="Mode sombre"
              rightComponent={
                <Switch
                  value={isDarkMode}
                  onValueChange={toggleDarkMode}
                  trackColor={{ false: colors.neutral.border, true: colors.primary.DEFAULT }}
                  thumbColor={colors.white}
                />
              }
            />
            <SettingsItem
              icon="globe"
              label="Langue"
              rightText="Francais"
              onPress={() => {}}
            />
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 24 }]}>AIDE</Text>
          <View style={styles.sectionCard}>
            <SettingsItem icon="help-circle" label="Centre d'aide" onPress={() => {}} />
            <SettingsItem icon="message-circle" label="Contactez-nous" onPress={() => {}} />
            <SettingsItem icon="info" label="A propos" onPress={() => {}} />
            <SettingsItem icon="file-text" label="Conditions d'utilisation" onPress={() => {}} />
          </View>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <Feather name="log-out" size={20} color={colors.semantic.danger} />
            <Text style={styles.logoutText}>Se deconnecter</Text>
          </TouchableOpacity>

          <Text style={styles.version}>MedIA Care v{APP_VERSION}</Text>
          <Text style={styles.copyright}>Congo-Brazzaville</Text>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 48,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.white,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.white,
    marginTop: 14,
  },
  userEmail: {
    fontSize: 14,
    color: colors.white + 'CC',
    marginTop: 4,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  memberText: {
    fontSize: 12,
    color: colors.white,
    fontWeight: '500',
  },
  statsCard: {
    marginHorizontal: 24,
    marginTop: -24,
  },
  statsCardInner: {
    backgroundColor: colors.white,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statColumn: {
    flex: 1,
    alignItems: 'center',
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
  },
  statLabel: {
    fontSize: 11,
    color: colors.text.secondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 50,
    backgroundColor: colors.neutral.border,
  },
  sections: {
    paddingHorizontal: 24,
    marginTop: 28,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.light,
    letterSpacing: 1,
    marginBottom: 8,
  },
  sectionCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    overflow: 'hidden',
    ...shadows.card,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 32,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.semantic.danger + '10',
    borderWidth: 1,
    borderColor: colors.semantic.danger + '20',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.semantic.danger,
  },
  version: {
    fontSize: 12,
    color: colors.text.light,
    textAlign: 'center',
    marginTop: 24,
    fontWeight: '500',
  },
  copyright: {
    fontSize: 11,
    color: colors.text.light + '80',
    textAlign: 'center',
    marginTop: 4,
  },
});
