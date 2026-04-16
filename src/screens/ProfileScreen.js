import React from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, List, Switch, Button, Portal, Modal } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import useAuthStore from '../store/authStore';
import useWorkerType from '../hooks/useWorkerType';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, shadows, typography } from '../theme/theme';

export default function ProfileScreen({ navigation }) {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);
  const { labels } = useWorkerType();
  const { t, i18n } = useTranslation();

  const { colors, preference, setTheme } = useTheme();
  const styles = getStyles(colors);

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

        {/* Theme Settings */}
        <View style={[styles.settingsSection, { marginTop: spacing.lg }]}>
          <Text style={[styles.sectionTitle, { color: colors.text.secondary }]}>APPEARANCE</Text>
          <View style={[styles.settingsCard, { backgroundColor: colors.surface }]}>
            <View style={[styles.listItem, { padding: spacing.lg }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}>
                <MaterialCommunityIcons name="theme-light-dark" size={20} color={colors.accent.primary} />
                <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text.primary }}>Theme</Text>
              </View>
              <View style={styles.themeToggleRow}>
                {[
                  { key: 'dark',   icon: 'weather-night',   label: 'Dark' },
                  { key: 'light',  icon: 'white-balance-sunny', label: 'Light' },
                  { key: 'system', icon: 'cellphone',       label: 'System' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.themeOption,
                      { backgroundColor: colors.bg.elevated, borderColor: colors.border.default },
                      preference === opt.key && { backgroundColor: colors.accent.muted, borderColor: colors.accent.primary },
                    ]}
                    onPress={() => setTheme(opt.key)}
                  >
                    <MaterialCommunityIcons
                      name={opt.icon}
                      size={18}
                      color={preference === opt.key ? colors.accent.primary : colors.text.secondary}
                    />
                    <Text style={[
                      styles.themeOptionText,
                      { color: colors.text.secondary },
                      preference === opt.key && { color: colors.accent.primary, fontWeight: '700' },
                    ]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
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

const getStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.screen,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
  profileCard: {
    backgroundColor: colors.bg.card,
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
    color: colors.text.primary,
    marginBottom: 2,
  },
  role: {
    ...typography.bodySmall,
    color: colors.accent.primary,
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
    color: colors.text.secondary,
  },
  settingsSection: {
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  settingsCard: {
    backgroundColor: colors.bg.card,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
    overflow: 'hidden',
  },
  listItem: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border.default,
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
    color: colors.text.disabled,
  },
  langActive: {
    color: colors.accent.primary,
    fontWeight: '700',
  },
  langDivider: {
    color: colors.text.disabled,
  },
  logoutButton: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    borderColor: colors.status.sam.fg,
    borderRadius: borderRadius.md,
  },
  version: {
    ...typography.caption,
    color: colors.text.disabled,
    textAlign: 'center',
    marginTop: spacing.lg,
  },

  // ── Logout Sheet ──
  logoutSheet: {
    backgroundColor: colors.bg.card,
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
    backgroundColor: colors.border.default,
    marginBottom: 20,
  },
  sheetIcon: {
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 6,
  },
  sheetSubtitle: {
    fontSize: 14,
    color: colors.text.secondary,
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
    borderColor: colors.border.default,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  logoutBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.status.sam.fg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.inverse,
  },

  // Theme toggle
  themeToggleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  themeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
  },
  themeOptionText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
