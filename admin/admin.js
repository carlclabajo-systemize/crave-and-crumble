// Admin page: log in, then switch goodies on or off. Each tap saves to Firebase straight away.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, doc, onSnapshot, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { GOODIES } from '../goodies.js';
import { firebaseConfig, AVAILABILITY_DOC, ADMIN_NAMES } from '../firebase-config.js';
import { switchStates, buildSavePayload, applyToggle, authErrorMessage, formatUpdated, withTimeout, isRealSnapshot } from './admin-logic.js';
import { showView, renderList, setCard, isOn, toast, setLoginMessage } from './admin-ui.js';

const SAVE_LIMIT_MS = 10000;
const LOAD_LIMIT_MS = 15000;
const LOAD_FAILED = "Couldn't load the switches. Check your internet (or try another network), then refresh the page.";
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const ref = doc(db, ...AVAILABILITY_DOC);
const $ = s => document.querySelector(s);
const showLoading = msg => { $('#view-loading').textContent = msg; showView('loading'); };

let stopListening = null;
let user = null;

onAuthStateChanged(auth, async u => {
  if (stopListening) { stopListening(); stopListening = null; }
  user = u;
  if (!u) { showView('login'); return; }
  if (!ADMIN_NAMES[u.uid]) {
    // Someone with a login that isn't the baker's or Carl's: the rules would refuse their changes anyway.
    await signOut(auth);
    setLoginMessage("This login isn't set up to manage the goodies.");
    return;
  }
  // Show the switches only once real data has arrived, so a switch never shows a made-up state.
  showLoading('Loading the switches…');
  let shown = false;
  const slow = setTimeout(() => { if (!shown && user === u) showLoading(LOAD_FAILED); }, LOAD_LIMIT_MS);
  stopListening = onSnapshot(ref, snap => {
    if (!isRealSnapshot({ fromCache: snap.metadata.fromCache, exists: snap.exists() })) return;
    const data = snap.data();
    if (!shown) { shown = true; clearTimeout(slow); renderList(switchStates(GOODIES, data?.items)); showView('list'); }
    else for (const s of switchStates(GOODIES, data?.items)) setCard(s.goodie.id, s.on);
    $('#updated').textContent = formatUpdated(data?.updatedAt?.toDate?.(), data?.updatedBy);
  }, () => {
    clearTimeout(slow);
    if (shown) { $('#updated').textContent = "Couldn't keep the switches up to date. Please refresh the page."; toast('error', "Couldn't load the switches. Please refresh the page."); }
    else showLoading(LOAD_FAILED);
  });
});

// Log in
$('#login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('#email').value.trim(), password = $('#password').value;
  if (!email || !password) { setLoginMessage('Please type your email and password.'); return; }
  const btn = $('#login-btn');
  btn.disabled = true; btn.textContent = 'Logging in…'; setLoginMessage('');
  try {
    await signInWithEmailAndPassword(auth, email, password);
    $('#password').value = '';
  } catch (err) {
    setLoginMessage(authErrorMessage(err.code));
  } finally {
    btn.disabled = false; btn.textContent = 'Log in';
  }
});

// Forgot password
$('#forgot').addEventListener('click', async () => {
  const email = $('#email').value.trim();
  if (!email) { setLoginMessage('Type your email above first, then tap "Forgot password?" again.'); $('#email').focus(); return; }
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (err) {
    if (err.code === 'auth/network-request-failed' || err.code === 'auth/too-many-requests') { setLoginMessage(authErrorMessage(err.code)); return; }
  }
  // Same message either way, so the page never reveals which emails have an account.
  setLoginMessage('If that email has an account, a reset link is on its way. Check your inbox.', true);
});

// Log out
$('#logout').addEventListener('click', () => signOut(auth));

// Flip a switch
$('#list').addEventListener('click', e => {
  const sw = e.target.closest('.switch');
  if (!sw || !user) return;
  const id = sw.dataset.id;
  const goodie = GOODIES.find(g => g.id === id);
  applyToggle({
    id, on: !isOn(id), name: goodie.name,
    save: (gid, on) => {
      if (!navigator.onLine) return Promise.reject(new Error('offline'));
      // updatedAt: serverTimestamp() matters: if a timed-out save lands later, it makes the live
      // snapshot fire and put the switch right again.
      return withTimeout(setDoc(ref, { ...buildSavePayload(gid, on, user.uid, ADMIN_NAMES), updatedAt: serverTimestamp() }, { merge: true }), SAVE_LIMIT_MS);
    },
    setUi: setCard,
    notify: toast,
  });
});
