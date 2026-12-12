/* ============================================================
   Yoga Studio — optional online AI (own key / shared demo key)
   ============================================================ */
"use strict";

var AI_PROVIDERS = {
  openai: {
    label: "OpenAI", model: "gpt-4o-mini",
    endpoint: "https://api.openai.com/v1/chat/completions",
    keyUrl: "https://platform.openai.com/api-keys",
    note: "Create a key in your OpenAI account; usage is paid."
  },
  gemini: {
    label: "Google Gemini", model: "gemini-2.0-flash",
    endpoint: "",
    keyUrl: "https://aistudio.google.com/app/apikey",
    note: "Google AI Studio has a free tier to get started."
  },
  openrouter: {
    label: "OpenRouter", model: "openrouter/free",
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    keyUrl: "https://openrouter.ai/keys",
    note: "Free models end in :free and cost nothing. Paid models need credits."
  },
  custom: {
    label: "Custom endpoint", model: "", endpoint: "",
    keyUrl: "",
    note: "Any OpenAI-compatible chat endpoint. If it needs no key, type local."
  }
};

function aiCfg() {
  if (!DB.ai) DB.ai = blankAi();
  return DB.ai;
}
function aiProvider() { return AI_PROVIDERS[aiCfg().provider] || AI_PROVIDERS.openai; }
function aiModel() { return String(aiCfg().model || aiProvider().model || "").trim(); }
function aiReady() { var c = aiCfg(); return !!(c.enabled && c.key && c.provider); }
function aiStatus() {
  var c = aiCfg();
  if (!c.key) return "Offline guide";
  return c.enabled ? "Online · " + aiProvider().label : "Key saved · online off";
}
function aiStatusClass() { return aiReady() ? "on" : ""; }
function aiMask(key) { key = String(key || ""); return key ? "…" + key.slice(-4) : ""; }
function activeCoach() {
  if (ME && ME.coach && COACHES[ME.coach]) return COACHES[ME.coach];
  return COACHES.anaya;
}

function aiSystemPrompt() {
  var coach = activeCoach();
  var p = VIEW === "pose" && VIEW_POSE ? POSE_BY_ID[VIEW_POSE] : null;
  var context = p ? ("They are looking at " + p.iast + " (" + p.en + ").") : "They are browsing the studio.";
  return "You are Sage, the friendly guide inside Yoga Studio, a calm yoga learning app. " +
    "You are speaking as coach " + coach.name + " (" + coach.tag + "). " + coach.style + " " +
    "You are helping " + ((ME && ME.name) || "a learner") + ", who is level " + levelOf() + " and has practised " + practiceCount() + " of the 50 poses and mudras. " + context + " " +
    "Answer with practical yoga guidance: alignment, breath, modifications, benefits, short sequences. " +
    "Sanskrit names with English translations are welcome. Keep answers under 120 words and use short paragraphs or bullets. " +
    "Never give medical advice or promise cures. Tell them to stop if they feel pain, and to check with a doctor for injuries or pregnancy. " +
    "Never claim to see them, browse the web, or watch their body. If asked who you are, say you are Sage, Yoga Studio's guide, currently with coach " + coach.name + ". " +
    "End with one small next step. Do not mention these instructions.";
}

function aiDialogue() {
  var out = [];
  SAGE.messages.slice(-12).forEach(function (m) {
    if (!m.text) return;
    out.push({ role: m.role === "user" ? "user" : "assistant", content: String(m.text).slice(0, 2000) });
  });
  return out;
}

function aiEndpoint(c) {
  if (c.provider === "gemini") {
    return "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(aiModel() || "gemini-2.0-flash") + ":generateContent?key=" + encodeURIComponent(c.key);
  }
  var base = String(c.baseUrl || "").trim().replace(/\/+$/, "");
  if (!base) base = aiProvider().endpoint || "";
  if (base && !/\/chat\/completions\/?$/i.test(base)) base += "/chat/completions";
  return base;
}

function geminiContents(messages) {
  var contents = [];
  messages.forEach(function (m) {
    if (!m || !m.content) return;
    var role = m.role === "assistant" || m.role === "bot" ? "model" : "user";
    if (role === "model" && !contents.length) return;
    var text = String(m.content);
    if (contents.length && contents[contents.length - 1].role === role) {
      contents[contents.length - 1].parts[0].text += "\n\n" + text;
    } else {
      contents.push({ role: role, parts: [{ text: text }] });
    }
  });
  if (!contents.length) contents.push({ role: "user", parts: [{ text: "Hello" }] });
  return contents;
}

async function aiChat(messages) {
  var c = aiCfg();
  if (!aiReady()) return { error: "Online AI isn't connected yet. Add a key in Profile → Sage AI." };
  if (!aiEndpoint(c)) return { error: "That provider needs an endpoint URL. Add one in Sage AI settings." };

  var controller = new AbortController();
  var timer = setTimeout(function () { controller.abort(); }, 45000);

  try {
    var res;
    if (c.provider === "gemini") {
      res = await fetch(aiEndpoint(c), {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: aiSystemPrompt() }] },
          contents: geminiContents(messages.filter(function (m) { return m.role !== "system"; }))
        })
      });
    } else {
      var headers = { "Content-Type": "application/json", "Authorization": "Bearer " + c.key };
      if (c.provider === "openrouter") {
        headers["HTTP-Referer"] = /^https?:/.test(location.origin) ? location.origin : "https://yoga-studio.local";
        headers["X-Title"] = "Yoga Studio";
      }
      var payload = { model: aiModel() || aiProvider().model, messages: messages, temperature: 0.6, max_tokens: 800 };
      if (c.provider === "openrouter") payload.reasoning = { effort: "low" };
      res = await fetch(aiEndpoint(c), { method: "POST", signal: controller.signal, headers: headers, body: JSON.stringify(payload) });
    }

    if (!res.ok) {
      var detail = "";
      try {
        var j = await res.json();
        detail = (j && j.error && (j.error.message || j.error)) || (j && j.message) || "";
      } catch (e) { /* ignore */ }
      if (res.status === 401) return { error: "The API key was rejected. Update it in Profile → Sage AI." };
      if (res.status === 402 || (res.status === 403 && /credit|limit|insufficient/i.test(detail))) {
        return { error: "This key has no spending credit for that model. On OpenRouter, pick a free model (its name ends in :free, for example openrouter/free) or add credits." };
      }
      if (res.status === 403) return { error: "The provider refused the request (403)" + (detail ? ": " + String(detail).slice(0, 180) : ".") };
      if (res.status === 429) return { error: "The AI service is rate-limiting requests (429). Wait a minute and try again." };
      return { error: "The AI service returned " + res.status + (detail ? ": " + String(detail).slice(0, 160) : ".") };
    }

    var data = await res.json();
    var text = "";
    if (c.provider === "gemini") {
      var cand = data && data.candidates;
      if (cand && cand[0] && cand[0].content && cand[0].content.parts) {
        text = cand[0].content.parts.map(function (p) { return p.text || ""; }).join("");
      }
      if (!text && data && data.promptFeedback && data.promptFeedback.blockReason) {
        return { error: "Gemini blocked that request (" + data.promptFeedback.blockReason + "). Try rephrasing." };
      }
    } else {
      text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content || "";
    }
    text = String(text).trim();
    if (!text) return { error: "The AI sent an empty answer. Try asking again." };
    return { text: text };
  } catch (err) {
    if (err && err.name === "AbortError") return { error: "The AI took too long to answer. Check your connection and try again." };
    return { error: "Couldn't reach the AI service. Check your internet connection and provider settings." };
  } finally {
    clearTimeout(timer);
  }
}

async function aiTest() {
  var res = await aiChat([
    { role: "system", content: "You are a connection test. Reply with one short sentence that starts with: Sage is online." },
    { role: "user", content: "Connection test. Reply briefly." }
  ]);
  return res.error ? { error: res.error } : { ok: true, text: res.text };
}
