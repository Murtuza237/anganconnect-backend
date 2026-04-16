import { Model } from '@nozbe/watermelondb';
import { field, relation, date, readonly } from '@nozbe/watermelondb/decorators';

export default class HealthRecord extends Model {
  static table = 'health_records';
  static associations = {
    beneficiaries: { type: 'belongs_to', key: 'beneficiary_id' },
  };

  @field('server_id') serverId;
  @field('beneficiary_id') beneficiaryId;
  @field('weight') weight;
  @field('height') height;
  @field('muac') muac;
  @field('systolic') systolic;
  @field('diastolic') diastolic;
  @field('hemoglobin') hemoglobin;
  @field('fundal_height') fundalHeight;
  @field('nutrition_status') nutritionStatus;
  @field('z_score') zScore;
  @field('record_date') recordDate;
  @field('month') month;
  @field('year') year;
  @field('recorded_by') recordedBy;
  @field('notes') notes;
  @field('is_synced') isSynced;
  @field('is_deleted') isDeleted;
  @readonly @date('created_at') createdAt;
  @readonly @date('updated_at') updatedAt;

  @relation('beneficiaries', 'beneficiary_id') beneficiary;

  get nutritionStatusColor() {
    switch (this.nutritionStatus?.toLowerCase()) {
      case 'normal': return '#27AE60';
      case 'mam': return '#F39C12';
      case 'sam': return '#E74C3C';
      default: return '#95A5A6';
    }
  }
}
