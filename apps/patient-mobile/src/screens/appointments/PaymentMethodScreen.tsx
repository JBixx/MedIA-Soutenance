import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useUserStore } from '../../store/userStore';

const PRIMARY = '#1A56DB';

const PAYMENT_OPTIONS = [
  { id: 'paypal', label: 'Paypal', icon: 'credit-card' as const, color: '#003087' },
  { id: 'google', label: 'Google Pay', icon: 'smartphone' as const, color: '#4285F4' },
  { id: 'apple', label: 'Apple Pay', icon: 'smartphone' as const, color: '#111827' },
];

export default function PaymentMethodScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const user = useUserStore((s) => s.user);
  const [selected, setSelected] = useState('credit');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Feather name="chevron-left" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Methode de Paiement</Text>
        <TouchableOpacity>
          <Feather name="settings" size={20} color="#111827" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Credit Card option */}
        <TouchableOpacity
          style={[styles.optionRow, selected === 'credit' && styles.optionRowActive]}
          onPress={() => setSelected('credit')}
          activeOpacity={0.7}
        >
          <Text style={styles.optionLabel}>Carte Bancaire</Text>
          <View style={[styles.radio, selected === 'credit' && styles.radioActive]}>
            {selected === 'credit' && <View style={styles.radioInner} />}
          </View>
        </TouchableOpacity>

        {/* Credit Card visual */}
        {selected === 'credit' && (
          <View style={styles.cardSection}>
            <LinearGradient
              colors={['#1E40AF', '#3B82F6', '#60A5FA']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.creditCard}
            >
              <Text style={styles.cardType}>Master Card</Text>
              <Text style={styles.cardNumber}>8040  2350  6950  3740</Text>
              <View style={styles.cardBottom}>
                <View>
                  <Text style={styles.cardSmallLabel}>VALID</Text>
                  <Text style={styles.cardSmallValue}>06/30</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardSmallLabel}> </Text>
                  <Text style={styles.cardSmallValue}>{user.fullName}</Text>
                </View>
                <View style={styles.mastercardLogo}>
                  <View style={[styles.mcCircle, { backgroundColor: '#EB001B' }]} />
                  <View style={[styles.mcCircle, { backgroundColor: '#F79E1B', marginLeft: -10 }]} />
                </View>
              </View>
            </LinearGradient>

            <TouchableOpacity style={styles.addCardBtn}>
              <Feather name="plus" size={16} color={PRIMARY} />
              <Text style={styles.addCardText}>Carte Bancaire</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Or continue with */}
        <Text style={styles.orText}>ou continuer avec</Text>

        {/* Other payment methods */}
        {PAYMENT_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.id}
            style={[styles.payOption, selected === opt.id && styles.payOptionActive]}
            onPress={() => setSelected(opt.id)}
            activeOpacity={0.7}
          >
            <View style={[styles.payIconWrap, { backgroundColor: opt.color + '12' }]}>
              <Feather name={opt.icon} size={18} color={opt.color} />
            </View>
            <Text style={styles.payLabel}>{opt.label}</Text>
            <View style={[styles.radio, selected === opt.id && styles.radioActive]}>
              {selected === opt.id && <View style={styles.radioInner} />}
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: Platform.OS === 'ios' ? insets.bottom + 8 : 16 }]}>
        <TouchableOpacity style={styles.arrowBtn}>
          <Feather name="arrow-right" size={20} color={PRIMARY} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.continueBtn} onPress={() => navigation.goBack()} activeOpacity={0.85}>
          <Text style={styles.continueBtnText}>Continuer</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  scroll: { paddingHorizontal: 20, paddingBottom: 120 },

  optionRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, marginBottom: 4,
  },
  optionRowActive: {},
  optionLabel: { fontSize: 16, fontWeight: '700', color: '#111827' },
  radio: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: '#D1D5DB',
    alignItems: 'center', justifyContent: 'center',
  },
  radioActive: { borderColor: PRIMARY },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: PRIMARY },

  cardSection: { marginBottom: 20 },
  creditCard: {
    borderRadius: 16, padding: 20, marginBottom: 14,
    height: 180, justifyContent: 'space-between',
  },
  cardType: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
  cardNumber: { fontSize: 20, fontWeight: '700', color: '#FFFFFF', letterSpacing: 2, marginVertical: 12 },
  cardBottom: { flexDirection: 'row', alignItems: 'flex-end', gap: 16 },
  cardSmallLabel: { fontSize: 9, color: 'rgba(255,255,255,0.6)', marginBottom: 2, letterSpacing: 1 },
  cardSmallValue: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
  mastercardLogo: { flexDirection: 'row' },
  mcCircle: { width: 28, height: 28, borderRadius: 14, opacity: 0.8 },

  addCardBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1.5, borderColor: '#E5E7EB', borderStyle: 'dashed',
    borderRadius: 12, paddingVertical: 12,
  },
  addCardText: { fontSize: 14, fontWeight: '600', color: PRIMARY },

  orText: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', marginVertical: 18 },

  payOption: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14,
    marginBottom: 10, borderWidth: 1, borderColor: '#F3F4F6',
  },
  payOptionActive: { borderColor: PRIMARY },
  payIconWrap: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  payLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: '#111827' },

  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingTop: 14,
    backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#F3F4F6',
  },
  arrowBtn: {
    width: 48, height: 48, borderRadius: 16,
    backgroundColor: PRIMARY + '10', alignItems: 'center', justifyContent: 'center',
  },
  continueBtn: {
    flex: 1, height: 48, borderRadius: 16,
    backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center',
  },
  continueBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
});
