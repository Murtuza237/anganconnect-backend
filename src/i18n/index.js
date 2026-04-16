import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import en from './locales/en';
import hi from './locales/hi';

const LANGUAGE_KEY = 'app_language';

const languageDetector = {
  type: 'languageDetector',
  async: true,
  detect: async (callback) => {
    try {
      // First check if user has manually saved a language preference
      const savedLanguage = await AsyncStorage.getItem(LANGUAGE_KEY);
      if (savedLanguage) {
        return callback(savedLanguage);
      }
      // Use device locale via expo-localization, fallback to Hindi
      const deviceLocale = Localization.locale?.split('-')[0] || 'hi';
      callback(deviceLocale);
    } catch (error) {
      callback('hi');
    }
  },
  init: () => {},
  cacheUserLanguage: async (lng) => {
    try {
      await AsyncStorage.setItem(LANGUAGE_KEY, lng);
    } catch (error) {}
  },
};

i18n
  .use(languageDetector)
  .use(initReactI18next)
  .init({
    compatibilityJSON: 'v3',
    resources: {
      en: { translation: en },
      hi: { translation: hi },
    },
    fallbackLng: 'hi',
    interpolation: {
      escapeValue: false,
    },
    // Dev: log missing translation keys to console without crashing
    saveMissing: __DEV__,
    missingKeyHandler: __DEV__
      ? (lngs, ns, key, fallbackValue) => {
          console.warn(`[i18n] Missing key: "${key}" for languages: [${lngs}]`);
        }
      : false,
    // Ensure react-i18next doesn't throw on missing keys
    react: {
      useSuspense: false,
    },
  });

export default i18n;
