import React, { useRef, useEffect } from 'react';
import { View, ScrollView, StyleSheet, StatusBar, TouchableOpacity, Alert, Animated } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { database } from '../database';
import StatTile from '../components/StatTile';
import SyncStatusBar from '../components/SyncStatusBar';
import useAuthStore from '../store/authStore';
import useWorkerType from '../hooks/useWorkerType';
import { spacing, borderRadius, shadows, typography } from '../theme/theme';
import { useTheme } from '../theme/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import SyncService from '../services/SyncService';
import { isReduceMotionEnabled, SPRING_CONFIG } from '../utils/animationConfig';

const HomeScreenInner = ({ totalBeneficiariesCount, malnutritionCount, pendingSyncCount, lastSyncTime }) => {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const styles = getStyles(colors);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);
  const { labels } = useWorkerType();
  const { t } = useTranslation();

  // Auth guard safety net
  React.useEffect(() => {
    if (!isAuthenticated) {
      logout();
    }
  }, [isAuthenticated]);

  const upcomingVisits = 0; // Will wire up in Daily Tracking phase

  // ─── Stats card staggered entrance animation ────────────────
  const CARD_COUNT = 4;
  const cardOpacities = useRef(
    Array.from({ length: CARD_COUNT }, () => new Animated.Value(0))
  ).current;
  const cardTranslates = useRef(
    Array.from({ length: CARD_COUNT }, () => new Animated.Value(20))
  ).current;

  useEffect(() => {
    if (isReduceMotionEnabled()) {
      cardOpacities.forEach(v => v.setValue(1));
      cardTranslates.forEach(v => v.setValue(0));
      return;
    }
    const anims = cardOpacities.map((opacity, i) =>
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 400,
          delay: i * 80,
          useNativeDriver: true,
        }),
        Animated.timing(cardTranslates[i], {
          toValue: 0,
          duration: 400,
          delay: i * 80,
          useNativeDriver: true,
        }),
      ])
    );
    Animated.parallel(anims).start();
  }, []);

  // ─── Quick action scale press animation ─────────────────────
  const actionScales = useRef(
    Array.from({ length: 3 }, () => new Animated.Value(1))
  ).current;

  const handleActionPressIn = (index) => {
    if (isReduceMotionEnabled()) return;
    Animated.spring(actionScales[index], {
      toValue: 0.96,
      ...SPRING_CONFIG,
    }).start();
  };
  const handleActionPressOut = (index) => {
    if (isReduceMotionEnabled()) return;
    Animated.spring(actionScales[index], {
      toValue: 1,
      ...SPRING_CONFIG,
    }).start();
  };

  const displayName = user?.name || 'User';
  const displayCenter = user?.centerName || user?.awcName || 'Anganwadi Kendra';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.accent.header} />

      <SyncStatusBar
        lastSync={lastSyncTime}
        pendingCount={pendingSyncCount}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Greeting Card */}
        <View style={styles.greetingCard}>
          <View style={styles.greetingRow}>
            <View style={styles.greetingAvatar}>
              <MaterialCommunityIcons name="account-circle" size={44} color={colors.primary} />
            </View>
            <View style={styles.greetingContent}>
              <Text style={styles.namaste}>🙏 {t(labels.workerTypeTranslationKey)}</Text>
              <Text style={styles.workerName}>{displayName}</Text>
              <Text style={styles.centerName}>
                {displayCenter} · {labels.location}
              </Text>
            </View>
          </View>
        </View>

        {/* Summary Tiles — staggered entrance animation */}
        <View style={styles.tilesContainer}>
          <View style={styles.tilesRow}>
            <Animated.View style={{ flex: 1, opacity: cardOpacities[0], transform: [{ translateY: cardTranslates[0] }] }}>
              <StatTile
                icon="account-group"
                iconColor={colors.primary}
                value={totalBeneficiariesCount}
                label={t('home.totalBeneficiaries')}
              />
            </Animated.View>
            <Animated.View style={{ flex: 1, opacity: cardOpacities[1], transform: [{ translateY: cardTranslates[1] }] }}>
              <StatTile
                icon="clock-alert-outline"
                iconColor={colors.warning}
                value={pendingSyncCount}
                label={t('home.pendingUpdates')}
              />
            </Animated.View>
          </View>
          <View style={styles.tilesRow}>
            <Animated.View style={{ flex: 1, opacity: cardOpacities[2], transform: [{ translateY: cardTranslates[2] }] }}>
              <StatTile
                icon="alert-circle"
                iconColor={colors.danger}
                value={malnutritionCount}
                label={t('home.malnutritionAlerts')}
              />
            </Animated.View>
            <Animated.View style={{ flex: 1, opacity: cardOpacities[3], transform: [{ translateY: cardTranslates[3] }] }}>
              <StatTile
                icon="calendar-check"
                iconColor={colors.info}
                value={upcomingVisits}
                label={t('home.upcomingVisits')}
              />
            </Animated.View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('home.quickActions')}</Text>
        </View>
        <View style={styles.actionsRow}>
          {[
            { icon: 'account-plus', label: t('home.addBeneficiary'), color: colors.primary, action: () => navigation.navigate('AddBeneficiary') },
            { icon: 'clipboard-pulse', label: t('home.recordHealthData'), color: colors.secondary, action: () => navigation.navigate('RecordHealthData') },
            { icon: 'cloud-sync', label: t('home.syncData'), color: colors.info, action: async () => {
              const res = await SyncService.sync();
              if (res.success) {
                Alert.alert(t('common.success') || 'Success', t('home.syncComplete') || 'Sync Complete');
              } else {
                Alert.alert(t('common.error') || 'Error', res.reason === 'offline' ? (t('common.offline') || 'Offline') : (t('home.syncFailed') || 'Sync Failed'));
              }
            }},
          ].map((action, index) => (
            <Animated.View
              key={index}
              style={{ flex: 1, transform: [{ scale: actionScales[index] }] }}
            >
              <TouchableOpacity
                style={styles.actionButton}
                onPress={action.action}
                onPressIn={() => handleActionPressIn(index)}
                onPressOut={() => handleActionPressOut(index)}
                activeOpacity={1}
              >
                <View style={[styles.actionIcon, { backgroundColor: action.color + '15' }]}>
                  <MaterialCommunityIcons name={action.icon} size={26} color={action.color} />
                </View>
                <Text style={styles.actionLabel}>{action.label.replace(' ', '\n')}</Text>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>

        {/* Notification Banner */}
        <View style={styles.notificationBanner}>
          <MaterialCommunityIcons name="bell-ring" size={20} color={colors.secondary} />
          <Text style={styles.notificationText}>
            3 {t('home.tasksForToday')}
          </Text>
          <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textSecondary} />
        </View>
      </ScrollView>
    </View>
  );
};

const EnhancedHomeScreen = withObservables(['awcCode'], ({ awcCode }) => ({
  totalBeneficiariesCount: database.get('beneficiaries').query(
    Q.where('awc_code', awcCode), 
    Q.where('is_deleted', false)
  ).observeCount(),
  malnutritionCount: database.get('health_records').query(
    Q.on('beneficiaries', Q.where('awc_code', awcCode)),
    Q.or(
      Q.where('nutrition_status', 'SAM'),
      Q.where('nutrition_status', 'MAM')
    ),
    Q.where('is_deleted', false)
  ).observeCount(),
  pendingSyncCount: database.get('sync_queue').query().observeCount()
}))(HomeScreenInner);

export default function HomeScreen() {
  const user = useAuthStore((state) => state.user);
  const lastSyncTime = useAuthStore((state) => state.lastSyncTime);
  return <EnhancedHomeScreen awcCode={user?.awcCode || 'AWC-001'} lastSyncTime={lastSyncTime || new Date().toISOString()} />;
}

const getStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
  greetingCard: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  greetingAvatar: {
    marginRight: spacing.md,
  },
  greetingContent: {
    flex: 1,
  },
  namaste: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  workerName: {
    ...typography.h2,
    marginBottom: 2,
    // BUG FIX: typography.h2 uses static darkTokens.text.primary (#F0F4F8)
    // which is invisible on light-mode white card. Override with dynamic color.
    color: colors.textPrimary,
  },
  centerName: {
    ...typography.bodySmall,
    // Same fix: ensure dynamic color for light/dark compat
    color: colors.textSecondary,
  },
  tilesContainer: {
    paddingHorizontal: spacing.md,
  },
  tilesRow: {
    flexDirection: 'row',
  },
  sectionHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.label,
  },
  actionsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  actionButton: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.xl,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 15,
  },
  notificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: colors.secondary,
  },
  notificationText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: '#795548',
  },
});
