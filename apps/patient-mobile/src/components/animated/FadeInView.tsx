import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ViewStyle } from 'react-native';

interface FadeInViewProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  translateY?: number;
  style?: ViewStyle;
}

export default function FadeInView({
  children,
  delay = 0,
  duration = 600,
  translateY: targetTranslateY = 20,
  style,
}: FadeInViewProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(targetTranslateY)).current;

  useEffect(() => {
    const config = {
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    };
    Animated.parallel([
      Animated.timing(opacity, { ...config, toValue: 1, delay }),
      Animated.timing(translateY, { ...config, toValue: 0, delay }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[{ opacity, transform: [{ translateY }] }, style]}
    >
      {children}
    </Animated.View>
  );
}
