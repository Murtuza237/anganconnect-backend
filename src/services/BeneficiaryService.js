import { database } from '../database';
import { Q } from '@nozbe/watermelondb';

class BeneficiaryService {
  async createFamily(familyData) {
    return await database.write(async () => {
      return await database.get('families').create(family => {
        family.headName = familyData.headName;
        family.mobile = familyData.mobile;
        family.address = familyData.address;
        family.village = familyData.village;
        family.tehsil = familyData.tehsil;
        family.rationCard = familyData.rationCard;
        family.awcCode = familyData.awcCode;
        family.memberCount = familyData.memberCount || 0;
        family.isSynced = false;
        family.isDeleted = false;
      });
    });
  }

  async updateFamily(familyId, updates) {
    return await database.write(async () => {
      const family = await database.get('families').find(familyId);
      return await family.update(f => {
        // Only update fields that exist in schema
        if (updates.headName) f.headName = updates.headName;
        if (updates.mobile) f.mobile = updates.mobile;
        if (updates.address) f.address = updates.address;
        f.isSynced = false;
      });
    });
  }

  async createBeneficiary(benData, familyId) {
    return await database.write(async () => {
      const family = await database.get('families').find(familyId);
      const newBen = await database.get('beneficiaries').create(ben => {
        ben.family.set(family);
        ben.name = benData.name;
        ben.category = benData.category;
        ben.gender = benData.gender || null;
        ben.dob = benData.dob || null;
        ben.awcCode = benData.awcCode;
        ben.isDeleted = false;
        ben.isSynced = false;
        ben.isAadhaarVerified = false;
        ben.isEkycDone = false;
        
        if (benData.lmp) ben.lmp = benData.lmp;
        if (benData.edd) ben.edd = benData.edd;
        if (benData.pregnancyMonth) ben.pregnancyMonth = benData.pregnancyMonth;
      });

      // Update family member count
      await family.update(f => {
        f.memberCount += 1;
        f.isSynced = false;
      });

      return newBen;
    });
  }

  async updateBeneficiary(benId, updates) {
    return await database.write(async () => {
      const ben = await database.get('beneficiaries').find(benId);
      return await ben.update(b => {
        if (updates.name) b.name = updates.name;
        if (updates.category) b.category = updates.category;
        if (updates.lmp) {
          b.lmp = updates.lmp;
          // Normally we'd recalculate pregnancy_month and EDD here
        }
        b.isSynced = false;
      });
    });
  }

  async deleteBeneficiary(benId) {
    return await database.write(async () => {
      const ben = await database.get('beneficiaries').find(benId);
      await ben.markAsDeleted();
      
      const family = await ben.family.fetch();
      if (family) {
        await family.update(f => {
          f.memberCount = Math.max(0, f.memberCount - 1);
          f.isSynced = false;
        });
      }
    });
  }

  observeBeneficiariesByCategory(category, awcCode) {
    const conditions = [
      Q.where('category', category),
      Q.where('is_deleted', false)
    ];
    if (awcCode) conditions.push(Q.where('awc_code', awcCode));

    return database.get('beneficiaries').query(...conditions).observe();
  }

  async searchBeneficiaries(query, awcCode) {
    const conditions = [
      Q.or(
        Q.where('name', Q.like(`%${query}%`)),
        Q.where('samagra_id', Q.like(`%${query}%`)),
        Q.where('aadhaar_masked', Q.like(`%${query}%`))
      ),
      Q.where('is_deleted', false)
    ];
    if (awcCode) conditions.push(Q.where('awc_code', awcCode));

    return await database.get('beneficiaries').query(...conditions).fetch();
  }
}

export default new BeneficiaryService();
