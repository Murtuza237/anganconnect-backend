import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Text, MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import * as LocalAuthentication from 'expo-local-authentication';
import SecurityService from '../../services/SecurityService';
import useAuthStore from '../../store/authStore';
import { colors, spacing, typography, borderRadius } from '../../theme/theme';

export default function PinLockScreen({ onUnlock }) {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const user = useAuthStore(state => state.user);

  useEffect(() => {
    checkBiometrics();
  }, []);

  const checkBiometrics = async () => {
    const isEnrolled = await SecurityService.isBiometricsEnabled();
    setBiometricsAvailable(isEnrolled);
    
    // Automatically prompt if enabled
    if (isEnrolled) {
      handleBiometricAuth();
    }
  };

  const handleBiometricAuth = async () => {
    try {
      const success = await SecurityService.authenticateBiometric();
      if (success) {
        onUnlock();
      } else {
        setErrorMsg(t('security.bioFail') || 'Biometric authentication failed. Please enter PIN.');
      }
    } catch (e) {
      console.error(e);
      setErrorMsg(t('security.bioError') || 'Biometric authentication error. Please enter PIN.');
    }
  };

  const handleKeyPress = async (num) => {
    setErrorMsg('');
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      if (newPin.length === 4) {
        // Validate PIN
        const isValid = await SecurityService.validateAppPin(newPin);
        if (isValid) {
          onUnlock();
        } else {
          setErrorMsg(t('security.incorrectPin'));
          setPin('');
        }
      }
    }
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
    }
  };

  const handleLogout = () => {
    // If they forgot PIN, the only way out is to logout and kill local data
    Alert.alert(
      t('security.forgotPin'),
      t('security.forgotPinWarning'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { 
          text: t('profile.logout'), 
          style: 'destructive',
          onPress: () => {
            useAuthStore.getState().logout();
          }
        }
      ]
    );
  };

  const renderDots = () => {
    return (
      <View style={styles.dotsContainer}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              styles.dot,
              pin.length > i && styles.dotActive,
              errorMsg && styles.dotError
            ]}
          />
        ))}
      </View>
    );
  };

  const renderKeypad = () => {
    const keys = [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
      [biometricsAvailable ? 'bio' : '', '0', 'del']
    ];

    return (
      <View style={styles.keypad}>
        {keys.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.keypadRow}>
            {row.map((key) => {
              if (key === '') return <View key="empty" style={styles.keypadKeyHidden} />;
              
              if (key === 'bio') {
                return (
                  <TouchableOpacity key={key} style={styles.keypadKeyHidden} onPress={handleBiometricAuth}>
                    <MaterialCommunityIcons name="fingerprint" size={38} color={colors.primary} />
                  </TouchableOpacity>
                );
              }

              if (key === 'del') {
                return (
                  <TouchableOpacity key={key} style={styles.keypadKeyHidden} onPress={handleDelete}>
                    <MaterialCommunityIcons name="backspace-outline" size={28} color={colors.textPrimary} />
                  </TouchableOpacity>
                );
              }
              return (
                <TouchableOpacity key={key} style={styles.keypadKey} onPress={() => handleKeyPress(key)}>
                  <Text style={styles.keypadText}>{key}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatarCircle}>
          <MaterialCommunityIcons name="account-circle" size={56} color={colors.primary} />
        </View>
        <Text style={styles.title}>{t('security.unlockTitle')}</Text>
        <Text style={styles.subtitle}>{user?.name || 'User'}</Text>
        
        {errorMsg ? (
          <Text style={styles.errorText}>{errorMsg}</Text>
        ) : (
          <Text style={styles.promptText}>{t('security.unlockPrompt')}</Text>
        )}
      </View>

      {renderDots()}
      
      {renderKeypad()}

      <Button mode="text" textColor={colors.textSecondary} onPress={handleLogout} style={styles.forgotBtn}>
        {t('security.forgotPin')}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  avatarCircle: {
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.h3,
    color: colors.primary,
    marginBottom: spacing.md,
  },
  promptText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  errorText: {
    ...typography.body,
    color: colors.danger,
    fontWeight: '600',
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 50,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.divider,
  },
  dotActive: {
    backgroundColor: colors.primary,
  },
  dotError: {
    backgroundColor: colors.danger,
    animation: 'shake',
  },
  keypad: {
    width: 280,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  keypadKey: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.divider,
  },
  keypadKeyHidden: {
    width: 72,
    height: 72,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keypadText: {
    fontSize: 32,
    fontWeight: '400',
    color: colors.textPrimary,
  },
  forgotBtn: {
    marginTop: spacing.xl,
  }
});
