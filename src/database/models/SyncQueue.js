import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class SyncQueue extends Model {
  static table = 'sync_queue';

  @field('table_name') tableName;
  @field('record_id') recordId;
  @field('server_id') serverId;
  @field('operation') operation;
  @field('payload') payload;
  @field('retry_count') retryCount;
  @field('last_error') lastError;
  @readonly @date('created_at') createdAt;
}
