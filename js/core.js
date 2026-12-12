/* ============================================================
   Yoga Studio — storage, accounts, progress, achievements
   ============================================================ */
"use strict";

var KEY = "yoga-studio.v1";
var APP = document.getElementById("app");

function blankAi() {
  return { enabled: false, provider: "openai", key: "", model: "", baseUrl: "", demo: false, demoCleared: false };
}

function seedDemoAi(db) {
  var demo = window.YOGA_DEMO_AI;
  if (!demo || !demo.key) return;
  var ai = db.ai || (db.ai = blankAi());
  if (ai.key || ai.demoCleared) return;
  ai.provider = demo.provider || "openrouter";
  ai.key = demo.key;
  ai.model = demo.model || "";
  ai.baseUrl = demo.baseUrl || "";
  ai.enabled = true;
  ai.demo = true;
}

/* ------------------------------------------------------------
   helpers
   ------------------------------------------------------------ */
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function uid() { return "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function todayKey(offset) {
  var d = new Date();
  if (offset) d = new Date(d.getTime() + offset * 86400000);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function readRaw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function writeRaw(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

/* ------------------------------------------------------------
   users
   ------------------------------------------------------------ */
function blankUser(opts) {
  opts = opts || {};
  return {
    id: opts.id || uid(),
    name: opts.name || "Yogi",
    username: opts.username || "",
    salt: opts.salt || "",
    hash: opts.hash || "",
    guest: !!opts.guest,
    hue: opts.hue == null ? Math.floor(Math.random() * 360) : opts.hue,
    createdAt: opts.createdAt || Date.now(),
    xp: opts.xp || 0,
    streak: opts.streak || 0,
    lastPractice: opts.lastPractice || null,
    history: Array.isArray(opts.history) ? opts.history.slice(-200) : [],
    minutes: opts.minutes || 0,
    sessions: opts.sessions || 0,
    practice: opts.practice && typeof opts.practice === "object" ? opts.practice : {},
    coach: opts.coach === "abhay" || opts.coach === "anaya" ? opts.coach : null,
    coachesTried: Array.isArray(opts.coachesTried) ? opts.coachesTried : [],
    achievements: Array.isArray(opts.achievements) ? opts.achievements : []
  };
}

function loadDB() {
  var fresh = { version: 1, theme: "light", sound: true, sessionId: null, users: [], ai: blankAi() };
  var raw = readRaw(KEY);
  if (raw) {
    try {
      var d = JSON.parse(raw);
      if (d && Array.isArray(d.users)) {
        fresh.theme = d.theme === "dark" ? "dark" : "light";
        fresh.sound = d.sound !== false;
        fresh.sessionId = d.sessionId || null;
        fresh.ai = Object.assign(blankAi(), d.ai || {});
        fresh.users = d.users.map(blankUser);
        return fresh;
      }
    } catch (e) { /* corrupted */ }
  }
  return fresh;
}

function saveDB() {
  writeRaw(KEY, JSON.stringify({
    version: 1, theme: DB.theme, sound: DB.sound,
    sessionId: DB.sessionId, users: DB.users, ai: DB.ai
  }));
}

var DB = loadDB();
seedDemoAi(DB);
var ME = DB.users.filter(function (u) { return u.id === DB.sessionId; })[0] || null;
var VIEW = "home";
var VIEW_POSE = null;
var AUTH_MODE = "signup";
var UI = { search: "", cat: "all", coach: "all" };
var SESSION = null;
var SAGE = { messages: [], busy: false };

/* ------------------------------------------------------------
   password hashing
   ------------------------------------------------------------ */
function fnvHash(str) {
  var h = 0x811c9dc5;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return ("00000000" + h.toString(16)).slice(-8) + ("00000000" + (h >>> 0).toString(16)).slice(-8);
}
async function hashPassword(password, salt) {
  var input = salt + "::" + password;
  try {
    if (window.crypto && crypto.subtle) {
      var buf = new TextEncoder().encode(input);
      var digest = await crypto.subtle.digest("SHA-256", buf);
      return Array.prototype.map.call(new Uint8Array(digest), function (b) {
        return ("0" + b.toString(16)).slice(-2);
      }).join("");
    }
  } catch (e) { /* fall through */ }
  return fnvHash(input);
}

/* ------------------------------------------------------------
   auth
   ------------------------------------------------------------ */
async function signUp(name, username, password) {
  name = String(name || "").trim().slice(0, 28);
  username = String(username || "").trim().toLowerCase().slice(0, 20);
  if (!name) return { error: "Add your name." };
  if (!/^[a-z0-9._-]{2,20}$/.test(username)) return { error: "Username: 2–20 letters, numbers, . _ or -" };
  if (String(password || "").length < 6) return { error: "Password needs at least 6 characters." };
  if (DB.users.some(function (u) { return u.username === username; })) return { error: "That username is taken on this device." };

  var salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
  var hash = await hashPassword(password, salt);

  if (ME && ME.guest) {
    ME.name = name; ME.username = username; ME.salt = salt; ME.hash = hash; ME.guest = false;
    ME.hue = Math.floor(Math.random() * 360);
    saveDB();
    return { ok: true, converted: true };
  }
  var u = blankUser({ name: name, username: username, salt: salt, hash: hash });
  DB.users.push(u);
  DB.sessionId = u.id;
  ME = u;
  saveDB();
  return { ok: true };
}

async function signIn(username, password) {
  username = String(username || "").trim().toLowerCase();
  var u = DB.users.filter(function (x) { return x.username === username; })[0];
  if (!u) return { error: "No profile with that username on this device." };
  var hash = await hashPassword(password, u.salt);
  if (hash !== u.hash) return { error: "That password doesn't match." };
  ME = u; DB.sessionId = u.id;
  saveDB();
  return { ok: true };
}

function continueAsGuest() {
  if (ME && ME.guest) return { ok: true };
  var g = DB.users.filter(function (u) { return u.guest && u.id === DB.sessionId; })[0];
  if (!g) {
    g = blankUser({ name: "Guest", guest: true });
    DB.users.push(g);
  }
  ME = g; DB.sessionId = g.id;
  saveDB();
  return { ok: true };
}

function signOut() {
  DB.sessionId = null;
  saveDB();
  ME = null;
  SAGE = { messages: [], busy: false };
  VIEW = "home"; VIEW_POSE = null; AUTH_MODE = "signin";
  render();
  jumpTo(0);
}

function switchUser(id) {
  var u = DB.users.filter(function (x) { return x.id === id; })[0];
  if (!u) return;
  ME = u; DB.sessionId = u.id;
  SAGE = { messages: [], busy: false };
  saveDB();
  VIEW = "home"; VIEW_POSE = null;
  render(); jumpTo(0);
  toast("Switched to " + u.name);
}

function deleteAccount() {
  if (!ME) return;
  DB.users = DB.users.filter(function (u) { return u.id !== ME.id; });
  DB.sessionId = null;
  ME = null;
  SAGE = { messages: [], busy: false };
  saveDB();
  AUTH_MODE = "signup";
  render(); jumpTo(0);
}

function resetProgress() {
  if (!ME) return;
  ME.xp = 0; ME.streak = 0; ME.lastPractice = null; ME.history = [];
  ME.minutes = 0; ME.sessions = 0; ME.practice = {}; ME.achievements = [];
  ME.coachesTried = []; ME.morning = 0; ME.evening = 0;
  saveDB();
  render();
}

/* ------------------------------------------------------------
   progress
   ------------------------------------------------------------ */
function practiced(id) {
  return !!(ME && ME.practice && ME.practice[id]);
}
function practiceCount() {
  return ME ? Object.keys(ME.practice || {}).filter(function (id) { return POSE_BY_ID[id]; }).length : 0;
}
function mudrasDone() {
  if (!ME) return 0;
  return mudras().filter(function (p) { return practiced(p.id); }).length;
}
function levelOf() { return ME ? Math.floor(ME.xp / 120) + 1 : 1; }
function levelProgress() { return ME ? (ME.xp % 120) / 120 : 0; }

function effectiveStreak() {
  if (!ME || !ME.history.length) return 0;
  var set = {};
  ME.history.forEach(function (d) { set[d] = true; });
  var streak = 0;
  for (var i = 0; i < 400; i++) {
    if (set[todayKey(-i)]) streak++;
    else if (i === 0) continue;
    else break;
  }
  return streak;
}

function addPractice(pose, minutes) {
  if (!ME) return;
  var first = !practiced(pose.id);
  var entry = ME.practice[pose.id] || { count: 0, last: null };
  entry.count++; entry.last = Date.now();
  ME.practice[pose.id] = entry;
  ME.sessions = (ME.sessions || 0) + 1;
  ME.minutes = (ME.minutes || 0) + Math.max(1, Math.round(minutes || 1));
  ME.xp = (ME.xp || 0) + 12 + Math.max(0, Math.round((minutes || 1) / 2));
  var today = todayKey();
  if (ME.history.indexOf(today) === -1) ME.history.push(today);
  ME.lastPractice = today;
  if (pose.coach && ME.coachesTried.indexOf(pose.coach) === -1) ME.coachesTried.push(pose.coach);
  if (ME.coach && ME.coachesTried.indexOf(ME.coach) === -1) ME.coachesTried.push(ME.coach);
  ME.streak = effectiveStreak();
  var hour = new Date().getHours();
  if (hour < 9) ME.morning = (ME.morning || 0) + 1;
  if (hour >= 21) ME.evening = (ME.evening || 0) + 1;
  saveDB();
  checkAch();
  return first;
}

/* ------------------------------------------------------------
   achievements
   ------------------------------------------------------------ */
var ACHIEVEMENTS = [
  { id: "first", icon: "🌱", title: "First breath", desc: "Finish your first practice", test: function () { return ME.sessions >= 1; } },
  { id: "five", icon: "🪷", title: "Five shapes", desc: "Practise 5 different poses", test: function () { return practiceCount() >= 5; } },
  { id: "twenty", icon: "🌿", title: "Twenty shapes", desc: "Practise 20 different poses", test: function () { return practiceCount() >= 20; } },
  { id: "all", icon: "🏆", title: "Complete studio", desc: "Practise all 50 poses and mudras", test: function () { return practiceCount() >= POSES.length; } },
  { id: "mudra5", icon: "🤲", title: "Mudra explorer", desc: "Try 5 mudras", test: function () { return mudrasDone() >= 5; } },
  { id: "streak3", icon: "🔥", title: "Three days", desc: "Practise 3 days in a row", test: function () { return effectiveStreak() >= 3; } },
  { id: "minutes30", icon: "⏳", title: "Half an hour", desc: "Practise 30 total minutes", test: function () { return ME.minutes >= 30; } },
  { id: "coaches", icon: "🤝", title: "Two teachers", desc: "Practise with both Abhay and Anaya", test: function () { return ME.coachesTried.length >= 2; } },
  { id: "early", icon: "🌅", title: "Early light", desc: "Practise before 9 am", test: function () { return (ME.morning || 0) >= 1; } },
  { id: "night", icon: "🌙", title: "Night unwind", desc: "Practise after 9 pm", test: function () { return (ME.evening || 0) >= 1; } }
];
function achievementById(id) { return ACHIEVEMENTS.filter(function (a) { return a.id === id; })[0]; }
function checkAch() {
  ACHIEVEMENTS.forEach(function (a) {
    if (ME.achievements.indexOf(a.id) === -1 && a.test(ME)) {
      ME.achievements.push(a.id);
      saveDB();
      toast(a.icon + "  " + a.title + " unlocked");
    }
  });
}

/* ------------------------------------------------------------
   toast + confirm
   ------------------------------------------------------------ */
var toastQueue = [], toastBusy = false, toastTimer = null;
function toast(msg) {
  toastQueue.push(msg);
  if (toastQueue.length > 3) toastQueue = toastQueue.slice(-3);
  if (!toastBusy) nextToast();
}
function nextToast() {
  var el = document.getElementById("toast");
  if (!el) { toastBusy = false; return; }
  if (!toastQueue.length) { toastBusy = false; return; }
  toastBusy = true;
  el.textContent = toastQueue.shift();
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    el.classList.remove("show");
    setTimeout(nextToast, 220);
  }, 1700);
}

function confirmDialog(opts) {
  var back = document.createElement("div");
  back.className = "modal-back";
  back.innerHTML = '<div class="modal" role="dialog" aria-modal="true">' +
    '<h3>' + esc(opts.title || "Are you sure?") + '</h3>' +
    '<p>' + esc(opts.text || "") + '</p>' +
    '<div class="modal-actions">' +
      '<button class="btn ghost" data-modal="no">Cancel</button>' +
      '<button class="btn ' + (opts.danger ? "danger" : "primary") + '" data-modal="yes">' + esc(opts.confirm || "Confirm") + '</button>' +
    '</div></div>';
  document.body.appendChild(back);
  function close() { back.remove(); }
  back.addEventListener("click", function (e) {
    if (e.target === back) return close();
    var b = e.target.closest("[data-modal]");
    if (!b) return;
    close();
    if (b.getAttribute("data-modal") === "yes" && opts.onYes) opts.onYes();
  });
}

/* ------------------------------------------------------------
   theme + scroll
   ------------------------------------------------------------ */
function applyTheme() { document.documentElement.setAttribute("data-theme", DB.theme === "dark" ? "dark" : "light"); }
function toggleTheme() {
  DB.theme = DB.theme === "dark" ? "light" : "dark";
  applyTheme(); saveDB();
}

function jumpTo(y) {
  var html = document.documentElement;
  var prev = html.style.scrollBehavior;
  html.style.scrollBehavior = "auto";
  window.scrollTo(0, Math.max(0, y || 0));
  html.style.scrollBehavior = prev;
}

/* ------------------------------------------------------------
   export / import
   ------------------------------------------------------------ */
function exportData() {
  if (!ME) return;
  var blob = new Blob([JSON.stringify({ app: "yoga-studio", user: ME }, null, 2)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "yoga-studio-" + (ME.username || "progress") + ".json";
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  toast("Progress exported");
}

function importData(text) {
  try {
    var data = JSON.parse(text);
    var u = data && (data.user || data);
    if (!u || typeof u !== "object" || (u.xp == null && !u.practice)) return { error: "That doesn't look like a Yoga Studio file." };
    if (!ME) return { error: "Sign in first." };
    ["xp", "streak", "minutes", "sessions", "practice", "achievements", "coachesTried", "history", "lastPractice", "coach"].forEach(function (k) {
      if (u[k] != null) ME[k] = u[k];
    });
    saveDB();
    checkAch();
    render();
    return { ok: true };
  } catch (e) {
    return { error: "Couldn't read that file." };
  }
}
