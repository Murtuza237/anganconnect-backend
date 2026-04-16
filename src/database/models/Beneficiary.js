import { Model } from '@nozbe/watermelondb';
import { field, relation, date, readonly } from '@nozbe/watermelondb/decorators';

export default class Beneficiary extends Model {
  static table = 'beneficiaries';
  static associations = {
    families: { type: 'belongs_to', key: 'family_id' },
    health_records: { type: 'has_many', foreignKey: 'beneficiary_id' },
    documents: { type: 'has_many', foreignKey: 'beneficiary_id' },
  };

  @field('server_id') serverId;
  @field('family_id') familyId;
  @field('name') name;
  @field('category') category;
  @field('dob') dob;
  @field('gender') gender;
  @field('aadhaar_masked') aadhaarMasked;
  @field('samagra_id') samagraId;
  @field('is_aadhaar_verified') isAadhaarVerified;
  @field('is_ekyc_done') isEkycDone;
  @field('lmp') lmp;
  @field('edd') edd;
  @field('pregnancy_month') pregnancyMonth;
  @field('husband_name') husbandName;
  @field('is_first_pregnancy') isFirstPregnancy;
  @field('awc_code') awcCode;
  @field('home_visit_completed') homeVisitCompleted;
  @field('counselling_done') counsellingDone;
  @field('next_visit_date') nextVisitDate;
  @field('is_synced') isSynced;
  @field('is_deleted') isDeleted;
  @readonly @date('created_at') createdAt;
  @readonly @date('updated_at') updatedAt;

  @relation('families', 'family_id') family;

  get displayCategory() {
    switch (this.category) {
      case 'pregnant': return 'Pregnant Women (गर्भवती महिला)';
      case 'lactating': return 'Lactating Mothers (धात्री माता)';
      case 'child_0_6m': return 'Children 0-6 Months (0-6 माह के बच्चे)';
      case 'child_6m_3y': return 'Children 6m-3y (6 माह - 3 वर्ष)';
      case 'child_3_6y': return 'Children 3-6y (3-6 वर्ष)';
      default: return this.category;
    }
  }

  get ageInMonths() {
    if (!this.dob) return null;
    const birthDate = new Date(this.dob);
    const today = new Date();
    const months = (today.getFullYear() - birthDate.getFullYear()) * 12 + today.getMonth() - birthDate.getMonth();
    return Math.max(0, months);
  }
}
