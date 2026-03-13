import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';

interface ShimmerEffectProps {
  width: number;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export default function ShimmerEffect({
  width,
  height,
  borderRadius = 12,
  style,
}: ShimmerEffectProps) {
  const translateX = useRef(new Animated.Value(-width)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(translateX, {
        toValue: width * 2,
        duration: 1500,
        useNativeDriver: true,
      })
    ).start();
  }, [width]);

  return (
    <View
      style={[
        styles.container,
        { width, height, borderRadius },
        style,
      ]}
    >
      <Animated.View
        style={[
          styles.shimmer,
          { width: width * 0.6, transform: [{ translateX }] },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  shimmer: {
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
});
