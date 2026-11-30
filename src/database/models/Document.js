import { Model } from '@nozbe/watermelondb';
import { field, relation, date, readonly } from '@nozbe/watermelondb/decorators';

export default class Document extends Model {
  static table = 'documents';
  static associations = {
    beneficiaries: { type: 'belongs_to', key: 'beneficiary_id' },
    families: { type: 'belongs_to', key: 'family_id' },
  };

  @field('server_id') serverId;
  @field('beneficiary_id') beneficiaryId;
  @field('family_id') familyId;
  @field('doc_type') docType;
  @field('local_uri') localUri;
  @field('cloud_url') cloudUrl;
  @field('file_name') fileName;
  @field('document_name') documentName;
  @field('file_size') fileSize;
  @field('uploaded_by') uploadedBy;
  @field('source') source;
  @field('is_digilocker_verified') isDigiLockerVerified;
  @field('is_uploaded') isUploaded;
  @field('is_synced') isSynced;
  @field('is_deleted') isDeleted;
  @readonly @date('created_at') createdAt;
  @readonly @date('updated_at') updatedAt;

  @relation('beneficiaries', 'beneficiary_id') beneficiary;
  @relation('families', 'family_id') family;

  /** Whether the document originated from DigiLocker (read-only) */
  get isDigiLocker() {
    return this.isDigiLockerVerified === true || this.source === 'digilocker';
  }

  /** User-facing name: prefers documentName, falls back to fileName, then docType label */
  get displayName() {
    return this.documentName || this.fileName || this.docTypeLabel;
  }

  get isLocalOnly() {
    return !!this.localUri && !this.cloudUrl;
  }

  get docTypeLabel() {
    const labels = {
      aadhaar: 'Aadhaar Card',
      samagra: 'Samagra ID',
      bank_passbook: 'Bank Passbook',
      birth_certificate: 'Birth Certificate',
      vaccination_card: 'Vaccination Card',
    };
    return labels[this.docType] || this.docType;
  }
}
