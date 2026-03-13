import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Image,
  ImageSourcePropType,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export type FeatherIconName = keyof typeof Feather.glyphMap;

interface OnboardingSlideProps {
  title: string;
  subtitle: string;
  icon: FeatherIconName;
  gradientColors: readonly string[];
  imageSource: ImageSourcePropType;
  isLast: boolean;
  onNext: () => void;
  onSkip: () => void;
}

export default function OnboardingSlide({
  title,
  subtitle,
  icon,
  gradientColors,
  imageSource,
  isLast,
  onNext,
  onSkip,
}: OnboardingSlideProps) {
  return (
    <LinearGradient
      colors={[...gradientColors]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <TouchableOpacity
        style={styles.skipButton}
        onPress={onSkip}
        activeOpacity={0.7}
      >
        <Text style={styles.skipText}>Passer</Text>
      </TouchableOpacity>

      <View style={styles.content}>
        <Image
          source={imageSource}
          style={styles.onboardingImage}
          resizeMode="cover"
        />
        <View style={styles.iconCircle}>
          <Feather name={icon} size={40} color="#FFFFFF" />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        {isLast && (
          <TouchableOpacity
            style={styles.getStartedButton}
            onPress={onNext}
            activeOpacity={0.85}
          >
            <Text style={styles.getStartedText}>Commencer →</Text>
          </TouchableOpacity>
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    width,
    height,
    flex: 1,
  },
  skipButton: {
    position: 'absolute',
    top: 60,
    right: 24,
    zIndex: 10,
  },
  skipText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  onboardingImage: {
    width: 200,
    height: 200,
    borderRadius: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  getStartedButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 20,
  },
  getStartedText: {
    color: '#6C63FF',
    fontSize: 16,
    fontWeight: '700',
  },
});
