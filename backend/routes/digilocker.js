const express = require('express');
const crypto = require('crypto');
const axios = require('axios');
const DigilockerState = require('../models/DigilockerState');
const Document = require('../models/Document');
const { authenticateToken: auth } = require('../middleware/auth');
const router = express.Router();

const DIGILOCKER_BASE_URL = process.env.DIGILOCKER_BASE_URL || 'http://localhost:5001/mock-digilocker';
const DIGILOCKER_CLIENT_ID = process.env.DIGILOCKER_CLIENT_ID || 'anganconnect-dev-001';
const DIGILOCKER_CLIENT_SECRET = process.env.DIGILOCKER_CLIENT_SECRET || 'secret';
const DIGILOCKER_REDIRECT_URI = process.env.DIGILOCKER_REDIRECT_URI || 'http://localhost:5001/api/v1/digilocker/callback';

router.get('/authorize-url', auth, async (req, res) => {
  try {
    const { beneficiary_id, doc_type } = req.query;
    if (!beneficiary_id) return res.status(400).json({ error: 'beneficiary_id required' });

    const state = crypto.randomBytes(16).toString('hex');
    await DigilockerState.create({
      state,
      beneficiaryId: beneficiary_id,
      userId: req.user.id,
      expiresAt: new Date(Date.now() + 10 * 60000)
    });

    const authorizeUrl = `${DIGILOCKER_BASE_URL}/authorize?client_id=${DIGILOCKER_CLIENT_ID}&redirect_uri=${encodeURIComponent(DIGILOCKER_REDIRECT_URI)}&response_type=code&state=${state}&scope=documents.issuer.${doc_type || 'ALL'}`;
    
    res.json({ url: authorizeUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;
    
    if (error) {
      return res.redirect(`anganconnect://digilocker/failure?error=${error}`);
    }

    const stateRecord = await DigilockerState.findOne({ state });
    if (!stateRecord) {
      return res.status(400).send('Invalid or expired state parameter');
    }

    // Exchange code for token
    const tokenRes = await axios.post(`${DIGILOCKER_BASE_URL}/token`, {
      client_id: DIGILOCKER_CLIENT_ID,
      client_secret: DIGILOCKER_CLIENT_SECRET,
      code,
      redirect_uri: DIGILOCKER_REDIRECT_URI,
      grant_type: 'authorization_code'
    });

    const accessToken = tokenRes.data.access_token;

    // Fetch document
    const docRes = await axios.get(`${DIGILOCKER_BASE_URL}/documents`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      params: { doc_type: 'AADHAAR' } // Mocking parameter
    });

    // We save the document in our DB just to mark it successfully fetched.
    // Realistically the mobile app syncs it, but we can store it on backend too 
    // or just notify the app via deep link.
    const newDoc = await Document.create({
      beneficiary_id: stateRecord.beneficiaryId,
      doc_type: docRes.data.doc_type,
      cloud_url: 'digilocker://' + docRes.data.doc_type, // mockup
      uploaded_by: stateRecord.userId,
      is_uploaded: true,
      source: 'digilocker',
      is_digilocker_verified: true,
    });

    await DigilockerState.deleteOne({ _id: stateRecord._id });

    // Redirect to deep link to close the browser and show success
    res.redirect(`anganconnect://digilocker/success?doc_id=${newDoc._id}&beneficiary_id=${stateRecord.beneficiaryId}`);
  } catch (err) {
    console.error('DigiLocker Error', err.message);
    res.redirect(`anganconnect://digilocker/failure?error=server_error`);
  }
});

router.get('/status/:beneficiaryId', auth, async (req, res) => {
  try {
    const docs = await Document.find({ 
      beneficiary_id: req.params.beneficiaryId,
      is_digilocker_verified: true 
    });
    res.json({
      completed: docs.length > 0,
      documents: docs
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
