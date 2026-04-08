import { create } from 'zustand';
import SyncService from '../services/SyncService';
import CommunitiesDataManager from '../services/CommunitiesDataManager';

const useSyncStore = create((set, get) => ({
  isSyncing: false,
  lastSyncAt: null,
  pendingCount: 0,
  lastSyncError: null,

  startSync: async () => {
    if (get().isSyncing) return;

    set({ isSyncing: true, lastSyncError: null });

    const result = await SyncService.sync();

    if (result.success) {
      set({ 
        isSyncing: false, 
        lastSyncAt: new Date().toISOString(),
        lastSyncError: null 
      });
      get().refreshPendingCount();
    } else {
      set({ 
        isSyncing: false, 
        lastSyncError: result.reason 
      });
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
