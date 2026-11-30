import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, typography, shadows } from '../theme/theme';

export default React.memo(function FamilyCard({ family, onPress }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const maskMobile = (mobile) => {
    if (!mobile) return '';
    return mobile.substring(0, 3) + '****' + mobile.substring(7);
  };

  const alertColor = family.malnutritionType === 'SAM'
    ? colors.danger
    : family.malnutritionType === 'MAM'
    ? colors.warning
    : null;

  const alertBg = family.malnutritionType === 'SAM'
    ? colors.dangerLight
    : family.malnutritionType === 'MAM'
    ? colors.warningLight
    : null;

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {/* Avatar */}
      <View style={[
        styles.avatar,
        family.hasMalnutrition && { borderColor: alertColor, borderWidth: 2 }
      ]}>
        <Text style={styles.initials}>{getInitials(family.headName)}</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>{family.headName}</Text>
          {family.hasMalnutrition && (
            <View style={[styles.alertBadge, { backgroundColor: alertBg }]}>
              <MaterialCommunityIcons
                name="alert"
                size={12}
                color={alertColor}
              />
              <Text style={[styles.alertText, { color: alertColor }]}>
                {family.malnutritionType}
              </Text>
            </View>
          )}
        </View>

        <Text style={styles.address} numberOfLines={1}>{family.address}</Text>

        <View style={styles.chipRow}>
          {family.childrenCount > 0 && (
            <View style={styles.chip}>
              <Text style={styles.chipEmoji}>👶</Text>
              <Text style={styles.chipText}>{family.childrenCount}</Text>
            </View>
          )}
          {family.pregnantCount > 0 && (
            <View style={[styles.chip, { backgroundColor: '#FCE4EC' }]}>
              <Text style={styles.chipEmoji}>🤰</Text>
              <Text style={styles.chipText}>{family.pregnantCount}</Text>
            </View>
          )}
          {family.lactatingCount > 0 && (
            <View style={[styles.chip, { backgroundColor: '#E3F2FD' }]}>
              <Text style={styles.chipEmoji}>🤱</Text>
              <Text style={styles.chipText}>{family.lactatingCount}</Text>
            </View>
          )}
          <View style={styles.memberChip}>
            <MaterialCommunityIcons name="account-group" size={12} color={colors.textSecondary} />
            <Text style={styles.memberText}>{family.memberCount}</Text>
          </View>
        </View>

        <Text style={styles.mobile}>
          <MaterialCommunityIcons name="phone" size={12} color={colors.textSecondary} />
          {' '}{maskMobile(family.mobile)}
        </Text>
      </View>

      <MaterialCommunityIcons
        name="chevron-right"
        size={20}
        color={colors.disabled}
        style={styles.chevron}
      />
    </TouchableOpacity>
  );
}, (prevProps, nextProps) => {
  // Custom comparator — only re-render when meaningful data changes
  return (
    prevProps.family.id === nextProps.family.id &&
    prevProps.family.headName === nextProps.family.headName &&
    prevProps.family.hasMalnutrition === nextProps.family.hasMalnutrition &&
    prevProps.family.memberCount === nextProps.family.memberCount &&
    prevProps.family.malnutritionType === nextProps.family.malnutritionType
  );
});

// Pure utility: extract initials from name (moved outside component for memoization)
function getInitials(name) {
  if (!name) return '?';
  const parts = name.split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.substring(0, 2).toUpperCase();
}

const getStyles = (colors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
    minHeight: 90,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  initials: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  name: {
    ...typography.h3,
    color: colors.text.primary,
    fontSize: 15,
    flex: 1,
  },
  alertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    gap: 2,
    marginLeft: spacing.sm,
  },
  alertText: {
    fontSize: 10,
    fontWeight: '700',
  },
  address: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: 4,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent.header,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    gap: 2,
  },
  chipEmoji: {
    fontSize: 11,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.primary,
  },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  memberText: {
    ...typography.caption,
    fontSize: 11,
  },
  mobile: {
    ...typography.caption,
    fontSize: 11,
  },
  chevron: {
    marginLeft: spacing.sm,
  },
});
