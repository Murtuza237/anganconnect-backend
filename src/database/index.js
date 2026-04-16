import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import { Alert } from 'react-native';

import { schema } from './schema';
import migrations from './migrations';
import Family from './models/Family';
import Beneficiary from './models/Beneficiary';
import HealthRecord from './models/HealthRecord';
import Document from './models/Document';
import SyncQueue from './models/SyncQueue';
import DailyTracking from './models/DailyTracking';
import MalnutritionAlert from './models/MalnutritionAlert';

const adapter = new SQLiteAdapter({
  schema,
  migrations,
  // (You might want to comment out `jsi: true` here during initial Dev Build troubleshooting)
  jsi: true, /* Android performance */
  onSetUpError: error => {
    console.error('WatermelonDB initialization failed:', error);
    Alert.alert(
      'Database Error',
      'Database failed to initialize. Please restart the app.'
    );
  }
});

export const database = new Database({
  adapter,
  modelClasses: [
    Family,
    Beneficiary,
    HealthRecord,
    Document,
    SyncQueue,
    DailyTracking,
    MalnutritionAlert,
  ],
});

export const resetDatabase = async () => {
  await database.write(async () => {
    await database.unsafeResetDatabase();
  });
};
