import { database } from '../database';
import { Q } from '@nozbe/watermelondb';

class DocumentService {
  async saveDocumentLocally(familyId, beneficiaryId, docType, localUri, fileName, fileSize, uploadedBy, awcCode) {
    return await database.write(async () => {
      const family = await database.get('families').find(familyId);
      
      let beneficiary = null;
      if (beneficiaryId) {
        beneficiary = await database.get('beneficiaries').find(beneficiaryId);
      }

      return await database.get('documents').create(doc => {
        doc.family.set(family);
        if (beneficiary) {
          doc.beneficiary.set(beneficiary);
        }
        doc.docType = docType;
        doc.localUri = localUri;
        doc.fileName = fileName;
        doc.fileSize = fileSize;
        doc.uploadedBy = uploadedBy;
        doc.awcCode = awcCode;
        doc.isUploaded = false;
        doc.isSynced = false;
        doc.isDeleted = false;
      });
    });
  }

  async uploadToFirebase(documentRecord) {
    // STUB for Phase 3. Real integration in Phase 4.
    console.warn(`[Phase 3 Stub] Would upload ${documentRecord.fileName} to Firebase`);
    return false;
  }

  async processPendingUploads() {
    const pending = await this.getPendingUploads();
    if (pending.length === 0) return false;

    console.log(`Found ${pending.length} documents pending upload... (Phase 3: Skipping actual upload)`);
    // Placeholder logic for when Firebase is added
    // let uploadedCount = 0;
    // for (const doc of pending) {
    //   const success = await this.uploadToFirebase(doc);
    //   if (success) uploadedCount++;
    // }
    // return uploadedCount > 0;
    return false;
  }

  observeDocumentsForFamily(familyId) {
    return database.get('documents').query(
      Q.where('family_id', familyId),
      Q.where('is_deleted', false)
    ).observe();
  }

  observeDocumentsForBeneficiary(beneficiaryId) {
    return database.get('documents').query(
      Q.where('beneficiary_id', beneficiaryId),
      Q.where('is_deleted', false)
    ).observe();
  }

  async deleteDocument(docId) {
    return await database.write(async () => {
      const doc = await database.get('documents').find(docId);
      await doc.markAsDeleted();
    });
  }

  async getPendingUploads() {
    return await database.get('documents').query(
      Q.where('is_uploaded', false),
      Q.where('local_uri', Q.notEq(null)),
      Q.where('is_deleted', false)
    ).fetch();
  }
}

export default new DocumentService();
