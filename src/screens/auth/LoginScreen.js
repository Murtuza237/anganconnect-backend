import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  StatusBar,
  Animated,
  Switch,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useAuthStore from '../../store/authStore';
import SessionManager from '../../services/SessionManager';
import { colors, spacing, borderRadius, shadows } from '../../theme/theme';
import LanguageToggle from '../../components/LanguageToggle';

export default function LoginScreen({ route, navigation }) {
  const { userType, userTypeLabel, apiRole } = route.params;
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const login = useAuthStore((state) => state.login);

  // ─── State ──────────────────────────────────────────────
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [mobileError, setMobileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // ─── Refs ───────────────────────────────────────────────
  const passwordRef = useRef(null);
  const errorDismissTimer = useRef(null);
  const errorAnim = useRef(new Animated.Value(0)).current;

  // ─── Load saved mobile on mount ─────────────────────────
  useEffect(() => {
    const loadSavedMobile = async () => {
      const savedMobile = await SessionManager.getSavedMobile();
      if (savedMobile) {
        setMobile(savedMobile);
        setRememberMe(true);
      }
    };
    loadSavedMobile();
  }, []);

  // ─── Error banner animation ─────────────────────────────
  useEffect(() => {
    if (errorMessage) {
      Animated.timing(errorAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();

      // Auto-dismiss after 4 seconds
      errorDismissTimer.current = setTimeout(() => {
        dismissError();
      }, 4000);
    }

    return () => {
      if (errorDismissTimer.current) {
        clearTimeout(errorDismissTimer.current);
      }
    };
  }, [errorMessage]);

  const dismissError = () => {
    Animated.timing(errorAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setErrorMessage('');
    });
  };

  // ─── Validation ─────────────────────────────────────────
  const validateMobile = (val) => {
    if (val.length > 0 && val.length < 10) {
      setMobileError(t('auth.validMobile'));
      return false;
    }
    setMobileError('');
    return val.length === 10;
  };

  const validatePassword = (val) => {
    if (val.length > 0 && val.length < 4) {
      setPasswordError(t('auth.passwordShort'));
      return false;
    }
    setPasswordError('');
    return val.length >= 4;
  };

  // ─── Handle Login ───────────────────────────────────────
  const handleLogin = async () => {
    // Clear previous errors
    setErrorMessage('');
    const mobileValid = validateMobile(mobile);
    const passwordValid = validatePassword(password);

    if (!mobileValid || !passwordValid) {
      if (!mobileValid) setMobileError(t('auth.validMobile'));
      if (!passwordValid) setPasswordError(t('auth.passwordShort'));
      return;
    }

    setIsLoading(true);

    try {
      await login(mobile, password, apiRole);

      // Handle Remember Me
      if (rememberMe) {
        await SessionManager.saveMobile(mobile);
      } else {
        await SessionManager.removeSavedMobile();
      }

      // Save user type
      await SessionManager.saveUserType(userType);

      // Navigation to MainStack is handled automatically by RootNavigator
      // (isAuthenticated becomes true → RootNavigator renders MainStack)
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        t('auth.loginFailed');
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Role badge label ──────────────────────────────────
  const roleBadgeText =
    userType === 'worker'
      ? t('auth.worker')
      : userType === 'supervisor'
      ? t('auth.supervisor')
      : t('auth.beneficiary');

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.accent.header} />

      {/* ─── Header ─── */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('auth.signIn')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <LanguageToggle />
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{roleBadgeText}</Text>
          </View>
        </View>
      </View>

      {/* ─── Body Card ─── */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            {/* Error Banner */}
            {errorMessage ? (
              <Animated.View
                style={[
                  styles.errorBanner,
                  {
                    opacity: errorAnim,
                    transform: [
                      {
                        translateY: errorAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-10, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.errorStrip} />
                <MaterialCommunityIcons name="alert-circle" size={20} color="#E53935" />
                <Text style={styles.errorText}>{errorMessage}</Text>
                <TouchableOpacity onPress={dismissError}>
                  <MaterialCommunityIcons name="close" size={18} color="#E53935" />
                </TouchableOpacity>
              </Animated.View>
            ) : null}

            {/* Welcome Text */}
            <Text style={styles.welcomeTitle}>{t('auth.welcomeBack')}</Text>
            <Text style={styles.welcomeSubtitle}>
              {t('auth.welcomeSubtitle')}
            </Text>

            {/* Mobile Number Field */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>{t('auth.mobileNumber')}</Text>
              <View
                style={[
                  styles.inputContainer,
                  mobileError ? styles.inputError : null,
                  mobile.length === 10 ? styles.inputSuccess : null,
                ]}
              >
                <MaterialCommunityIcons
                  name="phone"
                  size={20}
                  color={mobileError ? '#E53935' : colors.primary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder={t('auth.mobilePlaceholder')}
                  placeholderTextColor="#BDBDBD"
                  value={mobile}
                  onChangeText={(val) => {
                    const cleaned = val.replace(/[^0-9]/g, '').slice(0, 10);
                    setMobile(cleaned);
                    if (mobileError) validateMobile(cleaned);
                  }}
                  keyboardType="numeric"
                  maxLength={10}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
                {mobile.length === 10 && (
                  <MaterialCommunityIcons
                    name="check-circle"
                    size={20}
                    color={colors.primary}
                  />
                )}
              </View>
              {mobileError ? (
                <Text style={styles.fieldError}>{mobileError}</Text>
              ) : null}
            </View>

            {/* Password Field */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>{t('auth.passwordMPIN')}</Text>
              <View
                style={[
                  styles.inputContainer,
                  passwordError ? styles.inputError : null,
                ]}
              >
                <MaterialCommunityIcons
                  name="lock"
                  size={20}
                  color={passwordError ? '#E53935' : colors.primary}
                  style={styles.inputIcon}
                />
                <TextInput
                  ref={passwordRef}
                  style={styles.input}
                  placeholder={t('auth.passwordPlaceholder')}
                  placeholderTextColor="#BDBDBD"
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
                    if (passwordError) validatePassword(val);
                  }}
                  secureTextEntry={!showPassword}
                  returnKeyType="go"
                  onSubmitEditing={handleLogin}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={20}
                    color="#9E9E9E"
                  />
                </TouchableOpacity>
              </View>
              {passwordError ? (
                <Text style={styles.fieldError}>{passwordError}</Text>
              ) : null}
            </View>

            {/* Remember Me */}
            <View style={styles.rememberRow}>
              <Text style={styles.rememberText}>{t('auth.rememberMe')}</Text>
              <Switch
                value={rememberMe}
                onValueChange={setRememberMe}
                trackColor={{ false: '#E0E0E0', true: '#A5D6A7' }}
                thumbColor={rememberMe ? colors.primary : '#FAFAFA'}
              />
            </View>

            {/* Sign In Button */}
            <TouchableOpacity
              style={[
                styles.signInButton,
                isLoading && styles.signInButtonLoading,
              ]}
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.signInButtonText}>{t('auth.signIn').toUpperCase()}</Text>
              )}
            </TouchableOpacity>

            {/* Forgot Password */}
            <TouchableOpacity
              style={styles.forgotButton}
              onPress={() => {
                setErrorMessage(
                  t('auth.resetContact')
                );
              }}
            >
              <Text style={styles.forgotButtonText}>{t('auth.forgotPassword')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  roleBadge: {
    backgroundColor: '#1B5E20',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // ── Body ──
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 40,
    marginTop: 8,
  },

  // ── Error Banner ──
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    overflow: 'hidden',
    gap: 8,
  },
  errorStrip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: '#E53935',
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#C62828',
    fontWeight: '500',
    marginLeft: 4,
  },

  // ── Welcome ──
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 4,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 32,
  },

  // ── Fields ──
  fieldBlock: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    color: '#757575',
    marginBottom: 6,
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    paddingHorizontal: 16,
    backgroundColor: '#FAFAFA',
  },
  inputError: {
    borderColor: '#E53935',
    backgroundColor: '#FFF8F8',
  },
  inputSuccess: {
    borderColor: '#4CAF50',
    backgroundColor: '#F9FFF9',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#212121',
  },
  fieldError: {
    fontSize: 12,
    color: '#E53935',
    marginTop: 4,
    marginLeft: 4,
  },

  // ── Remember Me ──
  rememberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 4,
  },
  rememberText: {
    fontSize: 14,
    color: '#757575',
  },

  // ── Sign In Button ──
  signInButton: {
    width: '100%',
    height: 54,
    borderRadius: 14,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.md,
  },
  signInButtonLoading: {
    backgroundColor: '#66BB6A',
  },
  signInButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },

  // ── Forgot Password ──
  forgotButton: {
    alignSelf: 'center',
    marginTop: 20,
    paddingVertical: 4,
  },
  forgotButtonText: {
    fontSize: 14,
    color: colors.primary,
    textDecorationLine: 'underline',
    fontWeight: '500',
  },
});
