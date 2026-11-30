import { synchronize } from '@nozbe/watermelondb/sync';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { database } from '../database';
import ApiClient from './ApiClient';
import DocumentService from './DocumentService';
import syncEmitter from '../store/syncEmitter';

class SyncService {
  async sync() {
    try {
      const state = await NetInfo.fetch();
      if (!state.isConnected) {
        return { success: false, reason: 'offline' };
      }

      await synchronize({
        database,
        sendCreatedAsUpdated: true,
        pullChanges: async ({ lastPulledAt, schemaVersion, migration }) => {
          const timestamp = lastPulledAt || 0;
          const { data } = await ApiClient.get(`/sync/pull?lastPulledAt=${timestamp}`);
          
          return {
            changes: data.changes,
            timestamp: data.timestamp,
          };
        },
        pushChanges: async ({ changes, lastPulledAt }) => {
          await ApiClient.post('/sync/push', {
            changes,
            lastPulledAt,
          });
        },
      });

      await AsyncStorage.setItem('@last_sync_at', new Date().toISOString());

      // Phase 4 preparation requirement
      const hadUploads = await DocumentService.processPendingUploads();
      if (hadUploads) {
        // Run sync again to push updated document `isUploaded` flags to server if Firebase succeeded
        // await synchronize({ database, ... });
      }

      // Notify UI
      syncEmitter.emit('syncComplete');

      return { success: true };
    } catch (error) {
      console.error('Sync failed:', error);
      return { success: false, reason: error.message };
    }
  }

  async getLastSyncTime() {
    const time = await AsyncStorage.getItem('@last_sync_at');
    return time ? new Date(time) : null;
  }
}

export default new SyncService();
