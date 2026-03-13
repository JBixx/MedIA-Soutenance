import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  ImageSourcePropType,
  ViewToken,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuthStore } from '../../store/authStore';
import type { RootStackParamList } from '../../navigation/types';

const { width, height } = Dimensions.get('window');
const PRIMARY = '#1A56DB';
const IMAGE_HEIGHT = height * 0.45;

type SlideData = {
  id: string;
  title: string;
  subtitle: string;
  imageSource: ImageSourcePropType;
};

const SLIDES: SlideData[] = [
  {
    id: '1',
    title: 'Trouvez les meilleurs\nmedecins pres de vous',
    subtitle:
      'Grace a nos algorithmes intelligents, localisez les meilleurs medecins autour de vous en toute simplicite.',
    // TODO: Replace with your own image path if needed
    imageSource: require('../../../assets/medecin5.png'),
  },
  {
    id: '2',
    title: 'Consultations en ligne\na tout moment',
    subtitle:
      'Beneficiez de teleconsultations avec des specialistes depuis le confort de votre domicile, 24h/24.',
    // TODO: Replace with your own image path if needed
    imageSource: require('../../../assets/medecin11.png'),
  },
  {
    id: '3',
    title: 'Les meilleurs soins\npour votre famille',
    subtitle:
      "Trouvez les meilleurs infirmiers et soignants avec des avis d'experts et des evaluations professionnelles.",
    // TODO: Replace with your own image path if needed
    imageSource: require('../../../assets/medecin13.webp'),
  },
  {
    id: '4',
    title: 'Suivi medical\nintelligent avec IA',
    subtitle:
      "Notre intelligence artificielle analyse vos donnees pour un suivi personnalise et des recommandations adaptees.",
    // TODO: Replace with your own image path if needed
    imageSource: require('../../../assets/medecin14.png'),
  },
];

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

export default function OnboardingScreen({ navigation }: Props) {
  const setOnboardingSeen = useAuthStore((s) => s.setOnboardingSeen);
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    },
    []
  );

  const viewabilityConfig = { itemVisiblePercentThreshold: 50 };

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
    } else {
      handleFinish();
    }
  };

  const handleSkip = () => handleFinish();

  const handleFinish = () => {
    setOnboardingSeen();
    navigation.replace('Auth');
  };

  const isLast = currentIndex === SLIDES.length - 1;

  const renderItem = ({ item }: { item: SlideData }) => (
    <View style={styles.slide}>
      <View style={styles.imageContainer}>
        <Image source={item.imageSource} style={styles.slideImage} resizeMode="cover" />
      </View>
      <View style={styles.textSection}>
        <Text style={styles.slideTitle}>{item.title}</Text>
        <Text style={styles.slideSubtitle}>{item.subtitle}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.skipWrap}>
        {!isLast && (
          <TouchableOpacity onPress={handleSkip} style={styles.skipBtn} activeOpacity={0.7}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        )}
      </SafeAreaView>

      <FlatList
        ref={flatListRef}
        data={SLIDES}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        bounces={false}
      />

      <View style={styles.bottomSection}>
        <View style={styles.dotsRow}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === currentIndex ? styles.dotActive : styles.dotInactive]}
            />
          ))}
        </View>
        <TouchableOpacity style={styles.actionButton} onPress={handleNext} activeOpacity={0.85}>
          <Text style={styles.actionButtonText}>{isLast ? 'Commencer' : 'Suivant'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  skipWrap: { position: 'absolute', top: 0, right: 0, zIndex: 10 },
  skipBtn: { paddingHorizontal: 24, paddingVertical: 8 },
  skipText: { fontSize: 16, fontWeight: '600', color: PRIMARY },
  slide: { width, flex: 1 },
  imageContainer: {
    width,
    height: IMAGE_HEIGHT,
    overflow: 'hidden',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  slideImage: { width: '100%', height: '100%' },
  textSection: { flex: 1, paddingHorizontal: 32, paddingTop: 28, alignItems: 'center' },
  slideTitle: { fontSize: 24, fontWeight: '800', color: '#111827', textAlign: 'center', lineHeight: 32, marginBottom: 14 },
  slideSubtitle: { fontSize: 14, color: '#6B7280', textAlign: 'center', lineHeight: 21, paddingHorizontal: 8 },
  bottomSection: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: 48, paddingHorizontal: 32, alignItems: 'center' },
  dotsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 24 },
  dot: { borderRadius: 9999 },
  dotActive: { width: 24, height: 8, borderRadius: 4, backgroundColor: PRIMARY },
  dotInactive: { width: 8, height: 8, backgroundColor: '#D1D5DB' },
  actionButton: { width: '100%', height: 54, borderRadius: 16, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center' },
  actionButtonText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
});
