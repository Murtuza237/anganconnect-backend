import React from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, List, Switch, Button, Portal, Modal } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import useAuthStore from '../store/authStore';
import useWorkerType from '../hooks/useWorkerType';
import { colors, spacing, borderRadius, shadows, typography } from '../theme/theme';

export default function ProfileScreen({ navigation }) {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);
  const { labels } = useWorkerType();
  const { t, i18n } = useTranslation();

  const [offlineMode, setOfflineMode] = React.useState(true);
  const [biometricsEnabled, setBiometricsEnabled] = React.useState(false);
  const [language, setLanguage] = React.useState(i18n.language || 'en');
  const [showLogoutSheet, setShowLogoutSheet] = React.useState(false);

  const toggleLanguage = () => {
    const newLng = language === 'en' ? 'hi' : 'en';
    i18n.changeLanguage(newLng);
    setLanguage(newLng);
  };

  // Auth guard safety net
  React.useEffect(() => {
    if (!isAuthenticated) {
      logout();
    }
  }, [isAuthenticated]);

  const handleLogout = () => {
    setShowLogoutSheet(false);
    logout();
  };

  // Fallback if user is null (shouldn't happen with auth guard)
  const displayName = user?.name || 'User';
  const displayCenter = user?.centerName || user?.awcName || 'Anganwadi Kendra';

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <MaterialCommunityIcons name="account-circle" size={64} color={colors.primary} />
          </View>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.role}>
            {user?.role === 'supervisor' ? 'Supervisor' : t(labels.workerTypeTranslationKey)}
          </Text>
          <View style={styles.detailsRow}>
            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="home" size={14} color={colors.textSecondary} />
              <Text style={styles.detailText}>{displayCenter}</Text>
            </View>
            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="map-marker" size={14} color={colors.textSecondary} />
              <Text style={styles.detailText}>{labels.location}</Text>
            </View>
          </View>
        </View>

        {/* Settings */}
        <View style={styles.settingsSection}>
          <Text style={styles.sectionTitle}>{t('profile.settings')}</Text>
          <View style={styles.settingsCard}>
            <List.Item
              title={t('profile.language')}
              description={language === 'en' ? 'English' : 'हिंदी'}
              left={(props) => <List.Icon {...props} icon="translate" color={colors.primary} />}
              right={() => (
                <View style={styles.langToggle}>
                  <Text style={[styles.langOption, language === 'en' && styles.langActive]}>EN</Text>
                  <Text style={styles.langDivider}>/</Text>
                  <Text style={[styles.langOption, language === 'hi' && styles.langActive]}>हि</Text>
                </View>
              )}
              onPress={toggleLanguage}
              style={styles.listItem}
            />
            <List.Item
              title={t('profile.offlineMode')}
              description={t('profile.offlineDesc')}
              left={(props) => <List.Icon {...props} icon="wifi-off" color={colors.warning} />}
              right={() => <Switch value={offlineMode} onValueChange={setOfflineMode} color={colors.primary} />}
              style={styles.listItem}
            />
            <List.Item
              title={t('profile.syncStatus')}
              description={`0 ${t('communities.pending')}`}
              left={(props) => <List.Icon {...props} icon="cloud-sync" color={colors.info} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              style={styles.listItem}
            />
          </View>
        </View>

        {/* Security Settings */}
        <View style={[styles.settingsSection, { marginTop: spacing.lg }]}>
          <Text style={styles.sectionTitle}>{t('profile.security')}</Text>
          <View style={styles.settingsCard}>
            <List.Item
              title={t('profile.setPin')}
              description={t('profile.pinDesc')}
              left={(props) => <List.Icon {...props} icon="lock-outline" color={colors.primary} />}
              right={(props) => <List.Icon {...props} icon="chevron-right" />}
              style={styles.listItem}
              onPress={() => navigation.navigate('PinSetup')}
            />
            <List.Item
              title={t('profile.enableBio')}
              description={t('profile.bioDesc')}
              left={(props) => <List.Icon {...props} icon="fingerprint" color={colors.primary} />}
              right={() => <Switch value={biometricsEnabled} onValueChange={setBiometricsEnabled} color={colors.primary} />}
              style={styles.listItem}
            />
          </View>
        </View>

        <Button
          mode="outlined"
          icon="logout"
          style={styles.logoutButton}
          textColor={colors.danger}
          onPress={() => setShowLogoutSheet(true)}
        >
          {t('profile.logout')}
        </Button>

        <Text style={styles.version}>AnganConnect v1.0.0</Text>
      </ScrollView>

      {/* ─── Logout Confirmation Bottom Sheet ─── */}
      <Portal>
        <Modal
          visible={showLogoutSheet}
          onDismiss={() => setShowLogoutSheet(false)}
          contentContainerStyle={styles.logoutSheet}
        >
          <View style={styles.sheetHandle} />
          <MaterialCommunityIcons
            name="logout"
            size={40}
            color={colors.danger}
            style={styles.sheetIcon}
          />
          <Text style={styles.sheetTitle}>{t('profile.logoutConfirm')}</Text>
          <Text style={styles.sheetSubtitle}>
            {t('profile.unsyncedWarning')}
          </Text>

          <View style={styles.sheetButtons}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setShowLogoutSheet(false)}
            >
              <Text style={styles.cancelBtnText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
            >
              <Text style={styles.logoutBtnText}>{t('profile.logout')}</Text>
            </TouchableOpacity>
          </View>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
  profileCard: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    ...shadows.md,
  },
  avatarCircle: {
    marginBottom: spacing.sm,
  },
  name: {
    ...typography.h2,
    marginBottom: 2,
  },
  role: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  detailsRow: {
    gap: spacing.sm,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  detailText: {
    ...typography.bodySmall,
  },
  settingsSection: {
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  settingsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
    overflow: 'hidden',
  },
  listItem: {
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  langToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingRight: spacing.sm,
  },
  langOption: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.disabled,
  },
  langActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  langDivider: {
    color: colors.disabled,
  },
  logoutButton: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    borderColor: colors.danger,
    borderRadius: borderRadius.md,
  },
  version: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.lg,
  },

  // ── Logout Sheet ──
  logoutSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E0E0E0',
    marginBottom: 20,
  },
  sheetIcon: {
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#212121',
    textAlign: 'center',
    marginBottom: 6,
  },
  sheetSubtitle: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
    marginBottom: 24,
  },
  sheetButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#757575',
  },
  logoutBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
