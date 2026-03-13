import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { getInitials } from '../../utils/formatters';

interface AvatarProps {
  source?: string;
  name?: string;
  size?: number;
  borderColor?: string;
  borderWidth?: number;
}

export default function Avatar({
  source,
  name,
  size = 48,
  borderColor,
  borderWidth = 0,
}: AvatarProps) {
  const containerStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth,
    borderColor: borderColor || colors.primary.DEFAULT,
  };

  if (source) {
    return (
      <Image
        source={{ uri: source }}
        style={[styles.image, containerStyle]}
        defaultSource={undefined}
      />
    );
  }

  return (
    <View style={[styles.fallback, containerStyle]}>
      <Text style={[styles.initials, { fontSize: size * 0.36 }]}>
        {name ? getInitials(name) : '?'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: '#E5E7EB',
  },
  fallback: {
    backgroundColor: colors.primary.DEFAULT + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.primary.DEFAULT,
    fontWeight: '700',
  },
});
