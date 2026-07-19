/**
 * buildPrompt.test.js — Unit tests for the buildPrompt utility
 *
 * Placed in client/src/test/server/ so Vitest can load them
 * without cross-directory URL-encoding issues (space in path).
 * Logic is identical to server/tests/buildPrompt.test.js.
 */
import { describe, it, expect } from 'vitest';
import { buildPrompt, buildEmergencyPrompt } from '../../utils/buildPrompt.js';

describe('buildPrompt', () => {
  const baseParams = {
    stadium: 'metlife',
    currentGate: 'A',
    destination: '122',
    accessibility: ['wheelchair'],
    language: 'en',
    minutesToKickoff: 30,
    freeText: 'I am hungry',
    crowdData: null,
  };

  it('returns all required fields', () => {
    const result = buildPrompt(baseParams);
    expect(result).toHaveProperty('stadium', 'metlife');
    expect(result).toHaveProperty('currentGate', 'A');
    expect(result).toHaveProperty('destination', '122');
    expect(result).toHaveProperty('accessibility');
    expect(result).toHaveProperty('language', 'en');
    expect(result).toHaveProperty('minutesToKickoff', 30);
    expect(result).toHaveProperty('freeText', 'I am hungry');
  });

  it('uppercases currentGate', () => {
    const result = buildPrompt({ ...baseParams, currentGate: 'a' });
    expect(result.currentGate).toBe('A');
  });

  it('clamps minutesToKickoff below 1 to 1', () => {
    const result = buildPrompt({ ...baseParams, minutesToKickoff: 0 });
    expect(result.minutesToKickoff).toBe(1);
  });

  it('clamps minutesToKickoff above 120 to 120', () => {
    const result = buildPrompt({ ...baseParams, minutesToKickoff: 999 });
    expect(result.minutesToKickoff).toBe(120);
  });

  it('truncates freeText to 200 characters', () => {
    const long = 'A'.repeat(250);
    const result = buildPrompt({ ...baseParams, freeText: long });
    expect(result.freeText.length).toBe(200);
  });

  it('trims whitespace from freeText', () => {
    const result = buildPrompt({ ...baseParams, freeText: '  hello  ' });
    expect(result.freeText).toBe('hello');
  });

  it('defaults accessibility to empty array if not provided', () => {
    const result = buildPrompt({ ...baseParams, accessibility: undefined });
    expect(result.accessibility).toEqual([]);
  });

  it('filters falsy values from accessibility array', () => {
    const result = buildPrompt({ ...baseParams, accessibility: ['wheelchair', '', null, 'low-vision'] });
    expect(result.accessibility).toEqual(['wheelchair', 'low-vision']);
  });

  it('does not include crowdData key when crowdData is null', () => {
    const result = buildPrompt({ ...baseParams, crowdData: null });
    expect(result).not.toHaveProperty('crowdData');
  });

  it('includes crowdData when provided', () => {
    const crowd = { rows: [{ gate: 'A', crowd: 'low' }] };
    const result = buildPrompt({ ...baseParams, crowdData: crowd });
    expect(result).toHaveProperty('crowdData', crowd);
  });

  it('defaults language to "en" when not provided', () => {
    const result = buildPrompt({ ...baseParams, language: undefined });
    expect(result.language).toBe('en');
  });
});

describe('buildEmergencyPrompt', () => {
  it('returns stadium, currentLocation, and accessibility', () => {
    const result = buildEmergencyPrompt({
      stadium: 'sofi',
      currentLocation: 'Gate 2',
      accessibility: ['wheelchair'],
    });
    expect(result).toEqual({
      stadium: 'sofi',
      currentLocation: 'Gate 2',
      accessibility: ['wheelchair'],
    });
  });

  it('defaults accessibility to empty array', () => {
    const result = buildEmergencyPrompt({ stadium: 'atandt', currentLocation: 'Section 130' });
    expect(result.accessibility).toEqual([]);
  });

  it('trims stadium and currentLocation', () => {
    const result = buildEmergencyPrompt({ stadium: '  metlife  ', currentLocation: '  Gate A  ' });
    expect(result.stadium).toBe('metlife');
    expect(result.currentLocation).toBe('Gate A');
  });
});
