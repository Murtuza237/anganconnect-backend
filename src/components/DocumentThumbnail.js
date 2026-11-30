/**
 * DocumentThumbnail — Document card with kebab menu for edit/delete actions.
 * 
 * Features:
 * - Three-dot kebab icon (⋮) on top-right
 * - Staggered fade-in + translateX entrance animation
 * - Shows upload status, thumbnail, and document name
 */
import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Image, Animated } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, shadows, typography } from '../theme/theme';
import { isReduceMotionEnabled } from '../utils/animationConfig';

export default function DocumentThumbnail({ document, onPress, onKebabPress, index = 0, isDeleting = false }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const isUploaded = document.status === 'uploaded';
  const isEmpty = document.status === 'missing';

  // ─── Entrance animation ───────────────────────────────────
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // ─── Delete exit animation ────────────────────────────────
  const deleteSlide = useRef(new Animated.Value(0)).current;
  const deleteOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isReduceMotionEnabled()) {
      fadeAnim.setValue(1);
      slideAnim.setValue(0);
      return;
    }
    const delay = index * 60;
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Trigger exit animation when isDeleting becomes true
  useEffect(() => {
    if (isDeleting) {
      if (isReduceMotionEnabled()) {
        deleteOpacity.setValue(0);
        return;
      }
      Animated.parallel([
        Animated.timing(deleteSlide, {
          toValue: 100,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(deleteOpacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isDeleting]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: Animated.multiply(fadeAnim, deleteOpacity),
          transform: [
            { translateX: Animated.add(slideAnim, deleteSlide) },
          ],
        },
      ]}
    >
      <TouchableOpacity
        style={[
          styles.card,
          !isUploaded && !isEmpty && styles.cardPending,
          isEmpty && styles.cardMissing,
        ]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {/* Kebab menu — only for non-empty documents */}
        {!isEmpty && onKebabPress && (
          <TouchableOpacity
            style={styles.kebabButton}
            onPress={() => onKebabPress(document)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialCommunityIcons name="dots-vertical" size={18} color={colors.text.secondary} />
          </TouchableOpacity>
        )}

        {/* Status indicator */}
        <View style={[
          styles.statusBadge,
          { backgroundColor: isUploaded ? colors.successLight : isEmpty ? colors.warningLight : colors.status.pending.bg },
        ]}>
          <MaterialCommunityIcons
            name={isUploaded ? 'check-circle' : isEmpty ? 'alert-circle-outline' : 'clock-outline'}
            size={14}
            color={isUploaded ? colors.success : isEmpty ? colors.warning : colors.status.pending.fg}
          />
        </View>

        {/* Icon or Thumbnail */}
        <View style={[
          styles.iconContainer,
          { backgroundColor: isUploaded ? colors.primarySurface : colors.surfaceVariant },
        ]}>
          {isUploaded && document.localUri ? (
            <Image 
              source={{ uri: document.localUri }} 
              style={styles.thumbnailImage} 
            />
          ) : (
            <MaterialCommunityIcons
              name={document.icon || 'file-document'}
              size={28}
              color={isUploaded ? colors.primary : colors.disabled}
            />
          )}
        </View>

        {/* Label */}
        <Text style={styles.label} numberOfLines={2}>
          {document.displayName || document.type || document.docType || 'Document'}
        </Text>

        {/* Upload info */}
        {isUploaded ? (
          <Text style={styles.dateText}>
            {formatDate(document.uploadedAt || document.created_at)}
          </Text>
        ) : isEmpty ? (
          <View style={styles.uploadPrompt}>
            <MaterialCommunityIcons name="cloud-upload-outline" size={12} color={colors.secondary} />
            <Text style={styles.uploadText}>Upload</Text>
          </View>
        ) : (
          <Text style={[styles.dateText, { color: colors.status.pending.fg }]}>Pending</Text>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: {
    width: '33.33%',
    padding: spacing.sm,
  },
  card: {
    backgroundColor: colors.bg.card,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
    minHeight: 120,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  cardPending: {
    borderWidth: 1,
    borderColor: colors.status.pending.fg,
    borderStyle: 'dashed',
  },
  cardMissing: {
    borderWidth: 1.5,
    borderColor: colors.status.mam.fg,
    backgroundColor: colors.bg.elevated,
  },
  kebabButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  statusBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 2,
  },
  dateText: {
    ...typography.caption,
    color: colors.text.disabled,
    fontSize: 9,
  },
  uploadPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  uploadText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.accent.primary,
  },
});
