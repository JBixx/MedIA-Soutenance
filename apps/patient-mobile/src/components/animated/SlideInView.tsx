import React, { useEffect, useRef } from 'react';
import { Animated, ViewStyle } from 'react-native';

interface SlideInViewProps {
  children: React.ReactNode;
  direction?: 'left' | 'right' | 'up' | 'down';
  delay?: number;
  distance?: number;
  style?: ViewStyle;
}

export default function SlideInView({
  children,
  direction = 'right',
  delay = 0,
  distance = 50,
  style,
}: SlideInViewProps) {
  const initialX = direction === 'left' ? -distance : direction === 'right' ? distance : 0;
  const initialY = direction === 'up' ? distance : direction === 'down' ? -distance : 0;

  const translateX = useRef(new Animated.Value(initialX)).current;
  const translateY = useRef(new Animated.Value(initialY)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spring = (value: Animated.Value) =>
      Animated.spring(value, {
        toValue: 0,
        damping: 18,
        stiffness: 120,
        mass: 1,
        delay,
        useNativeDriver: true,
      });

    Animated.parallel([
      spring(translateX),
      spring(translateY),
      Animated.spring(opacity, {
        toValue: 1,
        damping: 18,
        stiffness: 120,
        mass: 1,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[{ opacity, transform: [{ translateX }, { translateY }] }, style]}
    >
      {children}
    </Animated.View>
  );
}
