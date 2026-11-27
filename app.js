// Supabase URL and key are in config.js (loaded before this file).

/* Notes Vault - Stage 2: real Supabase login.
   PDF storage and signed download links come in Stage 3. */

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// ---------- Mock data ----------
const SUBJECTS = [
  { name: "C Programming",             tag: "C",   tint: "#86efac", icon: "M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" },
  { name: "Introduction to AI",        tag: "AI",  tint: "#c4b5fd", icon: "M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" },
  { name: "Computer System Architecture", tag: "CSA", tint: "#93c5fd", icon: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" },
  { name: "Fundamental and IT",        tag: "IT",  tint: "#a5b4fc", icon: "M4 5h16v11H4zM9 20h6M12 16v4" },
  { name: "Indian Knowledge System",   tag: "IKS", tint: "#fdba74", icon: "M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3zM8 8h7" },
  { name: "Environmental Study",       tag: "EVS", tint: "#6ee7b7", icon: "M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l8-8" }
];
const NOTES = [
  { id: 1, title: "C Programming",                subject: "C Programming",                desc: "Syllabus", pages: 6, size: "420 KB", file_path: "c-programming/syllabus.pdf" },
  { id: 2, title: "Introduction to AI",           subject: "Introduction to AI",           desc: "Syllabus", pages: 5, size: "380 KB", file_path: "ai/syllabus.pdf" },
  { id: 3, title: "Computer System Architecture", subject: "Computer System Architecture", desc: "Syllabus", pages: 6, size: "450 KB", file_path: "csa/syllabus.pdf" },
  { id: 4, title: "Fundamental and IT",           subject: "Fundamental and IT",           desc: "Syllabus", pages: 5, size: "400 KB", file_path: "fit/syllabus.pdf" },
  { id: 5, title: "Indian Knowledge System",      subject: "Indian Knowledge System",      desc: "Syllabus", pages: 4, size: "350 KB", file_path: "iks/syllabus.pdf" },
  { id: 6, title: "Environmental Study",          subject: "Environmental Study",          desc: "Syllabus", pages: 4, size: "340 KB", file_path: "evs/syllabus.pdf" }
];
const subj = (n) => SUBJECTS.find((s) => s.name === n) || SUBJECTS[0];

// ---------- State ----------
let filter = "All";
let query = "";
let pending = null; // note waiting for sign-in

// ---------- Views ----------
function showView(name) {
  $$(".view").forEach((v) => (v.hidden = v.id !== "view-" + name));
  $$(".dock button").forEach((b) => {
    if (b.dataset.view === name) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}
$$(".dock button").forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));
$("#openStudio").addEventListener("click", () => showView("studio"));

// ---------- Icons ----------
function icon(s, cls = "") {
  return `<span class="appicon ${cls}" style="--tint:${s.tint}"><svg viewBox="0 0 24 24"><path d="${s.icon}"/></svg></span>`;
}

// ---------- Home: subject tiles + PDF list ----------
function renderShowcase() {} // old row removed, kept so start code still works

function renderChips() { // draws the bento tiles
  const first = !renderChips.done; renderChips.done = true;
  const pop = first ? " pop" : "";
  $("#bento").innerHTML =
    `<div class="glass tile wide${pop}" style="--i:0"><span class="big">${NOTES.length}</span><div><b>PDFs in your vault</b><small>Free sign-in needed to download</small></div></div>` +
    SUBJECTS.map((s, i) => {
      const c = NOTES.filter((n) => n.subject === s.name).length;
      return `<button type="button" class="glass tile${pop}" data-f="${s.name}" aria-pressed="${s.name === filter}" style="--i:${i + 1}">
        ${icon(s, "sm")}<span><span class="tn">${s.name}</span><span class="tc">${c} PDF${c === 1 ? "" : "s"}</span></span></button>`;
    }).join("");
  $$("#bento button").forEach((b) => b.addEventListener("click", () => {
    filter = filter === b.dataset.f ? "All" : b.dataset.f;
    renderChips(); renderNotes();
    $("#notes").scrollIntoView({ behavior: "smooth", block: "center" });
  }));
}

function renderNotes() {
  const q = query.toLowerCase();
  const list = NOTES.filter((n) =>
    (filter === "All" || n.subject === filter) &&
    (n.title + " " + n.desc + " " + n.subject).toLowerCase().includes(q));
  $("#notes").innerHTML = list.map((n) => {
    const s = subj(n.subject);
    return `<div class="nrow"><span class="doc" style="--tint:${s.tint}"><b>PDF</b></span>
      <div class="rt"><h4>${n.title}</h4><p>${[n.desc, n.pages ? n.pages + " pages" : "", n.size].filter(Boolean).join(" \u00b7 ")}</p></div>
      <button type="button" class="dl" data-id="${n.id}" aria-label="Download ${n.title}"><svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg></button></div>`;
  }).join("");
  $("#notes").hidden = list.length === 0;
  $("#empty").hidden = list.length > 0;
  $("#clear").hidden = filter === "All";
  $("#listTitle").textContent = filter === "All" ? "All PDFs" : filter;
  $$("#notes .dl").forEach((b) =>
    b.addEventListener("click", () => requestDownload(NOTES.find((n) => n.id == b.dataset.id)))
  );
}
$("#search").addEventListener("input", (e) => { query = e.target.value; renderNotes(); });
$("#clear").addEventListener("click", () => { filter = "All"; renderChips(); renderNotes(); });

// top bar turns to glass when you scroll (large title -> compact bar)
window.addEventListener("scroll", () => $("#top").classList.toggle("scrolled", window.scrollY > 70), { passive: true });
$("#avatar").addEventListener("click", () => showView("account"));

// ---------- Subjects view ----------
function renderFolders() {
  $("#folders").innerHTML = SUBJECTS.map((s) => {
    const items = NOTES.filter((n) => n.subject === s.name);
    return `<div class="glass folder">${icon(s)}
      <div><h4>${s.name}</h4><ul>${items.map((n) => `<li>${n.desc}</li>`).join("") || "<li>No notes yet</li>"}</ul></div>
      <button type="button" data-s="${s.name}">Open ${s.name} notes</button></div>`;
  }).join("");
  $$("#folders button").forEach((b) =>
    b.addEventListener("click", () => { filter = b.dataset.s; renderChips(); renderNotes(); showView("home"); })
  );
}

// ---------- Supabase login ----------

const configured = !SUPABASE_ANON_KEY.startsWith("PASTE") && !SUPABASE_URL.startsWith("PASTE");
const sb = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const pageUrl = location.origin + location.pathname; // where email links bring the user back

let currentUser = null;
const getUser = () => currentUser;

function renderAccount() {
  const u = getUser();
  $("#accStatus").textContent = u ? "Signed in as " + u : "You are signed out.";
  $("#accBtn").textContent = u ? "Sign Out" : "Sign In";
  $("#avatar").classList.toggle("on", !!u);
}
const authMsg = (t) => ($("#authMsg").textContent = t);

if (sb) {
  sb.auth.getSession().then(({ data }) => { currentUser = data.session ? data.session.user.email : null; renderAccount(); });
  sb.auth.onAuthStateChange((event, session) => {
    currentUser = session ? session.user.email : null;
    renderAccount();
    if (event === "SIGNED_IN") {
      closeModal();
      if (pending) { const n = pending; pending = null; requestDownload(n); }
    }
  });
}

$("#accBtn").addEventListener("click", async () => {
  if (getUser()) { await sb.auth.signOut(); toast("Signed out"); }
  else openModal();
});

// ---------- Download gate ----------
async function requestDownload(note) {
  if (!sb) { toast("Add your Supabase details in config.js"); return; }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { pending = note; openModal(); return; }   // not signed in: ask to sign in first
  toast("Preparing download...");
  // 60-second private link from the notes-pdfs bucket
  const { data, error } = await sb.storage.from("notes-pdfs").createSignedUrl(note.file_path, 60, { download: note.title + ".pdf" });
  if (error || !data) { toast("PDF not found. Upload " + note.file_path); return; }
  const a = document.createElement("a");
  a.href = data.signedUrl; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
}

// ---------- Modal ----------
function openModal() { $("#overlay").hidden = false; $("#aEmail").focus(); }
function closeModal() { $("#overlay").hidden = true; }
$("#mClose").addEventListener("click", closeModal);
$("#overlay").addEventListener("click", (e) => { if (e.target.id === "overlay") closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
const creds = () => ({ email: $("#aEmail").value.trim(), password: $("#aPass").value });
const needKey = () => { if (!sb) { authMsg("Paste your Supabase key in app.js first."); return true; } return false; };

$("#authForm").addEventListener("submit", async (e) => {      // Sign in
  e.preventDefault();
  if (needKey()) return;
  authMsg("Signing in...");
  const { error } = await sb.auth.signInWithPassword(creds());
  authMsg(error ? error.message : "");
});
$("#mSignup").addEventListener("click", async () => {         // Create account
  if (needKey() || !$("#authForm").reportValidity()) return;
  authMsg("Creating account...");
  const { data, error } = await sb.auth.signUp({ ...creds(), options: { emailRedirectTo: pageUrl } });
  if (error) authMsg(error.message);
  else authMsg(data.session ? "" : "Check your email to confirm your account.");
});
$("#mMagic").addEventListener("click", async () => {          // Magic link
  if (needKey() || !$("#aEmail").reportValidity()) return;
  authMsg("Sending link...");
  const { error } = await sb.auth.signInWithOtp({ email: $("#aEmail").value.trim(), options: { emailRedirectTo: pageUrl } });
  authMsg(error ? error.message : "Magic link sent. Check your email.");
});

// ---------- Toast ----------
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2600);
}

// ---------- Glass & Motion settings ----------
const PRESETS = {
  liquid:  { blur: 24, opacity: 10, glow: 0.28 },
  frosted: { blur: 30, opacity: 5,  glow: 0.12 },
  aurora:  { blur: 24, opacity: 12, glow: 0.45 },
  perf:    { blur: 0,  opacity: 10, glow: 0.2 }
};
const DEFAULTS = { preset: "liquid", blur: 24, opacity: 10, glow: 0.28, speed: 100, orbs: true, lift: true, pulse: true };
let S = { ...DEFAULTS };
try { S = { ...DEFAULTS, ...JSON.parse(localStorage.getItem("nv_settings")) }; } catch (e) {}

function applySettings() {
  const r = document.documentElement.style, b = document.body.classList;
  r.setProperty("--blur-strength", S.blur + "px");
  r.setProperty("--glass-opacity", S.opacity / 100);
  r.setProperty("--border-glow", S.glow);
  r.setProperty("--anim-speed", 100 / S.speed);
  Object.keys(PRESETS).forEach((p) => b.toggle("preset-" + p, S.preset === p));
  b.toggle("no-orbs", !S.orbs); b.toggle("lift", S.lift); b.toggle("pulse", S.pulse);
  $("#rBlur").value = S.blur; $("#oBlur").textContent = S.blur + "px";
  $("#rOpacity").value = S.opacity; $("#oOpacity").textContent = S.opacity + "%";
  $("#rSpeed").value = S.speed; $("#oSpeed").textContent = S.speed + "%";
  $("#tOrbs").checked = S.orbs; $("#tLift").checked = S.lift; $("#tPulse").checked = S.pulse;
  $$("#presets button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.preset === S.preset));
  try { localStorage.setItem("nv_settings", JSON.stringify(S)); } catch (e) {}
}
$$("#presets button").forEach((x) => x.addEventListener("click", () => {
  const p = x.dataset.preset;
  S = { ...S, preset: p, ...PRESETS[p] }; applySettings();
}));
[["rBlur", "blur"], ["rOpacity", "opacity"], ["rSpeed", "speed"]].forEach(([id, key]) =>
  $("#" + id).addEventListener("input", (e) => { S[key] = +e.target.value; S.preset = "custom"; applySettings(); })
);
[["tOrbs", "orbs"], ["tLift", "lift"], ["tPulse", "pulse"]].forEach(([id, key]) =>
  $("#" + id).addEventListener("change", (e) => { S[key] = e.target.checked; applySettings(); })
);

// ---------- Load the notes list from Supabase (falls back to the sample list) ----------
async function loadNotes() {
  if (!sb) return;
  const { data, error } = await sb.from("notes").select("*").order("id");
  if (error || !data || !data.length) return;
  NOTES.splice(0, NOTES.length, ...data.map((r) => ({
    id: r.id, title: r.title, subject: r.subject, desc: r.description || "Syllabus",
    pages: r.pages, size: r.size, file_path: r.file_path
  })));
  renderChips(); renderNotes(); renderFolders();
}

/* Database setup (already run in the SQL Editor):
   notes table + RLS "select" policy for everyone (list is public),
   private bucket "notes-pdfs", storage policy: only role "authenticated" can read. */

// ---------- Start ----------
renderShowcase(); renderChips(); renderNotes(); renderFolders(); renderAccount(); applySettings();
showView("home");
loadNotes();
