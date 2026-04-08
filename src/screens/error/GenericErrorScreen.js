import React from 'react';
import { View, StyleSheet, Image, Platform } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, spacing, borderRadius, shadows, typography } from '../../theme/theme';

export default function GenericErrorScreen({ error, resetError }) {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="alert-octagon" size={64} color={colors.danger} />
        </View>
        
        <Text style={styles.title}>{t('error.title') || 'Something Went Wrong'}</Text>
        <Text style={styles.subtitle}>
          {t('error.subtitle') || 'An unexpected error occurred. Our team has been notified.'}
        </Text>

        {error && (
          <View style={styles.errorDetails}>
            <Text style={styles.errorText} numberOfLines={3}>
              {error.toString()}
            </Text>
          </View>
        )}

        <Button 
          mode="contained" 
          onPress={resetError} 
          style={styles.retryBtn}
          contentStyle={styles.btnContent}
        >
          {t('common.retry') || 'Try Again'}
        </Button>

        <Button 
          mode="text" 
          onPress={() => { /* Potential emergency logout or contact support */ }}
          textColor={colors.textSecondary}
        >
          {t('error.contactSupport') || 'Contact Support'}
        </Button>
      </View>
      
      <Text style={styles.version}>AnganConnect v1.0.0</Text>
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
    backgroundColor: colors.danger + '10',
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
    paddingHorizontal: spacing.md,
  },
  errorDetails: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    width: '100%',
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  retryBtn: {
    width: '100%',
    height: 56,
    borderRadius: borderRadius.lg,
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  btnContent: {
    height: 56,
  },
  version: {
    position: 'absolute',
    bottom: spacing.xl,
    ...typography.caption,
    color: colors.disabled,
  }
});
