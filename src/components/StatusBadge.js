import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Text } from 'react-native-paper';
import { useTheme } from '../theme/ThemeContext';
import { isReduceMotionEnabled } from '../utils/animationConfig';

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

  // Shimmer animation for SAM/MAM badges to draw attention
  const shimmerAnim = useRef(new Animated.Value(1)).current;
  const isAlertStatus = statusKey === 'sam' || statusKey === 'mam';

  useEffect(() => {
    if (!isAlertStatus || isReduceMotionEnabled()) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isAlertStatus]);

  const PillWrapper = isAlertStatus ? Animated.View : View;
  const pillAnimStyle = isAlertStatus ? { opacity: shimmerAnim } : {};

  return (
    <PillWrapper style={[styles.pill, { backgroundColor: c.bg }, pillAnimStyle]}>
      <View style={[styles.dot, { backgroundColor: c.fg }]} />
      <Text style={[styles.label, { color: c.fg }]}>
        {label || c.text}
      </Text>
    </PillWrapper>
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
