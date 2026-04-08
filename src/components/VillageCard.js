import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, shadows, typography } from '../theme/theme';

export default function VillageCard({ village, onPress }) {
  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={[styles.iconContainer, village.isActive && styles.iconActive]}>
            <MaterialCommunityIcons
              name="home-group"
              size={24}
              color={village.isActive ? colors.primary : colors.disabled}
            />
          </View>
          {village.isActive && <View style={styles.activeDot} />}
        </View>

        <Text style={styles.name} numberOfLines={1}>{village.name}</Text>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <MaterialCommunityIcons name="account-multiple" size={14} color={colors.textSecondary} />
            <Text style={styles.statText}>{village.familyCount} families</Text>
          </View>
          <View style={styles.statItem}>
            <MaterialCommunityIcons name="heart-pulse" size={14} color={colors.primary} />
            <Text style={styles.statText}>{village.activeBeneficiaries}</Text>
          </View>
        </View>

        {village.pendingUpdates > 0 && (
          <View style={styles.pendingBadge}>
            <MaterialCommunityIcons name="clock-outline" size={12} color={colors.warning} />
            <Text style={styles.pendingText}>{village.pendingUpdates} pending</Text>
          </View>
        )}

        <Text style={styles.lastVisited}>
          Last visit: {formatDate(village.lastVisited)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    maxWidth: '50%',
    padding: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    ...shadows.md,
    alignItems: 'center',
    minHeight: 170,
  },
  header: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconActive: {
    backgroundColor: colors.primarySurface,
  },
  activeDot: {
    position: 'absolute',
    top: 0,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  name: {
    ...typography.h3,
    fontSize: 15,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statText: {
    ...typography.caption,
    fontSize: 11,
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.warningLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    marginBottom: spacing.xs,
  },
  pendingText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.warning,
  },
  lastVisited: {
    ...typography.caption,
    fontSize: 10,
    marginTop: 2,
  },
});
