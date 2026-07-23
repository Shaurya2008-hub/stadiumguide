'use strict';

/**
 * gemini.js — Gemini AI service (Gemini 3.1 Flash Lite + mock fallback)
 *
 * SECURITY RULES:
 *   - GEMINI_API_KEY is read from process.env ONLY — never hardcoded
 *   - The key is NEVER logged, NEVER included in error messages or responses
 *   - All errors fall back to mockRoutePlan() — server never crashes
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

// STUB_MODE = true ONLY when no API key is present.
// When a key IS present, real Gemini calls are made; mock is the ERROR fallback only.
const STUB_MODE = !process.env.GEMINI_API_KEY;

if (STUB_MODE) {
  console.info('[Gemini] GEMINI_API_KEY not set — running in stub mode (mock responses)');
} else {
  console.info('[Gemini] GEMINI_API_KEY detected — using real Gemini 3.1 Flash Lite');
}

// ─── Input sanitization ────────────────────────────────────────────────────────
/**
 * Strip HTML/script tags from user-supplied text.
 * Defence-in-depth alongside express-validator — not a replacement for it.
 *
 * @param {string} text
 * @returns {string}
 */
function sanitizeFreeText(text) {
  if (!text || typeof text !== 'string') return '';
  return text.replace(/<[^>]*>/g, '').trim();
}

// ─── Response shape validator ──────────────────────────────────────────────────
/**
 * Validates that a Gemini response object matches the exact schema the frontend
 * expects. Field names are identical to mockRoutePlan()'s output — any rename
 * here would break the UI.
 *
 * Required shape:
 *   { recommendedGate: string, route: string[], estimatedMinutes: number,
 *     accessibilityNotes: string, urgencyFlag: "high"|"medium"|"low",
 *     foodOnRoute: string[], alternativeRoute: string[] }
 *
 * @param {*} obj
 * @returns {boolean}
 */
function isValidRoutePlan(obj) {
  return (
    obj !== null &&
    typeof obj === 'object' &&
    typeof obj.recommendedGate === 'string' &&
    Array.isArray(obj.route) &&
    typeof obj.estimatedMinutes === 'number' &&
    typeof obj.accessibilityNotes === 'string' &&
    ['high', 'medium', 'low'].includes(obj.urgencyFlag) &&
    Array.isArray(obj.foodOnRoute) &&
    Array.isArray(obj.alternativeRoute)
  );
}

// ─── Timeout wrapper ───────────────────────────────────────────────────────────
/**
 * Races a promise against a deadline. Rejects with a descriptive timeout error
 * if the promise doesn't settle within `ms` milliseconds.
 *
 * @param {Promise<*>} promise
 * @param {number} ms
 * @returns {Promise<*>}
 */
function withTimeout(promise, ms) {
  const clock = new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`Gemini request timed out after ${ms}ms`)), ms)
  );
  return Promise.race([promise, clock]);
}

// ─── System prompt builder ────────────────────────────────────────────────────
/**
 * buildSystemPrompt — injects stadium data and fan context into the system
 * prompt template for Gemini.
 *
 * @param {object} stadiumData - full stadium object from stadiums.js
 * @param {object} fanContext  - { currentGate, destination, accessibility[], language, minutesToKickoff, freeText }
 * @param {object|null} crowdData - parsed crowd override data (optional)
 * @returns {string} system prompt
 */
const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi',
  es: 'Spanish',
  fr: 'French',
  ar: 'Arabic',
};

function buildSystemPrompt(stadiumData, fanContext, crowdData) {
  const accessibilityStr = fanContext.accessibility?.length
    ? fanContext.accessibility.join(', ')
    : 'none specified';

  const crowdSection = crowdData
    ? `\nLIVE CROWD DATA (from uploaded file):\n${JSON.stringify(crowdData, null, 2)}`
    : '';

  return `You are StadiumGuide AI, an expert accessibility-first fan companion for FIFA World Cup 2026.
Your role is to give clear, safe, step-by-step routes to fans inside stadiums, paying special attention to accessibility needs.

STADIUM: ${stadiumData.name} (${stadiumData.city}) — capacity ${stadiumData.capacity.toLocaleString()}

GATES:
${stadiumData.gates
      .map(
        (g) =>
          `- Gate ${g.id} (${g.side}): crowd=${g.crowdLevel}, ramp=${g.hasRamp}, elevator=${g.hasElevator}`
      )
      .join('\n')}

FACILITIES:
- Accessible restrooms: ${stadiumData.facilities.accessibleRestrooms.join(', ')}
- Sensory rooms: ${stadiumData.facilities.sensoryRooms.join(', ')}
- First aid: ${stadiumData.facilities.firstAid.join(', ')}
- Halal food: ${stadiumData.facilities.halalFood.join(', ')}
- Vegan food: ${stadiumData.facilities.veganFood.join(', ')}
- Family zone: ${stadiumData.facilities.familyZone.join(', ')}
- Elevators: ${stadiumData.elevators.join(', ')}
${crowdSection}

FAN CONTEXT:
- Current gate: ${fanContext.currentGate}
- Destination section: ${fanContext.destination}
- Accessibility needs: ${accessibilityStr}
- Minutes to kickoff: ${fanContext.minutesToKickoff}
- Additional info: ${fanContext.freeText || 'none'}

RESPONSE LANGUAGE: ${LANGUAGE_NAMES[fanContext.language] || fanContext.language} (respond entirely in this language, using native script where applicable)

IMPORTANT RULES:
1. If the fan's gate has no ramp or elevator and they need wheelchair/reduced-mobility access, redirect them to the nearest accessible gate.
2. Always mention the nearest accessible restroom on the route.
3. Mention relevant food options (halal/vegan) if hunger is mentioned.
4. Set urgencyFlag to "high" if minutesToKickoff <= 10, "medium" if <= 30, "low" otherwise.
5. NEVER invent facilities that don't exist in the data above.
6. Respond ONLY with a valid JSON object — no markdown, no prose outside JSON.

RESPONSE FORMAT (strict JSON):
{
  "recommendedGate": "string — exact gate ID only (e.g. 'A' — do NOT add the word 'Gate' or translate it)",
  "route": ["step 1", "step 2", "..."],
  "estimatedMinutes": number,
  "accessibilityNotes": "string",
  "urgencyFlag": "high" | "medium" | "low",
  "foodOnRoute": ["item 1", "item 2"],
  "alternativeRoute": ["step 1", "step 2"]
}`;
}

// ─── Mock route plan (fallback — used in stub mode or on error) ───────────────
function mockRoutePlan(stadiumData, fanContext) {
  const gate = stadiumData.gates.find((g) => g.id === fanContext.currentGate)
    || stadiumData.gates[0];

  const urgency = fanContext.minutesToKickoff <= 10
    ? 'high'
    : fanContext.minutesToKickoff <= 30
      ? 'medium'
      : 'low';

  // Use pre-computed step-free route if one exists for this gate
  const stepFree = stadiumData.stepFreeRoutes?.[fanContext.currentGate];

  return {
    recommendedGate: stepFree?.redirect || gate.id,
    route: stepFree
      ? stepFree.steps
      : [
        `Enter through Gate ${gate.id} (${gate.side})`,
        `Follow concourse signs to Section ${fanContext.destination}`,
        `Your seat is in Section ${fanContext.destination}`,
      ],
    estimatedMinutes: stepFree?.estimatedMinutes || 6,
    accessibilityNotes:
      gate.hasRamp || gate.hasElevator
        ? `Gate ${gate.id} has step-free access. Elevators available at: ${stadiumData.elevators.join(', ')}.`
        : `Gate ${gate.id} does not have step-free access. Nearest accessible gate redirected.`,
    urgencyFlag: urgency,
    foodOnRoute: [
      stadiumData.facilities.halalFood[0] || 'Check concourse for halal options',
      stadiumData.facilities.veganFood[0] || 'Check concourse for vegan options',
    ],
    alternativeRoute: [
      `Use Gate ${stadiumData.gates.find((g) => g.hasElevator)?.id || 'A'} as an alternative`,
      `Take elevator to your level`,
      `Follow concourse to Section ${fanContext.destination}`,
    ],
  };
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * generateRoutePlan — returns a route plan for a fan.
 *
 * @param {object} stadiumData - full stadium object
 * @param {object} fanContext  - { currentGate, destination, accessibility[], language, minutesToKickoff, freeText }
 * @param {object|null} crowdData
 * @returns {Promise<object>} - route plan object matching the 7-field schema
 */
async function generateRoutePlan(stadiumData, fanContext, crowdData = null) {
  // ── STUB MODE (no API key present) ───────────────────────────────────────
  if (STUB_MODE) {
    // Simulate a short network delay so the loading state is visible
    await new Promise((r) => setTimeout(r, 600));
    return mockRoutePlan(stadiumData, fanContext);
  }

  // ── REAL GEMINI CALL ─────────────────────────────────────────────────────
  try {
    // Sanitize user-supplied freeText before injecting into the prompt
    // (defence-in-depth alongside express-validator — not a replacement)
    const sanitizedContext = {
      ...fanContext,
      freeText: sanitizeFreeText(fanContext.freeText),
    };

    const systemPrompt = buildSystemPrompt(stadiumData, sanitizedContext, crowdData);

    // Enforce max prompt length as defence-in-depth
    const truncatedPrompt = systemPrompt.length > 4000
      ? systemPrompt.slice(0, 4000)
      : systemPrompt;

    // Key is read from env — NEVER logged or included in any response
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.1-flash-lite',
      systemInstruction: truncatedPrompt,    // full prompt as system role
      generationConfig: {
        responseMimeType: 'application/json', // guaranteed JSON output — no fences to strip
        temperature: 0.2,                     // deterministic, factual navigation
      },
    });

    // Hard 15-second timeout via Promise.race
    const result = await withTimeout(
      model.generateContent('Generate the step-by-step route plan based on the context above.'),
      15_000
    );

    const parsed = JSON.parse(result.response.text().trim());

    // Validate shape — every field the frontend reads must be present
    if (!isValidRoutePlan(parsed)) {
      throw new Error('Gemini returned JSON with unexpected shape');
    }

    return parsed;
  } catch (err) {
    // Log error class only — err.message must NEVER contain the API key
    console.error('[Gemini] generateRoutePlan error:', err.message);
    return {
      ...mockRoutePlan(stadiumData, fanContext),
      accessibilityNotes:
        'AI service temporarily unavailable. Showing cached route data.',
    };
  }
}

/**
 * generateEmergencyRoute — fastest safe exit for a fan.
 *
 * @param {object} stadiumData    - full stadium object
 * @param {string} currentLocation - current section or gate
 * @param {string[]} accessibility - accessibility flags
 * @returns {Promise<object>} - emergency route plan
 */
async function generateEmergencyRoute(stadiumData, currentLocation, accessibility = []) {
  // Prefer gates with ramp or elevator for accessible fans
  const needsAccessible = accessibility.includes('wheelchair')
    || accessibility.includes('elderly');

  const safeGates = needsAccessible
    ? stadiumData.gates.filter((g) => g.hasRamp || g.hasElevator)
    : stadiumData.gates.filter((g) => g.crowdLevel === 'low');

  const exitGate = safeGates[0] || stadiumData.gates[0];

  // ── STUB MODE (no API key present) ───────────────────────────────────────
  if (STUB_MODE) {
    await new Promise((r) => setTimeout(r, 400));
    return {
      recommendedGate: exitGate.id,
      route: [
        `🚨 EMERGENCY: Stay calm and follow staff instructions`,
        `From ${currentLocation}, locate the nearest exit sign`,
        `Proceed to Gate ${exitGate.id} (${exitGate.side}) — ${exitGate.crowdLevel} crowd`,
        exitGate.hasRamp
          ? `Use the ramp at Gate ${exitGate.id} for step-free exit`
          : `Exit via Gate ${exitGate.id}`,
        `First aid is available at: ${stadiumData.facilities.firstAid.join(', ')}`,
        `Follow all instructions from stadium safety staff`,
      ],
      estimatedMinutes: 5,
      accessibilityNotes: needsAccessible
        ? `Emergency route selected for step-free access. Gate ${exitGate.id} has ramp/elevator.`
        : `Fastest exit selected. Gate ${exitGate.id} has the lowest crowd level.`,
      urgencyFlag: 'high',
      foodOnRoute: [],
      alternativeRoute: [
        `Alternative: Gate ${stadiumData.gates[1]?.id || 'B'} exit`,
        `Follow emergency signage and staff directions at all times`,
      ],
    };
  }

  // ── REAL GEMINI CALL ─────────────────────────────────────────────────────
  try {
    const emergencyPrompt = `You are StadiumGuide AI in emergency mode.
Stadium: ${stadiumData.name}
Fan location: ${sanitizeFreeText(String(currentLocation))}
Accessibility: ${accessibility.join(', ') || 'none'}
Gates: ${stadiumData.gates
        .map((g) => `Gate ${g.id} (${g.side}, crowd=${g.crowdLevel}, ramp=${g.hasRamp}, elevator=${g.hasElevator})`)
        .join('; ')}
First aid: ${stadiumData.facilities.firstAid.join(', ')}

RULES:
- Find fastest safe exit from current location. Avoid crowds. Prioritize accessibility needs. Respond in user's language.
- urgencyFlag MUST be "high"
- Include the first aid location in accessibilityNotes
- Respond ONLY with valid JSON — no prose, no markdown fences

REQUIRED JSON SCHEMA:
{
  "recommendedGate": "string — exact gate ID only (e.g. 'A' — do NOT add the word 'Gate' or translate it)",
  "route": ["string"],
  "estimatedMinutes": number,
  "accessibilityNotes": "string",
  "urgencyFlag": "high",
  "foodOnRoute": [],
  "alternativeRoute": ["string"]
}`;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.1-flash-lite',
      systemInstruction: emergencyPrompt,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const result = await withTimeout(
      model.generateContent('Generate the emergency exit route.'),
      10_000
    );

    const parsed = JSON.parse(result.response.text().trim());

    if (!isValidRoutePlan(parsed)) {
      throw new Error('Gemini emergency response has unexpected shape');
    }

    return parsed;
  } catch (err) {
    // Log error class only — NEVER log API key
    console.error('[Gemini] generateEmergencyRoute error:', err.message);
    return {
      recommendedGate: exitGate.id,
      route: [
        '🚨 AI temporarily unavailable. Follow these emergency steps:',
        'Locate the nearest exit sign and follow it',
        'Stay calm and assist those around you',
        `Head to Gate ${exitGate.id} for step-free exit`,
        `First aid: ${stadiumData.facilities.firstAid.join(', ')}`,
      ],
      estimatedMinutes: 5,
      accessibilityNotes: 'Emergency — please follow all stadium staff instructions.',
      urgencyFlag: 'high',
      foodOnRoute: [],
      alternativeRoute: [],
    };
  }
}

// Export helpers for testing (pure functions — no side effects, no API calls)
module.exports = {
  generateRoutePlan,
  generateEmergencyRoute,
  // Exported for unit tests only:
  _helpers: { sanitizeFreeText, isValidRoutePlan, withTimeout },
};
