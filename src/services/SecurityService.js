import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

const PIN_KEY = 'ANGANCONNECT_APP_PIN';
const BIO_KEY = 'ANGANCONNECT_APP_BIO_ENABLED';

class SecurityService {
  /**
   * Set a new PIN (store in secure enclave)
   */
  async setAppPin(pin) {
    if (!pin || pin.length !== 4) throw new Error('PIN must be 4 digits');
    await SecureStore.setItemAsync(PIN_KEY, pin);
  }

  /**
   * Check if the inserted PIN matches the stored PIN
   */
  async validateAppPin(inputPin) {
    const storedPin = await SecureStore.getItemAsync(PIN_KEY);
    return storedPin === inputPin;
  }

  /**
   * Check if a PIN exists at all
   */
  async hasAppPin() {
    const storedPin = await SecureStore.getItemAsync(PIN_KEY);
    return !!storedPin;
  }

  /**
   * Delete the PIN
   */
  async deleteAppPin() {
    await SecureStore.deleteItemAsync(PIN_KEY);
    await AsyncStorage.removeItem(BIO_KEY); // Also explicitly disable biometrics if PIN dies
  }

  /**
   * Check if Biometrics is enabled by User
   */
  async isBiometricsEnabled() {
    const enabled = await AsyncStorage.getItem(BIO_KEY);
    return enabled === 'true';
  }

  /**
   * Toggle Biometrics (Checks hardware capability first)
   */
  async setBiometricsEnabled(enabled) {
    if (enabled) {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) {
        throw new Error('Biometrics not available or not enrolled on this device.');
      }
    }
    await AsyncStorage.setItem(BIO_KEY, enabled.toString());
  }

  /**
   * Attempt Biometric Authentication wrapper
   */
  async authenticateBiometric() {
    const isEnabled = await this.isBiometricsEnabled();
    if (!isEnabled) return false;

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock AnganConnect',
      fallbackLabel: 'Use PIN',
      cancelLabel: 'Cancel',
      disableDeviceFallback: true,
    });
    
    return result.success;
  }
}

export default new SecurityService();
