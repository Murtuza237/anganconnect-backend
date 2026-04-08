import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Text, MaterialCommunityIcons } from '@expo/vector-icons';
import { Button } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import SecurityService from '../../services/SecurityService';
import { colors, spacing, typography, borderRadius } from '../../theme/theme';

export default function PinSetupScreen({ navigation }) {
  const { t } = useTranslation();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState(1); // 1 = Enter PIN, 2 = Confirm PIN

  const handleKeyPress = (num) => {
    if (step === 1) {
      if (pin.length < 4) {
        const newPin = pin + num;
        setPin(newPin);
        if (newPin.length === 4) {
          setTimeout(() => setStep(2), 200);
        }
      }
    } else {
      if (confirmPin.length < 4) {
        const newConfirmPin = confirmPin + num;
        setConfirmPin(newConfirmPin);
        if (newConfirmPin.length === 4) {
          if (pin === newConfirmPin) {
            savePin(newConfirmPin);
          } else {
            Alert.alert(t('common.error'), t('security.pinMismatch'));
            setPin('');
            setConfirmPin('');
            setStep(1);
          }
        }
      }
    }
  };

  const handleDelete = () => {
    if (step === 1 && pin.length > 0) {
      setPin(pin.slice(0, -1));
    } else if (step === 2 && confirmPin.length > 0) {
      setConfirmPin(confirmPin.slice(0, -1));
    } else if (step === 2 && confirmPin.length === 0) {
      setStep(1);
    }
  };

  const savePin = async (finalPin) => {
    try {
      await SecurityService.setAppPin(finalPin);
      Alert.alert(t('common.success') || 'Success', t('security.pinSuccess'), [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (e) {
      Alert.alert(t('common.error'), t('common.errorDesc') || 'Could not save PIN.');
      setPin('');
      setConfirmPin('');
      setStep(1);
    }
  };

  const removePin = async () => {
    try {
      await SecurityService.deleteAppPin();
      Alert.alert(t('common.removed') || 'Removed', t('security.pinRemoved'), [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (e) {
      Alert.alert(t('common.error'), t('common.errorDesc') || 'Could not remove PIN.');
    }
  }

  const renderDots = () => {
    const activeValue = step === 1 ? pin : confirmPin;
    return (
      <View style={styles.dotsContainer}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              styles.dot,
              activeValue.length > i && styles.dotActive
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
      ['', '0', 'del']
    ];

    return (
      <View style={styles.keypad}>
        {keys.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.keypadRow}>
            {row.map((key) => {
              if (key === '') return <View key="empty" style={styles.keypadKey} />;
              if (key === 'del') {
                return (
                  <TouchableOpacity key={key} style={styles.keypadKey} onPress={handleDelete}>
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
        <MaterialCommunityIcons 
          name={step === 1 ? 'lock-outline' : 'lock-check-outline'} 
          size={64} 
          color={colors.primary} 
          style={styles.headerIcon} 
        />
        <Text style={styles.title}>
          {step === 1 ? t('security.setPinTitle') : t('security.confirmPinTitle')}
        </Text>
        <Text style={styles.subtitle}>
          {step === 1 
            ? t('security.setPinSubtitle') 
            : t('security.confirmPinSubtitle')}
        </Text>
      </View>

      {renderDots()}
      
      {renderKeypad()}

      <Button mode="text" textColor={colors.danger} onPress={removePin} style={{ marginTop: spacing.xl }}>
        {t('security.removePin')} || 'Remove App PIN'
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  headerIcon: {
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: parseInt(spacing.sm, 10),
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 60,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.divider,
    backgroundColor: 'transparent',
  },
  dotActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  keypad: {
    width: 280,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  keypadKey: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  keypadText: {
    fontSize: 28,
    fontWeight: '500',
    color: colors.textPrimary,
  },
});
