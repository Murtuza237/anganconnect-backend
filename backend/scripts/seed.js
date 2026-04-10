/**
 * Database Seed Script
 * Seeds the test Anganwadi worker and initial sync data.
 *
 * Usage: npm run seed  (from backend directory)
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('../models/User');
const Family = require('../models/Family');
const Beneficiary = require('../models/Beneficiary');
const Document = require('../models/Document');
const HealthRecord = require('../models/HealthRecord');

const sheriWorker = {
  name: 'Seema Sharma',
  mobile: '9999999991',
  password: 'test1234',
  role: 'worker',
  workerType: 'sheri',
  areaType: 'urban',
  awcCode: 'SHERI001',
  awcName: 'Nagar Palika Ward 5',
  wardName: 'Ward 5',
  cityName: 'Ujjain',
  districtName: 'Ujjain',
  language: 'en',
  centerName: 'Urban AWC, Ward 5',
};

const graminWorker = {
  name: 'Sunita Devi',
  mobile: '9999999992',
  password: 'test1234',
  role: 'worker',
  workerType: 'gramin',
  areaType: 'rural',
  awcCode: 'GRAMIN001',
  awcName: 'Mangrola-1',
  villageName: 'Mangrola',
  tehsilName: 'Mahidpur',
  districtName: 'Ujjain',
  language: 'en',
  centerName: 'Gramin AWC, Mangrola-1',
};

const generateId = () => crypto.randomUUID();

async function seed() {
  try {
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/anganconnect';
    console.log(`🔌 Connecting to MongoDB: ${MONGODB_URI}`);
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clean all data
    await User.deleteMany({ mobile: { $in: [sheriWorker.mobile, graminWorker.mobile] } });
    await Family.deleteMany({ awcCode: { $in: [sheriWorker.awcCode, graminWorker.awcCode] } });
    await Beneficiary.deleteMany({ awcCode: { $in: [sheriWorker.awcCode, graminWorker.awcCode] } });
    await Document.deleteMany({ awcCode: { $in: [sheriWorker.awcCode, graminWorker.awcCode] } });
    await HealthRecord.deleteMany({ awcCode: { $in: [sheriWorker.awcCode, graminWorker.awcCode] } });

    console.log('🧹 Cleaned existing data for test AWCs');

    // Create users
    const sheriUser = await User.create(sheriWorker);
    const graminUser = await User.create(graminWorker);

    // Create 3 families
    const f1Id = generateId();
    const f2Id = generateId();
    const f3Id = generateId();

    await Family.create([
      // Gramin Families — coordinates scattered around Mangrola / Mahidpur area (~23.47°N, 75.65°E)
      { _id: f1Id, headName: 'Ramesh Kumawat', mobile: '9876543210', address: 'Near Temple', village: 'Mangrola', tehsil: 'Mahidpur', awcCode: graminWorker.awcCode, memberCount: 3, latitude: 23.4712, longitude: 75.6523 },
      { _id: f2Id, headName: 'Suresh Sharma', mobile: '9876543211', address: 'Main Road', village: 'Mangrola', tehsil: 'Mahidpur', awcCode: graminWorker.awcCode, memberCount: 2, latitude: 23.4698, longitude: 75.6541 },
      { _id: f3Id, headName: 'Raju Verma', mobile: null, address: 'Back st', village: 'Mangrola', tehsil: 'Mahidpur', awcCode: graminWorker.awcCode, memberCount: 3, latitude: 23.4725, longitude: 75.6489 },
      { _id: generateId(), headName: 'Anil Yadav', mobile: '9876543213', address: 'Gram', village: 'Gram Semdiya', tehsil: 'Mahidpur', awcCode: graminWorker.awcCode, memberCount: 2, latitude: 23.4780, longitude: 75.6610 },
      
      // Sheri Families — coordinates in Ujjain city (~23.18°N, 75.77°E)
      { _id: generateId(), headName: 'Vikram Rathore', mobile: '9876543212', address: 'Plot 42', ward: 'Ward 5', city: 'Ujjain', awcCode: sheriWorker.awcCode, memberCount: 4, latitude: 23.1826, longitude: 75.7712 },
      { _id: generateId(), headName: 'Sunil Parmar', mobile: '9876543214', address: 'Shanti Nagar', ward: 'Ward 5', city: 'Ujjain', awcCode: sheriWorker.awcCode, memberCount: 3, latitude: 23.1845, longitude: 75.7698 },
      { _id: generateId(), headName: 'Arjun Singh', mobile: '9876543215', address: 'MIG 12', ward: 'Ward 5', city: 'Ujjain', awcCode: sheriWorker.awcCode, memberCount: 5, latitude: 23.1810, longitude: 75.7735 }
    ]);

    // Create 8 beneficiaries (for Gramin f1, f2, f3)
    const b1Id = generateId();
    const b2Id = generateId();
    const b3Id = generateId();

    await Beneficiary.create([
      // Family 1 (Gramin)
      { _id: generateId(), familyId: f1Id, name: 'Ramesh Kumawat', category: 'adult', gender: 'male', awcCode: graminWorker.awcCode },
      { _id: generateId(), familyId: f1Id, name: 'Geeta Devi', category: 'pregnant', gender: 'female', lmp: '2023-08-15', edd: '2024-05-22', pregnancyMonth: 7, isFirstPregnancy: true, awcCode: graminWorker.awcCode },
      { _id: b1Id, familyId: f1Id, name: 'Rahul', category: 'child_0_6m', gender: 'male', dob: '2023-12-10', awcCode: graminWorker.awcCode }, // Age: ~3 months
      // Family 2 (Gramin)
      { _id: generateId(), familyId: f2Id, name: 'Suresh Sharma', category: 'adult', gender: 'male', awcCode: graminWorker.awcCode },
      { _id: b2Id, familyId: f2Id, name: 'Laxmi Sharma', category: 'lactating', gender: 'female', awcCode: graminWorker.awcCode }, // Mother of baby
      { _id: b3Id, familyId: f2Id, name: 'Priya', category: 'child_6m_3y', gender: 'female', dob: '2023-05-20', awcCode: graminWorker.awcCode }, // Age: ~10 months
      // Family 3 (Gramin)
      { _id: generateId(), familyId: f3Id, name: 'Raju Verma', category: 'adult', gender: 'male', awcCode: graminWorker.awcCode },
      { _id: generateId(), familyId: f3Id, name: 'Seema Verma', category: 'adult', gender: 'female', awcCode: graminWorker.awcCode },
    ]);

    // Create 5 documents
    await Document.create([
      { _id: generateId(), familyId: f1Id, docType: 'aadhaar', uploadedBy: graminUser._id, isUploaded: true, awcCode: graminWorker.awcCode },
      { _id: generateId(), familyId: f1Id, beneficiaryId: b1Id, docType: 'birth_certificate', uploadedBy: graminUser._id, isUploaded: true, awcCode: graminWorker.awcCode },
      { _id: generateId(), familyId: f2Id, beneficiaryId: b2Id, docType: 'bank_passbook', uploadedBy: graminUser._id, isUploaded: false, awcCode: graminWorker.awcCode },
      { _id: generateId(), familyId: f2Id, docType: 'samagra', uploadedBy: graminUser._id, isUploaded: true, awcCode: graminWorker.awcCode },
      { _id: generateId(), familyId: f3Id, docType: 'aadhaar', uploadedBy: graminUser._id, isUploaded: false, awcCode: graminWorker.awcCode },
    ]);

    // Create some health records (Adding 2 for b1Id to show a line chart)
    await HealthRecord.create([
      { _id: generateId(), beneficiaryId: b1Id, weight: 4.8, height: 58, recordDate: '2024-02-01', month: 2, year: 2024, recordedBy: graminUser._id, awcCode: graminWorker.awcCode },
      { _id: generateId(), beneficiaryId: b1Id, weight: 5.2, height: 60, recordDate: '2024-03-01', month: 3, year: 2024, recordedBy: graminUser._id, awcCode: graminWorker.awcCode },
      { _id: generateId(), beneficiaryId: b3Id, weight: 8.5, height: 74, nutritionStatus: 'MAM', recordDate: '2024-03-05', month: 3, year: 2024, recordedBy: graminUser._id, awcCode: graminWorker.awcCode },
    ]);

    console.log('✅ Seed data created successfully!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(` URBAN WORKER `);
    console.log(`   User Mobile: 9999999991`);
    console.log(`   Password:    test1234`);
    console.log(`   Families:    3`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(` RURAL WORKER `);
    console.log(`   User Mobile: 9999999992`);
    console.log(`   Password:    test1234`);
    console.log(`   Families:    4`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    await mongoose.disconnect();
    console.log('🔌 Disconnected');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
