'use strict';

const { body, validationResult } = require('express-validator');

// ─── Allowed value lists ──────────────────────────────────────────────────────
// Kept in sync with validationConstants.js (which is imported by Vitest ESM tests)
const ALLOWED_STADIUMS = ['metlife', 'sofi', 'atandt'];
const ALLOWED_LANGUAGES = ['en', 'hi', 'es', 'fr', 'ar'];
const ALLOWED_ACCESSIBILITY = [
  'wheelchair',
  'low-vision',
  'hard-of-hearing',
  'sensory',
  'family',
  'elderly',
];

// ─── Destination section validation ──────────────────────────────────────────
// Format: 1–3 digits (no leading zero) + optional letter suffix (e.g. "122", "115A")
const { SECTION_FORMAT_RE } = require('./validationConstants');
const STADIUMS_MAP = require('../routes/stadiumsData');


// ─── Validation rules for POST /api/guide ─────────────────────────────────────
const guideValidation = [
  body('stadium')
    .trim()
    .notEmpty().withMessage('stadium is required')
    .isIn(ALLOWED_STADIUMS).withMessage(`stadium must be one of: ${ALLOWED_STADIUMS.join(', ')}`),

  body('currentGate')
    .trim()
    .notEmpty().withMessage('currentGate is required')
    .isLength({ max: 5 }).withMessage('currentGate too long')
    .matches(/^[A-Za-z0-9]+$/).withMessage('currentGate must be alphanumeric'),

  body('destination')
    .trim()
    .notEmpty().withMessage('destination is required')
    // Format: 1–3 digits (no leading zero) + optional letter (e.g. "122", "115A")
    .matches(SECTION_FORMAT_RE).withMessage('Invalid destination section')
    // Range: dynamically checked against the chosen stadium's section ranges
    .custom((value, { req }) => {
      const stadiumId = req.body?.stadium;
      if (!stadiumId) return true; // Let the 'stadium' rule handle missing stadium errors

      const stadiumData = STADIUMS_MAP[stadiumId.trim().toLowerCase()];
      if (!stadiumData) return true; // Let the 'stadium' rule handle unknown stadium errors

      const num = parseInt(value.replace(/[a-zA-Z]/g, ''), 10);
      const valid = stadiumData.sections.some((section) => {
        const [min, max] = section.range.split(/[-–]/).map(Number);
        return num >= min && num <= max;
      });
      
      if (!valid) throw new Error('Invalid destination section');
      return true;
    }),

  body('language')
    .trim()
    .notEmpty().withMessage('language is required')
    .isIn(ALLOWED_LANGUAGES).withMessage(`language must be one of: ${ALLOWED_LANGUAGES.join(', ')}`),

  body('accessibility')
    .optional()
    .isArray({ max: ALLOWED_ACCESSIBILITY.length })
    .withMessage('accessibility must be an array')
    .custom((arr) => {
      if (!Array.isArray(arr)) return true;
      const invalid = arr.filter((v) => !ALLOWED_ACCESSIBILITY.includes(v));
      if (invalid.length > 0) {
        throw new Error(`Invalid accessibility values: ${invalid.join(', ')}`);
      }
      return true;
    }),

  body('minutesToKickoff')
    .optional()
    .isInt({ min: 1, max: 120 }).withMessage('minutesToKickoff must be an integer between 1 and 120')
    .toInt(),

  body('freeText')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('freeText must be 200 characters or fewer')
    .escape(), // HTML-escape to prevent XSS if ever rendered server-side

  // Whitelist: reject any field not in the above list
  body('*').custom((_, { req }) => {
    const ALLOWED_FIELDS = new Set([
      'stadium', 'currentGate', 'destination', 'language',
      'accessibility', 'minutesToKickoff', 'freeText', 'crowdData',
    ]);
    const unknown = Object.keys(req.body || {}).filter((k) => !ALLOWED_FIELDS.has(k));
    if (unknown.length > 0) {
      throw new Error(`Unknown fields: ${unknown.join(', ')}`);
    }
    return true;
  }),
];

// ─── Validation rules for POST /api/emergency ─────────────────────────────────
const emergencyValidation = [
  body('stadium')
    .trim()
    .notEmpty().withMessage('stadium is required')
    .isIn(ALLOWED_STADIUMS).withMessage('Invalid stadium'),

  body('currentLocation')
    .trim()
    .notEmpty().withMessage('currentLocation is required')
    .isLength({ max: 50 }).withMessage('currentLocation too long')
    .matches(/^[A-Za-z0-9\s\-]+$/).withMessage('currentLocation contains invalid characters'),

  body('accessibility')
    .optional()
    .isArray({ max: ALLOWED_ACCESSIBILITY.length })
    .withMessage('accessibility must be an array')
    .custom((arr) => {
      if (!Array.isArray(arr)) return true;
      const invalid = arr.filter((v) => !ALLOWED_ACCESSIBILITY.includes(v));
      if (invalid.length > 0) {
        throw new Error(`Invalid accessibility values: ${invalid.join(', ')}`);
      }
      return true;
    }),
];

// ─── Middleware: check validation results ─────────────────────────────────────
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

module.exports = {
  guideValidation,
  emergencyValidation,
  handleValidationErrors,
  ALLOWED_STADIUMS,
  ALLOWED_LANGUAGES,
  ALLOWED_ACCESSIBILITY,
};
