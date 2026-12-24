// Pure helpers for the admin page. No DOM and no Firebase here, so Node tests can import them.

// One entry per goodie; a goodie missing from items counts as on.
export function switchStates(goodies, items) {
  return goodies.map(goodie => ({ goodie, on: items?.[goodie.id] !== false }));
}

// What gets written to Firestore for one tap. The document is public: store a label, never an email.
export function buildSavePayload(id, on, uid, adminNames) {
  return { items: { [id]: on }, updatedBy: adminNames[uid] || 'Admin' };
}

export function toggleMessage(name, on) {
  return on ? `${name} is now showing on the website.` : `${name} is now hidden from the website.`;
}

// Flip the switch on screen straight away, then save. If saving fails, flip it back and say so.
export async function applyToggle({ id, on, name = id, save, setUi, notify }) {
  setUi(id, on);
  try {
    await save(id, on);
  } catch {
    setUi(id, !on);
    notify('error', "Couldn't save that change. Check your internet and try again.");
    return false;
  }
  notify('ok', toggleMessage(name, on));
  return true;
}

export function authErrorMessage(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-email':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return "That email or password doesn't match. Please try again.";
    case 'auth/too-many-requests':
      return 'Too many tries. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'No internet connection. Please check and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

// "Last updated 3 Jan 2027, 4:05 pm by Baker"
export function formatUpdated(date, by) {
  if (!date) return 'Not updated yet';
  const day = date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = date.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, ' ');
  return `Last updated ${day}, ${time}${by ? ` by ${by}` : ''}`;
}

// Firebase keeps an offline write waiting instead of failing, so give each save a time limit.
export function withTimeout(promise, ms) {
  let timer;
  const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Save timed out')), ms); });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

// Opening the page offline gives an empty "from cache" snapshot first. Don't treat that as "everything is on".
export function isRealSnapshot({ fromCache, exists }) {
  return !fromCache || exists;
}
