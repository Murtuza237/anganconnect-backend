/**
 * Large Database Seed Script
 * Generates 20 procedural families and data for each test AWC.
 *
 * Usage: npm run seed:large (from backend directory)
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('../models/User');
const Family = require('../models/Family');
const Beneficiary = require('../models/Beneficiary');
const Document = require('../models/Document');
const HealthRecord = require('../models/HealthRecord');
const DailyTracking = require('../models/DailyTracking');

// Base AWCs
const sheriWorker = {
  name: 'Seema Sharma', mobile: '9999999991', password: 'test1234', role: 'worker',
  workerType: 'sheri', areaType: 'urban', awcCode: 'SHERI001', awcName: 'Nagar Palika Ward 5',
  wardName: 'Ward 5', cityName: 'Ujjain', districtName: 'Ujjain', language: 'en', centerName: 'Urban AWC, Ward 5',
};

const graminWorker = {
  name: 'Sunita Devi', mobile: '9999999992', password: 'test1234', role: 'worker',
  workerType: 'gramin', areaType: 'rural', awcCode: 'GRAMIN001', awcName: 'Mangrola-1',
  villageName: 'Mangrola', tehsilName: 'Mahidpur', districtName: 'Ujjain', language: 'en', centerName: 'Gramin AWC, Mangrola-1',
};

const generateId = () => crypto.randomUUID();

// Random Names
const firstNamesM = ['Ramesh', 'Suresh', 'Raju', 'Anil', 'Vikram', 'Sunil', 'Arjun', 'Rahul', 'Mukesh', 'Gopal', 'Rohit', 'Vishal', 'Ajay', 'Deepak', 'Manish'];
const firstNamesF = ['Geeta', 'Laxmi', 'Priya', 'Seema', 'Sunita', 'Anita', 'Mamta', 'Kavita', 'Pooja', 'Neha', 'Rekha', 'Meena', 'Aarti', 'Suman'];
const lastNames = ['Kumawat', 'Sharma', 'Verma', 'Yadav', 'Rathore', 'Parmar', 'Singh', 'Patel', 'Joshi', 'Chouhan'];

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomPhone = () => '9' + Math.floor(Math.random() * 900000000 + 100000000).toString();

const generateFamilyData = (awcCode, workerType, userId, familyCount) => {
  const families = [];
  const beneficiaries = [];
  const documents = [];
  const healthRecords = [];

  const baseLat = workerType === 'sheri' ? 23.1810 : 23.4712;
  const baseLng = workerType === 'sheri' ? 75.7735 : 75.6523;

  for (let i = 0; i < familyCount; i++) {
    const fId = generateId();
    const hName = `${pickRandom(firstNamesM)} ${pickRandom(lastNames)}`;
    const lat = baseLat + (Math.random() - 0.5) * 0.01;
    const lng = baseLng + (Math.random() - 0.5) * 0.01;

    families.push({
      _id: fId,
      headName: hName,
      mobile: Math.random() > 0.3 ? randomPhone() : null, // 70% have mobile
      address: `House ${Math.floor(Math.random() * 100) + 1}`,
      village: workerType === 'gramin' ? 'Mangrola' : null,
      tehsil: workerType === 'gramin' ? 'Mahidpur' : null,
      ward: workerType === 'sheri' ? 'Ward 5' : null,
      city: workerType === 'sheri' ? 'Ujjain' : null,
      awcCode,
      memberCount: Math.floor(Math.random() * 4) + 2, // 2 to 5
      latitude: lat,
      longitude: lng,
    });

    // Generate Beneficiaries for this family
    // Adult Male (Head)
    const mId = generateId();
    beneficiaries.push({
      _id: mId, familyId: fId, name: hName, category: 'adult', gender: 'male', awcCode
    });
    
    // Adult Female (Wife)
    const wId = generateId();
    const wName = `${pickRandom(firstNamesF)} ${hName.split(' ')[1]}`;
    beneficiaries.push({
      _id: wId, familyId: fId, name: wName, category: 'adult', gender: 'female', awcCode
    });

    // Document for family (Samagra)
    documents.push({
      _id: generateId(), familyId: fId, docType: 'samagra', uploadedBy: userId, isUploaded: Math.random() > 0.2, awcCode
    });
    // Document for wife (Aadhaar)
    documents.push({
      _id: generateId(), familyId: fId, beneficiaryId: wId, docType: 'aadhaar', uploadedBy: userId, isUploaded: Math.random() > 0.2, awcCode
    });

    // Optional: Pregnant (20% chance)
    if (Math.random() > 0.8) {
      beneficiaries[beneficiaries.length - 1].category = 'pregnant';
      beneficiaries[beneficiaries.length - 1].pregnancyMonth = Math.floor(Math.random() * 8) + 1;
      beneficiaries[beneficiaries.length - 1].isFirstPregnancy = Math.random() > 0.5;
    }

    // Children
    const numChildren = families[i].memberCount - 2;
    for (let c = 0; c < numChildren; c++) {
      const cId = generateId();
      const isMale = Math.random() > 0.5;
      const cName = isMale ? pickRandom(firstNamesM) : pickRandom(firstNamesF);
      const category = Math.random() > 0.5 ? 'child_0_6m' : (Math.random() > 0.5 ? 'child_6m_3y' : 'child_3y_6y');
      
      beneficiaries.push({
        _id: cId, familyId: fId, name: cName, category, gender: isMale ? 'male' : 'female', awcCode
      });

      // Health Records for children
      if (category !== 'adult' && category !== 'pregnant' && category !== 'lactating') {
         // Generate 2 past health records for trend
         healthRecords.push({
           _id: generateId(), beneficiaryId: cId, weight: 4 + Math.random()*2, height: 50 + Math.random()*10,
           nutritionStatus: 'Normal', recordDate: '2024-02-05', month: 2, year: 2024, recordedBy: userId, awcCode
         });
         healthRecords.push({
           _id: generateId(), beneficiaryId: cId, weight: 5 + Math.random()*2, height: 55 + Math.random()*10,
           nutritionStatus: 'Normal', recordDate: '2024-03-05', month: 3, year: 2024, recordedBy: userId, awcCode
         });
      }
    }
  }

  return { families, beneficiaries, documents, healthRecords };
};

const generateTrackingData = (awcCode, userId) => {
  const trackings = [];
  // Last 5 days
  for(let i=1; i<=5; i++) {
    trackings.push({
      _id: generateId(),
      awcCode: awcCode,
      trackingDate: `2024-03-0${i}`,
      openedOnTime: Math.random() > 0.1,
      attendanceCount: Math.floor(Math.random() * 15) + 5,
      hcmCount: Math.floor(Math.random() * 10) + 5,
      snackCount: Math.floor(Math.random() * 10) + 5,
      recordedBy: userId
    });
  }
  return trackings;
};

async function seedLarge() {
  try {
    const MONGODB_URI = process.env.MONGODB_URI;
    console.log(`🔌 Connecting to MongoDB: ${MONGODB_URI.split('@')[1]}`);
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clean all data
    await User.deleteMany({ mobile: { $in: [sheriWorker.mobile, graminWorker.mobile] } });
    await Family.deleteMany({ awcCode: { $in: [sheriWorker.awcCode, graminWorker.awcCode] } });
    await Beneficiary.deleteMany({ awcCode: { $in: [sheriWorker.awcCode, graminWorker.awcCode] } });
    await Document.deleteMany({ awcCode: { $in: [sheriWorker.awcCode, graminWorker.awcCode] } });
    await HealthRecord.deleteMany({ awcCode: { $in: [sheriWorker.awcCode, graminWorker.awcCode] } });
    await DailyTracking.deleteMany({ awcCode: { $in: [sheriWorker.awcCode, graminWorker.awcCode] } });

    console.log('🧹 Cleaned existing data for test AWCs');

    // Create users
    const sheriUser = await User.create(sheriWorker);
    const graminUser = await User.create(graminWorker);

    // Generate Data
    const sheriData = generateFamilyData(sheriWorker.awcCode, 'sheri', sheriUser._id, 20);
    const graminData = generateFamilyData(graminWorker.awcCode, 'gramin', graminUser._id, 20);

    const sheriTracking = generateTrackingData(sheriWorker.awcCode, sheriUser._id);
    const graminTracking = generateTrackingData(graminWorker.awcCode, graminUser._id);

    // Insert Data
    await Family.insertMany([...sheriData.families, ...graminData.families]);
    await Beneficiary.insertMany([...sheriData.beneficiaries, ...graminData.beneficiaries]);
    await Document.insertMany([...sheriData.documents, ...graminData.documents]);
    await HealthRecord.insertMany([...sheriData.healthRecords, ...graminData.healthRecords]);
    await DailyTracking.insertMany([...sheriTracking, ...graminTracking]);

    console.log('✅ Seed large data created successfully!');
    console.log(`-> Inserted ${sheriData.families.length + graminData.families.length} Families`);
    console.log(`-> Inserted ${sheriData.beneficiaries.length + graminData.beneficiaries.length} Beneficiaries`);
    console.log(`-> Inserted ${sheriData.documents.length + graminData.documents.length} Documents`);
    console.log(`-> Inserted ${sheriData.healthRecords.length + graminData.healthRecords.length} Health Records`);
    console.log(`-> Inserted ${sheriTracking.length + graminTracking.length} Daily Tracking Logs`);
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seedLarge();
