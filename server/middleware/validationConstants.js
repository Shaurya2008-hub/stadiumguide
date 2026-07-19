/**
 * validationConstants.js — Pure allowed-value lists used by validation.js
 *
 * This file uses ES module syntax so it can be imported by both:
 *   - server/middleware/validation.js  (via require() — Node's CJS loader handles .js with "type" unset)
 *   - server/tests/validation.test.js (via import — Vitest ESM mode)
 *
 * IMPORTANT: Keep this file free of any require() calls or Express imports.
 */

export const ALLOWED_STADIUMS = ['metlife', 'sofi', 'atandt'];

export const ALLOWED_LANGUAGES = ['en', 'hi', 'es', 'fr', 'ar'];

export const ALLOWED_ACCESSIBILITY = [
  'wheelchair',
  'low-vision',
  'hard-of-hearing',
  'sensory',
  'family',
  'elderly',
];

// ─── Destination section validation ──────────────────────────────────────────
// Format: 1–3 digits (no leading zero) + optional letter suffix.
// Passes: "1", "99", "122", "115A", "300B"
// Fails:  "a", "0", "abc", "1234", "99X9"
export const SECTION_FORMAT_RE = /^[1-9]\d{0,2}[a-zA-Z]?$/;

