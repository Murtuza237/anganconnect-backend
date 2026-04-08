import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class DailyTracking extends Model {
  static table = 'daily_tracking';

  @field('server_id') serverId;
  @field('awc_code') awcCode;
  @field('tracking_date') trackingDate;
  @field('opened_on_time') openedOnTime;
  @field('attendance_count') attendanceCount;
  @field('hcm_count') hcmCount;
  @field('snack_count') snackCount;
  @field('recorded_by') recordedBy;
  @field('is_synced') isSynced;
  @field('is_deleted') isDeleted;
  @readonly @date('created_at') createdAt;
  @readonly @date('updated_at') updatedAt;
}
