import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { borderRadius, shadows } from '../theme/theme';

/**
 * AppCard
 * variant: 'default' | 'elevated' | 'flat'
 */
const AppCard = ({ children, variant = 'default', style, ...props }) => {
  const { colors } = useTheme();

  const getVariantStyles = () => {
    switch (variant) {
      case 'elevated':
        return {
          backgroundColor: colors.bg.elevated,
        };
      case 'flat':
        return {
          backgroundColor: 'transparent',
          borderWidth: 0,
          shadowOpacity: 0,
          elevation: 0,
        };
      case 'default':
      default:
        return {
          backgroundColor: colors.bg.card,
        };
    }
  };

  return (
    <View style={[
      styles.card, 
      { borderColor: colors.border.default },
      getVariantStyles(), 
      style
    ]} {...props}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    ...shadows.md,
  },
});

export default AppCard;
