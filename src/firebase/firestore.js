import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
  writeBatch,
  arrayUnion,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { generateRegistrationId, normalizeCollegeSlug } from '../utils/idGenerator';
import { DEFAULT_EVENTS_SEED, DEFAULT_PAYMENT_SETTINGS } from '../data/symposiumData';

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Cloud Firestore is not configured. Check your .env Firebase settings.');
  }
}

export function calculateRegistrationTotal({ pricingModel = 'per_person', unitFee = 0, participantCount = 1 }) {
  const fee = Number(unitFee) || 0;
  const count = Math.max(1, Number(participantCount) || 1);
  if (pricingModel === 'per_team') {
    return fee;
  }
  return fee * count;
}

// ============================================================================
// COLLEGES
// ============================================================================
export async function fetchActiveColleges() {
  requireDb();
  const q = query(collection(db, 'colleges'), where('active', '==', true));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export async function fetchAllCollegesAdmin() {
  requireDb();
  const snap = await getDocs(collection(db, 'colleges'));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export async function createCollegeAdmin({ name, code, location = '', active = true }) {
  requireDb();
  const ref = await addDoc(collection(db, 'colleges'), {
    name: name.trim(),
    code: code.trim().toUpperCase(),
    location: location.trim(),
    active: Boolean(active),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateCollegeAdmin(collegeId, updates) {
  requireDb();
  await updateDoc(doc(db, 'colleges', collegeId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// ============================================================================
// DEPARTMENTS
// ============================================================================
export async function fetchActiveDepartmentsByCollege(collegeId) {
  requireDb();
  if (!collegeId) return [];
  const q = query(
    collection(db, 'departments'),
    where('collegeId', '==', collegeId),
    where('active', '==', true)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export async function fetchAllDepartmentsAdmin() {
  requireDb();
  const snap = await getDocs(collection(db, 'departments'));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export async function createDepartmentAdmin({ name, collegeId, active = true }) {
  requireDb();
  const ref = await addDoc(collection(db, 'departments'), {
    name: name.trim(),
    collegeId,
    active: Boolean(active),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateDepartmentAdmin(departmentId, updates) {
  requireDb();
  await updateDoc(doc(db, 'departments', departmentId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// ============================================================================
// EVENTS (Dynamic from Firestore)
// ============================================================================
export function normalizeEvent(docSnap) {
  const data = typeof docSnap.data === 'function' ? docSnap.data() : docSnap;
  const id = docSnap.id || data.id;
  const teamBased = Boolean(data.teamBased || (data.maxMembers && data.maxMembers > 1));
  const minMembers = Math.max(1, Number(data.minMembers) || 1);
  const maxMembers = Math.max(minMembers, Number(data.maxMembers) || 1);
  const modeBadge =
    data.modeBadge ||
    (teamBased
      ? minMembers === maxMembers
        ? `Team · ${minMembers} Members`
        : `Team · ${minMembers}–${maxMembers} Members`
      : 'Individual');
  const participationType =
    data.participationType ||
    (teamBased
      ? `Team Event (${minMembers === maxMembers ? minMembers : `${minMembers}–${maxMembers}`} Members)`
      : 'Individual Participation');

  return {
    ...data,
    id,
    name: data.name || 'Untitled Event',
    category: data.category || 'Technical',
    description: data.description || data.shortDescription || '',
    shortDescription: data.shortDescription || data.description || '',
    registrationFee: Number(data.registrationFee ?? 200),
    pricingModel: data.pricingModel === 'per_team' ? 'per_team' : 'per_person',
    teamBased,
    minMembers,
    maxMembers,
    registrationOpen: data.registrationOpen !== false,
    modeBadge,
    participationType,
    accentColor: data.accentColor || '#04D2FD',
    secondaryColor: data.secondaryColor || '#D946EF',
    rules: Array.isArray(data.rules) ? data.rules : [],
    highlights: Array.isArray(data.highlights) ? data.highlights : [],
  };
}

export async function fetchEvents() {
  if (!isFirebaseConfigured || !db) {
    return DEFAULT_EVENTS_SEED.map((ev) => normalizeEvent(ev));
  }
  try {
    const snap = await getDocs(collection(db, 'events'));
    if (snap.empty) {
      return DEFAULT_EVENTS_SEED.map((ev) => normalizeEvent(ev));
    }
    return snap.docs
      .map((d) => normalizeEvent(d))
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || (a.name || '').localeCompare(b.name || ''));
  } catch {
    return DEFAULT_EVENTS_SEED.map((ev) => normalizeEvent(ev));
  }
}

export async function fetchEventById(eventId) {
  if (!eventId) return null;
  if (!isFirebaseConfigured || !db) {
    const fallback = DEFAULT_EVENTS_SEED.find((e) => e.id === eventId);
    return fallback ? normalizeEvent(fallback) : null;
  }
  try {
    const snap = await getDoc(doc(db, 'events', eventId));
    if (snap.exists()) return normalizeEvent(snap);
  } catch {
    // Fall back to seed if Firestore rules block or offline
  }
  const fallback = DEFAULT_EVENTS_SEED.find((e) => e.id === eventId);
  return fallback ? normalizeEvent(fallback) : null;
}

export async function createEventAdmin(eventData) {
  requireDb();
  const slug = (eventData.id || eventData.name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const eventRef = slug ? doc(db, 'events', slug) : doc(collection(db, 'events'));
  await setDoc(eventRef, {
    name: eventData.name.trim(),
    category: eventData.category || 'Technical',
    description: eventData.description?.trim() || '',
    registrationFee: Number(eventData.registrationFee) || 0,
    pricingModel: eventData.pricingModel === 'per_team' ? 'per_team' : 'per_person',
    teamBased: Boolean(eventData.teamBased),
    minMembers: Math.max(1, Number(eventData.minMembers) || 1),
    maxMembers: Math.max(1, Number(eventData.maxMembers) || 1),
    registrationOpen: eventData.registrationOpen !== false,
    venue: eventData.venue?.trim() || '',
    schedule: eventData.schedule?.trim() || '',
    rules: Array.isArray(eventData.rules) ? eventData.rules : [],
    highlights: Array.isArray(eventData.highlights) ? eventData.highlights : [],
    image: eventData.image || '',
    fallbackImage: eventData.fallbackImage || '',
    accentColor: eventData.accentColor || '#04D2FD',
    secondaryColor: eventData.secondaryColor || '#D946EF',
    order: Number(eventData.order) || 10,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return eventRef.id;
}

export async function updateEventAdmin(eventId, updates) {
  requireDb();
  await updateDoc(doc(db, 'events', eventId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteEventAdmin(eventId) {
  requireDb();
  await deleteDoc(doc(db, 'events', eventId));
}

// ============================================================================
// SETTINGS (Payment UPI, Instructions, User Edit/Cancel Policy)
// ============================================================================
export async function fetchPaymentSettings() {
  if (!isFirebaseConfigured || !db) return DEFAULT_PAYMENT_SETTINGS;
  try {
    const snap = await getDoc(doc(db, 'settings', 'payment'));
    if (!snap.exists()) return DEFAULT_PAYMENT_SETTINGS;
    const data = snap.data();
    const resolvedUpiId =
      !data.upiId || data.upiId === 'dexus2k26@okaxis'
        ? DEFAULT_PAYMENT_SETTINGS.upiId
        : data.upiId;
    return { ...DEFAULT_PAYMENT_SETTINGS, ...data, upiId: resolvedUpiId };
  } catch {
    return DEFAULT_PAYMENT_SETTINGS;
  }
}

export async function updatePaymentSettingsAdmin(settings, adminUid) {
  requireDb();
  await setDoc(
    doc(db, 'settings', 'payment'),
    {
      ...settings,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

// ============================================================================
// REGISTRATIONS & STUDENTS
// ============================================================================
export async function fetchUserRegistrations(userId) {
  if (!isFirebaseConfigured || !db || !userId) return [];
  const q = query(collection(db, 'registrations'), where('userId', '==', userId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() || Date.parse(a.createdAtIso || 0) || 0;
      const tb = b.createdAt?.toMillis?.() || Date.parse(b.createdAtIso || 0) || 0;
      return tb - ta;
    });
}

export async function fetchRegistrationById(registrationDocId) {
  if (!isFirebaseConfigured || !db || !registrationDocId) return null;
  const snap = await getDoc(doc(db, 'registrations', registrationDocId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function createRegistrationRecord({
  userId,
  userEmail,
  userName,
  userPhotoUrl = '',
  collegeId = '',
  collegeName,
  collegeLocation = '',
  departmentId = '',
  departmentName,
  eventId,
  eventName,
  eventCategory,
  teamName = '',
  members,
  pricingModel = 'per_person',
  unitFee,
  transactionId,
}) {
  requireDb();

  const resolvedCollegeId = collegeId || normalizeCollegeSlug(collegeName) || 'college';
  const resolvedDepartmentId = departmentId || normalizeCollegeSlug(departmentName) || 'department';

  // Check duplicate active registration for this user and event
  const dupQuery = query(
    collection(db, 'registrations'),
    where('userId', '==', userId),
    where('eventId', '==', eventId)
  );
  const dupSnap = await getDocs(dupQuery);
  const activeDuplicate = dupSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .find((r) => r.registrationStatus !== 'cancelled');

  if (activeDuplicate) {
    const err = new Error(
      `You already have an active registration for ${eventName} (${activeDuplicate.registrationId}).`
    );
    err.code = 'DUPLICATE_REGISTRATION';
    err.existingRegistration = activeDuplicate;
    throw err;
  }

  const sanitizedMembers = members.map((m) => ({
    name: m.name.trim(),
    phone: m.phone.trim(),
  }));

  const participantCount = sanitizedMembers.length;
  const totalAmount = calculateRegistrationTotal({
    pricingModel,
    unitFee,
    participantCount,
  });

  const registrationId = generateRegistrationId();
  const nowIso = new Date().toISOString();

  const registrationPayload = {
    registrationId,
    userId,
    userEmail: (userEmail || '').trim().toLowerCase(),
    userName: (userName || '').trim(),
    userPhotoUrl: userPhotoUrl || '',
    collegeId: resolvedCollegeId,
    collegeName: collegeName.trim(),
    collegeLocation: collegeLocation.trim(),
    departmentId: resolvedDepartmentId,
    departmentName: departmentName.trim(),
    eventId,
    eventName: eventName.trim(),
    eventCategory: eventCategory || 'Technical',
    teamName: teamName ? teamName.trim() : sanitizedMembers[0]?.name || '',
    members: sanitizedMembers,
    participantCount,
    pricingModel,
    unitFee: Number(unitFee) || 0,
    registrationFee: totalAmount,
    totalAmount,
    transactionId: transactionId.trim(),
    paymentStatus: 'pending',
    registrationStatus: 'pending',
    adminRemarks: '',
    verifiedBy: null,
    verifiedAt: null,
    statusHistory: [
      {
        action: 'submitted',
        paymentStatus: 'pending',
        registrationStatus: 'pending',
        by: userId,
        at: nowIso,
      },
    ],
    createdAtIso: nowIso,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'registrations', registrationId), registrationPayload);

  // Create student records linked to college -> department -> registration
  sanitizedMembers.forEach((member) => {
    const studentRef = doc(collection(db, 'students'));
    batch.set(studentRef, {
      name: member.name,
      phone: member.phone,
      userId,
      collegeId: resolvedCollegeId,
      collegeName: collegeName.trim(),
      departmentId: resolvedDepartmentId,
      departmentName: departmentName.trim(),
      registrationId,
      eventId,
      createdAt: serverTimestamp(),
    });
  });

  await batch.commit();
  return { id: registrationId, ...registrationPayload };
}

export async function createMultiEventRegistrations({
  userId,
  userEmail,
  userName,
  userPhotoUrl = '',
  collegeName,
  collegeLocation = '',
  departmentName,
  eventEntries,
  transactionId,
}) {
  requireDb();

  if (!Array.isArray(eventEntries) || eventEntries.length === 0) {
    throw new Error('Select at least one event to register.');
  }

  const resolvedCollegeId = normalizeCollegeSlug(collegeName) || 'college';
  const resolvedDepartmentId = normalizeCollegeSlug(departmentName) || 'department';

  // Duplicate check across user's registrations
  const existingSnap = await getDocs(
    query(collection(db, 'registrations'), where('userId', '==', userId))
  );
  const existingRegs = existingSnap.docs.map((d) => d.data());
  const activeEventIds = new Set(
    existingRegs
      .filter((r) => r.registrationStatus !== 'cancelled')
      .map((r) => r.eventId)
  );

  for (const entry of eventEntries) {
    if (activeEventIds.has(entry.event.id)) {
      const err = new Error(
        `You already have an active registration for ${entry.event.name}.`
      );
      err.code = 'DUPLICATE_REGISTRATION';
      throw err;
    }
  }

  const nowIso = new Date().toISOString();
  const batch = writeBatch(db);
  const createdRecords = [];
  const grandTotal = eventEntries.reduce(
    (sum, entry) =>
      sum +
      calculateRegistrationTotal({
        pricingModel: entry.event.pricingModel || 'per_person',
        unitFee: entry.event.registrationFee ?? 200,
        participantCount: entry.members.length,
      }),
    0
  );

  eventEntries.forEach((entry) => {
    const { event, members } = entry;
    const sanitizedMembers = members.map((m) => ({
      name: m.name.trim(),
      phone: m.phone.trim(),
    }));
    const participantCount = sanitizedMembers.length;
    const eventTotal = calculateRegistrationTotal({
      pricingModel: event.pricingModel || 'per_person',
      unitFee: event.registrationFee ?? 200,
      participantCount,
    });

    const registrationId = generateRegistrationId();
    const registrationPayload = {
      registrationId,
      userId,
      userEmail: (userEmail || '').trim().toLowerCase(),
      userName: (userName || '').trim(),
      userPhotoUrl: userPhotoUrl || '',
      collegeId: resolvedCollegeId,
      collegeName: collegeName.trim(),
      collegeLocation: collegeLocation.trim(),
      departmentId: resolvedDepartmentId,
      departmentName: departmentName.trim(),
      eventId: event.id,
      eventName: event.name.trim(),
      eventCategory: event.category || 'Technical',
      teamName: sanitizedMembers[0]?.name || '',
      teamLocked: true,
      members: sanitizedMembers,
      participantCount,
      pricingModel: event.pricingModel || 'per_person',
      unitFee: Number(event.registrationFee) || 0,
      registrationFee: eventTotal,
      totalAmount: eventTotal,
      batchTotalAmount: grandTotal,
      transactionId: transactionId.trim(),
      paymentStatus: 'pending',
      registrationStatus: 'pending',
      adminRemarks: '',
      verifiedBy: null,
      verifiedAt: null,
      statusHistory: [
        {
          action: 'submitted',
          paymentStatus: 'pending',
          registrationStatus: 'pending',
          by: userId,
          at: nowIso,
        },
      ],
      createdAtIso: nowIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    batch.set(doc(db, 'registrations', registrationId), registrationPayload);

    sanitizedMembers.forEach((member) => {
      const studentRef = doc(collection(db, 'students'));
      batch.set(studentRef, {
        name: member.name,
        phone: member.phone,
        userId,
        collegeId: resolvedCollegeId,
        collegeName: collegeName.trim(),
        departmentId: resolvedDepartmentId,
        departmentName: departmentName.trim(),
        registrationId,
        eventId: event.id,
        createdAt: serverTimestamp(),
      });
    });

    createdRecords.push({ id: registrationId, ...registrationPayload });
  });

  await batch.commit();
  return createdRecords;
}

export async function cancelUserRegistration(registrationDocId) {
  requireDb();
  await updateDoc(doc(db, 'registrations', registrationDocId), {
    registrationStatus: 'cancelled',
    updatedAt: serverTimestamp(),
  });
}

// ============================================================================
// ADMIN QUERIES, PAGINATION & SEEDING
// ============================================================================
export async function fetchRegistrationsPaginatedAdmin({
  pageSize = 25,
  lastDoc = null,
} = {}) {
  requireDb();
  const constraints = [orderBy('createdAt', 'desc'), limit(pageSize)];
  if (lastDoc) {
    constraints.push(startAfter(lastDoc));
  }
  const q = query(collection(db, 'registrations'), ...constraints);
  const snap = await getDocs(q);
  const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const nextCursor = snap.docs.length === pageSize ? snap.docs[snap.docs.length - 1] : null;
  return { items, nextCursor };
}

export async function fetchAllRegistrationsAdmin() {
  requireDb();
  const q = query(collection(db, 'registrations'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fetchAllStudentsAdmin() {
  requireDb();
  const snap = await getDocs(collection(db, 'students'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function updatePaymentVerificationAdmin({
  registrationDocId,
  paymentStatus,
  registrationStatus,
  adminUid,
  remarks = '',
}) {
  requireDb();
  const validPayment = ['pending', 'verified', 'rejected'];
  const normalizedPay = String(paymentStatus).toLowerCase();
  if (!validPayment.includes(normalizedPay)) {
    throw new Error(`Invalid payment status: ${paymentStatus}`);
  }

  const nextRegStatus =
    registrationStatus?.toLowerCase() ||
    (normalizedPay === 'verified'
      ? 'confirmed'
      : normalizedPay === 'rejected'
      ? 'rejected'
      : 'pending');

  await updateDoc(doc(db, 'registrations', registrationDocId), {
    paymentStatus: normalizedPay,
    registrationStatus: nextRegStatus,
    adminRemarks: remarks,
    verifiedBy: adminUid,
    verifiedAt: normalizedPay === 'pending' ? null : serverTimestamp(),
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
    statusHistory: arrayUnion({
      action: 'payment_verification',
      paymentStatus: normalizedPay,
      registrationStatus: nextRegStatus,
      remarks,
      by: adminUid,
      at: new Date().toISOString(),
    }),
  });

  return { paymentStatus: normalizedPay, registrationStatus: nextRegStatus };
}

export async function updateRegistrationStatusAdmin({
  registrationDocId,
  registrationStatus,
  adminUid,
  remarks = '',
}) {
  requireDb();
  const normalizedReg = String(registrationStatus).toLowerCase();
  await updateDoc(doc(db, 'registrations', registrationDocId), {
    registrationStatus: normalizedReg,
    ...(remarks ? { adminRemarks: remarks } : {}),
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
    statusHistory: arrayUnion({
      action: 'status_update',
      registrationStatus: normalizedReg,
      remarks,
      by: adminUid,
      at: new Date().toISOString(),
    }),
  });
}

export async function seedInitialDataAdmin(adminUid) {
  requireDb();
  const batch = writeBatch(db);

  // 1. Seed 7 DEXUS Events
  DEFAULT_EVENTS_SEED.forEach((ev, index) => {
    batch.set(
      doc(db, 'events', ev.id),
      {
        ...ev,
        order: index + 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  });

  // 2. Seed default Payment Settings if missing
  const settingsSnap = await getDoc(doc(db, 'settings', 'payment'));
  if (!settingsSnap.exists()) {
    batch.set(doc(db, 'settings', 'payment'), {
      ...DEFAULT_PAYMENT_SETTINGS,
      updatedBy: adminUid || 'system',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
}
