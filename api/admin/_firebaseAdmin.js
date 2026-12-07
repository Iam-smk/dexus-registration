import admin from 'firebase-admin';

function getServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      'Missing Firebase Admin credentials in environment variables (FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY).'
    );
  }

  return { projectId, clientEmail, privateKey };
}

export function getAdminApp() {
  if (admin.apps.length > 0) {
    return admin.app();
  }
  const serviceAccount = getServiceAccount();
  return admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

export async function verifyAdminRequest(req) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    const err = new Error('Missing Authorization Bearer token.');
    err.statusCode = 401;
    throw err;
  }

  const app = getAdminApp();
  const decoded = await admin.auth(app).verifyIdToken(match[1], true);

  let authorized = decoded.admin === true;
  if (!authorized) {
    const adminDoc = await admin.firestore(app).doc(`admins/${decoded.uid}`).get();
    authorized = adminDoc.exists && adminDoc.data()?.active === true;
  }

  if (!authorized) {
    const err = new Error('Forbidden: caller does not hold admin privileges.');
    err.statusCode = 403;
    throw err;
  }

  return { app, uid: decoded.uid, db: admin.firestore(app) };
}
