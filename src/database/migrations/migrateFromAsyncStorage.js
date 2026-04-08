import AsyncStorage from '@react-native-async-storage/async-storage';
import { database } from '../index';

export const migrateFromAsyncStorage = async () => {
  try {
    const isDone = await AsyncStorage.getItem('@migration_v1_done');
    if (isDone === 'true') return;

    const storedData = await AsyncStorage.getItem('@communities_data');
    if (!storedData) {
      await AsyncStorage.setItem('@migration_v1_done', 'true');
      return;
    }

    const data = JSON.parse(storedData);

    await database.write(async () => {
      const familyCollection = database.get('families');
      const beneficiaryCollection = database.get('beneficiaries');
      const documentCollection = database.get('documents');

      // Setup lookup maps for village and tehsil names
      const tehsilMap = {};
      (data.tehsils || []).forEach(t => tehsilMap[t.id] = t.name);

      const villageMap = {};
      const villageToTehsil = {};
      (data.villages || []).forEach(v => {
        villageMap[v.id] = v.name;
        villageToTehsil[v.id] = tehsilMap[v.tehsilId];
      });

      for (const f of (data.families || [])) {
        const newFamily = await familyCollection.create(family => {
          family.serverId = f.id;
          family.headName = f.headName || '';
          family.mobile = f.mobile || null;
          family.address = f.address || null;
          family.village = villageMap[f.villageId] || '';
          family.tehsil = villageToTehsil[f.villageId] || '';
          family.awcCode = 'TEST001';
          family.memberCount = f.memberCount || 0;
          family.isSynced = false;
          family.isDeleted = false;
        });

        const members = data.familyMembers?.[f.id] || [];
        for (const m of members) {
          await beneficiaryCollection.create(beneficiary => {
            beneficiary.serverId = m.id;
            beneficiary.family.set(newFamily);
            beneficiary.name = m.name || '';
            beneficiary.category = m.category || 'adult';
            beneficiary.gender = m.gender || null;
            beneficiary.isAadhaarVerified = false;
            beneficiary.isEkycDone = false;
            beneficiary.isFirstPregnancy = false;
            beneficiary.awcCode = 'TEST001';
            beneficiary.isSynced = false;
            beneficiary.isDeleted = false;
            if (m.lmp) beneficiary.lmp = m.lmp;
            if (m.edd) beneficiary.edd = m.edd;
          });
        }

        const docs = data.familyDocuments?.[f.id] || [];
        for (const d of docs) {
          await documentCollection.create(doc => {
            doc.serverId = d.id;
            doc.family.set(newFamily);
            doc.docType = d.type || 'missing';
            doc.isUploaded = d.status === 'uploaded';
            doc.isSynced = false;
            doc.uploadedBy = 'worker_test';
          });
        }
      }
    });

    await AsyncStorage.setItem('@migration_v1_done', 'true');
    await AsyncStorage.removeItem('@communities_data');
  } catch (err) {
    console.error('Migration failed:', err);
  }
};
