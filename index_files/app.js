/* ============================================================
   Yoga Studio — views, router and interactions
   ============================================================ */
"use strict";

var AUTH = { mode: "signup", error: "", username: "", name: "" };
var TIMER = { id: null, total: 30, left: 30, running: false, handle: null };
var AI_TEST = "";

/* ------------------------------------------------------------
   small helpers
   ------------------------------------------------------------ */
function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec));
  var m = Math.floor(sec / 60), s = sec % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}
function timeAgo(ts) {
  if (!ts) return "";
  var diff = Date.now() - ts;
  var mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return mins + "m ago";
  var hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + "h ago";
  var days = Math.floor(hrs / 24);
  if (days === 1) return "yesterday";
  if (days < 30) return days + " days ago";
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
function typeLabel(p) { return p.type === "mudra" ? "Mudra" : (CATEGORY_BY_ID[p.cat] ? CATEGORY_BY_ID[p.cat].label : "Asana"); }
function catCount(cat) { return POSES.filter(function (p) { return p.cat === cat; }).length; }

/* ------------------------------------------------------------
   top bar
   ------------------------------------------------------------ */
function applyTopbar() {
  var nav = document.getElementById("main-nav");
  var sageBtn = document.getElementById("sage-open-btn");
  var avatar = document.getElementById("top-avatar");
  var nameEl = document.getElementById("top-name");
  var themeBtn = document.getElementById("theme-btn");
  var foot = document.getElementById("foot-count");

  if (nav) nav.hidden = !ME;
  if (sageBtn) sageBtn.hidden = !ME;
  if (avatar) {
    avatar.hidden = !ME;
    if (ME) {
      avatar.textContent = (ME.name || "Y").trim().charAt(0).toUpperCase();
      avatar.style.setProperty("--h", ME.hue || 160);
      avatar.setAttribute("aria-label", "Open " + ME.name + "'s profile");
    }
  }
  if (nameEl) nameEl.textContent = ME ? "Hi, " + (ME.name || "Yogi").split(" ")[0] : "";
  if (themeBtn) {
    themeBtn.textContent = DB.theme === "dark" ? "☀" : "☾";
    themeBtn.setAttribute("aria-label", DB.theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  }
  if (foot) foot.textContent = asanas().length + " asanas · " + mudras().length + " mudras";

  document.querySelectorAll("#main-nav button").forEach(function (b) {
    var v = b.getAttribute("data-view");
    b.classList.toggle("active", v === VIEW || (VIEW === "pose" && v === "poses"));
  });
}

/* ------------------------------------------------------------
   auth
   ------------------------------------------------------------ */
function viewAuth() {
  var mode = AUTH.mode;
  var html = '<div class="view auth-wrap"><div class="auth-card">' +
    '<div class="brand-mark" aria-hidden="true">ॐ</div>' +
    '<div class="eyebrow">Yoga Studio</div>' +
    '<h1>' + (mode === "signup" ? "Begin your practice" : "Welcome back") + '</h1>' +
    '<p class="lede">' + (mode === "signup"
      ? "A local profile keeps your streak, minutes and coach choice on this device. No email, no cloud."
      : "Sign in to pick up your practice, streak and progress where you left off.") + '</p>' +
    '<div class="auth-tabs" role="tablist">' +
      '<button class="auth-tab ' + (mode === "signup" ? "active" : "") + '" data-act="auth-mode" data-mode="signup" role="tab" aria-selected="' + (mode === "signup") + '">Create profile</button>' +
      '<button class="auth-tab ' + (mode === "signin" ? "active" : "") + '" data-act="auth-mode" data-mode="signin" role="tab" aria-selected="' + (mode === "signin") + '">Sign in</button>' +
    '</div>';

  if (AUTH.error) html += '<div class="auth-error" role="alert">' + esc(AUTH.error) + '</div>';

  html += '<form id="auth-form" data-mode="' + mode + '" autocomplete="on">';
  if (mode === "signup") {
    html += '<div class="field"><label for="au-name">Your name</label><input id="au-name" name="name" maxlength="28" placeholder="e.g. Sam" required autocomplete="name" value="' + esc(AUTH.name || "") + '" /></div>';
    html += '<div class="field"><label for="au-user">Username</label><input id="au-user" name="username" maxlength="20" placeholder="letters, numbers, . _ -" required autocomplete="username" value="' + esc(AUTH.username) + '" /><span class="hint">Used to sign in on this device.</span></div>';
  } else {
    html += '<div class="field"><label for="au-user">Username</label><input id="au-user" name="username" maxlength="20" placeholder="Your username" required autocomplete="username" value="' + esc(AUTH.username) + '" /></div>';
  }
  html += '<div class="field"><label for="au-pass">Password</label><input id="au-pass" name="password" type="password" minlength="6" placeholder="At least 6 characters" required autocomplete="' + (mode === "signup" ? "new-password" : "current-password") + '" /></div>';
  html += '<button class="btn primary wide" type="submit">' + (mode === "signup" ? "Create my profile" : "Sign in") + '</button>';
  html += '</form>';

  html += '<div class="auth-alt"><span>Just looking around?</span><button class="link-btn" data-act="guest">Continue as guest</button></div>';
  html += '<p class="auth-note">Profiles live only in this browser. There is no password recovery — write your password down if it matters.</p>';

  var existing = DB.users.filter(function (u) { return !u.guest && u.username; });
  if (existing.length) {
    html += '<div class="profiles-mini" aria-label="Profiles on this device">' + existing.map(function (u) {
      return '<button class="profile-chip" data-act="pick-profile" data-username="' + esc(u.username) + '">' +
        '<span class="avatar" style="--h:' + (u.hue || 160) + '">' + esc((u.name || "Y").charAt(0).toUpperCase()) + '</span>' +
        esc(u.name) + '</button>';
    }).join("") + '</div>';
  }
  html += '</div></div>';
  return html;
}

/* ------------------------------------------------------------
   home
   ------------------------------------------------------------ */
function viewHome() {
  var coach = activeCoach();
  var hour = new Date().getHours();
  var greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  var name = (ME.name || "Yogi").split(" ")[0];
  var lvl = levelOf();
  var pct = Math.round(levelProgress() * 100);
  var featured = POSE_BY_ID[coach.id === "abhay" ? "virabhadrasana2" : "vrikshasana"];
  var picks = homePicks(coach);

  return '<div class="view">' +
    '<section class="home-hero">' +
      '<div class="hero-copy">' +
        '<div class="eyebrow">Yoga Studio · ' + asanas().length + ' asanas + ' + mudras().length + ' mudras</div>' +
        '<h1 class="h1">' + greeting + ', ' + esc(name) + '.</h1>' +
        '<p class="lede">Fifty animated practices with the Sanskrit name on top and the English below. Move at your own pace, with ' + esc(coach.name) + ' guiding the way.</p>' +
        '<div class="hero-badges">' +
          '<span class="badge beginner">Level ' + lvl + '</span>' +
          '<span class="badge">' + esc(coach.name) + ' · ' + esc(coach.tag) + '</span>' +
          '<span class="badge">Sanskrit + English</span>' +
        '</div>' +
        '<div class="hero-actions">' +
          '<button class="btn primary" data-act="nav" data-view="poses">Browse the poses</button>' +
          '<button class="btn ghost" data-act="sage-open">✦ Ask Sage</button>' +
        '</div>' +
      '</div>' +
      '<div class="hero-art">' +
        '<div class="art-ring"></div>' +
        poseArt(featured, {}) +
        '<div class="hero-caption"><div class="sanskrit">' + esc(featured.dev) + '</div><div class="english">' + esc(featured.iast) + ' · ' + esc(featured.en) + '</div></div>' +
      '</div>' +
    '</section>' +

    '<div class="stat-row">' +
      '<div class="stat"><span>Level</span><b>' + lvl + '</b><small>' + (ME.xp || 0) + ' XP · ' + (120 - (ME.xp % 120)) + ' to next</small><div class="level-bar"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="stat"><span>Streak</span><b>' + effectiveStreak() + '</b><small>day' + (effectiveStreak() === 1 ? "" : "s") + ' in a row</small></div>' +
      '<div class="stat"><span>Poses practised</span><b>' + practiceCount() + '<small style="font-size:.8rem;color:var(--muted)"> / ' + POSES.length + '</small></b><small>' + mudrasDone() + ' mudras explored</small></div>' +
      '<div class="stat"><span>Minutes</span><b>' + (ME.minutes || 0) + '</b><small>' + (ME.sessions || 0) + ' sessions logged</small></div>' +
    '</div>' +

    '<section class="section">' +
      '<div class="section-head"><div><h2 class="h2">Chosen for you</h2><p>Four shapes to match ' + esc(coach.name) + '’s teaching today.</p></div><button class="link-btn" data-act="nav" data-view="poses">See all 50 →</button></div>' +
      '<div class="pose-grid">' + picks.map(poseCard).join("") + '</div>' +
    '</section>' +

    '<section class="section">' +
      '<div class="section-head"><div><h2 class="h2">Explore by shape</h2><p>Every practice is filed by what your body is doing.</p></div></div>' +
      '<div class="chips">' + CATEGORIES.map(function (c) {
        return '<button class="chip" data-act="filter-cat" data-cat="' + c.id + '">' + c.icon + ' ' + esc(c.label) + ' · ' + catCount(c.id) + '</button>';
      }).join("") + '</div>' +
    '</section>' +

    '<section class="section">' +
      '<div class="panel" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">' +
        '<span class="coach-portrait" style="--ch:' + coach.hue + '">' + esc(coach.name.charAt(0)) + '</span>' +
        '<div style="flex:1;min-width:220px"><h3 style="margin-bottom:2px">A note from ' + esc(coach.name) + '</h3>' +
        '<p style="color:var(--muted);font-size:.9rem">“' + esc(coach.quote) + '”</p></div>' +
        '<button class="btn ghost small" data-act="nav" data-view="coaches">Meet both coaches</button>' +
      '</div>' +
    '</section>' +
  '</div>';
}

function homePicks(coach) {
  var own = (COACH_POSES[coach.id] || []).map(function (id) { return POSE_BY_ID[id]; }).filter(Boolean);
  var ownAsanas = own.filter(function (p) { return p.type === "asana"; });
  var ownMudras = own.filter(function (p) { return p.type === "mudra"; });
  var order = function (arr) {
    return arr.filter(function (p) { return !practiced(p.id); }).concat(arr.filter(function (p) { return practiced(p.id); }));
  };
  var picked = order(ownAsanas).slice(0, 3).map(function (p) { return p.id; });
  var mudraPool = ownMudras.length ? ownMudras : mudras();
  var mudraPick = order(mudraPool)[0];
  if (mudraPick) picked.push(mudraPick.id);
  return picked.map(function (id) { return POSE_BY_ID[id]; }).filter(Boolean);
}

/* ------------------------------------------------------------
   pose cards + library
   ------------------------------------------------------------ */
function poseCard(p) {
  var tick = practiced(p.id) ? '<span class="practised-tick" title="Practised">✓</span>' : "";
  return '<button class="pose-card" data-act="open-pose" data-id="' + esc(p.id) + '" aria-label="Open ' + esc(p.en) + ' (' + esc(p.iast) + ')">' +
    tick +
    '<div class="pose-art">' + poseArt(p, { small: true }) + '</div>' +
    '<div class="pose-names"><div class="sanskrit">' + esc(p.dev) + '</div><div class="english">' + esc(p.en) + '</div></div>' +
    '<div class="meta-row">' +
      '<span class="badge ' + (p.type === "mudra" ? "mudra" : p.level) + '">' + esc(p.type === "mudra" ? "Mudra" : p.level) + '</span>' +
      '<span class="badge">' + p.minutes + ' min</span>' +
      '<span class="coach-chip" style="margin-left:auto">' + coachDot(p.coach) + '</span>' +
    '</div>' +
  '</button>';
}

function filteredPoses() {
  var q = normText(UI.search);
  return POSES.filter(function (p) {
    if (UI.cat !== "all" && p.cat !== UI.cat) return false;
    if (UI.coach !== "all" && p.coach !== UI.coach) return false;
    if (q && normText(p.en + " " + p.iast + " " + p.dev + " " + p.id + " " + p.level).indexOf(q) === -1) return false;
    return true;
  });
}

function libraryGridHTML() {
  var list = filteredPoses();
  if (!list.length) {
    return '<div class="empty"><b>Nothing matches that</b>Try another word, or clear the filters to see all 50 practices.</div>';
  }
  return list.map(poseCard).join("");
}

function libraryCountText() {
  var list = filteredPoses();
  var label = UI.cat === "all" ? "all practices" : (CATEGORY_BY_ID[UI.cat] ? CATEGORY_BY_ID[UI.cat].label.toLowerCase() : "practices");
  return "Showing " + list.length + " of " + POSES.length + " · " + label + (UI.coach === "all" ? "" : " · with " + COACHES[UI.coach].name);
}

function viewPoses() {
  return '<div class="view">' +
    '<div class="page-head"><div><div class="eyebrow">The library</div><h1 class="h1">50 poses &amp; mudras</h1>' +
      '<p class="lede">' + asanas().length + ' asanas and ' + mudras().length + ' mudras. Sanskrit on top, English below — tap any card to animate it and start a hold timer.</p></div></div>' +

    '<div class="filters">' +
      '<div class="search"><span class="mag" aria-hidden="true">⌕</span><input id="search" type="search" placeholder="Search Sanskrit, English or a mudra…" value="' + esc(UI.search) + '" aria-label="Search poses" /></div>' +
    '</div>' +
    '<div class="chips" id="cat-chips" style="margin-bottom:8px">' +
      '<button class="chip ' + (UI.cat === "all" ? "active" : "") + '" data-act="filter-cat" data-cat="all">All 50</button>' +
      CATEGORIES.map(function (c) {
        return '<button class="chip ' + (UI.cat === c.id ? "active" : "") + '" data-act="filter-cat" data-cat="' + c.id + '">' + c.icon + ' ' + esc(c.label) + '</button>';
      }).join("") +
    '</div>' +
    '<div class="chips" style="margin-bottom:14px">' +
      '<button class="chip ' + (UI.coach === "all" ? "active" : "") + '" data-act="filter-coach" data-coach="all">Both coaches</button>' +
      '<button class="chip ' + (UI.coach === "abhay" ? "active" : "") + '" data-act="filter-coach" data-coach="abhay">Abhay · strength</button>' +
      '<button class="chip ' + (UI.coach === "anaya" ? "active" : "") + '" data-act="filter-coach" data-coach="anaya">Anaya · softness</button>' +
    '</div>' +
    '<div class="filter-count" id="filter-count">' + libraryCountText() + '</div>' +
    '<div class="pose-grid" id="pose-grid">' + libraryGridHTML() + '</div>' +
  '</div>';
}

function updateLibraryGrid() {
  var grid = document.getElementById("pose-grid");
  if (!grid) return;
  grid.innerHTML = libraryGridHTML();
  var count = document.getElementById("filter-count");
  if (count) count.textContent = libraryCountText();
}

/* ------------------------------------------------------------
   pose detail
   ------------------------------------------------------------ */
function timerBoxHTML(p) {
  var active = TIMER.id === p.id;
  var total = active ? TIMER.total : 30;
  var left = active ? TIMER.left : 30;
  var presets = [[30, "30s"], [60, "1m"], [120, "2m"], [300, "5m"]];
  return '<div class="timer-box">' +
    '<div class="timer-head">' +
      '<div><div class="timer-label">Hold timer</div><div class="timer-display" id="timer-display" aria-live="off">' + fmtTime(left) + '</div></div>' +
      '<div class="timer-controls" id="timer-presets">' + presets.map(function (pr) {
        return '<button class="chip ' + (total === pr[0] ? "active" : "") + '" data-act="timer-preset" data-sec="' + pr[0] + '">' + pr[1] + '</button>';
      }).join("") + '</div>' +
    '</div>' +
    '<div class="timer-bar"><i class="timer-fill" id="timer-fill" style="width:' + ((total - left) / total * 100) + '%"></i></div>' +
    '<div class="timer-controls">' +
      '<button class="btn primary small" data-act="timer-toggle" id="timer-btn">' + (active && TIMER.running ? "Pause" : "Start") + '</button>' +
      '<button class="btn ghost small" data-act="timer-reset">Reset</button>' +
      '<span class="hint" id="timer-status">' + (active && TIMER.running ? "Breathe slowly — practise is being counted." : "Set a length, then start. Finishing logs your practice.") + '</span>' +
    '</div>' +
  '</div>';
}

function viewPose() {
  var p = POSE_BY_ID[VIEW_POSE];
  if (!p) { VIEW = "poses"; return viewPoses(); }
  var idx = POSES.indexOf(p);
  var prev = POSES[(idx - 1 + POSES.length) % POSES.length];
  var next = POSES[(idx + 1) % POSES.length];
  var done = practiced(p.id);
  var entry = ME.practice[p.id];
  var coach = COACHES[p.coach] || activeCoach();

  return '<div class="view">' +
    '<button class="back-btn" data-act="nav" data-view="poses">← All poses</button>' +
    '<div class="detail-top">' +
      '<div class="stage" id="stage">' +
        '<span class="badge ' + (p.type === "mudra" ? "mudra" : p.level) + ' stage-tag">' + esc(typeLabel(p)) + ' · ' + esc(p.level) + '</span>' +
        '<div class="stage-art">' + poseArt(p, {}) + '</div>' +
        '<div class="stage-controls">' +
          '<button class="btn ghost small" data-act="toggle-anim" id="anim-btn">Pause motion</button>' +
          '<button class="btn ghost small" data-act="replay-anim">Replay</button>' +
          '<button class="btn soft small" data-act="ask-about" data-id="' + esc(p.id) + '">✦ Ask Sage</button>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<div class="pose-title">' +
          '<span class="sanskrit-lg">' + esc(p.dev) + '</span>' +
          '<span class="iast">' + esc(p.iast) + '</span>' +
          '<span class="english-lg">' + esc(p.en) + '</span>' +
        '</div>' +
        '<div class="pose-meta">' +
          '<span class="badge ' + (p.type === "mudra" ? "mudra" : p.level) + '">' + esc(p.level) + '</span>' +
          '<span class="badge">' + esc(typeLabel(p)) + '</span>' +
          '<span class="badge">' + p.minutes + ' min</span>' +
          '<span class="badge">' + esc(p.breath) + '</span>' +
          '<span class="coach-chip">' + coachDot(p.coach) + ' ' + esc(coach.name) + '</span>' +
        '</div>' +
        '<p class="pose-summary"><strong>' + esc(p.focus) + '.</strong> ' + esc(p.cue) + '</p>' +
        timerBoxHTML(p) +
        '<div class="detail-actions">' +
          '<button class="btn ' + (done ? "soft" : "primary") + '" data-act="mark-practised" data-id="' + esc(p.id) + '">' + (done ? "✓ Practised — log again" : "Mark as practised") + '</button>' +
          '<button class="btn ghost" data-act="ask-about" data-id="' + esc(p.id) + '">Explain this pose</button>' +
        '</div>' +
        (entry ? '<p class="hint" style="margin-top:9px">Practised ' + entry.count + ' time' + (entry.count === 1 ? "" : "s") + ' · last ' + timeAgo(entry.last) + '.</p>' : '') +
      '</div>' +
    '</div>' +

    '<div class="detail-body">' +
      '<div class="panel"><h3><span class="dot"></span>How to practise</h3>' +
        '<ol class="steps-list">' + p.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join("") + '</ol>' +
      '</div>' +
      '<div class="panel"><h3><span class="dot"></span>Why it helps</h3>' +
        '<ul class="benefit-list">' + p.benefits.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join("") + '</ul>' +
        '<p class="cue-quote" style="margin-top:16px">“' + esc(p.cue) + '”</p>' +
        '<div class="warn"><span>⚠</span><span><b>Care:</b> ' + esc(p.avoid) + '</span></div>' +
      '</div>' +
    '</div>' +

    '<div class="next-prev">' +
      '<button data-act="open-pose" data-id="' + esc(prev.id) + '"><span class="np-label">← Previous</span><span class="np-name">' + esc(prev.iast) + ' · ' + esc(prev.en) + '</span></button>' +
      '<button class="right" data-act="open-pose" data-id="' + esc(next.id) + '"><span class="np-label">Next →</span><span class="np-name">' + esc(next.iast) + ' · ' + esc(next.en) + '</span></button>' +
    '</div>' +
  '</div>';
}

/* ------------------------------------------------------------
   coaches
   ------------------------------------------------------------ */
function viewCoaches() {
  var list = ["abhay", "anaya"].map(function (id) {
    var c = COACHES[id];
    var active = (ME.coach || "anaya") === id;
    var ids = COACH_POSES[id] || [];
    return '<article class="coach-card ' + (active ? "active" : "") + '">' +
      '<div class="coach-top">' +
        '<span class="coach-portrait" style="--ch:' + c.hue + '">' + esc(c.name.charAt(0)) + '</span>' +
        '<div><h2>' + esc(c.name) + '</h2><div class="tagline">' + esc(c.tag) + '</div></div>' +
        (active ? '<span class="badge beginner" style="margin-left:auto">Your coach</span>' : '') +
      '</div>' +
      '<p class="coach-blurb">' + esc(c.blurb) + '</p>' +
      '<div class="coach-facts"><span><b>Style:</b> ' + esc(c.style) + '</span><span><b>Loves:</b> ' + esc(c.likes) + '</span></div>' +
      '<div class="coach-quote">“' + esc(c.quote) + '”</div>' +
      '<div class="coach-pose-list">' + ids.slice(0, 10).map(function (pid) {
        var p = POSE_BY_ID[pid];
        return p ? '<button data-act="open-pose" data-id="' + esc(pid) + '">' + esc(p.iast) + '</button>' : "";
      }).join("") + '</div>' +
      '<div class="detail-actions">' +
        '<button class="btn ' + (active ? "soft" : "primary") + ' small" data-act="set-coach" data-coach="' + id + '">' + (active ? "Keep " + esc(c.name) + " ✓" : "Choose " + esc(c.name)) + '</button>' +
        '<button class="btn ghost small" data-act="coach-poses" data-coach="' + id + '">See their poses</button>' +
      '</div>' +
    '</article>';
  }).join("");

  return '<div class="view">' +
    '<div class="page-head"><div><div class="eyebrow">Your teachers</div><h1 class="h1">Two voices, one practice</h1>' +
      '<p class="lede">Abhay brings warmth and strength. Anaya brings softness and stillness. Both teach the same 50 practices — choose whoever you need today.</p></div></div>' +
    '<div class="coach-grid">' + list + '</div>' +
    '<section class="section"><div class="panel" style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">' +
      '<div style="flex:1;min-width:240px"><h3>How the coach changes your studio</h3>' +
      '<p style="color:var(--muted);font-size:.9rem">Your coach personalises the home recommendations, the pose suggestions Sage gives you, and the voice Sage uses. You can switch at any time — your progress stays with your profile.</p></div>' +
      '<button class="btn primary small" data-act="sage-open">✦ Talk to Sage</button>' +
    '</div></section>' +
  '</div>';
}

/* ------------------------------------------------------------
   progress
   ------------------------------------------------------------ */
function viewProgress() {
  var lvl = levelOf();
  var pct = Math.round(levelProgress() * 100);
  var recent = Object.keys(ME.practice || {}).map(function (id) {
    var p = POSE_BY_ID[id];
    var e = ME.practice[id];
    return p && e ? { p: p, e: e } : null;
  }).filter(Boolean).sort(function (a, b) { return (b.e.last || 0) - (a.e.last || 0); }).slice(0, 8);

  var ach = ACHIEVEMENTS.map(function (a) {
    var got = ME.achievements.indexOf(a.id) !== -1;
    return '<div class="ach ' + (got ? "" : "locked") + '"><span class="ico">' + a.icon + '</span><span><b>' + esc(a.title) + '</b><span>' + esc(a.desc) + '</span></span></div>';
  }).join("");

  var cats = CATEGORIES.map(function (c) {
    var all = POSES.filter(function (p) { return p.cat === c.id; });
    var got = all.filter(function (p) { return practiced(p.id); }).length;
    return '<div style="margin-bottom:11px"><div style="display:flex;justify-content:space-between;font-size:.82rem;margin-bottom:4px"><span>' + c.icon + ' ' + esc(c.label) + '</span><span class="hint">' + got + '/' + all.length + '</span></div>' +
      '<div class="level-bar"><i style="width:' + (all.length ? got / all.length * 100 : 0) + '%"></i></div></div>';
  }).join("");

  return '<div class="view">' +
    '<div class="page-head"><div><div class="eyebrow">Your practice</div><h1 class="h1">Progress</h1>' +
      '<p class="lede">Small, regular practice adds up. Everything here is stored locally for ' + esc(ME.name) + '.</p></div>' +
      '<button class="btn ghost" data-act="export">Export progress</button></div>' +

    '<div class="stat-row">' +
      '<div class="stat"><span>Level</span><b>' + lvl + '</b><small>' + (ME.xp || 0) + ' XP</small><div class="level-bar"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="stat"><span>Total minutes</span><b>' + (ME.minutes || 0) + '</b><small>' + (ME.sessions || 0) + ' sessions</small></div>' +
      '<div class="stat"><span>Poses</span><b>' + practiceCount() + ' / ' + POSES.length + '</b><small>' + mudrasDone() + ' of ' + mudras().length + ' mudras</small></div>' +
      '<div class="stat"><span>Streak</span><b>' + effectiveStreak() + '</b><small>days in a row</small></div>' +
    '</div>' +

    '<div class="two-col" style="margin-top:18px">' +
      '<div class="panel"><h3><span class="dot"></span>Achievements</h3><div class="ach-grid">' + ach + '</div></div>' +
      '<div class="panel"><h3><span class="dot"></span>Recent practice</h3>' +
        (recent.length ? '<div class="history-list">' + recent.map(function (r) {
          return '<button class="history-item" style="background:none;border:0;border-bottom:1px dashed var(--line);width:100%;text-align:left;color:inherit;padding:9px 0" data-act="open-pose" data-id="' + esc(r.p.id) + '">' +
            '<span class="sanskrit" style="font-size:.9rem">' + esc(r.p.iast) + '</span>' +
            '<span class="english" style="margin:0">' + esc(r.p.en) + '</span>' +
            '<span class="when">' + timeAgo(r.e.last) + ' · ' + r.e.count + '×</span></button>';
        }).join("") + '</div>'
          : '<div class="empty" style="padding:28px 14px"><b>No practice yet</b>Open a pose and press Start, or mark one as practised.</div>') +
        '<div class="detail-actions"><button class="btn primary small" data-act="nav" data-view="poses">Find a pose</button>' +
        '<button class="btn ghost small" data-act="sage-open">Ask for a sequence</button></div>' +
      '</div>' +
    '</div>' +

    '<div class="panel" style="margin-top:18px"><h3><span class="dot"></span>Progress by shape</h3>' + cats + '</div>' +
  '</div>';
}

/* ------------------------------------------------------------
   profile + AI settings
   ------------------------------------------------------------ */
function viewProfile() {
  var c = aiCfg();
  var provider = AI_PROVIDERS[c.provider] || AI_PROVIDERS.openai;
  var joined = new Date(ME.createdAt || Date.now()).toLocaleDateString(undefined, { month: "short", year: "numeric" });
  var aiForm = '<form class="ai-panel" id="ai-form" autocomplete="off">' +
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
      '<span class="ai-status ' + aiStatusClass() + '">' + esc(aiStatus()) + '</span>' +
      (AI_TEST ? '<span class="hint">' + esc(AI_TEST) + '</span>' : '') +
    '</div>' +
    (c.demo ? '<div class="demo-banner"><span>✦</span><span><b>Class demo key.</b> This shared key is visible in the page source, limited to free models. Replace it with your own or remove it after the demo.</span></div>' : '') +
    '<div class="field"><label for="ai-provider">Provider</label><select id="ai-provider" name="provider" data-change="ai-provider">' +
      Object.keys(AI_PROVIDERS).map(function (id) {
        return '<option value="' + id + '" ' + (c.provider === id ? "selected" : "") + '>' + esc(AI_PROVIDERS[id].label) + '</option>';
      }).join("") +
    '</select><span class="hint">' + esc(provider.note) + '</span></div>' +
    '<div class="field"><label for="ai-key">API key</label><input id="ai-key" name="key" type="password" value="' + esc(c.key) + '" placeholder="Paste your key" spellcheck="false" /></div>' +
    '<div class="field-row">' +
      '<div class="field"><label for="ai-model">Model</label><input id="ai-model" name="model" value="' + esc(c.model) + '" placeholder="' + esc(provider.model || "model name") + '" spellcheck="false" /></div>' +
      '<div class="field"><label for="ai-enabled">Online status</label><label class="switch-row" style="border:1px solid var(--line-strong);border-radius:12px;padding:11px 13px;background:var(--surface);text-transform:none;letter-spacing:0;font-size:.88rem;color:var(--ink)"><input type="checkbox" id="ai-enabled" name="enabled" ' + (c.enabled ? "checked" : "") + ' /> Use online AI</label></div>' +
    '</div>' +
    (c.provider === "custom" ? '<div class="field"><label for="ai-base">Endpoint URL</label><input id="ai-base" name="baseUrl" value="' + esc(c.baseUrl) + '" placeholder="https://your-server/v1" spellcheck="false" /><span class="hint">Any OpenAI-compatible chat endpoint.</span></div>' : '') +
    '<div class="import-row">' +
      '<button class="btn primary small" type="submit">Save settings</button>' +
      '<button class="btn ghost small" type="button" data-act="ai-test">Test connection</button>' +
      '<button class="btn ghost small" type="button" data-act="ai-remove">Remove key</button>' +
    '</div>' +
    '<p class="hint">Free OpenRouter models end in <b>:free</b> — the demo uses <b>openrouter/free</b>. If the AI fails, Sage answers offline automatically. Avoid typing private health details into any online AI.</p>' +
  '</form>';

  return '<div class="view">' +
    '<div class="page-head"><div class="profile-card">' +
      '<span class="avatar" style="--h:' + (ME.hue || 160) + '">' + esc((ME.name || "Y").charAt(0).toUpperCase()) + '</span>' +
      '<div><h1>' + esc(ME.name) + (ME.guest ? ' <span class="badge">Guest</span>' : '') + '</h1>' +
      '<p>' + (ME.username ? "@" + esc(ME.username) : "Local guest profile") + ' · level ' + levelOf() + ' · joined ' + esc(joined) + '</p></div>' +
    '</div><span class="badge">Local profile</span></div>' +

    '<div class="two-col">' +
      '<div class="panel"><h3><span class="dot"></span>Account &amp; practice</h3><div class="setting-list">' +
        '<div class="setting-row"><span>Your coach<span class="sub">Changes home picks and Sage’s voice.</span></span>' +
          '<span class="chips"><button class="chip ' + ((ME.coach || "anaya") === "abhay" ? "active" : "") + '" data-act="set-coach" data-coach="abhay">Abhay</button>' +
          '<button class="chip ' + ((ME.coach || "anaya") === "anaya" ? "active" : "") + '" data-act="set-coach" data-coach="anaya">Anaya</button></span></div>' +
        '<div class="setting-row"><span>Appearance<span class="sub">Light for daylight, dark for evening.</span></span>' +
          '<button class="btn ghost small" data-act="theme">' + (DB.theme === "dark" ? "Use light theme" : "Use dark theme") + '</button></div>' +
        '<div class="setting-row"><span>Export progress<span class="sub">A JSON backup of this profile.</span></span>' +
          '<button class="btn ghost small" data-act="export">Export</button></div>' +
        '<div class="setting-row"><span>Import progress<span class="sub">Restore a Yoga Studio backup file.</span></span>' +
          '<button class="btn ghost small" data-act="import">Import</button></div>' +
        '<div class="setting-row"><span>Reset progress<span class="sub">Clear XP, streaks and practice history.</span></span>' +
          '<button class="btn ghost small" data-act="reset">Reset</button></div>' +
        '<div class="setting-row"><span>Sign out<span class="sub">Your profile stays on this device.</span></span>' +
          '<button class="btn ghost small" data-act="signout">Sign out</button></div>' +
        '<div class="setting-row"><span>Delete account<span class="sub">Removes this profile and its progress.</span></span>' +
          '<button class="btn danger small" data-act="delete">Delete</button></div>' +
      '</div>' +
      '<input type="file" id="import-file" accept="application/json,.json" data-change="import" hidden />' +
      '</div>' +

      '<div class="panel"><h3><span class="dot"></span>Sage AI</h3>' + aiForm + '</div>' +
    '</div>' +

    '<div class="panel" style="margin-top:18px"><h3><span class="dot"></span>About Yoga Studio</h3>' +
      '<p class="hint" style="font-size:.85rem">A static app with 50 animated practices. Sanskrit (Devanagari) sits above the English name everywhere. Accounts, XP, streaks and history live in this browser’s localStorage — clearing site data removes them. ' +
      'Sage works fully offline; online AI is optional and uses your own key. Yoga guidance here is educational, not medical advice.</p>' +
    '</div>' +
  '</div>';
}

/* ------------------------------------------------------------
   render
   ------------------------------------------------------------ */
function render() {
  if (!ME) VIEW = "auth";
  if (ME && VIEW === "auth") VIEW = "home";

  applyTopbar();
  var html = "";
  if (!ME || VIEW === "auth") html = viewAuth();
  else if (VIEW === "home") html = viewHome();
  else if (VIEW === "poses") html = viewPoses();
  else if (VIEW === "pose") html = viewPose();
  else if (VIEW === "coaches") html = viewCoaches();
  else if (VIEW === "progress") html = viewProgress();
  else if (VIEW === "profile") html = viewProfile();
  else html = viewHome();

  var app = document.getElementById("app");
  if (app) app.innerHTML = html;
  renderSage();
  applyTopbar();
}

/* ------------------------------------------------------------
   timer
   ------------------------------------------------------------ */
function updateTimerUI() {
  var disp = document.getElementById("timer-display");
  if (!disp) return;
  disp.textContent = fmtTime(TIMER.left);
  var fill = document.getElementById("timer-fill");
  if (fill) fill.style.width = (TIMER.total ? (TIMER.total - TIMER.left) / TIMER.total * 100 : 0) + "%";
  var btn = document.getElementById("timer-btn");
  if (btn) btn.textContent = TIMER.running ? "Pause" : "Start";
  var status = document.getElementById("timer-status");
  if (status) status.textContent = TIMER.running ? "Breathe slowly — practise is being counted." : (TIMER.left <= 0 ? "Lovely. Practice logged." : "Set a length, then start. Finishing logs your practice.");
}

function stopTimer(reset) {
  if (TIMER.handle) { clearInterval(TIMER.handle); TIMER.handle = null; }
  TIMER.running = false;
  if (reset) { TIMER.id = null; TIMER.total = 30; TIMER.left = 30; }
  updateTimerUI();
}

function timerStart() {
  if (TIMER.running) { stopTimer(false); return; }
  if (!TIMER.id) TIMER.id = VIEW_POSE;
  if (TIMER.left <= 0) TIMER.left = TIMER.total;
  TIMER.running = true;
  TIMER.handle = setInterval(function () {
    TIMER.left--;
    if (TIMER.left <= 0) {
      TIMER.left = 0;
      if (TIMER.handle) { clearInterval(TIMER.handle); TIMER.handle = null; }
      TIMER.running = false;
      var p = POSE_BY_ID[TIMER.id];
      if (p && ME) {
        addPractice(p, Math.max(1, TIMER.total / 60));
        toast("Practice logged · " + p.en + " ✓");
        render();
      } else {
        updateTimerUI();
      }
      return;
    }
    updateTimerUI();
  }, 1000);
  updateTimerUI();
}

/* ------------------------------------------------------------
   click handling
   ------------------------------------------------------------ */
document.addEventListener("click", function (e) {
  var el = e.target.closest("[data-act]");
  if (!el) return;
  var act = el.getAttribute("data-act");

  if (act === "nav") {
    var view = el.getAttribute("data-view");
    if (!ME) return;
    VIEW = view;
    VIEW_POSE = null;
    stopTimer(true);
    render();
    jumpTo(0);
    closeSage();
    return;
  }

  if (act === "theme") {
    toggleTheme();
    if (VIEW === "profile") render(); else applyTopbar();
    return;
  }

  if (act === "auth-mode") {
    AUTH.mode = el.getAttribute("data-mode");
    AUTH.error = "";
    render();
    return;
  }

  if (act === "pick-profile") {
    AUTH.mode = "signin";
    AUTH.username = el.getAttribute("data-username") || "";
    AUTH.error = "";
    render();
    var pass = document.getElementById("au-pass");
    if (pass) pass.focus();
    return;
  }

  if (act === "guest") {
    continueAsGuest();
    VIEW = "home"; VIEW_POSE = null;
    render(); jumpTo(0);
    toast("You're exploring as a guest");
    return;
  }

  if (act === "open-pose") {
    var id = el.getAttribute("data-id");
    if (!POSE_BY_ID[id]) return;
    VIEW = "pose"; VIEW_POSE = id;
    stopTimer(true);
    render(); jumpTo(0);
    return;
  }

  if (act === "filter-cat") {
    UI.cat = el.getAttribute("data-cat") || "all";
    if (VIEW !== "poses") { VIEW = "poses"; VIEW_POSE = null; }
    render();
    return;
  }

  if (act === "filter-coach") {
    UI.coach = el.getAttribute("data-coach") || "all";
    if (VIEW !== "poses") { VIEW = "poses"; VIEW_POSE = null; }
    render();
    return;
  }

  if (act === "toggle-anim") {
    var stage = document.getElementById("stage");
    if (!stage) return;
    stage.classList.toggle("paused");
    el.textContent = stage.classList.contains("paused") ? "Play motion" : "Pause motion";
    return;
  }

  if (act === "replay-anim") {
    var art = document.querySelector(".stage-art");
    if (!art) return;
    var inner = art.innerHTML;
    art.innerHTML = "";
    requestAnimationFrame(function () { art.innerHTML = inner; });
    return;
  }

  if (act === "timer-preset") {
    var sec = parseInt(el.getAttribute("data-sec"), 10) || 30;
    stopTimer(false);
    TIMER = { id: VIEW_POSE, total: sec, left: sec, running: false, handle: null };
    render();
    return;
  }

  if (act === "timer-toggle") { timerStart(); return; }

  if (act === "timer-reset") {
    stopTimer(false);
    TIMER.left = TIMER.total;
    updateTimerUI();
    return;
  }

  if (act === "mark-practised") {
    var pose = POSE_BY_ID[el.getAttribute("data-id")];
    if (!pose || !ME) return;
    addPractice(pose, pose.minutes);
    toast("Practice logged · " + pose.en + " ✓");
    render();
    return;
  }

  if (act === "set-coach") {
    var coachId = el.getAttribute("data-coach");
    if (!COACHES[coachId] || !ME) return;
    ME.coach = coachId;
    if (ME.coachesTried.indexOf(coachId) === -1) ME.coachesTried.push(coachId);
    saveDB();
    checkAch();
    render();
    toast(COACHES[coachId].name + " is your coach now");
    return;
  }

  if (act === "coach-poses") {
    UI.coach = el.getAttribute("data-coach");
    UI.cat = "all";
    UI.search = "";
    VIEW = "poses"; VIEW_POSE = null;
    stopTimer(true);
    render(); jumpTo(0);
    return;
  }

  if (act === "sage-open") { openSage(); return; }
  if (act === "sage-close") { closeSage(); return; }

  if (act === "quick-ask") {
    openSage();
    askSage(el.getAttribute("data-q"));
    return;
  }

  if (act === "ask-about") {
    var askPose = POSE_BY_ID[el.getAttribute("data-id")];
    if (!askPose) { openSage(); return; }
    openSage();
    askSage("Tell me about " + askPose.en + ".");
    return;
  }

  if (act === "export") { exportData(); return; }

  if (act === "import") {
    var file = document.getElementById("import-file");
    if (file) file.click();
    return;
  }

  if (act === "reset") {
    confirmDialog({
      title: "Reset your progress?",
      text: "XP, streak, minutes and practice history will be cleared. Your account stays.",
      confirm: "Reset progress",
      danger: true,
      onYes: function () { resetProgress(); toast("Progress reset"); }
    });
    return;
  }

  if (act === "signout") {
    confirmDialog({
      title: "Sign out?",
      text: "Your profile and progress stay saved on this device. You can sign back in with your username and password.",
      confirm: "Sign out",
      onYes: function () { stopTimer(true); AUTH.mode = "signin"; AUTH.username = ME ? ME.username : ""; signOut(); toast("Signed out"); }
    });
    return;
  }

  if (act === "delete") {
    confirmDialog({
      title: "Delete this account?",
      text: "This removes the profile and all of its progress from this browser. It cannot be undone.",
      confirm: "Delete account",
      danger: true,
      onYes: function () {
        stopTimer(true);
        AUTH.mode = "signup"; AUTH.error = ""; AUTH.username = ""; AUTH.name = "";
        deleteAccount();
        toast("Account deleted");
      }
    });
    return;
  }

  if (act === "ai-test") { testAi(); return; }
  if (act === "ai-remove") { removeAi(); return; }
});

/* ------------------------------------------------------------
   forms / input / change
   ------------------------------------------------------------ */
document.addEventListener("submit", async function (e) {
  var form = e.target;
  if (!form) return;

  if (form.id === "auth-form") {
    e.preventDefault();
    var btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = "One moment…"; }
    var fd = new FormData(form);
    var mode = form.getAttribute("data-mode");
    AUTH.username = String(fd.get("username") || "");
    var res;
    if (mode === "signup") {
      AUTH.name = String(fd.get("name") || "");
      res = await signUp(fd.get("name"), fd.get("username"), fd.get("password"));
    } else {
      res = await signIn(fd.get("username"), fd.get("password"));
    }
    if (res && res.error) {
      AUTH.error = res.error;
      render();
      return;
    }
    AUTH.error = ""; AUTH.name = ""; AUTH.username = "";
    VIEW = "home"; VIEW_POSE = null;
    render(); jumpTo(0);
    toast("Welcome, " + (ME.name || "Yogi"));
    return;
  }

  if (form.id === "sage-form") {
    e.preventDefault();
    var input = document.getElementById("sage-input");
    var text = input ? input.value : "";
    if (input) input.value = "";
    askSage(text);
    return;
  }

  if (form.id === "ai-form") {
    e.preventDefault();
    var ai = new FormData(form);
    saveAiFrom(ai);
    AI_TEST = aiReady() ? "Saved. Try “Test connection”." : "Saved. Add a key to go online.";
    render();
    toast("Sage AI settings saved");
    return;
  }
});

function saveAiFrom(fd) {
  var c = aiCfg();
  c.provider = String(fd.get("provider") || "openai");
  c.key = String(fd.get("key") || "").trim();
  c.model = String(fd.get("model") || "").trim();
  c.baseUrl = String(fd.get("baseUrl") || "").trim();
  c.enabled = !!fd.get("enabled");
  var demo = window.YOGA_DEMO_AI;
  c.demo = !!(demo && demo.key && c.key === demo.key);
  if (!c.key) c.demoCleared = true;
  else if (c.demo) c.demoCleared = false;
  SAGE.paused = false;
  SAGE.failures = 0;
  saveDB();
}

async function testAi() {
  var form = document.getElementById("ai-form");
  if (!form) return;
  var fd = new FormData(form);
  saveAiFrom(fd);
  if (!aiCfg().key) { toast("Add a key first"); render(); return; }
  var wasEnabled = aiCfg().enabled;
  aiCfg().enabled = true;
  saveDB();
  AI_TEST = "Testing the connection…";
  render();
  var res = await aiTest();
  aiCfg().enabled = wasEnabled || !!res.ok;
  saveDB();
  AI_TEST = res.ok ? "Connected. Sage is online." : "Test failed.";
  render();
  toast(res.ok ? "Sage is online ✓" : res.error, res.ok ? 2600 : 4200);
}

function removeAi() {
  confirmDialog({
    title: "Remove the AI key?",
    text: "Sage will answer from the built-in offline guide. You can add your own key again any time.",
    confirm: "Remove key",
    danger: true,
    onYes: function () {
      var c = aiCfg();
      c.key = ""; c.model = ""; c.baseUrl = ""; c.enabled = false; c.demo = false; c.demoCleared = true;
      SAGE.paused = false; SAGE.failures = 0;
      AI_TEST = "";
      saveDB(); render();
      toast("Online AI removed — offline guide active");
    }
  });
}

document.addEventListener("input", function (e) {
  if (e.target && e.target.id === "search") {
    UI.search = e.target.value;
    updateLibraryGrid();
  }
});

document.addEventListener("change", function (e) {
  var el = e.target;
  if (!el) return;

  if (el.getAttribute("data-change") === "ai-provider") {
    var form = document.getElementById("ai-form");
    if (form) saveAiFrom(new FormData(form));
    render();
    return;
  }

  if (el.getAttribute("data-change") === "import") {
    var file = el.files && el.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var res = importData(String(reader.result || ""));
      if (res && res.error) toast(res.error, 4000);
      else { toast("Progress imported ✓"); render(); }
    };
    reader.readAsText(file);
  }
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") closeSage();
});

/* ------------------------------------------------------------
   boot
   ------------------------------------------------------------ */
applyTheme();
render();
