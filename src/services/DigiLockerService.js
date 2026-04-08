import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import useAuthStore from '../store/authStore';
import ApiClient from './ApiClient';

class DigiLockerService {
  async connectDigiLocker(beneficiaryId, docType) {
    try {
      const token = useAuthStore.getState().token;
      if (!token) throw new Error('Not authenticated');

      const response = await ApiClient.get(`/digilocker/authorize-url`, {
        params: { beneficiary_id: beneficiaryId, doc_type: docType }
      });
      
      let authUrl = response.data.url;
      
      // If we're on Android emulator, localhost inside WebBrowser points to the device itself.
      // We must replace localhost with 10.0.2.2 for the browser to reach the host dev server.
      if (Platform.OS === 'android' && authUrl.includes('localhost')) {
        authUrl = authUrl.replace('localhost', '10.0.2.2');
      }
      
      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        Linking.createURL('digilocker')
      );
      
      if (result.type === 'success' && result.url) {
        const { queryParams } = Linking.parse(result.url);
        
        if (result.url.includes('digilocker/success')) {
          return { success: true, docId: queryParams?.doc_id };
        } else {
          return { success: false, error: queryParams?.error || 'Unknown error' };
        }
      } else {
        return { success: false, error: 'User cancelled or failed' };
      }
    } catch (e) {
      console.error("DigiLocker OAuth Error:", e);
      return { success: false, error: e.message };
    }
  }
}

export default new DigiLockerService();
