const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const DigilockerCode = require('../models/DigilockerCode');

const router = express.Router();

router.get('/authorize', (req, res) => {
  const { client_id, redirect_uri, response_type, state, scope } = req.query;
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>DigiLocker Authorization</title>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body { font-family: Arial, sans-serif; margin: 0; background-color: #f5f5f5; }
        .header { background-color: #2B8A3E; color: white; padding: 20px; text-align: center; }
        .container { background-color: white; margin: 20px; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .btn { display: inline-block; padding: 10px 20px; margin: 10px 5px; border-radius: 4px; text-decoration: none; font-weight: bold; }
        .btn-allow { background-color: #2B8A3E; color: white; border: none; font-size: 16px; cursor: pointer; }
        .btn-deny { background-color: #e0e0e0; color: #333; text-decoration: none; }
      </style>
    </head>
    <body>
      <div class="header">
        <h2>DigiLocker</h2>
      </div>
      <div class="container">
        <h3>AnganConnect is requesting access to your documents</h3>
        <p>Permissions requested: <strong>${scope || 'documents.issuer'}</strong></p>
        <form method="POST" action="/mock-digilocker/authorize-submit">
          <input type="hidden" name="redirect_uri" value="${redirect_uri}" />
          <input type="hidden" name="state" value="${state}" />
          <button type="submit" name="action" value="allow" class="btn btn-allow">Allow</button>
          <button type="submit" name="action" value="deny" class="btn btn-deny">Deny</button>
        </form>
      </div>
    </body>
    </html>
  `;
  res.send(html);
});

router.post('/authorize-submit', async (req, res) => {
  const { redirect_uri, state, action } = req.body;
  if (action === 'allow') {
    const code = crypto.randomBytes(16).toString('hex');
    await DigilockerCode.create({
      code,
      expiresAt: new Date(Date.now() + 10 * 60000)
    });
    res.redirect(`${redirect_uri}?code=${code}&state=${state}`);
  } else {
    res.redirect(`${redirect_uri}?error=access_denied&state=${state}`);
  }
});

router.post('/token', async (req, res) => {
  const { code } = req.body;
  
  const record = await DigilockerCode.findOne({ code });
  if (!record) {
    return res.status(400).json({ error: 'invalid_grant' });
  }
  await DigilockerCode.deleteOne({ _id: record._id });
  
  const token = jwt.sign({ mockDigiId: 'A1B2C3D4E5' }, process.env.JWT_SECRET || 'secret', { expiresIn: '1h' });
  res.json({ access_token: token, token_type: 'Bearer', expires_in: 3600, digiid: 'fake_digiid' });
});

router.get('/documents', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const { doc_type } = req.query;
  res.json({
    name: 'Sample Citizen',
    dob: '01/01/1990',
    gender: 'F',
    address: 'Ujjain, MP',
    doc_type: doc_type || 'AADHAAR',
    image_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
  });
});

module.exports = router;
