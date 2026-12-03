// Supabase URL and key are in config.js (loaded before this file).

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// ---------- Fallback Data ----------
const SUBJECTS = [
  { name: "C Programming",              tag: "C",   tint: "#16a34a", icon: "M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" },
  { name: "Introduction to AI",         tag: "AI",  tint: "#7c3aed", icon: "M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" },
  { name: "Computer System Architecture", tag: "CSA", tint: "#2563eb", icon: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" },
  { name: "Fundamental and IT",         tag: "IT",  tint: "#4f46e5", icon: "M4 5h16v11H4zM9 20h6M12 16v4" },
  { name: "Indian Knowledge System",    tag: "IKS", tint: "#ea580c", icon: "M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3zM8 8h7" },
  { name: "Environmental Study",        tag: "EVS", tint: "#059669", icon: "M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l8-8" }
];

const NOTES = [
  { id: 1, title: "C Programming",                subject: "C Programming",                desc: "Syllabus", pages: 6, size: "420 KB", file_path: "c-programming/syllabus.pdf" },
  { id: 2, title: "Introduction to AI",           subject: "Introduction to AI",           desc: "Syllabus", pages: 5, size: "380 KB", file_path: "ai/syllabus.pdf" },
  { id: 3, title: "Computer System Architecture", subject: "Computer System Architecture", desc: "Syllabus", pages: 6, size: "450 KB", file_path: "csa/syllabus.pdf" },
  { id: 4, title: "Fundamental and IT",           subject: "Fundamental and IT",           desc: "Syllabus", pages: 5, size: "400 KB", file_path: "fit/syllabus.pdf" },
  { id: 5, title: "Indian Knowledge System",      subject: "Indian Knowledge System",      desc: "Syllabus", pages: 4, size: "350 KB", file_path: "iks/syllabus.pdf" },
  { id: 6, title: "Environmental Study",          subject: "Environmental Study",          desc: "Syllabus", pages: 4, size: "340 KB", file_path: "evs/syllabus.pdf" }
];

const subj = (name) => SUBJECTS.find((s) => s.name === name) || SUBJECTS[0];
const esc = (str = "") =>
  String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

// ---------- State ----------
let filter = "All";
let query = "";
let pendingAction = null;

// ---------- Starting Intro Animation ----------
let splashTimer;
function runSplash(duration = 820) {
  const el = $("#splash");
  if (!el) return;
  clearTimeout(splashTimer);
  el.hidden = false;
  el.classList.remove("hide");

  const inner = el.querySelector(".splash-inner");
  const bar = el.querySelector(".splash-bar span");
  const ring = el.querySelector(".splash-pulse");
  [inner, bar, ring].forEach((node) => {
    if (!node) return;
    node.style.animation = "none";
    void node.offsetWidth;
    node.style.animation = "";
  });

  splashTimer = setTimeout(() => {
    el.classList.add("hide");
    setTimeout(() => {
      if (el.classList.contains("hide")) el.hidden = true;
    }, 380);
  }, duration);
}

// ---------- Navigation ----------
function showView(name) {
  $$(".view").forEach((v) => {
    v.hidden = v.id !== "view-" + name;
  });
  $$(".bottom-bar [data-view]").forEach((btn) => {
    if (btn.classList.contains("nav-item")) {
      if (btn.dataset.view === name) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    }
  });
  window.scrollTo({ top: 0, behavior: "instant" });
}

$$(".bottom-bar [data-view]").forEach((btn) => {
  btn.addEventListener("click", () => showView(btn.dataset.view));
});
$("#openStudio").addEventListener("click", () => showView("studio"));
$("#avatar").addEventListener("click", () => showView("account"));

window.addEventListener("scroll", () => {
  $("#top").classList.toggle("scrolled", window.scrollY > 12);
}, { passive: true });

// ---------- Expandable Search ----------
$("#searchToggle").addEventListener("click", () => {
  const drawer = $("#searchDrawer");
  const isOpen = !drawer.hidden;
  drawer.hidden = isOpen;
  $("#searchToggle").setAttribute("aria-expanded", String(!isOpen));
  if (!isOpen) {
    $("#search").focus();
  } else {
    query = "";
    $("#search").value = "";
    $("#clearSearch").hidden = true;
    renderNotes();
  }
});

$("#search").addEventListener("input", (e) => {
  query = e.target.value;
  $("#clearSearch").hidden = query.length === 0;
  renderNotes();
});

$("#clearSearch").addEventListener("click", () => {
  query = "";
  $("#search").value = "";
  $("#clearSearch").hidden = true;
  $("#search").focus();
  renderNotes();
});

// ---------- Homescreen & View Renderers ----------
function renderSpotlight() {
  $("#spotCount").textContent = String(NOTES.length);
  $("#subjectMeta").textContent = `${SUBJECTS.length} subjects`;
  $("#spotStatus").textContent = currentUser
    ? `Signed in as ${currentUser}`
    : "Sign in once to preview & download";
  $("#spotAuthBtn").textContent = currentUser ? "Account" : "Sign In";
}

$("#spotAuthBtn").addEventListener("click", () => {
  if (currentUser) showView("account");
  else openModal();
});

function renderChips() {
  const pills = [
    `<button type="button" class="tab-pill" data-f="All" aria-pressed="${filter === "All"}">All</button>`,
    ...SUBJECTS.map((s) =>
      `<button type="button" class="tab-pill" data-f="${esc(s.name)}" aria-pressed="${filter === s.name}">${esc(s.tag)}</button>`
    )
  ];
  $("#chips").innerHTML = pills.join("");

  $$("#chips .tab-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      filter = btn.dataset.f;
      renderChips();
      renderBento();
      renderNotes();
    });
  });
}

function renderBento() {
  $("#bento").innerHTML = SUBJECTS.map((s) => {
    const count = NOTES.filter((n) => n.subject === s.name).length;
    const isSelected = filter === s.name;
    return `
      <button type="button" class="card bento-card ${isSelected ? "selected" : ""}" data-f="${esc(s.name)}" aria-pressed="${isSelected}" style="--tint:${s.tint};--card-glow:${s.tint}45">
        <div class="bento-top">
          <span class="nb-icon" style="--tint:${s.tint}">
            <svg viewBox="0 0 24 24"><path d="${s.icon}"/></svg>
          </span>
          <span class="bento-tag" style="--tint:${s.tint}">${esc(s.tag)}</span>
        </div>
        <div>
          <div class="bento-title">${esc(s.name)}</div>
          <div class="bento-sub">${count} PDF${count === 1 ? "" : "s"}</div>
        </div>
      </button>`;
  }).join("");

  $$("#bento .bento-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      filter = filter === btn.dataset.f ? "All" : btn.dataset.f;
      renderChips();
      renderBento();
      renderNotes();
      $("#notes").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });
}

function renderNotes() {
  const q = query.trim().toLowerCase();
  const list = NOTES.filter((n) => {
    const matchesSubject = filter === "All" || n.subject === filter;
    const matchesQuery = `${n.title} ${n.desc} ${n.subject}`.toLowerCase().includes(q);
    return matchesSubject && matchesQuery;
  });

  $("#notes").innerHTML = list.map((n) => {
    const s = subj(n.subject);
    const meta = [n.desc, n.pages ? `${n.pages} pages` : "", n.size].filter(Boolean).join(" · ");
    return `
      <div class="card nb-card" style="--card-glow:${s.tint}3a">
        <div class="nb-left">
          <span class="nb-icon pdf-badge" style="--tint:${s.tint}"><b>PDF</b></span>
          <div class="nb-info">
            <div class="nb-title">${esc(n.title)}</div>
            <div class="nb-sub">${esc(meta)}</div>
          </div>
        </div>
        <div class="nb-right">
          <button type="button" class="action-circle prev" data-id="${n.id}" aria-label="Preview ${esc(n.title)}" title="Preview">
            <svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button type="button" class="action-circle dl-btn" data-id="${n.id}" aria-label="Download ${esc(n.title)}" title="Download">
            <svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>
          </button>
        </div>
      </div>`;
  }).join("");

  $("#notes").hidden = list.length === 0;
  $("#empty").hidden = list.length > 0;
  $("#clear").hidden = filter === "All";
  $("#listTitle").textContent = filter === "All" ? "All PDFs" : filter;

  $$("#notes .dl-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const note = NOTES.find((item) => String(item.id) === btn.dataset.id);
      if (note) handleAccess(note, "download");
    });
  });

  $$("#notes .prev").forEach((btn) => {
    btn.addEventListener("click", () => {
      const note = NOTES.find((item) => String(item.id) === btn.dataset.id);
      if (note) handleAccess(note, "preview");
    });
  });
}

$("#clear").addEventListener("click", () => {
  filter = "All";
  renderChips();
  renderBento();
  renderNotes();
});

function renderFolders() {
  $("#folders").innerHTML = SUBJECTS.map((s) => {
    const items = NOTES.filter((n) => n.subject === s.name);
    const summary = items.length ? items.map((n) => n.desc).join(", ") : "No notes yet";
    return `
      <button type="button" class="card nb-card" data-s="${esc(s.name)}" style="--card-glow:${s.tint}3a">
        <div class="nb-left">
          <span class="nb-icon" style="--tint:${s.tint}">
            <svg viewBox="0 0 24 24"><path d="${s.icon}"/></svg>
          </span>
          <div class="nb-info">
            <div class="nb-title">${esc(s.name)}</div>
            <div class="nb-sub">${items.length} item${items.length === 1 ? "" : "s"} &middot; ${esc(summary)}</div>
          </div>
        </div>
        <div class="nb-right">
          <span class="action-circle" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
          </span>
        </div>
      </button>`;
  }).join("");

  $$("#folders .nb-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      filter = btn.dataset.s;
      renderChips();
      renderBento();
      renderNotes();
      showView("home");
    });
  });
}

// ---------- Supabase Auth & Storage ----------
const hasConfig =
  typeof SUPABASE_URL === "string" &&
  typeof SUPABASE_ANON_KEY === "string" &&
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("PASTE") &&
  !SUPABASE_ANON_KEY.includes("PASTE");

const sb = hasConfig && window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const pageUrl = location.origin + location.pathname;
let currentUser = null;

function renderAccount() {
  $("#accStatus").textContent = currentUser ? `Signed in as ${currentUser}` : "You are signed out.";
  $("#accBtn").textContent = currentUser ? "Sign Out" : "Sign In";
  $("#dockAccountBtn span").textContent = currentUser ? "Account" : "+ Sign In";
  $("#avatar").classList.toggle("on", Boolean(currentUser));
  renderSpotlight();
}

const authMsg = (msg) => {
  $("#authMsg").textContent = msg;
};

if (sb) {
  sb.auth.getSession().then(({ data }) => {
    currentUser = data.session?.user?.email || null;
    renderAccount();
  });

  sb.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user?.email || null;
    renderAccount();
    if (event === "SIGNED_IN") {
      closeModal();
      if (pendingAction) {
        const act = pendingAction;
        pendingAction = null;
        handleAccess(act.note, act.mode);
      }
    }
  });
}

$("#accBtn").addEventListener("click", async () => {
  if (currentUser && sb) {
    await sb.auth.signOut();
    toast("Signed out");
  } else {
    openModal();
  }
});

async function getSignedPdfUrl(note, downloadName = null) {
  const opts = downloadName ? { download: downloadName } : undefined;
  const { data, error } = await sb.storage
    .from("notes-pdfs")
    .createSignedUrl(note.file_path, 90, opts);

  if (error || !data?.signedUrl) {
    toast(`PDF not found: ${note.file_path}`);
    return null;
  }
  return data.signedUrl;
}

async function handleAccess(note, mode) {
  if (!sb) {
    toast("Configure Supabase in config.js first.");
    return;
  }

  const { data: { session } } = await sb.auth.getSession();
  if (!session) {
    pendingAction = { note, mode };
    openModal();
    return;
  }

  if (mode === "preview") {
    toast("Opening preview...");
    const viewUrl = await getSignedPdfUrl(note);
    if (!viewUrl) return;
    const dlUrl = await getSignedPdfUrl(note, `${note.title}.pdf`);
    $("#pTitle").textContent = note.title;
    $("#pMeta").textContent = `${note.subject} · ${note.desc}`;
    $("#pFrame").src = viewUrl;
    if (dlUrl) {
      $("#pDownloadLink").href = dlUrl;
      $("#pDownloadLink").setAttribute("download", `${note.title}.pdf`);
    }
    $("#previewOverlay").hidden = false;
    return;
  }

  toast("Preparing download...");
  const dlUrl = await getSignedPdfUrl(note, `${note.title}.pdf`);
  if (!dlUrl) return;

  const link = document.createElement("a");
  link.href = dlUrl;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// ---------- Modals ----------
function openModal() {
  authMsg("");
  $("#overlay").hidden = false;
  $("#aEmail").focus();
}

function closeModal() {
  $("#overlay").hidden = true;
}

function closePreview() {
  $("#previewOverlay").hidden = true;
  $("#pFrame").src = "about:blank";
}

$("#mClose").addEventListener("click", closeModal);
$("#overlay").addEventListener("click", (e) => {
  if (e.target.id === "overlay") closeModal();
});

$("#pClose").addEventListener("click", closePreview);
$("#previewOverlay").addEventListener("click", (e) => {
  if (e.target.id === "previewOverlay") closePreview();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!$("#previewOverlay").hidden) closePreview();
    else if (!$("#overlay").hidden) closeModal();
  }
});

const creds = () => ({
  email: $("#aEmail").value.trim(),
  password: $("#aPass").value
});

const needKey = () => {
  if (!sb) {
    authMsg("Add your Supabase URL and key in config.js first.");
    return true;
  }
  return false;
};

$("#authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (needKey()) return;
  authMsg("Signing in...");
  const { error } = await sb.auth.signInWithPassword(creds());
  authMsg(error ? error.message : "");
});

$("#mSignup").addEventListener("click", async () => {
  if (needKey() || !$("#authForm").reportValidity()) return;
  authMsg("Creating account...");
  const { data, error } = await sb.auth.signUp({
    ...creds(),
    options: { emailRedirectTo: pageUrl }
  });
  if (error) authMsg(error.message);
  else authMsg(data.session ? "" : "Check your email to confirm your account.");
});

$("#mMagic").addEventListener("click", async () => {
  if (needKey() || !$("#aEmail").reportValidity()) return;
  authMsg("Sending magic link...");
  const { error } = await sb.auth.signInWithOtp({
    email: $("#aEmail").value.trim(),
    options: { emailRedirectTo: pageUrl }
  });
  authMsg(error ? error.message : "Magic link sent. Check your inbox.");
});

// ---------- Toast ----------
let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}

// ---------- Mode, Glow & Motion Settings ----------
const DEFAULTS = {
  mode: "day",
  glowAmount: 60,
  speed: 100,
  glowEnabled: true,
  springEnabled: true
};

let S = { ...DEFAULTS };
try {
  S = { ...DEFAULTS, ...JSON.parse(localStorage.getItem("nv_home_settings")) };
} catch (_) {}

function applySettings() {
  const body = document.body;
  body.classList.toggle("day", S.mode === "day");
  body.classList.toggle("night", S.mode === "night");
  body.classList.toggle("glow-on", Boolean(S.glowEnabled));
  body.classList.toggle("spring-on", Boolean(S.springEnabled));

  document.documentElement.style.setProperty("--glow-strength", (S.glowAmount / 100).toFixed(2));
  document.documentElement.style.setProperty("--anim-speed", (100 / S.speed).toFixed(2));

  $("#rGlow").value = S.glowAmount;
  $("#oGlow").textContent = `${S.glowAmount}%`;
  $("#rSpeed").value = S.speed;
  $("#oSpeed").textContent = `${S.speed}%`;
  $("#tGlow").checked = S.glowEnabled;
  $("#tSpring").checked = S.springEnabled;

  $$("#modeButtons button").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.mode === S.mode));
  });

  try {
    localStorage.setItem("nv_home_settings", JSON.stringify(S));
  } catch (_) {}
}

$("#themeToggle").addEventListener("click", () => {
  S.mode = S.mode === "day" ? "night" : "day";
  applySettings();
});

$$("#modeButtons button").forEach((btn) => {
  btn.addEventListener("click", () => {
    S.mode = btn.dataset.mode;
    applySettings();
  });
});

$("#rGlow").addEventListener("input", (e) => {
  S.glowAmount = +e.target.value;
  applySettings();
});

$("#rSpeed").addEventListener("input", (e) => {
  S.speed = +e.target.value;
  applySettings();
});

$("#tGlow").addEventListener("change", (e) => {
  S.glowEnabled = e.target.checked;
  applySettings();
});

$("#tSpring").addEventListener("change", (e) => {
  S.springEnabled = e.target.checked;
  applySettings();
});

$("#replaySplash").addEventListener("click", () => {
  runSplash(820);
});

// ---------- Load Notes from Supabase ----------
async function loadNotes() {
  if (!sb) return;
  const { data, error } = await sb.from("notes").select("*").order("id");
  if (error || !Array.isArray(data) || !data.length) return;

  NOTES.splice(0, NOTES.length, ...data.map((r) => ({
    id: r.id,
    title: r.title,
    subject: r.subject,
    desc: r.description || "Syllabus",
    pages: r.pages,
    size: r.size,
    file_path: r.file_path
  })));

  renderSpotlight();
  renderChips();
  renderBento();
  renderNotes();
  renderFolders();
}

// ---------- Init ----------
applySettings();
renderChips();
renderBento();
renderNotes();
renderFolders();
renderAccount();
showView("home");
runSplash(820);
loadNotes();
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js");
}                              
