import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography } from '../theme/theme';

export default function SyncStatusBar({ lastSync, pendingCount, isOnline = true }) {
  const formatSyncTime = (dateStr) => {
    if (!dateStr) return 'Never synced';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMins = Math.floor((now - date) / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  const hasUnsynced = pendingCount > 0;

  return (
    <View style={[
      styles.container,
      hasUnsynced ? styles.containerWarning : styles.containerSuccess,
    ]}>
      <View style={styles.leftSection}>
        <MaterialCommunityIcons
          name={isOnline ? (hasUnsynced ? 'cloud-sync' : 'cloud-check') : 'cloud-off-outline'}
          size={16}
          color={hasUnsynced ? colors.warning : colors.primary}
        />
        <Text style={[
          styles.text,
          { color: hasUnsynced ? '#795548' : colors.primaryDark },
        ]}>
          {isOnline ? `Synced ${formatSyncTime(lastSync)}` : 'Offline mode'}
        </Text>
      </View>

      {hasUnsynced && (
        <View style={styles.unsyncedBadge}>
          <Text style={styles.unsyncedText}>{pendingCount} unsynced</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
  },
  containerSuccess: {
    backgroundColor: colors.successLight,
  },
  containerWarning: {
    backgroundColor: colors.warningLight,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  text: {
    fontSize: 12,
    fontWeight: '500',
  },
  unsyncedBadge: {
    backgroundColor: colors.warning,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  unsyncedText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
