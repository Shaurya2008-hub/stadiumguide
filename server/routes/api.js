'use strict';

const express = require('express');
const router = express.Router();

const { generateRoutePlan, generateEmergencyRoute } = require('../services/gemini');
const { guideValidation, emergencyValidation, handleValidationErrors } = require('../middleware/validation');

// Static stadium data (server-side copy — client never needs to fetch this)
// In a real app this would live in a shared package or be fetched from a DB.
// We define a minimal version here; the full client copy is in client/src/data/stadiums.js
const STADIUMS_MAP = require('./stadiumsData');

// ─── POST /api/guide ─────────────────────────────────────────────────────────
/**
 * Main route planning endpoint.
 *
 * Body: { stadium, currentGate, destination, accessibility[], language,
 *         minutesToKickoff, freeText, crowdData? }
 * Response: { success: true, routePlan: { ... } }
 */
router.post(
  '/guide',
  guideValidation,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const {
        stadium,
        currentGate,
        destination,
        accessibility = [],
        language = 'en',
        minutesToKickoff = 30,
        freeText = '',
        crowdData = null,
      } = req.body;

      const stadiumData = STADIUMS_MAP[stadium];
      if (!stadiumData) {
        return res.status(400).json({ success: false, error: `Unknown stadium: ${stadium}` });
      }

      const fanContext = { currentGate, destination, accessibility, language, minutesToKickoff, freeText };
      const routePlan = await generateRoutePlan(stadiumData, fanContext, crowdData || null);

      return res.json({ success: true, routePlan });
    } catch (err) {
      next(err);
    }
  }
);

// ─── POST /api/upload ─────────────────────────────────────────────────────────
/**
 * Crowd data upload endpoint.
 *
 * Body: JSON { format: "csv", data: string, stadium: string }
 * Response: { success: true, crowdData: { format, stadium, gates, gateCount } }
 *           { success: false, error: string }
 *
 * CSV format (no header row):
 *   Gate A,low
 *   Gate B,high
 *   Gate C,medium
 *
 * Gate names are validated against the selected stadium's gate list.
 * crowdLevel must be one of: low | medium | high
 */
router.post('/upload', (req, res) => {
  try {
    const { format, data, stadium: stadiumId } = req.body || {};

    // ── Input guards ──────────────────────────────────────────────────────
    if (!stadiumId || typeof stadiumId !== 'string') {
      return res.status(400).json({ success: false, error: 'stadium is required' });
    }
    if (!data || typeof data !== 'string' || data.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'data is required' });
    }

    const stadiumData = STADIUMS_MAP[stadiumId.trim().toLowerCase()];
    if (!stadiumData) {
      return res.status(400).json({ success: false, error: `Unknown stadium: ${stadiumId}` });
    }

    // ── Build gate lookup: match by id ("A") OR label ("Gate A"), case-insensitive ──
    const VALID_CROWD_LEVELS = ['low', 'medium', 'high'];
    const gateLookup = {};
    for (const gate of stadiumData.gates) {
      gateLookup[gate.id.toLowerCase()] = gate;
      gateLookup[gate.label.toLowerCase()] = gate;
    }

    // ── Parse headerless CSV: each line = "gate,crowdLevel" ──────────────
    const lines = data.trim().split('\n').filter(Boolean);
    if (lines.length === 0) {
      return res.status(400).json({ success: false, error: 'No data rows found' });
    }

    const errors = [];
    const gates = [];

    for (let i = 0; i < lines.length; i++) {
      const parts = lines[i].split(',').map((p) => p.trim().replace(/"/g, ''));

      if (parts.length < 2) {
        errors.push(`Row ${i + 1}: expected "gate,crowdLevel" — got "${lines[i]}"`);
        continue;
      }

      const [rawGate, rawLevel] = parts;

      // Validate gate name (by id or label)
      const gateObj = gateLookup[rawGate.toLowerCase()];
      if (!gateObj) {
        const validGates = stadiumData.gates.map((g) => `${g.label} (${g.id})`).join(', ');
        errors.push(
          `Row ${i + 1}: unknown gate "${rawGate}". Valid gates for ${stadiumData.name}: ${validGates}`
        );
        continue;
      }

      // Validate crowdLevel
      if (!VALID_CROWD_LEVELS.includes(rawLevel.toLowerCase())) {
        errors.push(
          `Row ${i + 1}: invalid crowdLevel "${rawLevel}". Must be one of: ${VALID_CROWD_LEVELS.join(', ')}`
        );
        continue;
      }

      gates.push({
        gate: gateObj.id,
        label: gateObj.label,
        crowdLevel: rawLevel.toLowerCase(),
      });
    }

    if (errors.length > 0) {
      return res.status(400).json({ success: false, error: errors.join(' | ') });
    }

    return res.json({
      success: true,
      crowdData: {
        format: 'csv',
        stadium: stadiumId,
        gates,
        gateCount: gates.length,
      },
    });
  } catch (err) {
    return res.status(400).json({ success: false, error: 'Failed to parse crowd data' });
  }
});

// ─── POST /api/emergency ──────────────────────────────────────────────────────
/**
 * Emergency exit route endpoint.
 *
 * Body: { stadium, currentLocation, accessibility[] }
 * Response: { success: true, routePlan: { ... } }
 */
router.post(
  '/emergency',
  emergencyValidation,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { stadium, currentLocation, accessibility = [] } = req.body;

      const stadiumData = STADIUMS_MAP[stadium];
      if (!stadiumData) {
        return res.status(400).json({ success: false, error: `Unknown stadium: ${stadium}` });
      }

      const routePlan = await generateEmergencyRoute(stadiumData, currentLocation, accessibility);
      return res.json({ success: true, routePlan });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
