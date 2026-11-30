import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, shadows, typography } from '../theme/theme';

export default React.memo(function StatTile({ icon, iconColor, value, label, bgColor }) {
  const { colors } = useTheme();
  const themeIconColor = iconColor || colors.accent.primary;

  return (
    <View style={[
      styles.container, 
      { backgroundColor: colors.bg.card, borderColor: colors.border.default },
      bgColor && { backgroundColor: bgColor }
    ]}>
      <View style={[styles.iconCircle, { backgroundColor: themeIconColor + '18' }]}>
        <MaterialCommunityIcons
          name={icon}
          size={22}
          color={themeIconColor}
        />
      </View>
      <Text style={[styles.value, { color: colors.text.primary }]}>{value}</Text>
      <Text style={[styles.label, { color: colors.text.secondary }]} numberOfLines={2}>{label}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
    borderWidth: 1,
    flex: 1,
    minHeight: 100,
    margin: spacing.xs,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  value: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 2,
  },
  label: {
    ...typography.caption,
    fontSize: 10,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
});
