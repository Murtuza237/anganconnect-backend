import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, spacing, borderRadius, typography } from '../../theme/theme';

export default function NoInternetScreen({ onRetry }) {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="wifi-off" size={64} color={colors.warning} />
        </View>
        
        <Text style={styles.title}>{t('error.noInternet')}</Text>
        <Text style={styles.subtitle}>
          {t('error.noInternetDesc')}
        </Text>

        <Button 
          mode="contained" 
          onPress={onRetry} 
          style={styles.retryBtn}
          contentStyle={styles.btnContent}
        >
          {t('common.retry')}
        </Button>
      </View>

      <View style={styles.offlineIndicator}>
        <MaterialCommunityIcons name="cloud-sync" size={16} color={colors.info} />
        <Text style={styles.offlineText}>{t('profile.offlineDesc')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  content: {
    alignItems: 'center',
    width: '100%',
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.warning + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  retryBtn: {
    width: '100%',
    height: 56,
    borderRadius: borderRadius.lg,
    justifyContent: 'center',
  },
  btnContent: {
    height: 56,
  },
  offlineIndicator: {
    position: 'absolute',
    bottom: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  offlineText: {
    ...typography.caption,
    color: colors.textSecondary,
  }
});
