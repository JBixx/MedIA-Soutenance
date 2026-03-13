import React, { useState } from 'react';
import { View, TextInput, Text, TouchableOpacity, StyleSheet, TextInputProps } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: keyof typeof Feather.glyphMap;
  rightIcon?: keyof typeof Feather.glyphMap;
  onRightIconPress?: () => void;
  containerStyle?: object;
}

export default function Input({
  label,
  error,
  leftIcon,
  rightIcon,
  onRightIconPress,
  containerStyle,
  secureTextEntry,
  ...props
}: InputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isSecure, setIsSecure] = useState(secureTextEntry);

  const handleToggleSecure = () => {
    if (secureTextEntry) {
      setIsSecure(!isSecure);
    } else {
      onRightIconPress?.();
    }
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.inputContainer,
          isFocused && styles.inputFocused,
          error && styles.inputError,
        ]}
      >
        {leftIcon && (
          <Feather
            name={leftIcon}
            size={20}
            color={isFocused ? colors.primary.DEFAULT : colors.text.light}
            style={styles.leftIcon}
          />
        )}
        <TextInput
          style={[styles.input, leftIcon && styles.inputWithLeftIcon]}
          placeholderTextColor={colors.text.light}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          secureTextEntry={isSecure}
          {...props}
        />
        {(secureTextEntry || rightIcon) && (
          <TouchableOpacity onPress={handleToggleSecure} style={styles.rightIcon}>
            <Feather
              name={secureTextEntry ? (isSecure ? 'eye-off' : 'eye') : rightIcon!}
              size={20}
              color={colors.text.light}
            />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 16 },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.neutral.border,
    paddingHorizontal: 16,
    height: 56,
  },
  inputFocused: {
    borderColor: colors.primary.DEFAULT,
    backgroundColor: colors.primary.DEFAULT + '05',
  },
  inputError: {
    borderColor: colors.semantic.danger,
  },
  leftIcon: { marginRight: 12 },
  rightIcon: { padding: 4 },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.text.primary,
  },
  inputWithLeftIcon: { marginLeft: 0 },
  errorText: {
    fontSize: 12,
    color: colors.semantic.danger,
    marginTop: 4,
    marginLeft: 4,
  },
});
