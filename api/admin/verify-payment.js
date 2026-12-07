import admin from 'firebase-admin';
import { verifyAdminRequest } from './_firebaseAdmin.js';

const VALID_PAYMENT_STATUSES = ['Pending', 'Verified', 'Rejected'];
const VALID_REG_STATUSES = ['Submitted', 'Confirmed', 'Waitlisted', 'Payment Rejected', 'Cancelled'];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { uid, db } = await verifyAdminRequest(req);
    const { registrationDocId, paymentStatus, registrationStatus, remarks = '' } = req.body || {};

    if (!registrationDocId || typeof registrationDocId !== 'string') {
      return res.status(400).json({ error: 'registrationDocId is required.' });
    }
    if (!VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
      return res.status(400).json({ error: 'Invalid paymentStatus value.' });
    }

    const nextRegStatus =
      registrationStatus && VALID_REG_STATUSES.includes(registrationStatus)
        ? registrationStatus
        : paymentStatus === 'Verified'
        ? 'Confirmed'
        : paymentStatus === 'Rejected'
        ? 'Payment Rejected'
        : 'Submitted';

    const now = admin.firestore.FieldValue.serverTimestamp();
    const batch = db.batch();

    batch.update(db.doc(`registrations/${registrationDocId}`), {
      paymentStatus,
      registrationStatus: nextRegStatus,
      adminRemarks: String(remarks).slice(0, 500),
      verifiedBy: uid,
      updatedAt: now,
    });

    batch.update(db.doc(`payments/${registrationDocId}`), {
      status: paymentStatus,
      remarks: String(remarks).slice(0, 500),
      verifiedBy: uid,
      verifiedAt: paymentStatus === 'Pending' ? null : now,
      updatedAt: now,
    });

    await batch.commit();
    return res.status(200).json({
      ok: true,
      paymentStatus,
      registrationStatus: nextRegStatus,
    });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: err.message || 'Internal server error' });
  }
}
