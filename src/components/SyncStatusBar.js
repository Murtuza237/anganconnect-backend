import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, typography } from '../theme/theme';
import { isReduceMotionEnabled, TIMING_MEDIUM } from '../utils/animationConfig';

/**
 * Reusable Sync Status Bar.
 * Used at the top of list screens to show last sync time and pending count.
 * Now consumes theme from context for live switching.
 */
export default function SyncStatusBar({ lastSync, pendingCount, isOnline = true }) {
  const { colors, isDark } = useTheme();

  // Slide-down entrance animation
  const slideAnim = useRef(new Animated.Value(-40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isReduceMotionEnabled()) {
      slideAnim.setValue(0);
      opacityAnim.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        ...TIMING_MEDIUM,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const formatSyncTime = (dateStr) => {
    if (!dateStr) return 'Never synced';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMins = Math.floor((now - date) / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const hasUnsynced = pendingCount > 0;
  
  // Dynamic colors based on status
  const statusColors = hasUnsynced 
    ? { 
        bg: colors.status.pending.bg, 
        fg: colors.status.pending.fg, 
        icon: isOnline ? 'cloud-sync' : 'cloud-off-outline' 
      }
    : { 
        bg: colors.status.normal.bg, 
        fg: colors.status.normal.fg, 
        icon: 'cloud-check' 
      };

  return (
    <Animated.View style={[
      styles.container,
      { backgroundColor: statusColors.bg, transform: [{ translateY: slideAnim }], opacity: opacityAnim },
    ]}>
      <View style={styles.leftSection}>
        <MaterialCommunityIcons
          name={statusColors.icon}
          size={14}
          color={statusColors.fg}
        />
        <Text style={[styles.text, { color: statusColors.fg }]}>
          {isOnline ? `Synced ${formatSyncTime(lastSync)}` : 'Offline mode'}
        </Text>
      </View>

      {hasUnsynced && (
        <View style={[styles.unsyncedBadge, { backgroundColor: statusColors.fg + '20' }]}>
          <Text style={[styles.unsyncedText, { color: statusColors.fg }]}>
            {pendingCount} pending
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 5,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
  unsyncedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: borderRadius.full,
  },
  unsyncedText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
