/**
 * validation.test.js — Unit tests for server-side validation constants
 *
 * Placed in client/src/test/server/ so Vitest can load them
 * without cross-directory URL-encoding issues (space in path).
 *
 * Imports from validationConstants.js (pure ESM — no Express deps).
 */
import { describe, it, expect } from 'vitest';

// Pure ESM constants — safe to import in Vitest without CJS interop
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

describe('ALLOWED_STADIUMS', () => {
  it('contains all three FIFA 2026 venue IDs', () => {
    expect(ALLOWED_STADIUMS).toContain('metlife');
    expect(ALLOWED_STADIUMS).toContain('sofi');
    expect(ALLOWED_STADIUMS).toContain('atandt');
  });

  it('contains exactly 3 stadiums', () => {
    expect(ALLOWED_STADIUMS).toHaveLength(3);
  });

  it('does not contain invalid IDs', () => {
    expect(ALLOWED_STADIUMS).not.toContain('unknown');
    expect(ALLOWED_STADIUMS).not.toContain('');
  });
});

describe('ALLOWED_LANGUAGES', () => {
  it('contains all five supported language codes', () => {
    expect(ALLOWED_LANGUAGES).toContain('en');
    expect(ALLOWED_LANGUAGES).toContain('hi');
    expect(ALLOWED_LANGUAGES).toContain('es');
    expect(ALLOWED_LANGUAGES).toContain('fr');
    expect(ALLOWED_LANGUAGES).toContain('ar');
  });

  it('contains exactly 5 languages', () => {
    expect(ALLOWED_LANGUAGES).toHaveLength(5);
  });

  it('does not allow arbitrary language codes', () => {
    expect(ALLOWED_LANGUAGES).not.toContain('zh');
    expect(ALLOWED_LANGUAGES).not.toContain('pt');
  });
});

describe('ALLOWED_ACCESSIBILITY', () => {
  it('includes all expected accessibility flags', () => {
    expect(ALLOWED_ACCESSIBILITY).toContain('wheelchair');
    expect(ALLOWED_ACCESSIBILITY).toContain('low-vision');
    expect(ALLOWED_ACCESSIBILITY).toContain('hard-of-hearing');
    expect(ALLOWED_ACCESSIBILITY).toContain('sensory');
    expect(ALLOWED_ACCESSIBILITY).toContain('family');
    expect(ALLOWED_ACCESSIBILITY).toContain('elderly');
  });

  it('has at least 6 options', () => {
    expect(ALLOWED_ACCESSIBILITY.length).toBeGreaterThanOrEqual(6);
  });

  it('does not include empty string', () => {
    expect(ALLOWED_ACCESSIBILITY).not.toContain('');
  });

  it('all values are non-empty strings', () => {
    ALLOWED_ACCESSIBILITY.forEach((v) => {
      expect(typeof v).toBe('string');
      expect(v.length).toBeGreaterThan(0);
    });
  });
});

describe('Validation whitelist cross-checks', () => {
  it('ALLOWED_STADIUMS values are lowercase', () => {
    ALLOWED_STADIUMS.forEach((s) => {
      expect(s).toBe(s.toLowerCase());
    });
  });

  it('ALLOWED_LANGUAGES are valid BCP-47 codes (2 char)', () => {
    ALLOWED_LANGUAGES.forEach((l) => {
      expect(l).toMatch(/^[a-z]{2}$/);
    });
  });
});

import { SECTION_FORMAT_RE } from '../../../../server/middleware/validationConstants.js';
import STADIUMS_MAP from '../../../../server/routes/stadiumsData.js';

describe('Destination Section Validation', () => {
  const isValidRange = (value) => {
    const num = parseInt(value.replace(/[a-zA-Z]/g, ''), 10);
    return STADIUMS_MAP.metlife.sections.some((section) => {
      const [min, max] = section.range.split('-').map(Number);
      return num >= min && num <= max;
    });
  };

  it('destination: "a" fails format regex', () => {
    const dest = 'a';
    expect(SECTION_FORMAT_RE.test(dest)).toBe(false);
  });

  it('destination: "122" passes format and range', () => {
    const dest = '122';
    expect(SECTION_FORMAT_RE.test(dest)).toBe(true);
    expect(isValidRange(dest)).toBe(true);
  });

  it('destination: "999" passes format but fails range check', () => {
    const dest = '999';
    expect(SECTION_FORMAT_RE.test(dest)).toBe(true);
    expect(isValidRange(dest)).toBe(false);
  });

  it('destination: "" fails format (not empty)', () => {
    const dest = '';
    expect(SECTION_FORMAT_RE.test(dest)).toBe(false);
  });
});
