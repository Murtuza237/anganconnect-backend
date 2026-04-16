import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, typography } from '../theme/theme';

export default function EmptyState({ 
  icon = 'database-alert-outline', 
  title, 
  message, 
  actionLabel, 
  onAction,
  secondaryActionLabel,
  onSecondaryAction
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <MaterialCommunityIcons name={icon} size={48} color={colors.text.disabled} />
      </View>
      
      {title && <Text style={styles.title}>{title}</Text>}
      {message && <Text style={styles.message}>{message}</Text>}
      
      {actionLabel && onAction && (
        <View style={styles.actionsBox}>
          <Button 
            mode="contained" 
            onPress={onAction}
            style={styles.button}
            buttonColor={colors.accent.primary}
            textColor={colors.text.inverse}
          >
            {actionLabel}
          </Button>
          
          {secondaryActionLabel && onSecondaryAction && (
             <Button 
                mode="outlined" 
                onPress={onSecondaryAction}
                style={[styles.button, { marginTop: spacing.sm }]}
                textColor={colors.text.secondary}
             >
               {secondaryActionLabel}
             </Button>
          )}
        </View>
      )}
    </View>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: { padding: spacing.xl, alignItems: 'center', justifyContent: 'center' },
  iconContainer: { marginBottom: spacing.md },
  title: { ...typography.h3, marginBottom: spacing.xs, textAlign: 'center', color: colors.text.primary },
  message: { ...typography.body, color: colors.text.secondary, textAlign: 'center', marginBottom: spacing.lg },
  actionsBox: { width: '100%', alignItems: 'center' },
  button: { width: '80%', paddingVertical: spacing.xs, borderRadius: borderRadius.md },
});
