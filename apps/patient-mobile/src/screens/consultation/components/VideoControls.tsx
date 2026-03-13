import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../../theme/colors';

interface VideoControlsProps {
  isMuted: boolean;
  isSpeakerOn: boolean;
  isVideoOff: boolean;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onEndCall: () => void;
  onToggleVideo: () => void;
}

export default function VideoControls({
  isMuted,
  isSpeakerOn,
  isVideoOff,
  onToggleMute,
  onToggleSpeaker,
  onEndCall,
  onToggleVideo,
}: VideoControlsProps) {
  return (
    <View style={styles.row}>
      <TouchableOpacity
        style={styles.controlButton}
        onPress={onToggleMute}
        activeOpacity={0.8}
        accessibilityLabel={isMuted ? 'Activer le micro' : 'Muet'}
      >
        <Feather
          name={isMuted ? 'mic-off' : 'mic'}
          size={24}
          color={colors.text.primary}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.controlButton}
        onPress={onToggleSpeaker}
        activeOpacity={0.8}
        accessibilityLabel={isSpeakerOn ? 'Désactiver le haut-parleur' : 'Haut-parleur'}
      >
        <Feather
          name={isSpeakerOn ? 'volume-2' : 'volume-x'}
          size={24}
          color={colors.text.primary}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.controlButton, styles.endCallButton]}
        onPress={onEndCall}
        activeOpacity={0.8}
        accessibilityLabel="Raccrocher"
      >
        <Feather name="phone-off" size={28} color={colors.white} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.controlButton, styles.videoButton]}
        onPress={onToggleVideo}
        activeOpacity={0.8}
        accessibilityLabel={isVideoOff ? 'Activer la caméra' : 'Caméra'}
      >
        <Feather
          name={isVideoOff ? 'video-off' : 'video'}
          size={24}
          color={colors.white}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endCallButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.semantic.danger,
  },
  videoButton: {
    backgroundColor: colors.primary.DEFAULT,
  },
});
