// Firebase project "crave-and-crumble". These web keys are public by design:
// the Firestore security rules decide who can change the switches.
export const firebaseConfig = {
  apiKey: 'AIzaSyCm9jDyfN_yi45mqN_KZw8EIJ_zxmmH89Q',
  authDomain: 'crave-and-crumble.firebaseapp.com',
  projectId: 'crave-and-crumble',
  storageBucket: 'crave-and-crumble.firebasestorage.app',
  messagingSenderId: '356476661777',
  appId: '1:356476661777:web:c67a8810d5bace738d81b0',
  measurementId: 'G-4EMGDTLY4P',
};

// Where the on/off switches live: document menu/availability.
export const AVAILABILITY_DOC = ['menu', 'availability'];

export const AVAILABILITY_URL =
  `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/${AVAILABILITY_DOC.join('/')}?key=${firebaseConfig.apiKey}`;

// Shown as "Last updated ... by <name>". Never store emails: the document is public.
export const ADMIN_NAMES = {
  hX42bYvIwmMxvQiMXfsLd4er3m22: 'Baker',
  HXwAcRJEowbfrbxM2fnlXUAjQcq1: 'Carl',
};
