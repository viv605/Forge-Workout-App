// FORGE cloud accounts and sync. Browser uses only the public publishable key;
// Row Level Security is the security boundary. Never add a service-role key here.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://vzqpqwceaizjcojnbcdv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_wuDBpHqCpCKF_UZTZg8VQQ_X-1tOBgR";
const STORAGE_KEY = "forge-local-v1";
const BACKUP_PREFIX = "forge-device-backup-v1:";
const SCHEMA_VERSION = 1;
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const panel = document.getElementById("forgeCloudPanel");
let user = null;
let remoteUpdatedAt = null;
let lastSyncedSnapshot = null;
let syncTimer = null;
let pollTimer = null;
let busy = false;
let resolving = false;
let lastMessage = "";
let suppressLocalEvents = false;
let passwordRecoveryActive = false;
// Prevent the auth event and the form submit handler from running first-sync twice.
let onboardingUserId = null;
let initializedUserId = null;

const readLocal = () => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};
const snapshot = () => {
  const data = readLocal();
  return data ? JSON.stringify(data) : null;
};
const hasWorkoutData = data => !!data && (
  (Array.isArray(data.sessions) && data.sessions.length > 0) ||
  (Array.isArray(data.routines) && data.routines.length > 0) ||
  (Array.isArray(data.schedule) && data.schedule.length > 0)
);
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));
const setLocal = data => {
  suppressLocalEvents = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    lastSyncedSnapshot = JSON.stringify(data);
  } finally {
    suppressLocalEvents = false;
  }
};
const show = (message, type = "info") => {
  lastMessage = message;
  const status = panel?.querySelector("[data-cloud-status]");
  if (status) {
    status.textContent = message;
    status.dataset.type = type;
  }
};
const render = (html, message = "") => {
  if (!panel) return;
  panel.innerHTML = html;
  const status = panel.querySelector("[data-cloud-status]");
  if (status) {
    status.textContent = message || lastMessage || "Your account and workout data stay private to you.";
    status.dataset.type = "info";
  }
};
const authForm = (mode = "signin", message = "") => {
  const signingUp = mode === "signup";
  render(`
    <div class="forge-cloud-heading">
      <div><div class="field-label">FORGE ACCOUNT</div><h2>${signingUp ? "Create your account" : "Sign in to FORGE"}</h2></div>
      <span class="forge-cloud-state">CLOUD SYNC</span>
    </div>
    <p class="muted">Use your email and password to keep your workouts available across your devices.</p>
    <form id="forgeAuthForm" novalidate>
      <label class="field-label" for="forgeAuthEmail">EMAIL</label>
      <input class="search" id="forgeAuthEmail" type="email" autocomplete="email" maxlength="254" required placeholder="you@example.com">
      <label class="field-label" for="forgeAuthPassword">PASSWORD</label>
      <input class="search" id="forgeAuthPassword" type="password" autocomplete="${signingUp ? "new-password" : "current-password"}" minlength="8" required placeholder="At least 8 characters">
      <button class="primary full" id="forgeAuthSubmit" type="submit">${signingUp ? "CREATE ACCOUNT" : "SIGN IN"}</button>
    </form>
    <div class="forge-cloud-actions">
      <button class="text-btn" id="forgeAuthToggle" type="button">${signingUp ? "ALREADY HAVE AN ACCOUNT? SIGN IN" : "CREATE AN ACCOUNT"}</button>
      ${signingUp ? "" : '<button class="text-btn" id="forgeForgotPassword" type="button">FORGOT PASSWORD?</button>'}
    </div>
    <p class="forge-cloud-status" data-cloud-status role="status">${escapeHTML(message || "Your workouts remain on this device until you sign in and choose how to sync them.")}</p>
  `);
  panel.querySelector("#forgeAuthToggle").onclick = () => authForm(signingUp ? "signin" : "signup");
  panel.querySelector("#forgeForgotPassword")?.addEventListener("click", async () => {
    const email = panel.querySelector("#forgeAuthEmail").value.trim();
    if (!email) return show("Enter your email address first.", "error");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: location.origin + location.pathname
    });
    show(error ? error.message : "If that email has an account, a password-reset link has been sent.", error ? "error" : "success");
  });
  panel.querySelector("#forgeAuthForm").addEventListener("submit", async event => {
    event.preventDefault();
    const email = panel.querySelector("#forgeAuthEmail").value.trim();
    const password = panel.querySelector("#forgeAuthPassword").value;
    const button = panel.querySelector("#forgeAuthSubmit");
    if (password.length < 8) return show("Use a password with at least 8 characters.", "error");
    button.disabled = true;
    button.textContent = "PLEASE WAIT…";
    const result = signingUp
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })
      : await supabase.auth.signInWithPassword({ email, password });
    button.disabled = false;
    button.textContent = signingUp ? "CREATE ACCOUNT" : "SIGN IN";
    if (result.error) return show(result.error.message, "error");
    if (signingUp && !result.data.session) {
      show("Account created. Check your email to confirm the address, then return here to sign in.", "success");
      return;
    }
    if (result.data.user) await onSignedIn(result.data.user);
  });
};

const passwordRecoveryView = () => {
  render(`
    <div class="forge-cloud-heading"><div><div class="field-label">ACCOUNT RECOVERY</div><h2>Choose a new password</h2></div></div>
    <form id="forgePasswordRecoveryForm" novalidate>
      <label class="field-label" for="forgeNewPassword">NEW PASSWORD</label>
      <input class="search" id="forgeNewPassword" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters">
      <button class="primary full" type="submit">UPDATE PASSWORD</button>
    </form>
    <p class="forge-cloud-status" data-cloud-status role="status">Choose a new password for your FORGE account.</p>
  `);
  panel.querySelector("#forgePasswordRecoveryForm").addEventListener("submit", async event => {
    event.preventDefault();
    const password = panel.querySelector("#forgeNewPassword").value;
    if (password.length < 8) return show("Use a password with at least 8 characters.", "error");
    const button = panel.querySelector("#forgePasswordRecoveryForm button");
    button.disabled = true;
    const { error } = await supabase.auth.updateUser({ password });
    button.disabled = false;
    if (error) return show(error.message, "error");
    passwordRecoveryActive = false;
    const { data: { session } } = await supabase.auth.getSession();
    const activeUser = user || session?.user;
    if (activeUser) await onSignedIn(activeUser);
    else show("Password updated. You can continue using FORGE.", "success");
  });
};

const accountView = () => {
  render(`
    <div class="forge-cloud-heading">
      <div><div class="field-label">FORGE ACCOUNT</div><h2>Cloud account</h2></div>
      <span class="forge-cloud-state is-connected">CONNECTED</span>
    </div>
    <p class="forge-cloud-email">${escapeHTML(user?.email)}</p>
    <p class="muted">Your workout history is linked to this account. Sync runs automatically while you're online.</p>
    <div class="forge-cloud-sync-row"><span>Cloud sync</span><b id="forgeSyncLabel">Checking…</b></div>
    <button class="secondary full" id="forgeSyncNow" type="button">SYNC NOW</button>
    <button class="text-btn forge-cloud-signout" id="forgeSignOut" type="button">SIGN OUT</button>
    <p class="forge-cloud-status" data-cloud-status role="status">Your account data is protected by database row-level security.</p>
  `);
  panel.querySelector("#forgeSyncNow").onclick = () => syncNow(true);
  panel.querySelector("#forgeSignOut").onclick = signOut;
};

const migrationView = (localData, cloudRow) => {
  const localCount = localData?.sessions?.length || 0;
  const cloudCount = cloudRow?.data?.sessions?.length || 0;
  const localActive = localData?.active || null;
  const cloudActive = cloudRow?.data?.active || null;
  const activeConflict = !!(localActive && cloudActive && localActive.id !== cloudActive.id);
  resolving = true;
  render(`
    <div class="forge-cloud-heading"><div><div class="field-label">FIRST SYNC</div><h2>Choose your workout data</h2></div><span class="forge-cloud-state">ACTION NEEDED</span></div>
    <p class="muted">This device has ${localCount} completed workouts. Your cloud account has ${cloudCount}. Nothing will be overwritten until you choose.</p>
    ${activeConflict ? '<div class="forge-cloud-choice"><b>Two workouts are currently in progress</b><p>Choose which in-progress workout to keep. Completed workouts and routines from both copies will still be merged.</p><button class="primary full" id="forgeMergeKeepLocal" type="button">MERGE + KEEP THIS DEVICE’S ACTIVE WORKOUT</button><button class="secondary full" id="forgeMergeKeepCloud" type="button">MERGE + KEEP CLOUD ACTIVE WORKOUT</button></div>' : '<div class="forge-cloud-choice"><b>Merge both</b><p>Keep workouts and routines from this device and the cloud. Matching record IDs use the cloud copy. Any in-progress workout on this device is preserved when the cloud has none.</p><button class="primary full" id="forgeMergeData" type="button">MERGE WORKOUTS</button></div>'}
    <div class="forge-cloud-choice">
      <b>Use cloud data</b><p>Load the cloud copy on this device. Your current device data will first be backed up locally.</p>
      <button class="secondary full" id="forgeUseCloud" type="button">USE CLOUD DATA</button>
    </div>
    <p class="forge-cloud-status" data-cloud-status role="status">You can export a backup from Profile before continuing if you want an extra copy.</p>
  `);
  const performMerge = async activeSource => {
    const buttons = [...panel.querySelectorAll("button")];
    buttons.forEach(button => button.disabled = true);
    try {
      const merged = mergeDatabases(localData, cloudRow?.data, activeSource);
      await createOrUpdateCloud(merged, cloudRow?.updated_at ?? null);
      setLocal(merged);
      resolving = false;
      window.location.reload();
    } catch (error) {
      buttons.forEach(button => button.disabled = false);
      show(error.message || "Could not merge workout data. Nothing was replaced.", "error");
    }
  };
  panel.querySelector("#forgeMergeData")?.addEventListener("click", () => performMerge("local"));
  panel.querySelector("#forgeMergeKeepLocal")?.addEventListener("click", () => performMerge("local"));
  panel.querySelector("#forgeMergeKeepCloud")?.addEventListener("click", () => performMerge("cloud"));
  panel.querySelector("#forgeUseCloud").onclick = async () => {
    if (localData) {
      try { localStorage.setItem(BACKUP_PREFIX + user.id, JSON.stringify({ savedAt: new Date().toISOString(), data: localData })); }
      catch { return show("Could not create a local safety backup. Free some device storage and try again.", "error"); }
    }
    if (!cloudRow) return show("No cloud data was found. Choose Merge to upload this device's workouts.", "error");
    setLocal(cloudRow.data);
    remoteUpdatedAt = cloudRow.updated_at;
    lastSyncedSnapshot = JSON.stringify(cloudRow.data);
    resolving = false;
    accountView();
    show("Cloud workouts loaded on this device. Your previous local copy is backed up on this device.", "success");
    startPolling();
    window.location.reload();
  };
};
function mergeById(primary, secondary) {
  const result = [];
  const seen = new Set();
  for (const item of [...(Array.isArray(primary) ? primary : []), ...(Array.isArray(secondary) ? secondary : [])]) {
    const key = item?.id;
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    result.push(item);
  }
  return result;
}
function mergeDatabases(localData, cloudData, activeSource = "local") {
  if (!localData) return cloudData || {};
  if (!cloudData) return localData;
  const merged = { ...localData, ...cloudData };
  for (const field of ["sessions", "routines", "schedule"]) merged[field] = mergeById(cloudData[field], localData[field]);
  merged.exercises = mergeById(cloudData.exercises, localData.exercises);
  merged.achievements = [...new Set([...(cloudData.achievements || []), ...(localData.achievements || [])])];
  merged.favourites = [...new Set([...(cloudData.favourites || []), ...(localData.favourites || [])])];
  merged.profile = { ...(localData.profile || {}), ...(cloudData.profile || {}) };
  merged.coachProgram = { ...(localData.coachProgram || {}), ...(cloudData.coachProgram || {}) };
  const localActive = localData.active || null;
  const cloudActive = cloudData.active || null;
  merged.active = localActive && cloudActive
    ? (activeSource === "cloud" ? cloudActive : localActive)
    : (localActive || cloudActive);
  return merged;
}

async function fetchCloudRow() {
  const { data, error } = await supabase.from("forge_user_data")
    .select("user_id,data,schema_version,updated_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
async function createOrUpdateCloud(data, expectedUpdatedAt) {
  if (!user) throw new Error("Sign in before syncing.");
  if (expectedUpdatedAt) {
    const { data: updated, error } = await supabase.from("forge_user_data")
      .update({ data, schema_version: SCHEMA_VERSION })
      .eq("user_id", user.id)
      .eq("updated_at", expectedUpdatedAt)
      .select("updated_at")
      .maybeSingle();
    if (error) throw error;
    if (!updated) throw new Error("Your cloud copy changed on another device. Sync paused to prevent overwriting newer data.");
    remoteUpdatedAt = updated.updated_at;
  } else {
    const { data: inserted, error } = await supabase.from("forge_user_data")
      .insert({ user_id: user.id, data, schema_version: SCHEMA_VERSION })
      .select("updated_at")
      .single();
    if (error) throw error;
    remoteUpdatedAt = inserted.updated_at;
  }
  lastSyncedSnapshot = JSON.stringify(data);
}

async function syncNow(manual = false) {
  if (!user || busy || resolving) return;
  busy = true;
  const label = panel.querySelector("#forgeSyncLabel");
  if (label) label.textContent = "SYNCING…";
  try {
    const localData = readLocal();
    if (!localData) throw new Error("No local workout data was found.");
    const current = JSON.stringify(localData);
    const row = await fetchCloudRow();
    if (!row) {
      await createOrUpdateCloud(localData, null);
    } else if (remoteUpdatedAt && row.updated_at !== remoteUpdatedAt) {
      if (current !== lastSyncedSnapshot) {
        resolving = true;
        render(`
          <div class="forge-cloud-heading"><div><div class="field-label">SYNC CONFLICT</div><h2>Another device has newer data</h2></div></div>
          <p class="muted">FORGE paused syncing because both this device and the cloud changed. Choose which copy to keep. Your local data is still here.</p>
          <button class="secondary full" id="forgeTakeCloud" type="button">USE NEWER CLOUD COPY</button>
          <button class="danger full" id="forgeKeepLocal" type="button">REPLACE CLOUD WITH THIS DEVICE</button>
          <p class="forge-cloud-status" data-cloud-status role="status">No data has been overwritten.</p>
        `);
        panel.querySelector("#forgeTakeCloud").onclick = () => {
          setLocal(row.data); remoteUpdatedAt = row.updated_at; resolving = false;
          accountView(); show("Loaded the newer cloud copy.", "success"); window.location.reload();
        };
        panel.querySelector("#forgeKeepLocal").onclick = async () => {
          try {
            remoteUpdatedAt = row.updated_at;
            await createOrUpdateCloud(readLocal(), row.updated_at);
            resolving = false; accountView(); show("Cloud copy updated from this device.", "success");
          } catch (error) { show(error.message, "error"); }
        };
        return;
      }
      setLocal(row.data);
      remoteUpdatedAt = row.updated_at;
      window.location.reload();
      return;
    } else if (current !== lastSyncedSnapshot) {
      await createOrUpdateCloud(localData, row.updated_at);
    } else {
      remoteUpdatedAt = row.updated_at;
    }
    if (label) label.textContent = "UP TO DATE";
    if (manual) show("Workout data synced successfully.", "success");
  } catch (error) {
    if (label) label.textContent = "SYNC PAUSED";
    show(error.message || "Sync failed. Your local workouts are safe.", "error");
  } finally {
    busy = false;
  }
}
function queueSync() {
  if (!user || suppressLocalEvents || resolving) return;
  if (syncTimer) clearTimeout(syncTimer);
  const label = panel.querySelector("#forgeSyncLabel");
  if (label) label.textContent = "CHANGES WAITING";
  syncTimer = setTimeout(() => syncNow(false), 1400);
}
function startPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(() => {
    if (document.visibilityState === "visible") syncNow(false);
  }, 25000);
}
async function onSignedIn(nextUser) {
  if (initializedUserId === nextUser.id || onboardingUserId === nextUser.id) return;
  user = nextUser;
  onboardingUserId = nextUser.id;
  const localData = readLocal();
  accountView();
  show("Checking your cloud workout history…");
  try {
    const row = await fetchCloudRow();
    if (!row) {
      if (hasWorkoutData(localData)) {
        migrationView(localData, null);
        initializedUserId = nextUser.id;
      } else {
        const empty = localData || {};
        setLocal(empty);
        await createOrUpdateCloud(empty, null);
        accountView();
        show("Account connected. Your workouts will sync automatically.", "success");
        startPolling();
        initializedUserId = nextUser.id;
      }
      return;
    }
    remoteUpdatedAt = row.updated_at;
    if (localData && JSON.stringify(localData) !== JSON.stringify(row.data)) {
      migrationView(localData, row);
      initializedUserId = nextUser.id;
      return;
    }
    const cloudSnapshot = JSON.stringify(row.data);
    const needsReload = JSON.stringify(localData) !== cloudSnapshot;
    setLocal(row.data);
    remoteUpdatedAt = row.updated_at;
    lastSyncedSnapshot = cloudSnapshot;
    if (needsReload) {
      window.location.reload();
      return;
    }
    accountView();
    show("Cloud workouts loaded. Automatic sync is on.", "success");
    startPolling();
    initializedUserId = nextUser.id;
  } catch (error) {
    accountView();
    show("Could not load cloud data: " + (error.message || "connection error") + ". Your local workouts are unchanged.", "error");
  } finally {
    if (onboardingUserId === nextUser.id) onboardingUserId = null;
  }
}
async function signOut() {
  if (busy) return show("Wait for syncing to finish before signing out.", "error");
  if (snapshot() !== lastSyncedSnapshot) {
    await syncNow(true);
    if (snapshot() !== lastSyncedSnapshot) return show("Sync your latest changes before signing out. Your local data has not been cleared.", "error");
  }
  const { error } = await supabase.auth.signOut();
  if (error) return show(error.message, "error");
  if (pollTimer) clearInterval(pollTimer);
  user = null; remoteUpdatedAt = null; lastSyncedSnapshot = null;
  initializedUserId = null; onboardingUserId = null;
  // Prevent the next person using this browser from seeing the previous account's data.
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}

if (panel) authForm();
const originalSetItem = Storage.prototype.setItem;
Storage.prototype.setItem = function(key, value) {
  originalSetItem.call(this, key, value);
  if (this === localStorage && key === STORAGE_KEY) queueSync();
};
window.addEventListener("storage", event => {
  if (event.key === STORAGE_KEY && user) queueSync();
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && user) syncNow(false);
});
supabase.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY") {
    passwordRecoveryActive = true;
    setTimeout(async () => {
      const { data: { session } } = await supabase.auth.getSession();
      user = session?.user || null;
      passwordRecoveryView();
    }, 0);
  }
  if (!passwordRecoveryActive && event === "SIGNED_IN" && session?.user && session.user.id !== user?.id) {
    // Defer Supabase calls out of the auth callback to avoid locking the auth client.
    setTimeout(() => onSignedIn(session.user), 0);
  }
  if (event === "SIGNED_OUT") {
    user = null;
    initializedUserId = null;
    onboardingUserId = null;
    remoteUpdatedAt = null;
    lastSyncedSnapshot = null;
    if (pollTimer) clearInterval(pollTimer);
  }
});
const { data: { session } } = await supabase.auth.getSession();
if (session?.user) await onSignedIn(session.user);
