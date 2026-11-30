import { schemaMigrations, createTable, addColumns } from '@nozbe/watermelondb/Schema/migrations';

export default schemaMigrations({
  migrations: [
    {
      toVersion: 3,
      steps: [
        createTable({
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
          ],
        }),
        addColumns({
          table: 'documents',
          columns: [
            { name: 'source', type: 'string', isOptional: true },
            { name: 'is_digilocker_verified', type: 'boolean', isOptional: true }
          ]
        })
      ],
    },
    {
      toVersion: 4,
      steps: [
        addColumns({
          table: 'families',
          columns: [
            { name: 'ward', type: 'string', isOptional: true },
            { name: 'city', type: 'string', isOptional: true }
          ]
        })
      ]
    },
    {
      toVersion: 5,
      steps: [
        addColumns({
          table: 'families',
          columns: [
            { name: 'latitude', type: 'number', isOptional: true },
            { name: 'longitude', type: 'number', isOptional: true }
          ]
        })
      ]
    },
    {
      toVersion: 6,
      steps: [
        addColumns({
          table: 'families',
          columns: [
            { name: 'house_number', type: 'string', isOptional: true }
          ]
        }),
        addColumns({
          table: 'health_records',
          columns: [
            { name: 'systolic', type: 'number', isOptional: true },
            { name: 'diastolic', type: 'number', isOptional: true },
            { name: 'hemoglobin', type: 'number', isOptional: true },
            { name: 'fundal_height', type: 'number', isOptional: true }
          ]
        }),
        createTable({
          name: 'malnutrition_alerts',
          columns: [
            { name: 'beneficiary_id', type: 'string', isIndexed: true },
            { name: 'awc_code', type: 'string', isIndexed: true },
            { name: 'status', type: 'string' },
            { name: 'alert_date', type: 'string' },
            { name: 'is_synced', type: 'boolean' },
            { name: 'is_deleted', type: 'boolean' },
            { name: 'created_at', type: 'number' },
            { name: 'updated_at', type: 'number' },
          ],
        }),
      ],
    },
    {
      toVersion: 7,
      steps: [
        addColumns({
          table: 'malnutrition_alerts',
          columns: [
            { name: 'server_id', type: 'string', isOptional: true },
          ],
        }),
      ],
    },
    {
      toVersion: 8,
      steps: [
        addColumns({
          table: 'documents',
          columns: [
            { name: 'document_name', type: 'string', isOptional: true },
          ],
        }),
      ],
    },
  ],
});
