import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, shadows, typography } from '../theme/theme';

export default function DocumentThumbnail({ document, onPress }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const isUploaded = document.status === 'uploaded';

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[
        styles.card,
        !isUploaded && styles.cardMissing,
      ]}>
        {/* Status indicator */}
        <View style={[
          styles.statusBadge,
          { backgroundColor: isUploaded ? colors.successLight : colors.warningLight },
        ]}>
          <MaterialCommunityIcons
            name={isUploaded ? 'check-circle' : 'alert-circle-outline'}
            size={14}
            color={isUploaded ? colors.success : colors.warning}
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
          {document.type}
        </Text>

        {/* Upload info */}
        {isUploaded ? (
          <Text style={styles.dateText}>
            {formatDate(document.uploadedAt)}
          </Text>
        ) : (
          <View style={styles.uploadPrompt}>
            <MaterialCommunityIcons name="cloud-upload-outline" size={12} color={colors.secondary} />
            <Text style={styles.uploadText}>Upload</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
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
  cardMissing: {
    borderWidth: 1.5,
    borderColor: colors.status.mam.fg,
    backgroundColor: colors.bg.elevated,
  },
  statusBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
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
