import React from 'react';
import { View, ScrollView, StyleSheet, StatusBar, TouchableOpacity, Alert } from 'react-native';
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

        {/* Summary Tiles */}
        <View style={styles.tilesContainer}>
          <View style={styles.tilesRow}>
            <StatTile
              icon="account-group"
              iconColor={colors.primary}
              value={totalBeneficiariesCount}
              label={t('home.totalBeneficiaries')}
            />
            <StatTile
              icon="clock-alert-outline"
              iconColor={colors.warning}
              value={pendingSyncCount}
              label={t('home.pendingUpdates')}
            />
          </View>
          <View style={styles.tilesRow}>
            <StatTile
              icon="alert-circle"
              iconColor={colors.danger}
              value={malnutritionCount}
              label={t('home.malnutritionAlerts')}
            />
            <StatTile
              icon="calendar-check"
              iconColor={colors.info}
              value={upcomingVisits}
              label={t('home.upcomingVisits')}
            />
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
            <TouchableOpacity 
              key={index} 
              style={styles.actionButton}
              onPress={action.action}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: action.color + '15' }]}>
                <MaterialCommunityIcons name={action.icon} size={26} color={action.color} />
              </View>
              <Text style={styles.actionLabel}>{action.label.replace(' ', '\n')}</Text>
            </TouchableOpacity>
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
  },
  centerName: {
    ...typography.bodySmall,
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
