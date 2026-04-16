import { Model } from '@nozbe/watermelondb';
import { field, children, date, readonly } from '@nozbe/watermelondb/decorators';

export default class Family extends Model {
  static table = 'families';
  static associations = {
    beneficiaries: { type: 'has_many', foreignKey: 'family_id' },
  };

  @field('server_id') serverId;
  @field('head_name') headName;
  @field('mobile') mobile;
  @field('address') address;
  @field('village') village;
  @field('tehsil') tehsil;
  @field('ward') ward;
  @field('city') city;
  @field('ration_card') rationCard;
  @field('awc_code') awcCode;
  @field('house_number') houseNumber;
  @field('member_count') memberCount;
  @field('latitude') latitude;
  @field('longitude') longitude;
  @field('is_synced') isSynced;
  @field('is_deleted') isDeleted;
  @readonly @date('created_at') createdAt;
  @readonly @date('updated_at') updatedAt;

  @children('beneficiaries') beneficiaries;
}
