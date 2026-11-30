const express = require('express');
const router = express.Router();
const Family = require('../models/Family');
const Beneficiary = require('../models/Beneficiary');
const HealthRecord = require('../models/HealthRecord');
const Document = require('../models/Document');
const DailyTracking = require('../models/DailyTracking');
const { authenticateToken, enforceAWCScope } = require('../middleware/auth');

const MODELS = {
  families: Family,
  beneficiaries: Beneficiary,
  health_records: HealthRecord,
  documents: Document,
  daily_tracking: DailyTracking
};

const mapToClient = (table, record) => {
  const base = {
    id: record._id,
    awc_code: record.awcCode,
    is_deleted: record.isDeleted,
    created_at: new Date(record.createdAt).getTime(),
    updated_at: new Date(record.updatedAt).getTime(),
  };

  if (table === 'families') return {
    ...base, head_name: record.headName, mobile: record.mobile, address: record.address,
    village: record.village, tehsil: record.tehsil, ward: record.ward, city: record.city,
    ration_card: record.rationCard, member_count: record.memberCount,
    latitude: record.latitude, longitude: record.longitude
  };
  
  if (table === 'beneficiaries') return {
    ...base, family_id: record.familyId, name: record.name, category: record.category,
    dob: record.dob, gender: record.gender, aadhaar_masked: record.aadhaarMasked,
    samagra_id: record.samagraId, is_aadhaar_verified: record.isAadhaarVerified,
    is_ekyc_done: record.isEkycDone, lmp: record.lmp, edd: record.edd,
    pregnancy_month: record.pregnancyMonth, husband_name: record.husbandName,
    is_first_pregnancy: record.isFirstPregnancy
  };

  if (table === 'health_records') return {
    ...base, beneficiary_id: record.beneficiaryId, weight: record.weight, height: record.height,
    muac: record.muac, nutrition_status: record.nutritionStatus, z_score: record.zScore,
    record_date: record.recordDate, month: record.month, year: record.year,
    recorded_by: record.recordedBy, notes: record.notes
  };

  if (table === 'documents') return {
    ...base, beneficiary_id: record.beneficiaryId, family_id: record.familyId,
    doc_type: record.docType, local_uri: record.localUri, cloud_url: record.cloudUrl,
    file_name: record.fileName, document_name: record.documentName,
    file_size: record.fileSize, uploaded_by: record.uploadedBy,
    source: record.source, is_digilocker_verified: record.isDigiLockerVerified,
    is_uploaded: record.isUploaded
  };

  if (table === 'daily_tracking') return {
    ...base, tracking_date: record.trackingDate, opened_on_time: record.openedOnTime,
    attendance_count: record.attendanceCount, hcm_count: record.hcmCount,
    snack_count: record.snackCount, recorded_by: record.recordedBy
  };
};

const mapToBackend = (table, record, awcCode) => {
  const base = { _id: record.id, awcCode };

  if (table === 'families') return {
    ...base, headName: record.head_name, mobile: record.mobile, address: record.address,
    village: record.village, tehsil: record.tehsil, ward: record.ward, city: record.city,
    rationCard: record.ration_card, memberCount: record.member_count,
    latitude: record.latitude, longitude: record.longitude
  };

  if (table === 'beneficiaries') return {
    ...base, familyId: record.family_id, name: record.name, category: record.category,
    dob: record.dob, gender: record.gender, aadhaarMasked: record.aadhaar_masked,
    samagraId: record.samagra_id, isAadhaarVerified: record.is_aadhaar_verified,
    isEkycDone: record.is_ekyc_done, lmp: record.lmp, edd: record.edd,
    pregnancyMonth: record.pregnancy_month, husbandName: record.husband_name,
    isFirstPregnancy: record.is_first_pregnancy
  };

  if (table === 'health_records') return {
    ...base, beneficiaryId: record.beneficiary_id, weight: record.weight, height: record.height,
    muac: record.muac, nutritionStatus: record.nutrition_status, zScore: record.z_score,
    recordDate: record.record_date, month: record.month, year: record.year,
    recordedBy: record.recorded_by, notes: record.notes
  };

  if (table === 'documents') return {
    ...base, beneficiaryId: record.beneficiary_id, familyId: record.family_id,
    docType: record.doc_type, localUri: record.local_uri, cloudUrl: record.cloud_url,
    fileName: record.file_name, documentName: record.document_name,
    fileSize: record.file_size, uploadedBy: record.uploaded_by,
    source: record.source, isDigiLockerVerified: record.is_digilocker_verified,
    isUploaded: record.is_uploaded
  };

  if (table === 'daily_tracking') return {
    ...base, trackingDate: record.tracking_date, openedOnTime: record.opened_on_time,
    attendanceCount: record.attendance_count, hcmCount: record.hcm_count,
    snackCount: record.snack_count, recordedBy: record.recorded_by
  };
};

router.get('/pull', [authenticateToken, enforceAWCScope], async (req, res) => {
  try {
    const lastPulledAt = parseInt(req.query.lastPulledAt || '0', 10);
    const now = Date.now();

    const changes = {};

    for (const [tableName, Model] of Object.entries(MODELS)) {
      const records = await Model.find({ 
        ...req.awcFilter,
        updatedAt: { $gt: new Date(lastPulledAt) } 
      });

      const created = [];
      const updated = [];
      const deleted = [];

      for (const record of records) {
        if (record.isDeleted) {
          deleted.push(record._id);
        } else if (lastPulledAt === 0) {
          // Full initial sync
          created.push(mapToClient(tableName, record));
        } else {
          // Incremental sync: send as updated (client handles this via sendCreatedAsUpdated)
          updated.push(mapToClient(tableName, record));
        }
      }

      changes[tableName] = { created, updated, deleted };
    }

    res.json({
      changes,
      timestamp: now,
    });
  } catch (error) {
    console.error('Pull sync error:', error);
    res.status(500).json({ message: 'Sync pull failed' });
  }
});

router.post('/push', [authenticateToken, enforceAWCScope], async (req, res) => {
  try {
    const { changes } = req.body;
    const awcCode = req.user.awcCode; // Used purely for appending payload awc_code locally on client side creation mapping

    for (const [tableName, tableChanges] of Object.entries(changes)) {
      const Model = MODELS[tableName];
      if (!Model) continue;

      const { created = [], updated = [], deleted = [] } = tableChanges;

      // Ensure created records are inserted (or upserted if they already exist due to weird client states)
      for (const record of created) {
        const doc = mapToBackend(tableName, record, awcCode);
        doc.isDeleted = false;
        await Model.findByIdAndUpdate(doc._id, doc, { upsert: true, new: true, setDefaultsOnInsert: true });
      }

      // Ensure updated records are modified
      for (const record of updated) {
        const doc = mapToBackend(tableName, record, awcCode);
        await Model.findByIdAndUpdate(doc._id, doc);
      }

      // Ensure deleted records are soft-deleted
      for (const id of deleted) {
        await Model.findByIdAndUpdate(id, { isDeleted: true });
      }
    }

    res.status(200).json({ message: 'Push sync successful' });
  } catch (error) {
    console.error('Push sync error:', error);
    res.status(500).json({ message: 'Sync push failed' });
  }
});

module.exports = router;
