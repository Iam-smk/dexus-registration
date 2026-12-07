import { createMultiEventRegistrations } from '../firebase/firestore';
import { auth, isFirebaseConfigured } from '../firebase/firebase';

export async function submitSymposiumRegistration(formData, callbacks = {}) {
  if (!isFirebaseConfigured) {
    throw new Error(
      'Firebase is not configured yet. Check your .env Firebase settings.'
    );
  }

  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with Google before submitting your registration.');
  }

  callbacks.onStatus?.('Validating registrations & generating pass IDs...');
  const records = await createMultiEventRegistrations({
    userId: currentUser.uid,
    userEmail: currentUser.email || '',
    userName: currentUser.displayName || formData.eventEntries?.[0]?.members?.[0]?.name || '',
    userPhotoUrl: currentUser.photoURL || '',
    collegeName: formData.collegeName,
    collegeLocation: formData.collegeLocation || '',
    departmentName: formData.departmentName,
    eventEntries: formData.eventEntries,
    transactionId: formData.transactionId,
  });

  return records;
}
