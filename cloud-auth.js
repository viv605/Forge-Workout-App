// FORGE cloud accounts and sync. Browser uses only the public publishable key;
// Row Level Security is the security boundary. Never add a service-role key here.
import { canonical, decide, merge, activeConflict, removesHistory } from "./sync-engine.js";

const SUPABASE_URL = "https://vzqpqwceaizjcojnbcdv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_wuDBpHqCpCKF_UZTZg8VQQ_X-1tOBgR";
const STORAGE_KEY = "forge-local-v1";
const BACKUP_PREFIX = "forge-device-backup-v1:";
const SCHEMA_VERSION = 1;
const OWNER_KEY = "forge-sync-owner-v1";
const panel = document.getElementById("forgeCloudContent");
const syncStatus = document.getElementById("forgeCloudStatus");
const syncError = document.getElementById("forgeCloudError");
let supabase;
let user = null;
let epoch = 0;
let lastSynced = null;
let busy = false;
let queued = false;
let review = null;
let syncTimer, pollTimer;
let passwordRecoveryActive = false;
let firstSave = false;
let connecting = false;

function readLocal() {
  if (forgeStore.unsaved) throw Error("Save or export your pending device changes before syncing.");
  if (!forgeStore.current()) throw Error("Another tab changed this device. Reopen FORGE before editing.");
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return null;
  const data = JSON.parse(raw);
  window.forgeValidateData(data);
  return data;
}
function owner() {
  return JSON.parse(localStorage.getItem(OWNER_KEY) || "null");
}
function bindAccount(revision) {
  localStorage.setItem(OWNER_KEY, JSON.stringify({ id: user.id, revision }));
}
function status(label, message, state, detail = message) {
  const field = panel.querySelector("#forgeSyncLabel");
  if (field) {
    field.textContent = label;
    field.dataset.state = state;
  }
  setSyncNote(message, state);
  show(detail, state === "ok" ? "success" : state === "error" ? "error" : "info");
}
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
}[c]));
const show = (message, type = "info") => {
  // Keep the live regions mounted when the list of choices is replaced.
  const error = type === "error";
  const target = error ? syncError : syncStatus;
  const other = error ? syncStatus : syncError;
  if (other.textContent) other.textContent = "";
  target.dataset.type = type;
  if (target.textContent !== message) target.textContent = message;
};
const render = (html, message = "") => {
  if (!panel) return;
  const restore = panel.contains(document.activeElement);
  panel.innerHTML = html;
  show(message);
  const heading = panel.querySelector("h2");
  if (heading) {
    heading.tabIndex = -1;
    // A background refresh must never pull focus away from the workout.
    if (restore) heading.focus();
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
  `, message || "Your workouts remain on this device until you sign in and choose how to sync them.");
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
  `, "Choose a new password for your FORGE account.");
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
  `);
  panel.querySelector("#forgeSyncNow").onclick = () => syncNow();
  panel.querySelector("#forgeSignOut").onclick = signOut;
  recoveryButtons();
};

// Keep the last pre-decision pair separate from manual snapshots and the
// legacy device backup. Both files can be imported by Profile → Import backup.
function recoveryButtons() {
  const entries = [
    [BACKUP_PREFIX + user.id, "data", "earlier device"],
    ["forge-signed-out-safety-v1:" + user.id, "data", "last safety snapshot"],
    ["forge-sync-recovery-v1:" + user.id, "device", "pre-sync device"],
    ["forge-sync-recovery-v1:" + user.id, "cloud", "pre-sync cloud"]
  ];
  for (const [key, field, name] of entries) {
    let backup;
    try { backup = JSON.parse(localStorage.getItem(key)); } catch { continue; }
    const data = backup?.[field];
    if (!data?.sessions) continue;
    const button = document.createElement("button");
    button.className = "secondary full";
    button.type = "button";
    button.textContent = "Export " + name + " copy · " + data.sessions.length + " workouts · " +
      new Date(backup.savedAt).toLocaleDateString();
    button.onclick = () => {
      const file = { app: "FORGE", version: 1, exportedAt: backup.savedAt, data };
      const url = URL.createObjectURL(new Blob([JSON.stringify(file)], {type:"application/json"}));
      const link = document.createElement("a");
      link.href = url;
      link.download = "forge-" + name.replaceAll(" ", "-") + ".json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    };
    panel.appendChild(button);
  }
}

// Distinguish two histories even when their workout counts happen to match.
function historyPreview(data, other, label) {
  const peer = new Map(other.sessions.filter(s => s.id).map(s => [s.id, s]));
  const differences = data.sessions.filter(session =>
    !peer.has(session.id) || canonical(peer.get(session.id)) !== canonical(session));
  if (!differences.length) return "";
  const sample = differences.slice(-3).reverse().map(session => {
    const checked = session.exercises.reduce((n, entry) => n + entry.sets.filter(set => set.done).length, 0);
    return "<p>" + escapeHTML(session.date || "Undated") + " · " +
      escapeHTML(session.name || "Workout") + " · " + checked + (checked === 1 ? " set" : " sets") + " checked</p>";
  }).join("");
  return '<div class="forge-cloud-choice"><b>' + label + " · " + differences.length +
    " new or different</b>" + sample + (differences.length > 3 ? "<p>Showing three workouts</p>" : "") + "</div>";
}

function reviewCopies(local, row, changed = false) {
  const cloud = row?.data;
  const conflict = cloud && activeConflict(local, cloud);
  const historyMessages = [];
  if (cloud && removesHistory(cloud, local)) {
    historyMessages.push("Some workouts in the cloud copy are missing from this device. Merging will bring them back to this device. To intentionally remove them from the cloud, choose Replace cloud with device.");
  }
  if (cloud && removesHistory(local, cloud)) {
    historyMessages.push("Some workouts on this device are missing from the cloud copy. Merging will add them to the cloud. To intentionally replace this device with the cloud copy, choose Replace device with cloud.");
  }
  const historyNotice = historyMessages.length
    ? '<div class="forge-cloud-choice"><b>Workout history differs</b>' + historyMessages.map(message => '<p>' + message + '</p>').join("") + '</div>'
    : "";
  const unlinkedNotice = !owner()?.revision
    ? '<div class="forge-cloud-choice"><b>Check this device first</b><p>This device’s workout data is not yet linked to a confirmed cloud revision. Before merging or uploading, make sure these workouts and routines belong to the account shown here. A shared browser profile can contain another person’s data.</p></div>'
    : "";
  const prompt = { local: canonical(local), revision: row?.updated_at ?? null };
  review = prompt;
  render(`
    <div class="forge-cloud-heading"><h2>Review sync</h2><span class="forge-cloud-state">PAUSED</span></div>
    <p class="forge-cloud-email">${escapeHTML(user.email)}</p>
    <p class="muted">This device has ${local.sessions.length} completed workout${local.sessions.length === 1 ? "" : "s"}. Your cloud account has ${cloud?.sessions.length || 0}.</p>
    ${unlinkedNotice}
    ${historyNotice}
    ${cloud ? historyPreview(local, cloud, "Device") + historyPreview(cloud, local, "Cloud") : ""}
    <div class="forge-cloud-choice">
      <b>${cloud ? "Merge workouts" : "Connect this device"}</b>
      <p id="forgeMergeHelp">${cloud ? "Keep workouts from both copies. For matching records and preferences, choose which version wins." : "Upload your local workouts and settings to this account."}
        ${conflict ? "Both copies have an active workout. Your choice also selects which one to keep." : ""}</p>
      <button class="primary full" id="forgeMergeData" aria-describedby="forgeMergeHelp" type="button">${cloud ? "MERGE · PREFER DEVICE" : "UPLOAD THIS DEVICE"}</button>
      ${cloud ? '<button class="secondary full" id="forgeMergeCloud" aria-describedby="forgeMergeHelp" type="button">MERGE · PREFER CLOUD</button>' : ""}
    </div>
    ${cloud ? `<div class="forge-cloud-choice"><b>Replace a copy</b>
      <p id="forgeReplaceHelp">Only use this to discard changes or confirm a deletion. FORGE saves both versions here before replacing one. Export older recovery files first.</p>
      <button class="secondary full" id="forgeUseCloud" aria-describedby="forgeReplaceHelp" type="button">REPLACE DEVICE WITH CLOUD</button>
      <button class="secondary full" id="forgeUseDevice" aria-describedby="forgeReplaceHelp" type="button">REPLACE CLOUD WITH DEVICE</button></div>` : ""}
    <button class="text-btn" id="forgeRefresh" type="button">RECHECK BOTH COPIES</button>
  `);
  const choose = async action => {
    if (review !== prompt || busy) return;
    if (action === "take" || action === "push") {
      const destination = action === "take" ? "this device" : "the cloud";
      if (!await window.forgeConfirm("Replace all workouts and settings on " + destination + " with the other copy?", {
        title: "Replace data on " + destination + "?", confirmLabel: action === "take" ? "REPLACE DEVICE COPY" : "REPLACE CLOUD COPY", danger: true
      })) return;
    }
    if (review === prompt) return syncNow({ prompt, action });
  };
  panel.querySelector("#forgeMergeData").onclick = () => choose("device");
  if (cloud) {
    panel.querySelector("#forgeMergeCloud").onclick = () => choose("cloud");
    panel.querySelector("#forgeUseCloud").onclick = () => choose("take");
    panel.querySelector("#forgeUseDevice").onclick = () => choose("push");
  }
  panel.querySelector("#forgeRefresh").onclick = () => syncNow({ refresh: true });
  recoveryButtons();
  status("PAUSED", changed ? "Data changed · Review the latest copies in Profile" : "Sync paused · Review copies in Profile", "review");
}

async function fetchRow(id) {
  const { data, error } = await supabase.from("forge_user_data")
    .select("user_id,data,schema_version,updated_at").eq("user_id", id).maybeSingle();
  if (error) throw error;
  if (data) {
    if (data.user_id !== id || !data.updated_at || data.schema_version !== SCHEMA_VERSION) {
      throw Error("Unexpected cloud record. Sync paused.");
    }
    window.forgeValidateData(data.data);
  }
  return data;
}

async function upload(id, data, revision) {
  const table = supabase.from("forge_user_data");
  const values = { data, schema_version: SCHEMA_VERSION };
  const result = revision
    ? await table.update(values).eq("user_id", id).eq("updated_at", revision).select("updated_at").maybeSingle()
    : await table.insert({ ...values, user_id: id }).select("updated_at").single();
  if (result.error) throw result.error;
  if (!result.data?.updated_at) throw Error("Cloud copy changed. Recheck both copies.");
  return result.data.updated_at;
}

// One request at a time. Never reuse a captured device copy across a network
// wait without comparing it to the current store before a destructive step.
async function syncNow({ prompt, action, refresh } = {}) {
  if (!user || passwordRecoveryActive || (review && !prompt && !refresh)) return;
  if (busy) { queued = true; return; }
  const run = epoch, id = user.id;
  busy = true;
  queued = false;
  clearTimeout(syncTimer);
  status("SYNCING", "Checking cloud sync…", "waiting");
  try {
    const row = await fetchRow(id);
    if (run !== epoch) return;
    const local = readLocal();
    const binding = owner();
    if (binding?.id !== id) throw Error("Account changed. Reopen FORGE.");
    const revision = row?.updated_at ?? null;
    const before = canonical(local);
    const plan = decide(local, row, binding.revision, lastSynced);
    // Only auto-create a row for edits started on a previously empty,
    // connected device. Pre-existing device data always needs a choice.
    if (row) firstSave = false;
    if (plan === "empty") {
      firstSave = !binding.revision;
      status("READY", "Connected · Ready for your first workout", "ok");
      return;
    }
    let next = local;
    if (prompt && (prompt.revision !== revision || prompt.local !== before)) {
      if (local) return reviewCopies(local, row, true);
      throw Error("Device data changed. Reopen FORGE.");
    }
    if (prompt) {
      next = action === "take" ? row.data : action === "push" ? local : merge(local, row?.data, action);
      window.forgeValidateData(next);
      if (row) {
        // Refuse to replace anything if the backup cannot be persisted.
        localStorage.setItem("forge-sync-recovery-v1:" + id, JSON.stringify({
          savedAt: new Date().toISOString(), device: local, cloud: row.data
        }));
      }
    } else if (plan === "review" && !firstSave) {
      return reviewCopies(local, row);
    } else if (plan === "download") {
      next = row.data;
    }
    const target = canonical(next);
    const needsWrite = !row || target !== canonical(row.data);
    let confirmed = revision;
    if (needsWrite) {
      confirmed = await upload(id, next, revision);
      if (run !== epoch) return;
      // A write receipt alone cannot establish that the workout reached this account.
      // Read back the exact revision before binding it or replacing the device copy.
      const verified = await fetchRow(id);
      if (run !== epoch) return;
      if (!verified || verified.updated_at !== confirmed || canonical(verified.data) !== target) {
        throw Error("Could not verify the cloud copy. Your device copy is still here. Export a backup and recheck sync.");
      }
    }
    const latest = readLocal();
    if (owner()?.id !== id) throw Error("Account changed. Reopen FORGE.");
    if (canonical(latest) !== before) {
      if (target !== before) {
        // A merge completed remotely during another edit. Never overwrite
        // that edit or mark it as having been included in the merge.
        return reviewCopies(latest, {data: next, updated_at: confirmed}, true);
      }
      queued = true;
    }
    if (target !== before) forgeStore.write(JSON.stringify(next), false);
    firstSave = false;
    bindAccount(confirmed);
    lastSynced = target;
    if (review) { review = null; accountView(); }
    if (target !== before) { window.location.reload(); return; }
    if (queued) status("WAITING", "Saved on device · Sync pending", "waiting");
    else {
      const count = next.sessions.length;
      const date = next.sessions.reduce((last, session) =>
        /^\d{4}-\d{2}-\d{2}$/.test(session.date) && session.date > last ? session.date : last, "");
      const summary = count + (count === 1 ? " workout" : " workouts") + (date ? " · Latest " + date : "");
      status("SYNCED", "Synced · " + summary + " · " + new Date(confirmed).toLocaleString(), "ok");
    }
  } catch (error) {
    if (run !== epoch) return;
    status("PAUSED", navigator.onLine === false ? "Offline · Saved on device" : "Sync paused · Check Profile",
      "error", error.message || "Sync failed. Try again when online.");
  } finally {
    if (run === epoch) {
      busy = false;
      if (queued && !review) queueSync();
    }
  }
}

function queueSync() {
  if (!user || passwordRecoveryActive) return;
  if (busy) queued = true;
  if (review) {
    status("PAUSED", "Saved on device · Review sync in Profile", "review");
    return;
  }
  clearTimeout(syncTimer);
  status("WAITING", navigator.onLine === false ? "Offline · Saved on device" : "Saved on device · Sync pending", "waiting");
  syncTimer = setTimeout(() => syncNow(), 1000);
}

function disconnect() {
  epoch++;
  user = lastSynced = review = null;
  busy = queued = firstSave = false;
  clearTimeout(syncTimer);
  clearInterval(pollTimer);
  forgeStore.canReset = false;
}

function signedOut() {
  disconnect();
  authForm();
  const linked = !!owner();
  forgeStore.canReset = !linked;
  setSyncNote(linked ? "Sync paused · Sign back in to your account" : "Device only · Sign in to sync", "waiting");
}

async function onSignedIn(nextUser) {
  if (user?.id === nextUser.id || passwordRecoveryActive) return;
  disconnect();
  const binding = owner();
  if (binding && binding.id !== nextUser.id) {
    render('<h2>Different account on this device</h2><p class="muted">Sign out and reconnect the original account to sync its workouts first.</p><button class="secondary full" id="switchAccount">SIGN OUT</button>');
    panel.querySelector("#switchAccount").onclick = () => supabase.auth.signOut();
    setSyncNote("Account mismatch · Sync paused", "error");
    return;
  }
  user = nextUser;
  accountView();
  try {
    if (!binding) bindAccount(null);
  } catch {
    user = null;
    status("PAUSED", "Sync paused · Free device storage and reopen FORGE", "error");
    return;
  }
  pollTimer = setInterval(() => {
    if (document.visibilityState === "visible" && !busy && !review) syncNow();
  }, 25000);
  return syncNow();
}

async function signOut() {
  if (busy || review) return show("Finish syncing before signing out.", "error");
  if (!user || forgeStore.unsaved || !forgeStore.current()) {
    return show("Device changes are unresolved. Export a backup before leaving.", "error");
  }
  const id = user.id;
  const saved = canonical(readLocal());
  if (saved !== lastSynced && saved !== "null") {
    await syncNow();
    if (!user || user.id !== id || review || canonical(readLocal()) !== lastSynced) {
      return show("Sync your latest changes before signing out.", "error");
    }
  }
  const expected = canonical(readLocal());
  busy = true;
  try {
    // Keep the manual safety copy available to this account only in the UI.
    const safety = localStorage.getItem("forge-local-safety-backup-v1");
    if (safety) {
      const copy = JSON.parse(safety);
      localStorage.setItem("forge-signed-out-safety-v1:" + id, JSON.stringify({ ...copy, savedAt: copy.createdAt }));
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    if (owner()?.id !== id || canonical(readLocal()) !== expected) {
      return show("Edits made during sign-out remain here. Sign back in to sync.", "error");
    }
    forgeStore.write(null, false);
    localStorage.removeItem("forge-last-export-v1");
    localStorage.removeItem("forge-local-safety-backup-v1");
    localStorage.removeItem("forge-pre-restore-v1");
    localStorage.removeItem(OWNER_KEY);
    window.location.reload();
  } catch (error) {
    show(error.message || "Could not sign out.", "error");
  } finally {
    busy = false;
  }
}

window.addEventListener("forge-save", queueSync);
window.addEventListener("forge-save-failed", () => {
  clearTimeout(syncTimer);
  if (user) status("UNSAVED", "Storage write failed · Export a backup before leaving", "error");
});
window.addEventListener("storage", event => {
  if ((event.key === STORAGE_KEY || event.key === null) && !forgeStore.current()) {
    disconnect();
    render("<h2>Device data changed</h2><p>Another tab updated this device. Reopen FORGE before editing.</p>");
    setSyncNote("Data changed in another tab · Reopen FORGE", "error");
    if (!forgeStore.unsaved) window.location.reload();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && !busy) syncNow();
});
window.addEventListener("offline", () => {
  if (user && !forgeStore.unsaved) status("OFFLINE", "Offline · Saved on device", "waiting");
});
window.addEventListener("online", () => {
  if (user) return syncNow({ refresh: true });
  return connect(true);
});

async function connect(retry = false) {
  if (connecting) return;
  connecting = true;
  try {
    // Reuse an initialized client when only session restoration failed. If the
    // module import failed, retry it with a fresh URL to bypass a cached error.
    if (!supabase) {
      const source = "https://esm.sh/@supabase/supabase-js@2";
      const { createClient } = await import(retry ? source + "?retry=" + Date.now() : source);
      supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
        global: { fetch: (url, options) => fetch(url, { ...options, cache: "no-store" }) }
      });
      supabase.auth.onAuthStateChange((event, session) => {
        if (event === "PASSWORD_RECOVERY") {
          disconnect();
          passwordRecoveryActive = true;
          passwordRecoveryView();
        } else if (event === "SIGNED_OUT") {
          passwordRecoveryActive = false;
          signedOut();
        } else if (event === "SIGNED_IN" && !passwordRecoveryActive && session?.user && session.user.id !== user?.id) {
          const ticket = epoch;
          setTimeout(() => {
            if (ticket === epoch) onSignedIn(session.user);
          }, 0);
        }
      });
    }
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!passwordRecoveryActive) {
      if (session?.user) await onSignedIn(session.user);
      else signedOut();
    }
  } catch {
    setSyncNote("Cloud unavailable · Saved on device", "waiting");
    render('<h2>Cloud unavailable</h2><p>Workouts still save on this device. Reopen FORGE when online to reconnect.</p><button class="secondary full" id="retryCloud">RECONNECT</button>');
    panel.querySelector("#retryCloud").onclick = () => connect(true);
  } finally {
    connecting = false;
  }
}
await connect();
