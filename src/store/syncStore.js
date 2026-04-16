import { create } from 'zustand';
import SyncService from '../services/SyncService';
import CommunitiesDataManager from '../services/CommunitiesDataManager';
import syncEmitter from './syncEmitter';

const useSyncStore = create((set, get) => ({
  isSyncing: false,
  lastSyncAt: null,
  pendingCount: 0,
  lastSyncError: null,

  startSync: async () => {
    if (get().isSyncing) return;

    set({ isSyncing: true, lastSyncError: null });
    syncEmitter.emit('syncStart');

    const result = await SyncService.sync();

    if (result.success) {
      set({ 
        isSyncing: false, 
        lastSyncAt: new Date().toISOString(),
        lastSyncError: null 
      });
      // Refresh counts immediately after sync completes
      await get().refreshPendingCount();
      // Notify all subscribers that sync is done — prevents stale counts
      syncEmitter.emit('syncComplete', { timestamp: Date.now() });
    } else {
      set({ 
        isSyncing: false, 
        lastSyncError: result.reason 
      });
      syncEmitter.emit('syncError', { reason: result.reason });
    }
  },

  refreshPendingCount: async () => {
    const count = await CommunitiesDataManager.getUnsyncedCount();
    set({ pendingCount: count });
  },

  init: async () => {
    const lastSync = await SyncService.getLastSyncTime();
    set({ lastSyncAt: lastSync?.toISOString() || null });
    get().refreshPendingCount();
  }
}));

export default useSyncStore;
