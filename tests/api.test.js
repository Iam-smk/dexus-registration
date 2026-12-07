import { describe, expect, it, vi, beforeEach } from 'vitest';

const mockVerifyIdToken = vi.fn();
const mockAdminDocGet = vi.fn();
const mockBatchUpdate = vi.fn();
const mockBatchCommit = vi.fn();

vi.mock('firebase-admin', () => {
  const firestoreFn = () => ({
    doc: (p) => ({ path: p, get: mockAdminDocGet, update: vi.fn() }),
    batch: () => ({ update: mockBatchUpdate, commit: mockBatchCommit }),
  });
  firestoreFn.FieldValue = { serverTimestamp: () => 'SERVER_TIMESTAMP' };

  const authFn = () => ({
    verifyIdToken: mockVerifyIdToken,
  });

  return {
    default: {
      apps: [],
      app: () => ({}),
      initializeApp: vi.fn(() => ({})),
      credential: { cert: vi.fn() },
      auth: authFn,
      firestore: firestoreFn,
    },
  };
});

function createRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('Vercel Admin API Security', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.FIREBASE_PROJECT_ID = 'demo-project';
    process.env.FIREBASE_CLIENT_EMAIL = 'firebase-adminsdk@demo-project.iam.gserviceaccount.com';
    process.env.FIREBASE_PRIVATE_KEY = '-----BEGIN PRIVATE KEY-----\\nFAKE\\n-----END PRIVATE KEY-----\\n';
  });

  it('rejects unauthenticated requests with 401', async () => {
    const { default: handler } = await import('../api/admin/verify-payment.js');
    const res = createRes();
    await handler({ method: 'POST', headers: {}, body: {} }, res);
    expect(res.statusCode).toBe(401);
  });

  it('rejects non-admin users with 403', async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: 'student-1', admin: false });
    mockAdminDocGet.mockResolvedValue({ exists: false });

    const { default: handler } = await import('../api/admin/verify-payment.js');
    const res = createRes();
    await handler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer valid-student-token' },
        body: { registrationDocId: 'student-1', paymentStatus: 'Verified' },
      },
      res
    );
    expect(res.statusCode).toBe(403);
  });

  it('allows verified admin with claim to approve payment', async () => {
    mockVerifyIdToken.mockResolvedValue({ uid: 'admin-1', admin: true });
    mockBatchCommit.mockResolvedValue();

    const { default: handler } = await import('../api/admin/verify-payment.js');
    const res = createRes();
    await handler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer valid-admin-token' },
        body: {
          registrationDocId: 'student-1',
          paymentStatus: 'Verified',
          remarks: 'UTR matched',
        },
      },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      paymentStatus: 'Verified',
      registrationStatus: 'Confirmed',
    });
    expect(mockBatchUpdate).toHaveBeenCalledTimes(2);
    expect(mockBatchCommit).toHaveBeenCalledTimes(1);
  });
});
