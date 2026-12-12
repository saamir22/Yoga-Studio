# Yoga Studio

A static, offline-first yoga learning app with **50 animated practices** — **36 asanas** and **14 mudras**. Every pose shows the **Sanskrit name in Devanagari on top** and the **English name below**, with a hand-drawn animated figure or mudra hand.

No build step, no server, no npm. Open `index.html` in any modern browser.

---

## What’s inside

- **50 practices** across standing, seated, backbends, twists, balance, restorative and mudras.
- **Per-pose animation** (calm, sway, reach, lift, flow, rest, twist, pulse) with **Pause motion** and **Replay**.
- **Hold timer** with 30 s / 1 m / 2 m / 5 m presets. Finishing a timer logs the practice, minutes and XP.
- **Two coaches**:
  - **Abhay** — strength, standing poses, core work and backbends.
  - **Anaya** — softness, restorative shapes, slow twists and mudras.
  - The chosen coach changes home recommendations and Sage’s voice.
- **Sage**, the in-app guide:
  - A substantial **offline answer engine**: pose explanations, benefits, steps, breath, safety, mudras, and curated sequences for morning, sleep, stress, back care, desk days, balance, strength and flexibility.
  - **Optional online AI** with OpenAI, Google Gemini, OpenRouter or any OpenAI-compatible endpoint.
  - Automatic fallback to offline answers if the online request fails.
- **Local accounts**:
  - Create profile / sign in / guest.
  - Salted, hashed passwords (SHA-256 where available, FNV fallback).
  - Multiple profiles on one device, switching, sign out, delete, reset.
  - Export/import a JSON backup per profile.
- **Progress**: XP, levels, streaks, total minutes, sessions, per-category completion, ten achievements and recent practice history.
- **Light and dark themes**, responsive layout, reduced-motion support.

All account and progress data stays in this browser’s `localStorage`. Nothing is uploaded by the app itself.

---

## Run it

1. Open the folder.
2. Double-click **`index.html`** (or drag it into a browser).

That’s it. The app works from `file://` with no internet connection. For the AirDrop/USB copy, keep the folder structure together.

---

## Accounts

- **Create profile** — name, unique username (2–20 letters/numbers/`.`/`_`/`-`), password of 6+ characters.
- **Sign in** — username + password. Profiles are listed by name on the auth screen.
- **Continue as guest** — a local guest profile with full practice features.
- **Profile → Export / Import** — JSON backup of the current profile’s XP, streak, minutes, practice history, coach and achievements.
- **Delete account** — removes only that profile and its progress.

There is **no cloud sync and no password recovery**. Clearing site data removes everything, so export a backup if it matters.

---

## Sage AI

### Offline (default)
Sage works fully offline. No key is needed. The drawer is labelled **Offline guide**, and answers cover the studio, breath, safety and sequences.

### Online (optional)
Go to **Profile → Sage AI**:

1. Choose a provider.
2. Paste an API key.
3. Set a model (or leave blank for the provider default).
4. Tick **Use online AI**.
5. Press **Save settings**, then **Test connection**.

Notes:

- **OpenRouter free models** end in `:free`. The demo model is `openrouter/free`. Paid models need credit on the key.
- A **Custom endpoint** needs a base URL such as `https://your-server/v1`; the app appends `/chat/completions` if needed.
- Online messages go directly from the browser to the provider. Avoid typing private health details into any online AI.
- If the provider fails three times, online AI pauses automatically and Sage continues offline. Re-enable it in the profile panel.

### Shared class-demo key (optional)
`config.js` can seed a public demo key for every visitor:

```js
window.YOGA_DEMO_AI = {
  provider: "openrouter",
  key: "sk-or-v1-...",      // use a free-model-only key
  model: "openrouter/free"
};
```

**This file is public once hosted.** Use a key restricted to free models, set a spending limit, and rotate/revoke it after the demo. It is intentionally **empty by default** so the app starts on the reliable offline guide. Visitors can always replace the demo key with their own or remove it in **Profile → Sage AI**.

> The old classroom demo key used by an earlier build has been revoked by OpenRouter, so it was removed. Add a fresh key above if you want visitors to get online AI without setup.

---

## Hosting on Netlify Drop

1. Make sure the site folder contains `index.html` at its root (this folder).
2. Zip these files only:
   - `index.html`
   - `styles.css`
   - `config.js`
   - `data.js`
   - `js/pose.js`
   - `js/core.js`
   - `js/ai.js`
   - `js/learn.js`
   - `js/app.js`
3. Use forward-slash paths inside the zip (`js/app.js`, not `js\app.js`). PowerShell’s `Compress-Archive` writes backslashes, which Netlify can reject. The included `yoga-studio-site.zip` is already built correctly.
4. Go to <https://app.netlify.com/drop>, drag in the zip, and wait for the deploy.
5. Open the site URL. It should show the Yoga Studio auth screen.

No build command, publish directory or environment variables are needed.

---

## Safety & content

- Poses are taught as general educational guidance, not medical advice.
- Every pose card includes a **Care** note. Common safety advice: stop on sharp pain, numbness or dizziness; use props and a wall; check with a doctor for injuries, pregnancy, recent surgery or health conditions.
- Avoid deep backbends, inversions or long holds if they are not appropriate for your body.
- The AI is instructed not to give medical advice or claim to see the learner.

---

## File structure

```
yoga-studio/
├─ index.html          app shell, top bar, Sage drawer
├─ styles.css          design system, figures, mudra hands, animations, dark mode
├─ config.js           optional shared demo AI key (empty by default)
├─ data.js             50 practices + categories + coach assignments
├─ js/
│  ├─ pose.js          parametric SVG figure + mudra hand generator
│  ├─ core.js          storage, accounts, hashing, XP/streaks, achievements, dialogs
│  ├─ ai.js            provider presets and online chat client
│  ├─ learn.js         Sage drawer, offline answer engine, online/offline fallback
│  └─ app.js           views, router, timer, filters, forms, events
└─ README.md
```

`yoga-studio-site.zip` is the deploy-ready build of everything except the README.
