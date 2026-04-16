import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useTheme } from '../theme/ThemeContext';

/**
 * StatusBadge — reusable pill showing nutrition / status.
 * Props:
 *   status: 'normal' | 'mam' | 'sam' | 'pending' | 'info'
 *   label: optional override text
 */
export default function StatusBadge({ status = 'normal', label }) {
  const { colors } = useTheme();

  const config = {
    normal:  { fg: colors.status.normal.fg,  bg: colors.status.normal.bg,  text: 'Normal' },
    mam:     { fg: colors.status.mam.fg,     bg: colors.status.mam.bg,     text: 'MAM' },
    sam:     { fg: colors.status.sam.fg,      bg: colors.status.sam.bg,      text: 'SAM' },
    pending: { fg: colors.status.pending.fg,  bg: colors.status.pending.bg,  text: 'Pending' },
    info:    { fg: colors.status.info.fg,     bg: colors.status.info.bg,     text: 'Info' },
  };

  const statusKey = status?.toLowerCase() || 'normal';
  const c = config[statusKey] || config.normal;

  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      <View style={[styles.dot, { backgroundColor: c.fg }]} />
      <Text style={[styles.label, { color: c.fg }]}>
        {label || c.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
