import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography } from '../theme/theme';

const getTypeColor = (type) => {
  switch (type) {
    case 'health': return colors.primary;
    case 'alert': return colors.danger;
    case 'document': return colors.info;
    case 'visit': return '#7C4DFF';
    case 'service': return colors.secondary;
    case 'system': return colors.textSecondary;
    default: return colors.textSecondary;
  }
};

const getTypeBgColor = (type) => {
  switch (type) {
    case 'health': return colors.successLight;
    case 'alert': return colors.dangerLight;
    case 'document': return colors.infoLight;
    case 'visit': return '#EDE7F6';
    case 'service': return '#FFF3E0';
    case 'system': return colors.surfaceVariant;
    default: return colors.surfaceVariant;
  }
};

const formatTimestamp = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now - date) / 86400000);

  if (diffDays === 0) {
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  }
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function ActivityFeedItem({ activity, isLast }) {
  const typeColor = getTypeColor(activity.type);
  const typeBg = getTypeBgColor(activity.type);

  return (
    <View style={[styles.container, isLast && styles.containerLast]}>
      {/* Timeline connector */}
      <View style={styles.timeline}>
        <View style={[styles.dot, { backgroundColor: typeColor }]} />
        {!isLast && <View style={styles.line} />}
      </View>

      {/* Message bubble */}
      <View style={[styles.bubble, { backgroundColor: typeBg }]}>
        <View style={styles.bubbleHeader}>
          <MaterialCommunityIcons
            name={activity.icon}
            size={16}
            color={typeColor}
          />
          <Text style={[styles.typeLabel, { color: typeColor }]}>
            {activity.type.charAt(0).toUpperCase() + activity.type.slice(1)}
          </Text>
          <Text style={styles.timestamp}>{formatTimestamp(activity.timestamp)}</Text>
        </View>
        <Text style={styles.message}>{activity.message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    minHeight: 60,
  },
  containerLast: {
    paddingBottom: spacing.lg,
  },
  timeline: {
    width: 24,
    alignItems: 'center',
    marginRight: spacing.md,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 14,
    zIndex: 1,
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: colors.divider,
    marginTop: 2,
  },
  bubble: {
    flex: 1,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  bubbleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 4,
  },
  typeLabel: {
    fontSize: 11,
    fontWeight: '700',
    flex: 1,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  timestamp: {
    ...typography.caption,
    fontSize: 10,
  },
  message: {
    ...typography.body,
    fontSize: 13,
    lineHeight: 18,
  },
});
