import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useColorScheme, Animated } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PaperProvider } from 'react-native-paper';
import {
  darkTokens,
  lightTokens,
  getPaperTheme,
  getNavigationTheme,
} from './theme';

const STORAGE_KEY = 'themePreference';

export const ThemeContext = createContext({
  colors: darkTokens,
  isDark: true,
  preference: 'dark',
  setTheme: () => {},
  navigationTheme: getNavigationTheme(darkTokens, true),
  animatedBg: null,
  activeTheme: 'dark',
});

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
  const systemScheme = useColorScheme(); // 'dark' | 'light' — updates live
  const [preference, setPreference] = useState('system'); // 'dark' | 'light' | 'system'
  const [loaded, setLoaded] = useState(false);

  // Background color animation
  const bgAnim = useRef(new Animated.Value(1)).current; // 1 = dark

  // Load saved preference on mount
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved && ['dark', 'light', 'system'].includes(saved)) {
          setPreference(saved);
        }
      } catch (err) {
        console.warn('Failed to load theme preference:', err);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // Derive active theme
  const activeTheme = preference === 'system'
    ? (systemScheme || 'dark')
    : preference;

  const isDark = activeTheme === 'dark';
  const colors = isDark ? darkTokens : lightTokens;

  // Animated transition when theme changes
  useEffect(() => {
    Animated.timing(bgAnim, {
      toValue: isDark ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isDark, bgAnim]);

  const animatedBg = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [lightTokens.bg.screen, darkTokens.bg.screen],
  });

  // Build derived themes
  const paperTheme = getPaperTheme(colors, isDark);
  const navigationTheme = getNavigationTheme(colors, isDark);

  // Theme setter — persists to AsyncStorage
  const setTheme = async (mode) => {
    setPreference(mode);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, mode);
    } catch (err) {
      console.warn('Failed to save theme preference:', err);
    }
  };

  const contextValue = {
    colors,
    isDark,
    preference,
    setTheme,
    navigationTheme,
    animatedBg,
    activeTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      <PaperProvider theme={paperTheme}>
        {children}
      </PaperProvider>
    </ThemeContext.Provider>
  );
};
