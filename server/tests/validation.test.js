/**
 * validation.test.js — Unit tests for server-side validation constants
 *
 * Tests that the allowed-value lists are correct and complete,
 * and that validation helpers behave as expected.
 *
 * These run via Vitest (shared root config).
 * We import from validationConstants.js (pure ESM) to avoid CJS interop issues.
 */
import { describe, it, expect } from 'vitest';

// Import from the pure ESM constants file (no Express/express-validator deps)
import {
  ALLOWED_STADIUMS,
  ALLOWED_LANGUAGES,
  ALLOWED_ACCESSIBILITY,
} from '../../server/middleware/validationConstants.js';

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
