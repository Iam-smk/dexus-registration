import {
  fetchAllRegistrationsAdmin,
  fetchRegistrationsPaginatedAdmin,
  updatePaymentVerificationAdmin,
  updateRegistrationStatusAdmin,
  fetchAllCollegesAdmin,
  createCollegeAdmin,
  updateCollegeAdmin,
  fetchAllDepartmentsAdmin,
  createDepartmentAdmin,
  updateDepartmentAdmin,
  fetchEvents,
  createEventAdmin,
  updateEventAdmin,
  deleteEventAdmin,
  fetchAllStudentsAdmin,
  fetchPaymentSettings,
  updatePaymentSettingsAdmin,
  seedInitialDataAdmin,
} from '../firebase/firestore';
import { auth } from '../firebase/firebase';

const USE_ADMIN_API = import.meta.env.VITE_USE_ADMIN_API === 'true';

async function callAdminApi(endpoint, payload) {
  const user = auth?.currentUser;
  if (!user) throw new Error('Authentication required');
  const idToken = await user.getIdToken();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Server error (${res.status})`);
  }
  return data;
}

export async function getAdminRegistrations() {
  return fetchAllRegistrationsAdmin();
}

export async function getAdminRegistrationsPage(opts) {
  return fetchRegistrationsPaginatedAdmin(opts);
}

export async function verifyOrRejectPayment({
  registrationDocId,
  paymentStatus,
  registrationStatus,
  adminUid,
  remarks = '',
}) {
  if (USE_ADMIN_API) {
    return callAdminApi('/api/admin/verify-payment', {
      registrationDocId,
      paymentStatus,
      registrationStatus,
      remarks,
    });
  }
  return updatePaymentVerificationAdmin({
    registrationDocId,
    paymentStatus,
    registrationStatus,
    adminUid,
    remarks,
  });
}

export async function setRegistrationStatus({
  registrationDocId,
  registrationStatus,
  adminUid,
  remarks = '',
}) {
  if (USE_ADMIN_API) {
    return callAdminApi('/api/admin/update-status', {
      registrationDocId,
      registrationStatus,
    });
  }
  return updateRegistrationStatusAdmin({
    registrationDocId,
    registrationStatus,
    adminUid,
    remarks,
  });
}

export {
  fetchAllCollegesAdmin,
  createCollegeAdmin,
  updateCollegeAdmin,
  fetchAllDepartmentsAdmin,
  createDepartmentAdmin,
  updateDepartmentAdmin,
  fetchEvents,
  createEventAdmin,
  updateEventAdmin,
  deleteEventAdmin,
  fetchAllStudentsAdmin,
  fetchPaymentSettings,
  updatePaymentSettingsAdmin,
  seedInitialDataAdmin,
};
