/* ============================================================
   Yoga Studio — shared demo AI (optional)
   ------------------------------------------------------------
   Fill this in when you want EVERY visitor to be able to chat
   with the real AI without adding a key (for example, a school
   project demo).

   !!! THIS FILE IS PUBLIC ONCE YOU HOST THE APP !!!
   Anyone can read the key from the page source. Use a key that
   is limited to free models (OpenRouter: model "openrouter/free")
   and revoke/rotate it after the demo.

   Leave YOGA_DEMO_AI unset for the normal offline-first behaviour.
   Visitors can always replace the demo key with their own in
   Profile -> Sage AI, or switch online AI off.
   ============================================================ */
window.YOGA_DEMO_AI = {
  provider: "openrouter",
  // Paste a NEW OpenRouter key here (free models only) to enable a shared
  // class-demo AI. Leave empty for the offline-first behaviour.
  key: "",
  model: "openrouter/free"
};
