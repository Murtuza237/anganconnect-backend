import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import useAuthStore from '../store/authStore';
import { colors, spacing, borderRadius, typography } from '../theme/theme';

export default function DocumentsScreen() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);

  // Auth guard safety net
  React.useEffect(() => {
    if (!isAuthenticated) {
      logout();
    }
  }, [isAuthenticated]);

  return (
    <View style={styles.container}>
      <View style={styles.placeholder}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="file-document-multiple" size={48} color={colors.info} />
        </View>
        <Text style={styles.title}>Documents</Text>
        <Text style={styles.subtitle}>
          Upload, view, and manage beneficiary documents including Aadhaar, Samagra ID, and more.
        </Text>
        <Text style={styles.coming}>Coming in Phase 3</Text>
      </View>
    </View>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    alignItems: 'center',
    paddingHorizontal: spacing.xxxl,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.infoLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.h2,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  coming: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.info,
    backgroundColor: colors.infoLight,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
});
