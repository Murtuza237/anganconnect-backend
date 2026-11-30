import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { useTheme } from '../theme/ThemeContext';

/**
 * InitialsAvatar — circular avatar showing initials from a name.
 * Props:
 *   name: full name string (extracts first letter of first + last name)
 *   size: diameter (default 40)
 *   bgColor: optional background color override (default bg.elevated)
 *   textColor: optional text color override (default accent.primary)
 */
export default React.memo(function InitialsAvatar({ 
  name = '', 
  size = 40, 
  bgColor, 
  textColor 
}) {
  const { colors } = useTheme();
  const initials = useMemo(() => getInitials(name), [name]);
  const fontSize = size * 0.4;
  const avatarBg = bgColor || colors.bg.elevated;
  const avatarText = textColor || colors.accent.primary;

  return (
    <View 
      style={[
        styles.container, 
        { 
          width: size, 
          height: size, 
          borderRadius: size / 2, 
          backgroundColor: avatarBg 
        }
      ]}
    >
      <Text style={[styles.text, { fontSize, color: avatarText }]}>
        {initials}
      </Text>
    </View>
  );
});

// Pure utility function (extracted outside component for memoization)
function getInitials(fullName) {
  if (!fullName) return '?';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontWeight: '700',
  },
});
