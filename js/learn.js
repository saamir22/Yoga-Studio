/* ============================================================
   Yoga Studio — Sage, the guide (offline answers + online chat)
   ============================================================ */
"use strict";

/* ------------------------------------------------------------
   text helpers
   ------------------------------------------------------------ */
function normText(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u0900-\u097F\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatMsg(text) {
  var out = esc(text || "");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  out = out.replace(/^- /gm, "• ");
  return out;
}

function coachVoice() {
  var c = activeCoach();
  return c.name;
}

function firstName() {
  return (ME && ME.name ? ME.name : "friend").split(" ")[0];
}

/* ------------------------------------------------------------
   pose matching
   ------------------------------------------------------------ */
var STOP_WORDS = {
  pose: 1, poses: 1, yoga: 1, asana: 1, asanas: 1, mudra: 1, mudras: 1, with: 1, what: 1, which: 1, help: 1,
  good: 1, best: 1, from: 1, that: 1, this: 1, have: 1, your: 1, body: 1,
  mind: 1, tell: 1, about: 1, does: 1, work: 1, practise: 1, practice: 1,
  learn: 1, show: 1, more: 1, like: 1, there: 1, they: 1, want: 1, need: 1
};

var POSE_SYNONYMS = {
  "warrior 1": "virabhadrasana1", "warrior one": "virabhadrasana1", "warrior i": "virabhadrasana1",
  "warrior 2": "virabhadrasana2", "warrior two": "virabhadrasana2", "warrior ii": "virabhadrasana2",
  "warrior 3": "virabhadrasana3", "warrior three": "virabhadrasana3", "warrior iii": "virabhadrasana3",
  "half lord": "ardhamatsyendra", "lord of the fishes": "ardhamatsyendra",
  "hand to big toe": "hastapadangustha", "big toe pose": "hastapadangustha",
  "wide legged": "prasarita", "wide-legged": "prasarita",
  "upward facing dog": "urdhvamukha", "up dog": "urdhvamukha"
};

function hasWord(t, w) {
  return new RegExp("(^|\\s)" + w + "($|\\s)", "i").test(t);
}

function findPose(q) {
  var t = normText(q);
  if (!t) return null;
  var synKeys = Object.keys(POSE_SYNONYMS);
  for (var si = 0; si < synKeys.length; si++) {
    if (t.indexOf(synKeys[si]) !== -1) {
      var synPose = POSE_BY_ID[POSE_SYNONYMS[synKeys[si]]];
      if (synPose) return synPose;
    }
  }
  var best = null, bestScore = 0;
  POSES.forEach(function (p) {
    var score = 0;
    var en = normText(p.en);
    var iast = normText(p.iast);
    var id = normText(p.id);
    if (t.indexOf(en) !== -1) score += 8 + en.length / 4;
    if (t.indexOf(iast) !== -1) score += 8 + iast.length / 4;
    if (t.indexOf(normText(p.dev)) !== -1) score += 9;
    if (hasWord(t, id)) score += 7;
    en.split(" ").forEach(function (w) {
      if (w.length >= 4 && !STOP_WORDS[w] && hasWord(t, w)) score += 1.4;
    });
    if (score > bestScore) { bestScore = score; best = p; }
  });
  return bestScore >= 1.4 ? best : null;
}

/* ------------------------------------------------------------
   answer builders
   ------------------------------------------------------------ */
function poseAnswer(p) {
  var done = ME && ME.practice && ME.practice[p.id] ? ME.practice[p.id].count : 0;
  var lines = [];
  lines.push("**" + p.dev + "**");
  lines.push("**" + p.iast + " · " + p.en + "**");
  lines.push("");
  lines.push(p.cue);
  lines.push("");
  lines.push("**How to practise**");
  p.steps.forEach(function (s, i) { lines.push((i + 1) + ". " + s); });
  lines.push("");
  lines.push("**Benefits:** " + p.benefits.join(", ") + ".");
  lines.push("**Breath:** " + p.breath + " · **Hold:** about " + p.minutes + " min · **Level:** " + p.level + ".");
  lines.push("**Care:** " + p.avoid);
  if (done) lines.push("\nYou've practised this " + done + (done === 1 ? " time" : " times") + " — lovely consistency.");
  lines.push("\nWould you like me to build a short sequence around it?");
  return lines.join("\n");
}

function sequenceAnswer(title, ids, intro) {
  var list = ids.map(function (id, i) {
    var p = POSE_BY_ID[id];
    return p ? (i + 1) + ". **" + p.dev + "** — " + p.iast + " (" + p.en + "), " + p.breath : "";
  }).filter(Boolean);
  var mins = ids.reduce(function (sum, id) {
    var p = POSE_BY_ID[id];
    return sum + (p ? p.minutes : 0);
  }, 0);
  return "**" + title + "** — about " + mins + " minutes\n\n" + intro + "\n\n" + list.join("\n") +
    "\n\nMove slowly, rest whenever you need, and finish with a soft exhale. " +
    "Want the details of any pose in this flow?";
}

function mudraListAnswer() {
  var list = mudras().map(function (p, i) {
    return (i + 1) + ". **" + p.dev + "** — " + p.iast + " (" + p.en + ")";
  });
  return "**14 mudras in the studio**\n\n" + list.join("\n") +
    "\n\nA mudra is a hand seal. Rest the hands on the knees or at the heart, keep the touch light, and let the breath stay slow. " +
    "Ask me about any one — for example “How do I do Chin Mudra?”";
}

function coachAnswer(c) {
  var poses = (COACH_POSES[c.id] || []).slice(0, 6).map(function (id) {
    var p = POSE_BY_ID[id];
    return p ? p.iast + " (" + p.en + ")" : "";
  }).filter(Boolean).join(", ");
  return "**" + c.name + "** — " + c.tag + "\n\n" + c.blurb +
    "\n\n**Teaching style:** " + c.style +
    "\n**Loves:** " + c.likes +
    "\n**Favourite poses:** " + poses + "." +
    "\n\n*“" + c.quote + "”*\n\nYou can choose a coach in the Coaches tab. Both of them share all 50 poses.";
}

function recommendedAnswer() {
  var coachId = ME && ME.coach ? ME.coach : "anaya";
  var pool = (COACH_POSES[coachId] || []).filter(function (id) {
    return !(ME && ME.practice && ME.practice[id]);
  });
  if (pool.length < 3) pool = COACH_POSES[coachId] || [];
  var picks = pool.slice(0, 3);
  return sequenceAnswer(
    "A gentle practice for today",
    picks,
    "Since you're with " + COACHES[coachId].name + " today, try these three. They balance effort with softness."
  );
}

/* ------------------------------------------------------------
   offline guide
   ------------------------------------------------------------ */
function offlineAnswer(question) {
  var q = normText(question);
  var coach = activeCoach();
  var pose = findPose(question);

  /* greetings and identity */
  if (/^(hi|hey|hello|namaste|namaskar|good morning|good evening)\b/.test(q) && q.length < 40) {
    return "Namaste, " + firstName() + ". I'm **Sage**, here with **" + coach.name + "**'s voice today. " +
      "Ask me about any of the 50 poses, a short sequence, your breath, or a mudra — or tap a prompt below.";
  }
  if (/thank|thanks|cheers/.test(q)) {
    return "You're very welcome, " + firstName() + ". " + coach.name + " says the best practice is the one you actually do. " +
      "Come back whenever you want another sequence or a pose explained.";
  }
  if (/who are you|your name|what are you|are you (a )?(bot|ai|human|real)/.test(q)) {
    return "I'm **Sage**, the guide inside Yoga Studio. Right now I'm speaking with **" + coach.name + "**'s voice — " + coach.tag.toLowerCase() + ". " +
      "I know all 50 poses and mudras, their Sanskrit names, steps and benefits. When the online AI is connected I can also answer wider questions; offline I still cover the studio.";
  }
  if (/\b(abhay|anaya)\b/.test(q)) {
    var named = /abhay/.test(q) ? COACHES.abhay : COACHES.anaya;
    return coachAnswer(named);
  }

  /* concepts */
  if (/difference|different|versus|\bvs\b/.test(q) && /asana|mudra/.test(q)) {
    return "**Asana vs mudra**\n\nAn **asana** is a body posture — standing, seated, a twist or a backbend. It works with alignment, strength and breath.\n\nA **mudra** is a hand seal. The fingers form a shape, the hands rest on the knees or at the heart, and the practice is quieter: breath, attention and intention.\n\n" +
      "In this studio you have **36 asanas** and **14 mudras**. Both count as practice — a mudra is not a lesser pose.";
  }
  if (/what is (an |a )?asana|meaning of asana/.test(q)) {
    return "**Asana** (आसन) means “seat” or “posture”. In modern yoga it is any physical shape — from Mountain Pose to Crow. " +
      "The old idea is steady and comfortable: sthira sukham āsanam. Start with the shape you can hold while breathing easily.";
  }
  if (/what is (a |an )?mudra|meaning of mudra/.test(q) && !pose) {
    return "**Mudra** (मुद्रा) means “seal” or “gesture”. Mudras are hand shapes used with slow breath to gather attention. " +
      "They are gentle: rest the hands on the knees or at the heart, keep the touch light, and stay for a few slow breaths.\n\n" +
      "The studio has 14, including Chin, Anjali and Padma Mudra. Ask me about one by name.";
  }
  if (/sanskrit|transliterat|iast|devanagari/.test(q)) {
    return "**Sanskrit first**\n\nEvery pose in the studio shows the Sanskrit name in Devanagari on top — for example **ताड़ासन** — with the transliteration and English below: **Tāḍāsana · Mountain Pose**.\n\n" +
      "Sanskrit names are usually compounds. Tāḍā means mountain, āsana means posture. Knowing the pieces makes the names much easier to remember.";
  }
  if (/how many|number of|count/.test(q) && /pose|asana|mudra/.test(q)) {
    return "The studio holds **50 practices**: **36 asanas** and **14 mudras**. " +
      "They are grouped into standing, seated, backbends, twists, balance, restorative and mudras. You can filter them in the Poses tab.";
  }

  /* breath and safety */
  if (/breath|breathe|breathing|pranayama|inhale|exhale/.test(q) && !/pose|asana/.test(q)) {
    return "**A simple breath practice**\n\n1. Sit tall in Easy Pose, hands on the knees.\n2. Breathe in through the nose for 4 counts.\n3. Hold gently for 4.\n4. Breathe out for 6.\n5. Rest for 2, then repeat 6–8 rounds.\n\n" +
      "The longer exhale is what settles the nervous system. Keep the jaw and shoulders soft. If you feel dizzy, return to your natural breath.";
  }
  if (/breath|breathe|breath support/.test(q)) {
    return "In a pose, let the breath lead. **Inhale to lengthen or lift; exhale to fold, twist or soften.** " +
      "If you cannot breathe smoothly, you have gone too far — back off a little and try again.\n\nTry three slow breaths in your current pose, then ask me for a sequence.";
  }
  if (/how long|hold|timer|seconds|minutes/.test(q) && !pose) {
    return "**How long to hold**\n\nBeginners: 3–5 slow breaths, or 20–40 seconds.\nSteady practice: 5–8 breaths, or 45–90 seconds.\nRestorative poses: 2–5 minutes.\n\n" +
      "Use the hold timer on any pose page. Consistency beats a long heroic hold — come out while the breath is still easy.";
  }
  if (/pregnan|injur|surgery|pain|hurt|dizz|blood pressure|glaucoma|hernia|wrist|knee/.test(q) && !/back|lower back/.test(q)) {
    return "**Please take care**\n\nI can explain the poses, but I can't assess your body. With an injury, pregnancy, recent surgery, dizziness or a health condition, check with a doctor or a qualified local teacher first.\n\n" +
      "In general: stop if you feel sharp pain, numbness or dizziness; keep the breath smooth; use props and walls; and choose gentler options like Child's Pose, Easy Pose or a supported Bridge.\n\n" +
      "Tell me which area you'd like to be gentle with and I'll suggest a soft sequence.";
  }

  /* sequences by need */
  if (/back|lumbar|spine/.test(q) && /pain|lower|ache|stiff|gentle|help|hurt|tight/.test(q)) {
    return sequenceAnswer(
      "A gentle back-care sequence",
      ["catcow", "jathara", "setubandha", "apanasana", "balasana"],
      "Slow, supported movement for the lower back. Keep every shape small and pain-free; if anything sharpens, stop."
    );
  }
  if (/sleep|bedtime|night|insomnia|wind down|evening/.test(q)) {
    return sequenceAnswer(
      "An evening wind-down",
      ["catcow", "paschimottanasana", "baddhakonasana", "jathara", "savasana"],
      "Dim the lights, move slowly, and let each exhale be longer than the inhale."
    );
  }
  if (/stress|anxious|anxiety|nervous|calm|relax|overwhelm/.test(q)) {
    return sequenceAnswer(
      "A calming sequence",
      ["balasana", "catcow", "jathara", "sukhasana", "anjali"],
      "Soft shapes and a slow exhale. You can stay longer in Child's Pose if you like."
    );
  }
  if (/morning|wake|start my day|energy|energis|energiz|sun/.test(q)) {
    return sequenceAnswer(
      "A short morning flow",
      ["tadasana", "catcow", "bhujangasana", "virabhadrasana2", "balasana"],
      "Wake the spine gently, then build a little warmth. Shorten any hold if you're in a hurry — the breath matters more than the clock."
    );
  }
  if (/desk|office|sitting|computer|shoulder|neck/.test(q)) {
    return sequenceAnswer(
      "A desk-day reset",
      ["tadasana", "catcow", "gomukhasana", "ardhamatsyendra", "chin"],
      "For shoulders, hips and a stiff spine. A chair or wall is completely fine."
    );
  }
  if (/beginner|start|new to yoga|first time|foundation/.test(q)) {
    return sequenceAnswer(
      "Your first practice",
      ["tadasana", "catcow", "trikonasana", "sukhasana", "savasana"],
      "Five friendly shapes. Nothing needs to look perfect — breathe, stay curious, and rest whenever you want."
    );
  }
  if (/balance|steady|focus|concentrat/.test(q)) {
    return sequenceAnswer(
      "A balance practice",
      ["tadasana", "vrikshasana", "garudasana", "virabhadrasana3", "sukhasana"],
      "Use a wall beside you. Fix your gaze on one still point and keep the breath even."
    );
  }
  if (/core|strength|strong|abs|stamina/.test(q)) {
    return sequenceAnswer(
      "A gentle strength practice",
      ["utkatasana", "navasana", "vasishthasana", "setubandha", "balasana"],
      "Strength built on breath. Lower the effort whenever the breath gets ragged."
    );
  }
  if (/flexib|hamstring|hip|shoulder|stretch|tight/.test(q)) {
    return sequenceAnswer(
      "A flexibility practice",
      ["catcow", "parsvottanasana", "baddhakonasana", "gomukhasana", "paschimottanasana"],
      "Long, patient holds. Soften before you deepen — never bounce."
    );
  }
  if (/workout|fitness|sweat|weight|tone/.test(q)) {
    return sequenceAnswer(
      "A stronger, breath-led practice",
      ["utkatasana", "virabhadrasana1", "navasana", "bhujangasana", "savasana"],
      "Yoga builds strength through control rather than speed. Keep the joints stacked and the breath smooth."
    );
  }

  /* specific pose */
  if (pose) return poseAnswer(pose);

  /* general mudra / coach / recommendations */
  if (/mudra/.test(q)) {
    return mudraListAnswer();
  }
  if (/coach|teacher|who teaches|abhay|anaya/.test(q)) {
    return "There are two coaches: **Abhay** for strength, standing poses and backbends; **Anaya** for softness, restorative shapes, twists and mudras.\n\n" +
      "You can switch any time in the Coaches tab. Sage speaks in whichever coach's voice you've chosen — currently **" + coach.name + "**.";
  }
  if (/recommend|suggest|what should i|today|routine|sequence|flow|practise/.test(q)) {
    return recommendedAnswer();
  }
  if (/list|all poses|every pose|show me poses/.test(q)) {
    return "I can't list all 50 in one message without turning this into a book, but the **Poses** tab has every one with a search box and filters.\n\n" +
      "Try: standing, seated, backbends, twists, balance, restorative, or mudras. Or ask me about a name and I'll explain it.";
  }
  if (/surya namaskar|sun salutation/.test(q)) {
    return sequenceAnswer(
      "A simple sun salutation",
      ["tadasana", "urdhvamukha", "bhujangasana", "balasana", "tadasana"],
      "A short, gentle round. Roll down and up slowly, and step rather than jump if you prefer."
    );
  }

  /* fallback */
  var suggestions = ["tadasana", "vrikshasana", "bhujangasana"];
  var coachPool = COACH_POSES[coach.id] || [];
  if (coachPool.length) suggestions = coachPool.slice(0, 3);
  return "I'm not sure I caught that, " + firstName() + ". I'm best with the studio itself: a pose, a mudra, a breath, or a short sequence.\n\n" +
    "Try asking:\n- “Tell me about Trikonasana”\n- “Suggest a short morning flow”\n- “How do I do Chin Mudra?”\n- “Which poses are gentle for my lower back?”\n\n" +
    "Or begin with **" + POSE_BY_ID[suggestions[0]].iast + "** (" + POSE_BY_ID[suggestions[0]].en + ") in the Poses tab.";
}

/* ------------------------------------------------------------
   drawer rendering
   ------------------------------------------------------------ */
function sageWelcome() {
  var coach = activeCoach();
  return "Namaste, " + firstName() + ". I'm **Sage**, your guide inside Yoga Studio. " +
    "I'm speaking with **" + coach.name + "**'s voice today — " + coach.tag.toLowerCase() + ".\n\n" +
    "Ask me about any of the 50 poses and mudras, your breath, or a short sequence. Every answer works offline; with a key added, I can also use the online AI.";
}

function renderSage() {
  var body = document.getElementById("sage-body");
  if (!body) return;
  var html = "";
  if (!SAGE.messages.length) {
    html += '<div class="msg bot"><span class="who">Sage · ' + esc(activeCoach().name) + '</span>' +
      '<div class="bubble">' + formatMsg(sageWelcome()) + '</div></div>';
  }
  SAGE.messages.forEach(function (m) {
    if (m.role === "user") {
      html += '<div class="msg user"><span class="who">You</span><div class="bubble">' + formatMsg(m.text) + '</div></div>';
    } else {
      html += '<div class="msg bot"><span class="who">Sage · ' + esc(activeCoach().name) + '</span>' +
        '<div class="bubble">' + formatMsg(m.text) + '</div></div>';
    }
  });
  if (SAGE.busy) {
    html += '<div class="msg bot"><span class="who">Sage</span><div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div></div>';
  }
  body.innerHTML = html;

  var quick = document.getElementById("sage-quick");
  if (quick) quick.hidden = SAGE.messages.length > 0;

  var status = document.getElementById("sage-status");
  if (status) {
    if (SAGE.paused) status.textContent = "Online paused · offline guide";
    else status.textContent = "Sage · " + aiStatus();
  }
  var note = document.getElementById("sage-note");
  if (note) {
    var c = aiCfg();
    if (c.demo && aiReady()) {
      note.textContent = "Class demo: shared key, free models only. Offline answers always work.";
    } else if (aiReady()) {
      note.textContent = "Online AI uses your saved key. Avoid sharing private details.";
    } else {
      note.textContent = "Offline guide — no key needed. Add one in Profile → Sage AI.";
    }
  }
  body.scrollTop = body.scrollHeight;
}

function openSage() {
  var drawer = document.getElementById("sage-drawer");
  var scrim = document.getElementById("drawer-scrim");
  if (!drawer) return;
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden", "false");
  if (scrim) scrim.classList.add("show");
  renderSage();
  var input = document.getElementById("sage-input");
  if (input) setTimeout(function () { input.focus(); }, 260);
}

function closeSage() {
  var drawer = document.getElementById("sage-drawer");
  var scrim = document.getElementById("drawer-scrim");
  if (!drawer) return;
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden", "true");
  if (scrim) scrim.classList.remove("show");
}

function sageFailNote(err) {
  if (!err) return "";
  return "*Online AI is unavailable right now — " + err + " Here's the offline guide.*\n\n";
}

async function askSage(raw) {
  var text = String(raw || "").trim().slice(0, 600);
  if (!text || SAGE.busy) return;
  SAGE.messages.push({ role: "user", text: text });
  SAGE.busy = true;
  renderSage();

  var online = aiReady() && !SAGE.paused;
  if (online) {
    var messages = [{ role: "system", content: aiSystemPrompt() }].concat(aiDialogue());
    var res = await aiChat(messages);
    if (res.text) {
      SAGE.failures = 0;
      SAGE.messages.push({ role: "bot", text: res.text });
      SAGE.busy = false;
      renderSage();
      return;
    }
    SAGE.failures = (SAGE.failures || 0) + 1;
    if (SAGE.failures >= 3) {
      SAGE.paused = true;
      if (DB.ai) { DB.ai.enabled = false; saveDB(); }
      toast("Online AI paused after 3 errors — offline guide is still here.");
    }
    var offline = offlineAnswer(text);
    SAGE.messages.push({ role: "bot", text: sageFailNote(res.error) + offline });
    SAGE.busy = false;
    renderSage();
    return;
  }

  await new Promise(function (resolve) { setTimeout(resolve, 340); });
  var answer = offlineAnswer(text);
  if (VIEW === "pose" && VIEW_POSE) {
    var p = POSE_BY_ID[VIEW_POSE];
    if (p && !findPose(text) && /this pose|it|this one/.test(normText(text))) answer = poseAnswer(p);
  }
  SAGE.messages.push({ role: "bot", text: answer });
  SAGE.busy = false;
  renderSage();
}
