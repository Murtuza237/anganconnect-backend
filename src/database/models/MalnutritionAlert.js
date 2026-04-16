import { Model } from '@nozbe/watermelondb';
import { field, relation, date, readonly } from '@nozbe/watermelondb/decorators';

export default class MalnutritionAlert extends Model {
  static table = 'malnutrition_alerts';
  static associations = {
    beneficiaries: { type: 'belongs_to', key: 'beneficiary_id' },
  };

  @field('server_id') serverId;
  @field('beneficiary_id') beneficiaryId;
  @field('awc_code') awcCode;
  @field('status') status; // 'SAM' | 'MAM' | 'RESOLVED'
  @field('alert_date') alertDate;
  @field('is_synced') isSynced;
  @field('is_deleted') isDeleted;
  @readonly @date('created_at') createdAt;
  @readonly @date('updated_at') updatedAt;

  @relation('beneficiaries', 'beneficiary_id') beneficiary;
}
