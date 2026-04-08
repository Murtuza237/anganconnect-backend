import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography } from '../theme/theme';

const getCategoryLabel = (category) => {
  switch (category) {
    case 'child_0_5': return 'Child (0-5)';
    case 'pregnant': return 'Pregnant';
    case 'lactating': return 'Lactating';
    case 'adult': return 'Adult';
    default: return category;
  }
};

const getCategoryIcon = (category) => {
  switch (category) {
    case 'child_0_5': return 'baby-face-outline';
    case 'pregnant': return 'human-pregnant';
    case 'lactating': return 'mother-nurse';
    case 'adult': return 'account';
    default: return 'account';
  }
};

const getCategoryColor = (category) => {
  switch (category) {
    case 'child_0_5': return '#7C4DFF';
    case 'pregnant': return '#EC407A';
    case 'lactating': return '#42A5F5';
    default: return colors.textSecondary;
  }
};

const getNutritionBadgeStyle = (status) => {
  switch (status) {
    case 'SAM': return { bg: colors.dangerLight, color: colors.danger, label: 'SAM' };
    case 'MAM': return { bg: colors.warningLight, color: colors.warning, label: 'MAM' };
    case 'Normal': return { bg: colors.successLight, color: colors.success, label: 'Normal' };
    default: return null;
  }
};

export default function MemberListItem({ member, onPress, expanded }) {
  const nutritionBadge = getNutritionBadgeStyle(member.nutritionStatus);
  const catColor = getCategoryColor(member.category);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.mainRow}>
        {/* Category icon */}
        <View style={[styles.iconCircle, { backgroundColor: catColor + '15' }]}>
          <MaterialCommunityIcons
            name={getCategoryIcon(member.category)}
            size={20}
            color={catColor}
          />
        </View>

        {/* Info */}
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{member.name}</Text>
            {nutritionBadge && (
              <View style={[styles.nutritionBadge, { backgroundColor: nutritionBadge.bg }]}>
                <View style={[styles.nutritionDot, { backgroundColor: nutritionBadge.color }]} />
                <Text style={[styles.nutritionText, { color: nutritionBadge.color }]}>
                  {nutritionBadge.label}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.meta}>
            {member.age < 1 ? `${Math.round(member.age * 12)} months` : `${member.age} yrs`} · {member.gender === 'M' ? 'Male' : 'Female'} · {member.relation}
          </Text>
          <View style={[styles.categoryTag, { backgroundColor: catColor + '12' }]}>
            <Text style={[styles.categoryText, { color: catColor }]}>
              {getCategoryLabel(member.category)}
            </Text>
          </View>
        </View>

        <MaterialCommunityIcons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={colors.disabled}
        />
      </View>

      {/* Expanded health details */}
      {expanded && member.category === 'child_0_5' && (
        <View style={styles.expandedContainer}>
          <View style={styles.healthGrid}>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="scale-bathroom" size={16} color={colors.primary} />
              <Text style={styles.healthValue}>{member.weight} kg</Text>
              <Text style={styles.healthLabel}>Weight</Text>
            </View>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="human-male-height" size={16} color={colors.info} />
              <Text style={styles.healthValue}>{member.height} cm</Text>
              <Text style={styles.healthLabel}>Height</Text>
            </View>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="tape-measure" size={16} color={colors.secondary} />
              <Text style={styles.healthValue}>{member.muac} mm</Text>
              <Text style={styles.healthLabel}>MUAC</Text>
            </View>
          </View>
        </View>
      )}

      {expanded && member.category === 'pregnant' && (
        <View style={styles.expandedContainer}>
          <View style={styles.healthGrid}>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="calendar-heart" size={16} color="#EC407A" />
              <Text style={styles.healthValue}>{new Date(member.lmp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
              <Text style={styles.healthLabel}>LMP</Text>
            </View>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="calendar-star" size={16} color={colors.primary} />
              <Text style={styles.healthValue}>{new Date(member.edd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
              <Text style={styles.healthLabel}>EDD</Text>
            </View>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="hospital-box" size={16} color={colors.info} />
              <Text style={styles.healthValue}>{member.ancVisits}</Text>
              <Text style={styles.healthLabel}>ANC Visits</Text>
            </View>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  info: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  name: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
  },
  nutritionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  nutritionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  nutritionText: {
    fontSize: 10,
    fontWeight: '700',
  },
  meta: {
    ...typography.caption,
    marginBottom: 3,
  },
  categoryTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: borderRadius.full,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '600',
  },
  expandedContainer: {
    marginTop: spacing.md,
    marginLeft: 52,
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  healthGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  healthItem: {
    alignItems: 'center',
    gap: 2,
  },
  healthValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  healthLabel: {
    ...typography.caption,
    fontSize: 10,
  },
});
