import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 4,
  tables: [
    tableSchema({
      name: 'families',
      columns: [
        { name: 'server_id', type: 'string', isOptional: true },
        { name: 'head_name', type: 'string' },
        { name: 'mobile', type: 'string', isOptional: true },
        { name: 'address', type: 'string', isOptional: true },
        { name: 'village', type: 'string', isOptional: true },
        { name: 'tehsil', type: 'string', isOptional: true },
        { name: 'ward', type: 'string', isOptional: true },
        { name: 'city', type: 'string', isOptional: true },
        { name: 'ration_card', type: 'string', isOptional: true },
        { name: 'awc_code', type: 'string' },
        { name: 'member_count', type: 'number' },
        { name: 'is_synced', type: 'boolean' },
        { name: 'is_deleted', type: 'boolean' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    }),
    tableSchema({
      name: 'beneficiaries',
      columns: [
        { name: 'server_id', type: 'string', isOptional: true },
        { name: 'family_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'category', type: 'string' },
        { name: 'dob', type: 'string', isOptional: true },
        { name: 'gender', type: 'string', isOptional: true },
        { name: 'aadhaar_masked', type: 'string', isOptional: true },
        { name: 'samagra_id', type: 'string', isOptional: true },
        { name: 'is_aadhaar_verified', type: 'boolean' },
        { name: 'is_ekyc_done', type: 'boolean' },
        { name: 'lmp', type: 'string', isOptional: true },
        { name: 'edd', type: 'string', isOptional: true },
        { name: 'pregnancy_month', type: 'number', isOptional: true },
        { name: 'husband_name', type: 'string', isOptional: true },
        { name: 'is_first_pregnancy', type: 'boolean' },
        { name: 'awc_code', type: 'string' },
        { name: 'is_synced', type: 'boolean' },
        { name: 'is_deleted', type: 'boolean' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    }),
    tableSchema({
      name: 'health_records',
      columns: [
        { name: 'server_id', type: 'string', isOptional: true },
        { name: 'beneficiary_id', type: 'string', isIndexed: true },
        { name: 'weight', type: 'number', isOptional: true },
        { name: 'height', type: 'number', isOptional: true },
        { name: 'muac', type: 'number', isOptional: true },
        { name: 'nutrition_status', type: 'string', isOptional: true },
        { name: 'z_score', type: 'number', isOptional: true },
        { name: 'record_date', type: 'string' },
        { name: 'month', type: 'number' },
        { name: 'year', type: 'number' },
        { name: 'recorded_by', type: 'string' },
        { name: 'notes', type: 'string', isOptional: true },
        { name: 'is_synced', type: 'boolean' },
        { name: 'is_deleted', type: 'boolean' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    }),
    tableSchema({
      name: 'documents',
      columns: [
        { name: 'server_id', type: 'string', isOptional: true },
        { name: 'beneficiary_id', type: 'string', isIndexed: true, isOptional: true },
        { name: 'family_id', type: 'string', isIndexed: true, isOptional: true },
        { name: 'doc_type', type: 'string' },
        { name: 'local_uri', type: 'string', isOptional: true },
        { name: 'cloud_url', type: 'string', isOptional: true },
        { name: 'file_name', type: 'string', isOptional: true },
        { name: 'file_size', type: 'number', isOptional: true },
        { name: 'uploaded_by', type: 'string' },
        { name: 'source', type: 'string', isOptional: true },
        { name: 'is_digilocker_verified', type: 'boolean', isOptional: true },
        { name: 'is_uploaded', type: 'boolean' },
        { name: 'is_synced', type: 'boolean' },
        { name: 'is_deleted', type: 'boolean' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    }),
    tableSchema({
      name: 'sync_queue',
      columns: [
        { name: 'table_name', type: 'string' },
        { name: 'record_id', type: 'string' },
        { name: 'server_id', type: 'string', isOptional: true },
        { name: 'operation', type: 'string' },
        { name: 'payload', type: 'string' },
        { name: 'retry_count', type: 'number' },
        { name: 'last_error', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
      ]
    }),
    tableSchema({
      name: 'daily_tracking',
      columns: [
        { name: 'server_id', type: 'string', isOptional: true },
        { name: 'awc_code', type: 'string', isIndexed: true },
        { name: 'tracking_date', type: 'string' },
        { name: 'opened_on_time', type: 'boolean' },
        { name: 'attendance_count', type: 'number' },
        { name: 'hcm_count', type: 'number' },
        { name: 'snack_count', type: 'number' },
        { name: 'recorded_by', type: 'string' },
        { name: 'is_synced', type: 'boolean' },
        { name: 'is_deleted', type: 'boolean' },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    })
  ]
});
