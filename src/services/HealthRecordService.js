import { database } from '../database';
import { Q } from '@nozbe/watermelondb';
import useAuthStore from '../store/authStore';

// Simplified WHO Growth Standards (Boys & Girls 0-60 months)
// This is a minimal approximation map. In production, a full JSON of WHO standards is required.
// We map ageInMonths to an approximate median weight(M) and variance(S)
const SIMPLE_WHO_WEIGHT_TABLE = {
  boys: {
    0: { L: 1, M: 3.3, S: 0.15 },
    6: { L: 1, M: 7.9, S: 0.11 },
    12: { L: 1, M: 9.6, S: 0.10 },
    24: { L: 1, M: 12.2, S: 0.10 },
    36: { L: 1, M: 14.3, S: 0.09 },
    48: { L: 1, M: 16.3, S: 0.09 },
    60: { L: 1, M: 18.3, S: 0.09 },
  },
  girls: {
    0: { L: 1, M: 3.2, S: 0.14 },
    6: { L: 1, M: 7.3, S: 0.11 },
    12: { L: 1, M: 8.9, S: 0.10 },
    24: { L: 1, M: 11.5, S: 0.10 },
    36: { L: 1, M: 13.9, S: 0.09 },
    48: { L: 1, M: 16.1, S: 0.09 },
    60: { L: 1, M: 18.2, S: 0.09 },
  }
};

class HealthRecordService {
  /**
   * Calculate a rough Z-score for Weight-for-Age
   */
  calculateWeightZScore(weight, ageInMonths, gender) {
    if (!weight || ageInMonths === null || ageInMonths === undefined || !gender) return null;
    
    const key = gender.toLowerCase() === 'f' || gender.toLowerCase() === 'female' ? 'girls' : 'boys';
    const table = SIMPLE_WHO_WEIGHT_TABLE[key];
    
    // Find closest reference month
    const months = Object.keys(table).map(Number).sort((a,b) => a-b);
    let closestMonth = months[0];
    for (let m of months) {
      if (ageInMonths >= m) closestMonth = m;
      else break;
    }
    
    const { L, M, S } = table[closestMonth];
    
    // Z = (((X/M)^L) - 1) / (L*S)
    let zScore;
    if (L === 0) {
      zScore = Math.log(weight / M) / S;
    } else {
      zScore = (Math.pow(weight / M, L) - 1) / (L * S);
    }
    
    return Number(zScore.toFixed(2));
  }

  /**
   * Auto-classify based on Z-score
   */
  classifyNutritionStatus(zScore) {
    if (zScore === null) return 'Unknown';
    if (zScore < -3) return 'SAM'; // Severe Acute Malnutrition
    if (zScore >= -3 && zScore < -2) return 'MAM'; // Moderate Acute Malnutrition
    return 'Normal';
  }

  /**
   * Save a new health measurement, automatically classifying its status
   */
  async saveMeasurement({ beneficiaryId, familyId, weight, height, muac, ageInMonths, gender, notes }) {
    const user = useAuthStore.getState().user;
    
    let zScore = null;
    let nutritionStatus = 'Unknown';
    
    if (weight && ageInMonths !== null && gender) {
      zScore = this.calculateWeightZScore(parseFloat(weight), ageInMonths, gender);
      nutritionStatus = this.classifyNutritionStatus(zScore);
    }

    const now = new Date();
    
    let newRecordId;

    await database.write(async () => {
      const newRecord = await database.get('health_records').create(hr => {
        hr.beneficiaryId = beneficiaryId;
        // hr.familyId = familyId; // Wait, health_records doesn't have family_id, only beneficiary_id!
        hr.weight = weight ? parseFloat(weight) : null;
        hr.height = height ? parseFloat(height) : null;
        hr.muac = muac ? parseFloat(muac) : null;
        hr.zScore = zScore;
        hr.nutritionStatus = nutritionStatus;
        hr.recordDate = now.toISOString();
        hr.month = now.getMonth() + 1;
        hr.year = now.getFullYear();
        hr.recordedBy = user?.id || 'worker_1';
        hr.notes = notes || null;
        hr.isSynced = false;
        hr.isDeleted = false;
      });
      
      newRecordId = newRecord.id;

      // Add to Sync Queue
      await database.get('sync_queue').create(sq => {
        sq.tableName = 'health_records';
        sq.recordId = newRecord.id;
        sq.operation = 'CREATE';
        sq.payload = JSON.stringify({
          ...newRecord._raw,
          action: 'CREATE'
        });
        sq.retryCount = 0;
      });
    });

    return { success: true, id: newRecordId, zScore, nutritionStatus };
  }

  /**
   * Fetch paginated history of health records for a beneficiary
   */
  observeMeasurements(beneficiaryId) {
    return database.get('health_records').query(
      Q.where('beneficiary_id', beneficiaryId),
      Q.where('is_deleted', false),
      Q.sortBy('created_at', Q.desc)
    ).observe();
  }
}

export default new HealthRecordService();
