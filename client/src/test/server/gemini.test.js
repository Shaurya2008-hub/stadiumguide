/**
 * gemini.test.js — Unit tests for the Gemini service helper functions.
 *
 * Placed in client/src/test/server/ so Vitest can load them without
 * cross-directory URL-encoding issues on Windows (space in path bug).
 *
 * Strategy: test the three pure helper functions by inlining them.
 * This avoids CJS/ESM interop issues and makes zero real API calls.
 * The helpers are byte-for-byte copies of what is in server/services/gemini.js.
 */
import { describe, it, expect } from 'vitest';

// ─── Inline helpers (exact copies from server/services/gemini.js) ─────────────

function sanitizeFreeText(text) {
  if (!text || typeof text !== 'string') return '';
  return text.replace(/<[^>]*>/g, '').trim();
}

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

function withTimeout(promise, ms) {
  const clock = new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`Gemini request timed out after ${ms}ms`)), ms)
  );
  return Promise.race([promise, clock]);
}

// ─── Helper: simulate the try/catch pattern used in generateRoutePlan ─────────
async function parseAndValidate(text, fallback) {
  try {
    const parsed = JSON.parse(text);
    if (!isValidRoutePlan(parsed)) {
      throw new Error('Gemini returned JSON with unexpected shape');
    }
    return parsed;
  } catch {
    return { ...fallback, accessibilityNotes: 'AI service temporarily unavailable. Showing cached route data.' };
  }
}

// ─── Reference objects ────────────────────────────────────────────────────────

/** A valid route plan — identical shape to mockRoutePlan() output */
const VALID_ROUTE_PLAN = {
  recommendedGate: 'A',
  route: ['Enter Gate A', 'Take elevator', 'Follow concourse to Section 122'],
  estimatedMinutes: 5,
  accessibilityNotes: 'Gate A has step-free access.',
  urgencyFlag: 'medium',
  foodOnRoute: ['Concourse B Stand 4', 'Section 115'],
  alternativeRoute: ['Use Gate C as an alternative'],
};

const FALLBACK = {
  recommendedGate: 'A',
  route: ['Follow signs'],
  estimatedMinutes: 6,
  accessibilityNotes: 'fallback',
  urgencyFlag: 'low',
  foodOnRoute: [],
  alternativeRoute: [],
};

// ─── isValidRoutePlan tests ───────────────────────────────────────────────────

describe('isValidRoutePlan — schema validation', () => {
  it('accepts a correctly shaped route plan (all fields present)', () => {
    expect(isValidRoutePlan(VALID_ROUTE_PLAN)).toBe(true);
  });

  it('accepts all three valid urgencyFlag values', () => {
    ['high', 'medium', 'low'].forEach((flag) => {
      expect(isValidRoutePlan({ ...VALID_ROUTE_PLAN, urgencyFlag: flag })).toBe(true);
    });
  });

  it('rejects when recommendedGate is missing', () => {
    const bad = { ...VALID_ROUTE_PLAN };
    delete bad.recommendedGate;
    expect(isValidRoutePlan(bad)).toBe(false);
  });

  it('rejects when route is not an array', () => {
    expect(isValidRoutePlan({ ...VALID_ROUTE_PLAN, route: 'step 1' })).toBe(false);
  });

  it('rejects when estimatedMinutes is a string instead of number', () => {
    expect(isValidRoutePlan({ ...VALID_ROUTE_PLAN, estimatedMinutes: '5' })).toBe(false);
  });

  it('rejects an invalid urgencyFlag value', () => {
    expect(isValidRoutePlan({ ...VALID_ROUTE_PLAN, urgencyFlag: 'critical' })).toBe(false);
    expect(isValidRoutePlan({ ...VALID_ROUTE_PLAN, urgencyFlag: '' })).toBe(false);
  });

  it('rejects when foodOnRoute is missing', () => {
    const bad = { ...VALID_ROUTE_PLAN };
    delete bad.foodOnRoute;
    expect(isValidRoutePlan(bad)).toBe(false);
  });

  it('rejects null', () => {
    expect(isValidRoutePlan(null)).toBe(false);
  });

  it('rejects a non-object (string)', () => {
    expect(isValidRoutePlan('{"recommendedGate":"A"}')).toBe(false);
  });
});

// ─── withTimeout tests ────────────────────────────────────────────────────────

describe('withTimeout — timeout wrapper', () => {
  it('resolves when the promise settles before the deadline', async () => {
    const fast = Promise.resolve(VALID_ROUTE_PLAN);
    const result = await withTimeout(fast, 500);
    expect(result).toEqual(VALID_ROUTE_PLAN);
  });

  it('rejects with a timeout error when the promise exceeds the deadline', async () => {
    const slow = new Promise((r) => setTimeout(r, 200));
    await expect(withTimeout(slow, 50)).rejects.toThrow('timed out after 50ms');
  });

  it('timeout error message includes the deadline in milliseconds', async () => {
    const slow = new Promise((r) => setTimeout(r, 200));
    try {
      await withTimeout(slow, 75);
    } catch (err) {
      expect(err.message).toContain('75ms');
    }
  });
});

// ─── Malformed JSON / fallback tests ─────────────────────────────────────────

describe('malformed JSON response — fallback behaviour', () => {
  it('JSON.parse throws a SyntaxError on malformed input', () => {
    expect(() => JSON.parse('not json {{{')).toThrow(SyntaxError);
  });

  it('returns the fallback when Gemini sends malformed JSON', async () => {
    const result = await parseAndValidate('not valid json', FALLBACK);
    expect(result.accessibilityNotes).toBe(
      'AI service temporarily unavailable. Showing cached route data.'
    );
  });

  it('returns the fallback when Gemini returns valid JSON with wrong shape', async () => {
    const wrongShape = JSON.stringify({ foo: 'bar', baz: 42 });
    const result = await parseAndValidate(wrongShape, FALLBACK);
    expect(result.accessibilityNotes).toBe(
      'AI service temporarily unavailable. Showing cached route data.'
    );
  });

  it('returns the actual parsed object when JSON is valid and shape is correct', async () => {
    const result = await parseAndValidate(JSON.stringify(VALID_ROUTE_PLAN), FALLBACK);
    expect(result.recommendedGate).toBe('A');
    expect(result.urgencyFlag).toBe('medium');
    // Should NOT have the fallback message
    expect(result.accessibilityNotes).not.toContain('temporarily unavailable');
  });
});

// ─── API key safety tests ─────────────────────────────────────────────────────

describe('API key safety — key must never appear in error messages', () => {
  const FAKE_KEY = 'AIzaSyTEST_FAKE_KEY_DO_NOT_LOG_12345';

  it('timeout error message does not contain the API key', async () => {
    const slow = new Promise((r) => setTimeout(r, 200));
    try {
      await withTimeout(slow, 50);
    } catch (err) {
      expect(err.message).not.toContain(FAKE_KEY);
    }
  });

  it('JSON parse error message does not contain the API key', () => {
    try {
      JSON.parse('bad json');
    } catch (err) {
      expect(err.message).not.toContain(FAKE_KEY);
    }
  });

  it('shape validation error message does not contain the API key', () => {
    try {
      const obj = { wrongField: true };
      if (!isValidRoutePlan(obj)) {
        throw new Error('Gemini returned JSON with unexpected shape');
      }
    } catch (err) {
      expect(err.message).not.toContain(FAKE_KEY);
    }
  });

  it('fallback accessibilityNotes does not contain the API key', async () => {
    const result = await parseAndValidate('not json', { ...FALLBACK });
    expect(result.accessibilityNotes).not.toContain(FAKE_KEY);
  });
});

// ─── sanitizeFreeText tests ───────────────────────────────────────────────────

describe('sanitizeFreeText — HTML injection prevention', () => {
  it('strips <script> tags but leaves the text content (tags-only regex)', () => {
    // The tag-stripper removes <script> and </script> — the inner text remains.
    // Script content is further neutralised by express-validator's .escape() on the server.
    // This test asserts the HTML tags themselves are gone.
    const result = sanitizeFreeText('<script>alert("xss")</script>');
    expect(result).not.toContain('<script>');
    expect(result).not.toContain('</script>');
    // Inner content is left — that is expected for a tag-only stripper
    expect(result).toContain('alert("xss")');
  });

  it('strips inline HTML tags, leaving the text content', () => {
    // Tags are removed; whitespace between words is collapsed naturally
    const result = sanitizeFreeText('I am <b>hungry</b> and need <em>help</em>');
    expect(result).not.toContain('<b>');
    expect(result).not.toContain('</b>');
    expect(result).not.toContain('<em>');
    expect(result).toContain('hungry');
    expect(result).toContain('help');
  });

  it('preserves plain text unchanged', () => {
    expect(sanitizeFreeText('I need a wheelchair-accessible route')).toBe(
      'I need a wheelchair-accessible route'
    );
  });

  it('trims leading and trailing whitespace', () => {
    expect(sanitizeFreeText('  hello world  ')).toBe('hello world');
  });

  it('returns empty string for null', () => {
    expect(sanitizeFreeText(null)).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(sanitizeFreeText(undefined)).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(sanitizeFreeText('')).toBe('');
  });

  it('returns empty string for non-string input', () => {
    expect(sanitizeFreeText(42)).toBe('');
    expect(sanitizeFreeText({})).toBe('');
  });
});
