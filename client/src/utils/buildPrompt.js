/**
 * buildPrompt.js — Assembles the POST body for /api/guide
 *
 * Keeps all field-shaping logic out of components so it can be
 * unit-tested independently of React.
 */

/**
 * Build the request payload for POST /api/guide.
 *
 * @param {object} params
 * @param {string}   params.stadium          - Stadium ID (e.g. 'metlife')
 * @param {string}   params.currentGate      - Gate the fan is entering (e.g. 'A')
 * @param {string}   params.destination      - Section number (e.g. '122')
 * @param {string[]} params.accessibility    - Array of accessibility flags
 * @param {string}   params.language         - BCP-47 language code (e.g. 'en')
 * @param {number}   params.minutesToKickoff - Minutes until kickoff (1–120)
 * @param {string}   params.freeText         - Optional free-text from the fan
 * @param {object|null} params.crowdData     - Parsed crowd CSV/JSON (optional)
 * @returns {object} - JSON-serialisable body ready for fetch()
 */
export function buildPrompt({
  stadium,
  currentGate,
  destination,
  accessibility = [],
  language = 'en',
  minutesToKickoff = 30,
  freeText = '',
  crowdData = null,
}) {
  // Clamp minutesToKickoff to valid range
  // Use ?? (nullish) instead of || so that 0 is not treated as falsy
  const rawMinutes = minutesToKickoff != null ? Number(minutesToKickoff) : 30;
  const clampedMinutes = Number.isNaN(rawMinutes)
    ? 30
    : Math.min(120, Math.max(1, rawMinutes));

  // Trim and truncate freeText to server-side max (200 chars)
  const trimmedFreeText = (freeText || '').trim().slice(0, 200);

  const payload = {
    stadium: (stadium || '').trim(),
    currentGate: (currentGate || '').trim().toUpperCase(),
    destination: (destination || '').trim(),
    accessibility: Array.isArray(accessibility)
      ? accessibility.filter(Boolean)
      : [],
    language: (language || 'en').trim(),
    minutesToKickoff: clampedMinutes,
    freeText: trimmedFreeText,
  };

  // Only attach crowdData if present and non-empty
  if (crowdData && typeof crowdData === 'object') {
    payload.crowdData = crowdData;
  }

  return payload;
}

/**
 * Build the request payload for POST /api/emergency.
 *
 * @param {string}   stadium        - Stadium ID
 * @param {string}   currentLocation - Current section or gate
 * @param {string[]} accessibility  - Accessibility flags
 * @returns {object}
 */
export function buildEmergencyPrompt({ stadium, currentLocation, accessibility = [] }) {
  return {
    stadium: (stadium || '').trim(),
    currentLocation: (currentLocation || '').trim(),
    accessibility: Array.isArray(accessibility) ? accessibility.filter(Boolean) : [],
  };
}
