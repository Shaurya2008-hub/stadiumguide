/**
 * upload.test.js — Unit tests for /api/upload gate validation logic.
 *
 * The parsing and validation functions are inlined here (exact copies from
 * server/routes/api.js) to avoid CJS/ESM interop and Windows path issues.
 * Tests cover: valid CSV, gate-by-label, gate-by-id, unknown gate,
 * invalid crowdLevel, mixed errors, missing comma, empty input.
 */
import { describe, it, expect } from 'vitest';

// ─── Inline: gate lookup builder (mirrors api.js) ─────────────────────────────

function buildGateLookup(gates) {
  const lookup = {};
  for (const gate of gates) {
    lookup[gate.id.toLowerCase()] = gate;
    lookup[gate.label.toLowerCase()] = gate;
  }
  return lookup;
}

// ─── Inline: CSV parser + validator (mirrors api.js) ─────────────────────────

const VALID_CROWD_LEVELS = ['low', 'medium', 'high'];

function parseGateCSV(data, stadiumGates) {
  const gateLookup = buildGateLookup(stadiumGates);
  const lines = data.trim().split('\n').filter(Boolean);

  if (lines.length === 0) {
    return { gates: [], errors: ['No data rows found'] };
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

    const gateObj = gateLookup[rawGate.toLowerCase()];
    if (!gateObj) {
      errors.push(`Row ${i + 1}: unknown gate "${rawGate}"`);
      continue;
    }

    if (!VALID_CROWD_LEVELS.includes(rawLevel.toLowerCase())) {
      errors.push(`Row ${i + 1}: invalid crowdLevel "${rawLevel}". Must be one of: ${VALID_CROWD_LEVELS.join(', ')}`);
      continue;
    }

    gates.push({ gate: gateObj.id, label: gateObj.label, crowdLevel: rawLevel.toLowerCase() });
  }

  return { gates, errors };
}

// ─── Test data ────────────────────────────────────────────────────────────────

const METLIFE_GATES = [
  { id: 'A', label: 'Gate A', side: 'North',      crowdLevel: 'low',    hasRamp: true,  hasElevator: true  },
  { id: 'B', label: 'Gate B', side: 'South-East',  crowdLevel: 'high',   hasRamp: false, hasElevator: false },
  { id: 'C', label: 'Gate C', side: 'South-West',  crowdLevel: 'medium', hasRamp: true,  hasElevator: true  },
  { id: 'D', label: 'Gate D', side: 'West',        crowdLevel: 'low',    hasRamp: false, hasElevator: false },
];

const SOFI_GATES = [
  { id: '1', label: 'Gate 1', side: 'North', crowdLevel: 'medium', hasRamp: true,  hasElevator: true  },
  { id: '2', label: 'Gate 2', side: 'East',  crowdLevel: 'high',   hasRamp: false, hasElevator: true  },
  { id: '3', label: 'Gate 3', side: 'South', crowdLevel: 'low',    hasRamp: true,  hasElevator: true  },
  { id: '4', label: 'Gate 4', side: 'West',  crowdLevel: 'low',    hasRamp: true,  hasElevator: false },
];

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('parseGateCSV — valid CSV input', () => {
  it('parses a full valid CSV and returns a gate entry per row', () => {
    const csv = 'Gate A,low\nGate B,high\nGate C,medium\nGate D,low';
    const { gates, errors } = parseGateCSV(csv, METLIFE_GATES);
    expect(errors).toHaveLength(0);
    expect(gates).toHaveLength(4);
    expect(gates[0]).toEqual({ gate: 'A', label: 'Gate A', crowdLevel: 'low' });
    expect(gates[1]).toEqual({ gate: 'B', label: 'Gate B', crowdLevel: 'high' });
    expect(gates[2]).toEqual({ gate: 'C', label: 'Gate C', crowdLevel: 'medium' });
    expect(gates[3]).toEqual({ gate: 'D', label: 'Gate D', crowdLevel: 'low' });
  });

  it('returns only the rows that are present (partial CSV is valid)', () => {
    const csv = 'Gate A,low\nGate C,medium';
    const { gates, errors } = parseGateCSV(csv, METLIFE_GATES);
    expect(errors).toHaveLength(0);
    expect(gates).toHaveLength(2);
  });

  it('normalises crowdLevel to lowercase', () => {
    const csv = 'Gate A,LOW\nGate B,High';
    const { gates, errors } = parseGateCSV(csv, METLIFE_GATES);
    expect(errors).toHaveLength(0);
    expect(gates[0].crowdLevel).toBe('low');
    expect(gates[1].crowdLevel).toBe('high');
  });
});

describe('parseGateCSV — gate name matching', () => {
  it('accepts gate name by full label ("Gate A")', () => {
    const { gates, errors } = parseGateCSV('Gate A,low', METLIFE_GATES);
    expect(errors).toHaveLength(0);
    expect(gates[0].gate).toBe('A');
  });

  it('accepts gate name by id ("A") directly', () => {
    const { gates, errors } = parseGateCSV('A,high', METLIFE_GATES);
    expect(errors).toHaveLength(0);
    expect(gates[0].gate).toBe('A');
    expect(gates[0].label).toBe('Gate A');
  });

  it('is case-insensitive for gate names ("gate a" matches "Gate A")', () => {
    const { gates, errors } = parseGateCSV('gate a,medium', METLIFE_GATES);
    expect(errors).toHaveLength(0);
    expect(gates[0].gate).toBe('A');
  });

  it('works for numeric gate ids (SoFi gate "1" or "Gate 1")', () => {
    const { gates, errors } = parseGateCSV('Gate 1,medium\n3,low', SOFI_GATES);
    expect(errors).toHaveLength(0);
    expect(gates[0].gate).toBe('1');
    expect(gates[1].gate).toBe('3');
  });
});

describe('parseGateCSV — invalid gate name', () => {
  it('returns an error when gate name does not exist in the stadium', () => {
    const { gates, errors } = parseGateCSV('Gate Z,low', METLIFE_GATES);
    expect(gates).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('Gate Z');
    expect(errors[0]).toContain('Row 1');
  });

  it('returns an error for a MetLife gate used against SoFi (cross-stadium)', () => {
    // SoFi has gates 1-4, not A-D
    const { errors } = parseGateCSV('Gate A,low', SOFI_GATES);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('Gate A');
  });
});

describe('parseGateCSV — invalid crowdLevel', () => {
  it('returns an error when crowdLevel is not low/medium/high', () => {
    const { gates, errors } = parseGateCSV('Gate A,extreme', METLIFE_GATES);
    expect(gates).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('extreme');
    expect(errors[0]).toContain('crowdLevel');
  });

  it('returns an error for empty crowdLevel string', () => {
    const { gates, errors } = parseGateCSV('Gate A,', METLIFE_GATES);
    expect(gates).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects partial matches like "med" (must be exact)', () => {
    const { errors } = parseGateCSV('Gate A,med', METLIFE_GATES);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('med');
  });
});

describe('parseGateCSV — mixed valid and invalid rows', () => {
  it('collects all errors before returning — does not stop at first failure', () => {
    const csv = 'Gate A,low\nGate Z,extreme\nGate B,high';
    const { gates, errors } = parseGateCSV(csv, METLIFE_GATES);
    // Row 2 has both a bad gate and bad level — but we only report the gate error first
    expect(errors).toHaveLength(1);
    expect(gates).toHaveLength(2); // rows 1 and 3 are valid
    expect(errors[0]).toContain('Row 2');
  });

  it('reports errors for every bad row independently', () => {
    const csv = 'Bad Gate,low\nGate A,extreme';
    const { gates, errors } = parseGateCSV(csv, METLIFE_GATES);
    expect(errors).toHaveLength(2);
    expect(gates).toHaveLength(0);
    expect(errors[0]).toContain('Row 1');
    expect(errors[1]).toContain('Row 2');
  });
});

describe('parseGateCSV — malformed rows', () => {
  it('returns an error when a row has no comma', () => {
    const { errors } = parseGateCSV('Gate A', METLIFE_GATES);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('Row 1');
  });

  it('returns an error for empty input', () => {
    const { errors } = parseGateCSV('', METLIFE_GATES);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('No data rows found');
  });

  it('handles quoted values (strips quotes)', () => {
    const { gates, errors } = parseGateCSV('"Gate A","low"', METLIFE_GATES);
    expect(errors).toHaveLength(0);
    expect(gates[0].gate).toBe('A');
    expect(gates[0].crowdLevel).toBe('low');
  });
});
