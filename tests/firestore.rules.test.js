import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

let testEnv;

function validRegistrationData(userId, overrides = {}) {
  return {
    registrationId: 'DX26-A7K9M2',
    userId,
    participantName: 'Priya Dharshini',
    email: 'priya@college.edu',
    mobile: '9876543210',
    department: 'Data Science',
    year: '1st Year PG',
    collegeName: 'Ayya Nadar Janaki Ammal College',
    collegeLocation: 'Sivakasi',
    collegeContact: 'hod@college.edu',
    collegeLogoUrl: '',
    selectedEvents: ['python-clash'],
    registrationFee: 200,
    paymentStatus: 'Pending',
    registrationStatus: 'Submitted',
    transactionId: 'UPI435812904412',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

function validPaymentData(userId, overrides = {}) {
  return {
    registrationId: 'DX26-A7K9M2',
    userId,
    participantName: 'Priya Dharshini',
    email: 'priya@college.edu',
    collegeName: 'Ayya Nadar Janaki Ammal College',
    amount: 200,
    currency: 'INR',
    transactionId: 'UPI435812904412',
    status: 'Pending',
    verifiedBy: null,
    verifiedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

describe('DEXUS 2K26 Firestore Security Rules', () => {
  beforeAll(async () => {
    const rules = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: 'dexus-2k26-test',
      firestore: { rules, host: '127.0.0.1', port: 8080 },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv?.cleanup();
  });

  it('denies unauthenticated access to private collections while allowing public event reads', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(anonDb, 'events', 'python-clash')));
    await assertFails(getDoc(doc(anonDb, 'registrations', 'user-1')));
    await assertFails(getDoc(doc(anonDb, 'payments', 'user-1')));
    await assertFails(setDoc(doc(anonDb, 'registrations', 'user-1'), validRegistrationData('user-1')));
  });

  it('prevents role self-escalation on user profile', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertFails(
      setDoc(doc(aliceDb, 'users', 'alice'), {
        uid: 'alice',
        email: 'alice@example.com',
        role: 'admin',
      })
    );
    await assertSucceeds(
      setDoc(doc(aliceDb, 'users', 'alice'), {
        uid: 'alice',
        email: 'alice@example.com',
        role: 'participant',
      })
    );
    await assertFails(
      updateDoc(doc(aliceDb, 'users', 'alice'), { role: 'admin' })
    );
  });

  it('allows participant to submit valid Pending registration and blocks forged Verified status or duplicates', async () => {
    const aliceDb = testEnv.authenticatedContext('alice').firestore();

    await assertFails(
      setDoc(
        doc(aliceDb, 'registrations', 'alice'),
        validRegistrationData('alice', { paymentStatus: 'Verified' })
      )
    );

    await assertFails(
      setDoc(
        doc(aliceDb, 'registrations', 'alice'),
        validRegistrationData('alice', { registrationFee: 0 })
      )
    );

    await assertSucceeds(
      setDoc(doc(aliceDb, 'registrations', 'alice'), validRegistrationData('alice'))
    );
    await assertSucceeds(
      setDoc(doc(aliceDb, 'payments', 'alice'), validPaymentData('alice'))
    );

    await assertFails(
      updateDoc(doc(aliceDb, 'registrations', 'alice'), { paymentStatus: 'Verified' })
    );
    await assertFails(deleteDoc(doc(aliceDb, 'registrations', 'alice')));
  });

  it('prevents participant from reading another participant record or listing registrations', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'registrations', 'alice'), validRegistrationData('alice'));
    });

    const bobDb = testEnv.authenticatedContext('bob').firestore();
    await assertFails(getDoc(doc(bobDb, 'registrations', 'alice')));
    await assertFails(getDocs(collection(bobDb, 'registrations')));

    const aliceDb = testEnv.authenticatedContext('alice').firestore();
    await assertSucceeds(getDoc(doc(aliceDb, 'registrations', 'alice')));
  });

  it('allows authorized Admin (claim or /admins doc) to list registrations and verify payments', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'registrations', 'alice'), validRegistrationData('alice'));
      await setDoc(doc(ctx.firestore(), 'payments', 'alice'), validPaymentData('alice'));
    });

    const adminDb = testEnv.authenticatedContext('admin-uid', { admin: true }).firestore();
    await assertSucceeds(getDocs(collection(adminDb, 'registrations')));
    await assertSucceeds(
      updateDoc(doc(adminDb, 'registrations', 'alice'), {
        paymentStatus: 'Verified',
        registrationStatus: 'Confirmed',
      })
    );
    await assertSucceeds(
      updateDoc(doc(adminDb, 'payments', 'alice'), {
        status: 'Verified',
        verifiedBy: 'admin-uid',
      })
    );
  });
});
