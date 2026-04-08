import { database } from '../database';
import { Q } from '@nozbe/watermelondb';
import { map } from 'rxjs/operators';

/**
 * CommunitiesDataManager — handles loading communities data
 * via WatermelonDB observables.
 */
const CommunitiesDataManager = {
  /**
   * Observe distinct tehsils computed from families
   */
  observeTehsils: (awcCode) => {
    return database.get('families').query(
      Q.where('is_deleted', false),
      Q.where('awc_code', awcCode)
    ).observe().pipe(
      map(families => {
        const tehsilMap = {};
        families.forEach(f => {
          if (!tehsilMap[f.tehsil]) {
            tehsilMap[f.tehsil] = {
              id: f.tehsil,
              name: f.tehsil,
              district: 'Ujjain',
              villages: new Set(),
              totalFamilies: 0,
              totalBeneficiaries: 0,
              icon: 'office-building',
              color: '#4CAF50',
            };
          }
          const t = tehsilMap[f.tehsil];
          t.villages.add(f.village);
          t.totalFamilies += 1;
          t.totalBeneficiaries += (f.memberCount || 0);
        });

        // Convert map to array and sort
        return Object.values(tehsilMap).map(t => ({
          ...t,
          villageCount: t.villages.size,
        })).sort((a, b) => a.name.localeCompare(b.name));
      })
    );
  },

  /**
   * Observe villages within a specific tehsil
   */
  observeVillagesByTehsil: (tehsilName, awcCode) => {
    return database.get('families').query(
      Q.where('tehsil', tehsilName),
      Q.where('awc_code', awcCode),
      Q.where('is_deleted', false)
    ).observe().pipe(
      map(families => {
        const villageMap = {};
        families.forEach(f => {
          if (!villageMap[f.village]) {
            villageMap[f.village] = {
              id: f.village,
              tehsilId: f.tehsil,
              name: f.village,
              familyCount: 0,
              activeBeneficiaries: 0,
              isActive: true,
            };
          }
          const v = villageMap[f.village];
          v.familyCount += 1;
          v.activeBeneficiaries += (f.memberCount || 0);
        });
        return Object.values(villageMap).sort((a, b) => a.name.localeCompare(b.name));
      })
    );
  },

  /**
   * Observe families within a village
   */
  observeFamiliesByVillage: (villageName, awcCode) => {
    return database.get('families').query(
      Q.where('village', villageName),
      Q.where('awc_code', awcCode),
      Q.where('is_deleted', false)
    ).observe();
  },

  /**
   * Observe families by village with search and filter
   */
  observeFamiliesWithFilters: (villageName, awcCode, searchQuery, isUrban = false) => {
    const conditions = [
      Q.where('awc_code', awcCode),
      Q.where('is_deleted', false)
    ];

    if (!isUrban && villageName) {
      conditions.push(Q.where('village', villageName));
    }

    if (searchQuery && searchQuery.trim().length > 0) {
      const qs = `%${searchQuery.trim().toLowerCase()}%`;
      // WatermelonDB Q.like requires building a compatible sql syntax or sanitized like
      // Or we can use Q.where(...) with Q.like. Note: Q.like is case-sensitive on some SQlite, but we usually sanitize in JS if needed.
      // But standard Q.like(`%${term}%`) works.
      conditions.push(
        Q.or(
          Q.where('head_name', Q.like(qs)),
          Q.where('mobile', Q.like(qs))
        )
      );
    }

    return database.get('families').query(...conditions).observe();
  },

  getFamilyById: async (familyId) => {
    try {
      return await database.get('families').find(familyId);
    } catch {
      return null;
    }
  },

  observeFamily: (familyId) => {
    return database.get('families').findAndObserve(familyId);
  },

  /**
   * Get total count of pending sync records (one-time fetch)
   */
  getUnsyncedCount: async () => {
    try {
      const count = await database.get('sync_queue').query().fetchCount();
      return count;
    } catch {
      return 0;
    }
  },

  /**
   * Observe the sync_queue for pending sync counts
   */
  observeUnsyncedCount: () => {
    return database.get('sync_queue').query().observeCount();
  }
};

export default CommunitiesDataManager;
