import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';

export default function LanguageToggle({ dark = false }) {
  const { i18n } = useTranslation();
  const { colors } = useTheme();

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'en' ? 'hi' : 'en';
    i18n.changeLanguage(nextLang);
  };

  return (
    <TouchableOpacity 
      style={[
        styles.container, 
        dark ? { backgroundColor: colors.bg.elevated, borderColor: colors.border.default } : { backgroundColor: colors.accent.muted, borderColor: colors.accent.primary }
      ]} 
      onPress={toggleLanguage}
    >
      <Text style={[
        styles.text, 
        dark ? { color: colors.accent.primary } : { color: colors.text.primary }
      ]}>
        {i18n.language === 'en' ? 'A / अ' : 'A / अ'}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    marginHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
  },
});
