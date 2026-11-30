import React, { useRef, useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, typography } from '../theme/theme';
import { isReduceMotionEnabled, TIMING_MEDIUM } from '../utils/animationConfig';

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

const getCategoryColor = (category, colors) => {
  switch (category) {
    case 'child_0_5': return colors.accent.primary;
    case 'pregnant': return colors.status.mam.fg;
    case 'lactating': return colors.status.normal.fg;
    default: return colors.text.secondary;
  }
};

const getNutritionBadgeStyle = (status, colors) => {
  switch (status) {
    case 'SAM': return { bg: colors.status.sam.bg, color: colors.status.sam.fg, label: 'SAM' };
    case 'MAM': return { bg: colors.status.mam.bg, color: colors.status.mam.fg, label: 'MAM' };
    case 'Normal': return { bg: colors.status.normal.bg, color: colors.status.normal.fg, label: 'Normal' };
    default: return null;
  }
};

export default React.memo(function MemberListItem({ member, onPress, expanded }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const nutritionBadge = getNutritionBadgeStyle(member.nutritionStatus, colors);
  const catColor = getCategoryColor(member.category, colors);

  // ─── Accordion animation ─────────────────────────────────
  const expandAnim = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const [contentHeight, setContentHeight] = useState(0);
  const chevronRotation = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  useEffect(() => {
    if (isReduceMotionEnabled()) {
      expandAnim.setValue(expanded ? 1 : 0);
      return;
    }
    Animated.timing(expandAnim, {
      toValue: expanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false, // maxHeight cannot use native driver
    }).start();
  }, [expanded]);

  const onContentLayout = useCallback((e) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && h !== contentHeight) {
      setContentHeight(h);
    }
  }, [contentHeight]);

  const animatedMaxHeight = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, contentHeight || 200],
  });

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

        <Animated.View style={{ transform: [{ rotate: chevronRotation }] }}>
          <MaterialCommunityIcons
            name="chevron-down"
            size={20}
            color={colors.text.disabled}
          />
        </Animated.View>
      </View>

      {/* Expanded health details — animated */}
      <Animated.View style={{ maxHeight: animatedMaxHeight, overflow: 'hidden' }}>
        <View onLayout={onContentLayout}>
      {member.category === 'child_0_5' && (
        <View style={styles.expandedContainer}>
          <View style={styles.healthGrid}>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="scale-bathroom" size={16} color={colors.accent.primary} />
              <Text style={styles.healthValue}>{member.weight} kg</Text>
              <Text style={styles.healthLabel}>Weight</Text>
            </View>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="human-male-height" size={16} color={colors.info || colors.accent.secondary} />
              <Text style={styles.healthValue}>{member.height} cm</Text>
              <Text style={styles.healthLabel}>Height</Text>
            </View>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="tape-measure" size={16} color={colors.accent.muted} />
              <Text style={styles.healthValue}>{member.muac} mm</Text>
              <Text style={styles.healthLabel}>MUAC</Text>
            </View>
          </View>
        </View>
      )}

      {member.category === 'pregnant' && (
        <View style={styles.expandedContainer}>
          <View style={styles.healthGrid}>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="calendar-heart" size={16} color={colors.status.mam.fg} />
              <Text style={styles.healthValue}>{new Date(member.lmp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
              <Text style={styles.healthLabel}>LMP</Text>
            </View>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="calendar-star" size={16} color={colors.status.normal.fg} />
              <Text style={styles.healthValue}>{new Date(member.edd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</Text>
              <Text style={styles.healthLabel}>EDD</Text>
            </View>
            <View style={styles.healthItem}>
              <MaterialCommunityIcons name="hospital-box" size={16} color={colors.accent.primary} />
              <Text style={styles.healthValue}>{member.ancVisits}</Text>
              <Text style={styles.healthLabel}>ANC Visits</Text>
            </View>
          </View>
        </View>
      )}
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}, (prevProps, nextProps) => {
  // Custom comparator for React.memo
  return (
    prevProps.member.id === nextProps.member.id &&
    prevProps.member.name === nextProps.member.name &&
    prevProps.member.nutritionStatus === nextProps.member.nutritionStatus &&
    prevProps.expanded === nextProps.expanded
  );
});

const getStyles = (colors) => StyleSheet.create({
  container: {
    borderBottomWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.bg.card,
    borderBottomColor: colors.border.default,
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
    color: colors.text.primary,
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
    color: colors.text.secondary,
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
    borderRadius: borderRadius.md,
    padding: spacing.md,
    backgroundColor: colors.bg.screen,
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
    color: colors.text.primary,
  },
  healthLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    fontSize: 10,
  },
});
