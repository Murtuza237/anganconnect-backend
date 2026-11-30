/**
 * RenameDocumentModal — Inline modal for renaming a document.
 * 
 * Features:
 * - Pre-filled TextInput with current document name
 * - Live character counter (12/60)
 * - Validation: no empty, no special chars except spaces/hyphens/parens
 * - Fade-in with FADE_IN_CONFIG from animationConfig
 */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, StyleSheet, TextInput, Animated, Modal, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, typography } from '../theme/theme';
import { isReduceMotionEnabled, FADE_IN_CONFIG } from '../utils/animationConfig';

const MAX_NAME_LENGTH = 60;
const VALID_NAME_REGEX = /^[a-zA-Z0-9\u0900-\u097F\s\-()]+$/;

export default function RenameDocumentModal({ visible, onDismiss, document, onConfirm }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const currentName = document?.documentName || document?.fileName || document?.docType || '';
  const [name, setName] = useState(currentName);
  const [error, setError] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  // Reset state when modal opens
  useEffect(() => {
    if (visible) {
      setName(currentName);
      setError('');
      if (isReduceMotionEnabled()) {
        fadeAnim.setValue(1);
        scaleAnim.setValue(1);
        return;
      }
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.95);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          ...FADE_IN_CONFIG,
          toValue: 1,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          stiffness: 200,
          damping: 20,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const validate = useCallback((value) => {
    if (!value.trim()) {
      return t('documents.nameEmpty');
    }
    if (!VALID_NAME_REGEX.test(value)) {
      return t('documents.nameInvalidChars');
    }
    return '';
  }, [t]);

  const handleChange = (text) => {
    if (text.length <= MAX_NAME_LENGTH) {
      setName(text);
      // Clear error on valid input
      if (error) {
        const newError = validate(text);
        if (!newError) setError('');
      }
    }
  };

  const handleConfirm = () => {
    const validationError = validate(name);
    if (validationError) {
      setError(validationError);
      return;
    }
    onConfirm?.(name.trim());
    onDismiss();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onDismiss}
    >
      <TouchableOpacity
        style={StyleSheet.absoluteFill}
        activeOpacity={1}
        onPress={onDismiss}
      >
        <View style={styles.backdrop} />
      </TouchableOpacity>

      <KeyboardAvoidingView
        style={styles.centeredContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View
          style={[
            styles.modalContent,
            {
              backgroundColor: colors.surface,
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Title */}
          <Text style={[styles.title, { color: colors.text.primary }]}>
            {t('documents.renameTitle')}
          </Text>

          {/* Input */}
          <View style={[styles.inputContainer, { borderColor: error ? colors.status.sam.fg : colors.border.default }]}>
            <TextInput
              style={[styles.input, { color: colors.text.primary }]}
              value={name}
              onChangeText={handleChange}
              placeholder={t('documents.namePlaceholder')}
              placeholderTextColor={colors.text.disabled}
              maxLength={MAX_NAME_LENGTH}
              autoFocus
              selectTextOnFocus
            />
          </View>

          {/* Counter + Error */}
          <View style={styles.infoRow}>
            {error ? (
              <Text style={[styles.errorText, { color: colors.status.sam.fg }]}>{error}</Text>
            ) : (
              <View />
            )}
            <Text style={[styles.counter, { color: colors.text.secondary }]}>
              {name.length}/{MAX_NAME_LENGTH}
            </Text>
          </View>

          {/* Buttons */}
          <View style={styles.buttonRow}>
            <Button
              mode="outlined"
              onPress={onDismiss}
              style={[styles.button, { borderColor: colors.border.default }]}
              textColor={colors.text.secondary}
            >
              {t('common.cancel')}
            </Button>
            <Button
              mode="contained"
              onPress={handleConfirm}
              style={styles.button}
              buttonColor={colors.accent.primary}
              textColor={colors.text.inverse}
            >
              {t('common.save')}
            </Button>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  modalContent: {
    width: '100%',
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  title: {
    ...typography.h3,
    marginBottom: spacing.lg,
  },
  inputContainer: {
    borderWidth: 1.5,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? spacing.md : 0,
  },
  input: {
    ...typography.body,
    fontSize: 15,
    paddingVertical: Platform.OS === 'android' ? spacing.sm : 0,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    minHeight: 20,
  },
  errorText: {
    ...typography.caption,
    fontWeight: '500',
    flex: 1,
    marginRight: spacing.md,
  },
  counter: {
    ...typography.caption,
    fontWeight: '500',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
    borderRadius: borderRadius.md,
  },
});
