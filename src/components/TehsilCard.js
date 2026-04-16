import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, shadows, typography } from '../theme/theme';

const formatTimeAgo = (dateStr) => {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export default function TehsilCard({ tehsil, onPress }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.avatar, { backgroundColor: tehsil.color + '18' }]}>
        <MaterialCommunityIcons
          name={tehsil.icon || 'office-building'}
          size={26}
          color={tehsil.color}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.name}>{tehsil.name}</Text>
          <Text style={styles.timestamp}>{formatTimeAgo(tehsil.lastUpdated)}</Text>
        </View>
        <View style={styles.bottomRow}>
          <Text style={styles.subtitle}>
            <MaterialCommunityIcons name="home-group" size={13} color={colors.textSecondary} />
            {' '}{tehsil.villageCount} villages · {tehsil.totalFamilies} families
          </Text>
        </View>
        <View style={styles.statsRow}>
          <View style={[styles.badge, { backgroundColor: colors.primarySurface }]}>
            <MaterialCommunityIcons name="account-group" size={12} color={colors.primary} />
            <Text style={[styles.badgeText, { color: colors.primary }]}> {tehsil.totalBeneficiaries}</Text>
          </View>
        </View>
      </View>

      <MaterialCommunityIcons
        name="chevron-right"
        size={22}
        color={colors.disabled}
        style={styles.chevron}
      />
    </TouchableOpacity>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    minHeight: 80,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.lg,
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
    flex: 1,
  },
  timestamp: {
    ...typography.caption,
    color: colors.text.disabled,
    marginLeft: spacing.sm,
  },
  bottomRow: {
    marginBottom: 4,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.text.secondary,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  chevron: {
    marginLeft: spacing.sm,
  },
});
