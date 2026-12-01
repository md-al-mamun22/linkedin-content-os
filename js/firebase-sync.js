// Optional cloud sync (Firebase) — cross-device backup + future multi-user
// access. Falls back silently to localStorage-only if Firebase can't be
// reached or the user never signs in; nothing about the app breaks either way.
//
// Only these pieces of data are ever synced to the cloud: profile, ideas,
// drafts, plan, planPreview. The AI provider / API key (Settings tab) is
// NEVER sent anywhere — it stays local-only, same as before this feature.

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBgtT8MaTwUpDoon5G5YLRDrddMWfOpPIM",
  authDomain: "linkedin-content-os-2eea4.firebaseapp.com",
  projectId: "linkedin-content-os-2eea4",
  storageBucket: "linkedin-content-os-2eea4.firebasestorage.app",
  messagingSenderId: "572455305423",
  appId: "1:572455305423:web:132f5d941de39c6f2cb7ba"
};

const SYNC_KEYS = ["profile", "ideas", "drafts", "plan", "planPreview"];

let fbAuth = null;
let fbDb = null;
let currentUser = null;
let unsubscribeSnapshot = null;
let writeTimers = {};
let syncStatus = "offline"; // offline | synced | syncing | error

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function getLocal(key) {
  return Store["get" + capitalize(key)]();
}

// Keys whose latest local change has not been confirmed in the cloud yet.
// Kept in localStorage (never synced) so it survives a reload. A pull from the
// cloud must never overwrite a dirty key, otherwise a failed or still-pending
// write would be replaced by the older cloud copy and the new data (for
// example ideas you just approved) would silently disappear.
const DIRTY_KEY = "contentos_sync_dirty";

function getDirty() {
  try { return JSON.parse(localStorage.getItem(DIRTY_KEY) || "[]"); } catch (e) { return []; }
}
function setDirty(list) {
  if (list.length) localStorage.setItem(DIRTY_KEY, JSON.stringify(list));
  else localStorage.removeItem(DIRTY_KEY);
}
function markDirty(key) {
  const d = getDirty();
  if (!d.includes(key)) { d.push(key); setDirty(d); }
}
function clearDirty(key) {
  setDirty(getDirty().filter(k => k !== key));
}
function withoutDirty(data) {
  const dirty = getDirty();
  const out = {};
  Object.keys(data).forEach(k => { if (!dirty.includes(k)) out[k] = data[k]; });
  return out;
}

// The real (un-wrapped) save functions. Applying data that came FROM the cloud
// must use these, otherwise every pull looks like a local edit, gets written
// straight back to the cloud, comes back as a new snapshot and redraws the
// page again, forever (the page kept jumping back to the top).
const RAW_SAVE = {};

// Fingerprint of the last cloud data we applied; an identical snapshot is not news.
let lastAppliedSig = "";
function cloudSig(data) {
  return JSON.stringify(SYNC_KEYS.map(k => Object.prototype.hasOwnProperty.call(data, k) ? canon(data[k]) : undefined));
}

function setLocal(key, value) {
  if (value === undefined) return;
  if (value === null) {
    // The cloud says this key was cleared (for example an approved or
    // discarded plan preview), so clear it here too.
    if (key === "planPreview") localStorage.removeItem(STORE_KEYS.planPreview);
    return;
  }
  (RAW_SAVE[key] || Store["save" + capitalize(key)])(value);
}

function readAllLocal() {
  const out = {};
  SYNC_KEYS.forEach(k => { out[k] = getLocal(k); });
  return out;
}

function writeAllLocal(data) {
  SYNC_KEYS.forEach(k => {
    if (Object.prototype.hasOwnProperty.call(data, k)) setLocal(k, data[k]);
  });
}

// True when every synced key in `data` already matches what's stored
// locally — i.e. this snapshot is just the echo of our own write(s), not a
// real change from another device. Comparing content (instead of a
// suppress-the-next-event flag) is immune to multiple writes landing close
// together and producing more or fewer snapshot events than writes.
// Firestore hands maps back with their keys sorted, so plain JSON.stringify
// never matches our own stored copy. That made every echo of our own write look
// like "changed on another device" and redrew the page the moment a post
// finished generating, deleting the result. Compare with sorted keys instead.
function canon(v) {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === "object") {
    const o = {};
    Object.keys(v).sort().forEach(k => { if (v[k] !== undefined) o[k] = canon(v[k]); });
    return o;
  }
  return v;
}
function matchesLocal(data) {
  return SYNC_KEYS.every(k => {
    if (!Object.prototype.hasOwnProperty.call(data, k)) return true;
    return JSON.stringify(canon(data[k])) === JSON.stringify(canon(getLocal(k)));
  });
}

// Re-render the app in place instead of a full page reload. render() (in
// app.js) always reads fresh from Store/localStorage, so this is enough to
// reflect pulled-down cloud data — and unlike location.reload(), it can
// never re-trigger onAuthStateChanged and loop.
//
// Skipped while the user has a text field focused (e.g. editing Settings,
// which has no autosave): render() wipes and rebuilds the whole page, which
// would silently throw away whatever they're mid-typing the moment a
// background sync event (from this tab or another open tab/device) comes
// in. The data itself is already saved to Store either way — only the
// redraw is deferred until they're done editing (next click, tab switch,
// or save), so nothing is lost.
function refreshUI() {
  const active = document.activeElement;
  const isEditing = active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName);
  if (isEditing) return;
  // A post is being written: rebuilding the page now would delete the box the
  // result is about to appear in. The data is already saved locally.
  if (typeof AIJobs !== "undefined" && AIJobs.controllers.size > 0) {
    console.info("[sync] re-render skipped: AI is generating");
    return;
  }
  console.info("[sync] re-render because cloud data changed");
  if (typeof render === "function") render();
  else location.reload();
}

function userDocRef(uid) {
  return fbDb.collection("users").doc(uid);
}

function initFirebase() {
  try {
    if (typeof firebase === "undefined") return false;
    firebase.initializeApp(FIREBASE_CONFIG);
    fbAuth = firebase.auth();
    fbDb = firebase.firestore();
    return true;
  } catch (e) {
    console.warn("Firebase unavailable, continuing local-only:", e);
    return false;
  }
}

function wrapStoreForSync() {
  SYNC_KEYS.forEach(key => {
    const methodName = "save" + capitalize(key);
    const original = Store[methodName];
    RAW_SAVE[key] = original;
    Store[methodName] = function (value) {
      original(value);
      markDirty(key);
      scheduleCloudWrite(key, value);
    };
  });
  // Clearing the plan preview used to stay local-only, so the cloud kept the
  // old batch and brought it back on the next reload. Sync the clear as well.
  const originalClear = Store.clearPlanPreview;
  Store.clearPlanPreview = function () {
    originalClear();
    markDirty("planPreview");
    scheduleCloudWrite("planPreview", null);
  };
}

function scheduleCloudWrite(key, value) {
  if (!currentUser) return;
  clearTimeout(writeTimers[key]);
  setSyncStatus("syncing");
  const timer = setTimeout(() => {
    userDocRef(currentUser.uid).set(
      { [key]: value, updatedAt: firebase.firestore.FieldValue.serverTimestamp() },
      { merge: true }
    ).then(() => {
      // Only mark clean if no newer change to this key was queued meanwhile.
      if (writeTimers[key] === timer) clearDirty(key);
      setSyncStatus("synced");
    }).catch(e => {
      console.warn("Cloud sync write failed for", key, e);
      setSyncStatus("error");
    });
  }, 800);
  writeTimers[key] = timer;
}

function startListening() {
  if (unsubscribeSnapshot) unsubscribeSnapshot();
  unsubscribeSnapshot = userDocRef(currentUser.uid).onSnapshot(doc => {
    if (!doc.exists) return;
    // Local echo of our own pending write — the server confirmation follows.
    if (doc.metadata && doc.metadata.hasPendingWrites) return;
    const data = withoutDirty(doc.data());
    const sig = cloudSig(data);
    if (sig === lastAppliedSig) return;
    lastAppliedSig = sig;
    // Echo of our own write (or no real change) — nothing to do. Checking
    // actual content, instead of a one-shot "suppress the next event" flag,
    // avoids both missing a real external change and (worse) getting stuck
    // re-rendering in a loop when several of our own writes land close
    // together and produce a different number of snapshot events than writes.
    if (matchesLocal(data)) return;
    writeAllLocal(data);
    // Data changed from another device/tab — re-render so this tab reflects
    // it. A full page reload isn't needed (render() always reads fresh from
    // Store) and was causing a reload loop: a reload re-fires
    // onAuthStateChanged on every load, which re-pulls the same cloud data
    // and reloaded again, forever.
    refreshUI();
  }, e => {
    console.warn("Cloud sync listener error:", e);
    setSyncStatus("error");
  });
}

function handleSignedIn(user) {
  currentUser = user;
  setSyncStatus("syncing");
  renderSyncBar();
  const ref = userDocRef(user.uid);
  ref.get().then(doc => {
    if (doc.exists) {
      // Cloud already has data for this account — treat it as the source of
      // truth and pull it down onto this device. Only re-render if something
      // actually changed (this runs on every normal page load for an
      // already-signed-in user, not just real cross-device updates).
      const data = withoutDirty(doc.data());
      const changed = !matchesLocal(data);
      lastAppliedSig = cloudSig(data);
      writeAllLocal(data);
      // Local changes the cloud never received (failed or interrupted write):
      // push them up instead of letting the older cloud copy overwrite them.
      getDirty().forEach(k => {
        if (k === "planPreview" && getLocal(k) === null) scheduleCloudWrite(k, null);
        else scheduleCloudWrite(k, getLocal(k));
      });
      startListening();
      setSyncStatus("synced");
      if (changed) refreshUI();
    } else {
      // First time this account has signed in — seed the cloud with
      // whatever is already on this device.
      const localData = readAllLocal();
      ref.set({ ...localData, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
        .then(() => {
          startListening();
          setSyncStatus("synced");
          renderSyncBar();
        })
        .catch(e => {
          console.warn("Could not seed cloud sync:", e);
          setSyncStatus("error");
        });
    }
  }).catch(e => {
    console.warn("Could not reach cloud sync:", e);
    setSyncStatus("error");
    renderSyncBar();
  });
}

function handleSignedOut() {
  currentUser = null;
  if (unsubscribeSnapshot) { unsubscribeSnapshot(); unsubscribeSnapshot = null; }
  setSyncStatus("offline");
  renderSyncBar();
}

function signIn() {
  if (!fbAuth) return;
  setSyncStatus("syncing");
  renderSyncBar();
  const provider = new firebase.auth.GoogleAuthProvider();
  fbAuth.signInWithPopup(provider).catch(e => {
    console.warn("Sign-in failed:", e);
    setSyncStatus("offline");
    renderSyncBar();
  });
}

function signOutUser() {
  if (!fbAuth) return;
  fbAuth.signOut();
}

function setSyncStatus(s) {
  syncStatus = s;
  renderSyncBar();
}

function renderSyncBar() {
  const bar = document.getElementById("sync-bar");
  if (!bar) return;
  bar.innerHTML = "";

  const dot = document.createElement("span");
  dot.className = "sync-dot" + (syncStatus === "error" ? " offline" : syncStatus === "syncing" ? " syncing" : "");
  bar.appendChild(dot);

  const label = document.createElement("span");
  if (currentUser) {
    label.textContent = currentUser.email || "Signed in";
  } else if (syncStatus === "error") {
    label.textContent = "Sync unavailable — saved on this device only";
  } else {
    label.textContent = "Saved on this device only";
  }
  bar.appendChild(label);

  const btn = document.createElement("button");
  if (currentUser) {
    btn.className = "secondary";
    btn.textContent = "Sign out";
    btn.onclick = signOutUser;
  } else {
    btn.textContent = "Sign in with Google";
    btn.onclick = signIn;
  }
  bar.appendChild(btn);
}

(function boot() {
  renderSyncBar();
  if (!initFirebase()) {
    setSyncStatus("offline");
    return;
  }
  wrapStoreForSync();
  fbAuth.onAuthStateChanged(user => {
    if (user) handleSignedIn(user);
    else handleSignedOut();
  });
})();
