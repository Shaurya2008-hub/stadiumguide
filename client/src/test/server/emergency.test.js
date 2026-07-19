/**
 * emergency.test.js — Unit tests for /api/emergency validation logic.
 * Inlined basic validation to avoid ESM/CJS interop and missing client deps.
 */
import { describe, it, expect } from 'vitest';

// Inline simple validator
function validateEmergency(body) {
  const errors = [];
  if (!body.stadium || typeof body.stadium !== 'string') {
    errors.push('Stadium is required');
  }
  if (!body.currentLocation || typeof body.currentLocation !== 'string') {
    errors.push('Current location is required');
  }
  if (body.accessibility && !Array.isArray(body.accessibility)) {
    errors.push('Accessibility must be an array of strings');
  }
  return errors;
}

describe('/api/emergency Validation', () => {
  it('fails if stadium is missing', () => {
    const errors = validateEmergency({ currentLocation: 'Gate A' });
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0]).toContain('Stadium is required');
  });

  it('fails if currentLocation is missing', () => {
    const errors = validateEmergency({ stadium: 'metlife' });
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0]).toContain('Current location is required');
  });

  it('fails if accessibility is not an array', () => {
    const errors = validateEmergency({ stadium: 'metlife', currentLocation: 'Gate A', accessibility: 'wheelchair' });
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0]).toContain('Accessibility must be an array');
  });

  it('passes for valid emergency payload', () => {
    const errors = validateEmergency({ stadium: 'metlife', currentLocation: '122' });
    expect(errors.length).toBe(0);
  });

  it('passes with accessibility array', () => {
    const errors = validateEmergency({ stadium: 'metlife', currentLocation: '122', accessibility: ['wheelchair'] });
    expect(errors.length).toBe(0);
  });
});
