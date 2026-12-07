import admin from 'firebase-admin';
import { verifyAdminRequest } from './_firebaseAdmin.js';

const VALID_REG_STATUSES = ['Submitted', 'Confirmed', 'Waitlisted', 'Payment Rejected', 'Cancelled'];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { uid, db } = await verifyAdminRequest(req);
    const { registrationDocId, registrationStatus } = req.body || {};

    if (!registrationDocId || typeof registrationDocId !== 'string') {
      return res.status(400).json({ error: 'registrationDocId is required.' });
    }
    if (!VALID_REG_STATUSES.includes(registrationStatus)) {
      return res.status(400).json({ error: 'Invalid registrationStatus value.' });
    }

    await db.doc(`registrations/${registrationDocId}`).update({
      registrationStatus,
      updatedBy: uid,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return res.status(200).json({ ok: true, registrationStatus });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: err.message || 'Internal server error' });
  }
}
