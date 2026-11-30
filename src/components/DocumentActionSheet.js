/**
 * DocumentActionSheet — Bottom action sheet for document edit/delete.
 * 
 * Uses Modal + Animated slide-up consistent with Workstream 3 animation system.
 * DigiLocker documents show all options disabled with a read-only label.
 */
import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, Animated, Dimensions } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, typography } from '../theme/theme';
import { isReduceMotionEnabled, SPRING_CONFIG } from '../utils/animationConfig';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function DocumentActionSheet({
  visible,
  onDismiss,
  document,
  onRename,
  onReplace,
  onDelete,
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  const isDigiLocker = document?.isDigiLockerVerified === true || document?.source === 'digilocker';

  useEffect(() => {
    if (visible) {
      if (isReduceMotionEnabled()) {
        slideAnim.setValue(0);
        backdropAnim.setValue(1);
        return;
      }
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          ...SPRING_CONFIG,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      if (isReduceMotionEnabled()) {
        slideAnim.setValue(SCREEN_HEIGHT);
        backdropAnim.setValue(0);
        return;
      }
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const actions = [
    {
      key: 'rename',
      label: t('documents.rename'),
      icon: 'pencil-outline',
      color: colors.accent.primary,
      disabled: isDigiLocker,
      onPress: () => { onDismiss(); onRename?.(document); },
    },
    {
      key: 'replace',
      label: t('documents.replaceFile'),
      icon: 'file-replace-outline',
      color: colors.status.info.fg,
      disabled: isDigiLocker,
      onPress: () => { onDismiss(); onReplace?.(document); },
    },
    {
      key: 'delete',
      label: t('documents.delete'),
      icon: 'delete-outline',
      color: colors.status.sam.fg,
      disabled: isDigiLocker,
      onPress: () => { onDismiss(); onDelete?.(document); },
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onDismiss}
    >
      {/* Backdrop */}
      <TouchableOpacity
        style={StyleSheet.absoluteFill}
        activeOpacity={1}
        onPress={onDismiss}
      >
        <Animated.View
          style={[
            styles.backdrop,
            { opacity: backdropAnim },
          ]}
        />
      </TouchableOpacity>

      {/* Sheet */}
      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: colors.surface,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* Handle */}
        <View style={[styles.handle, { backgroundColor: colors.border.default }]} />

        {/* Title */}
        <Text style={[styles.title, { color: colors.text.primary }]}>
          {document?.displayName || document?.fileName || document?.docType || t('documents.title')}
        </Text>

        {/* DigiLocker warning */}
        {isDigiLocker && (
          <View style={[styles.digiWarning, { backgroundColor: colors.status.pending.bg }]}>
            <MaterialCommunityIcons name="lock" size={16} color={colors.status.pending.fg} />
            <Text style={[styles.digiWarningText, { color: colors.status.pending.fg }]}>
              {t('documents.digilockerReadOnly')}
            </Text>
          </View>
        )}

        {/* Actions */}
        {actions.map((action) => (
          <TouchableOpacity
            key={action.key}
            style={[styles.actionItem, action.disabled && styles.actionDisabled]}
            onPress={action.disabled ? undefined : action.onPress}
            activeOpacity={action.disabled ? 1 : 0.7}
            disabled={action.disabled}
          >
            <View style={[styles.actionIcon, { backgroundColor: (action.disabled ? colors.text.disabled : action.color) + '15' }]}>
              <MaterialCommunityIcons
                name={action.icon}
                size={20}
                color={action.disabled ? colors.text.disabled : action.color}
              />
            </View>
            <Text style={[
              styles.actionLabel,
              { color: action.disabled ? colors.text.disabled : colors.text.primary },
              action.key === 'delete' && !action.disabled && { color: colors.status.sam.fg },
            ]}>
              {action.label}
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={18}
              color={action.disabled ? colors.text.disabled : colors.text.secondary}
            />
          </TouchableOpacity>
        ))}

        {/* Cancel */}
        <TouchableOpacity
          style={[styles.cancelButton, { borderColor: colors.border.default }]}
          onPress={onDismiss}
        >
          <Text style={[styles.cancelLabel, { color: colors.text.secondary }]}>
            {t('documents.cancel')}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
    paddingTop: spacing.md,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h3,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  digiWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  digiWarningText: {
    ...typography.bodySmall,
    fontWeight: '500',
    flex: 1,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    minHeight: 52,
  },
  actionDisabled: {
    opacity: 0.5,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  actionLabel: {
    ...typography.body,
    fontWeight: '500',
    flex: 1,
  },
  cancelButton: {
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelLabel: {
    ...typography.body,
    fontWeight: '600',
  },
});
