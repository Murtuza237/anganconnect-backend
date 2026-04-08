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
    }
  ],
});
