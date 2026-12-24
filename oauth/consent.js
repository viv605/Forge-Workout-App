import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://vzqpqwceaizjcojnbcdv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_wuDBpHqCpCKF_UZTZg8VQQ_X-1tOBgR";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
const root = document.getElementById("consentRoot");
const authorizationId = new URLSearchParams(location.search).get("authorization_id");

function status(message, type = "") {
  const el = root.querySelector("[data-status]");
  if (!el) return;
  el.textContent = message;
  el.className = "status " + type;
}
function showError(message) {
  root.innerHTML = `
    <p class="eyebrow">CONNECTION NOT COMPLETED</p>
    <h1>We couldn't continue</h1>
    <p class="muted">${escapeHTML(message)}</p>
    <p class="status error">No access has been granted.</p>
  `;
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[char]));
}
function showLogin() {
  root.innerHTML = `
    <p class="eyebrow">FORGE ACCOUNT</p>
    <h1>Sign in to continue</h1>
    <p class="muted">Sign in with your FORGE account to review this connection request. If you don't have an account yet, create one in the FORGE app first.</p>
    <form id="consentLogin" novalidate>
      <label class="field-label" for="consentEmail">EMAIL</label>
      <input id="consentEmail" type="email" autocomplete="email" maxlength="254" required>
      <label class="field-label" for="consentPassword">PASSWORD</label>
      <input id="consentPassword" type="password" autocomplete="current-password" required>
      <button type="submit">SIGN IN</button>
    </form>
    <p class="status" data-status role="status">Your password is checked by Supabase Auth and is not shared with the requesting app.</p>
  `;
  root.querySelector("#consentLogin").addEventListener("submit", async event => {
    event.preventDefault();
    const button = root.querySelector("button");
    button.disabled = true;
    const email = root.querySelector("#consentEmail").value.trim();
    const password = root.querySelector("#consentPassword").value;
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    button.disabled = false;
    if (error) return status(error.message, "error");
    if (data.session) await loadAuthorizationDetails();
  });
}
async function loadAuthorizationDetails() {
  const { data: authDetails, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
  if (error || !authDetails) return showError(error?.message || "This authorisation request is invalid or expired.");
  if (!("authorization_id" in authDetails)) {
    if (authDetails.redirect_url) location.assign(authDetails.redirect_url);
    else showError("The authorisation response did not include a redirect destination.");
    return;
  }
  const clientName = authDetails.client?.name || "Unknown application";
  const redirectUri = authDetails.redirect_uri || "Not provided";
  const requestedScopes = String(authDetails.scope || "").split(" ").filter(Boolean);
  root.innerHTML = `
    <p class="eyebrow">REVIEW ACCESS REQUEST</p>
    <h1>Connect an app to FORGE?</h1>
    <p class="muted">Check who is requesting access before deciding. Only approve if you recognise the app and trust its publisher.</p>
    <div class="request-details">
      <div class="detail-row"><small>REQUESTING APP</small><b>${escapeHTML(clientName)}</b></div>
      <div class="detail-row"><small>REDIRECT ADDRESS</small><span>${escapeHTML(redirectUri)}</span></div>
      <div class="detail-row"><small>REQUESTED ACCOUNT SCOPES</small><span>${escapeHTML(requestedScopes.join(", ") || "No profile scopes requested")}</span></div>
    </div>
    <div class="permissions">
      <b>Read-only FORGE workout access</b>
      <p>This connection can read your own workout history, saved routines, schedule, progress and training preferences. It cannot create, edit or delete your FORGE workouts.</p>
    </div>
    <p class="consent-warning">Approving gives this app ongoing access until you revoke it. The app name and redirect address above must look familiar. If anything seems unexpected, deny the request.</p>
    <button id="approveAccess" type="button">APPROVE ACCESS</button>
    <button class="secondary" id="denyAccess" type="button">DENY ACCESS</button>
    <p class="status" data-status role="status">No access has been granted yet.</p>
  `;
  root.querySelector("#approveAccess").onclick = () => decide(true);
  root.querySelector("#denyAccess").onclick = () => decide(false);
}
async function decide(approve) {
  const buttons = [...root.querySelectorAll("button")];
  buttons.forEach(button => button.disabled = true);
  status(approve ? "Approving access…" : "Denying access…");
  const result = approve
    ? await supabase.auth.oauth.approveAuthorization(authorizationId)
    : await supabase.auth.oauth.denyAuthorization(authorizationId);
  if (result.error) {
    buttons.forEach(button => button.disabled = false);
    return status(result.error.message, "error");
  }
  if (!result.data?.redirect_url) return status("The authorisation response did not include a redirect destination.", "error");
  status(approve ? "Access approved. Returning to the requesting app…" : "Access denied. Returning…", "success");
  location.assign(result.data.redirect_url);
}

if (!authorizationId) {
  showError("Missing authorisation ID. Start the connection again from ChatGPT.");
} else {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.user) await loadAuthorizationDetails();
  else showLogin();
}
