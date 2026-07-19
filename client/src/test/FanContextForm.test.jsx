/**
 * FanContextForm.test.jsx — Unit tests for FanContextForm component.
 *
 * Tests the form's validation gatekeeping: it must call onSubmit when
 * both required fields are filled, and must NOT call onSubmit when either
 * required field is empty. The actual API call lives in App.jsx — this
 * component only delegates to the onSubmit prop.
 */
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import FanContextForm from '../components/FanContextForm/FanContextForm.jsx';

// ─── Mock stadium ─────────────────────────────────────────────────────────────

const MOCK_STADIUM = {
  id: 'metlife',
  name: 'MetLife Stadium',
  city: 'East Rutherford, NJ',
  capacity: 82500,
  gates: [
    { id: 'A', label: 'Gate A', side: 'North',      crowdLevel: 'low',    hasRamp: true,  hasElevator: true  },
    { id: 'B', label: 'Gate B', side: 'South-East',  crowdLevel: 'high',   hasRamp: false, hasElevator: false },
  ],
  sections: [
    { range: '100-199', label: '100s Lower Bowl' },
    { range: '200-299', label: '200s Club Level' },
  ],
};

// ─── Helper: render with sensible defaults ────────────────────────────────────

function renderForm(overrides = {}) {
  const defaults = {
    stadium: MOCK_STADIUM,
    formData: {
      currentGate: '',
      destination: '',
      accessibility: [],
      minutesToKickoff: 30,
      freeText: '',
    },
    onChange: vi.fn(),
    onSubmit: vi.fn(),
    loading: false,
  };
  const props = { ...defaults, ...overrides };
  return { ...render(<FanContextForm {...props} />), props };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('FanContextForm — rendering', () => {
  it('renders the submit button in enabled state when loading=false', () => {
    renderForm();
    const btn = screen.getByRole('button', { name: /get my route/i });
    expect(btn).toBeInTheDocument();
    expect(btn).not.toBeDisabled();
  });

  it('renders the submit button as disabled when loading=true', () => {
    renderForm({ loading: true });
    const btn = screen.getByRole('button', { name: /generating route/i });
    expect(btn).toBeDisabled();
  });

  it('renders a gate option for each stadium gate', () => {
    renderForm();
    // Gate A and Gate B should be in the select
    expect(screen.getByText(/Gate A/i)).toBeInTheDocument();
    expect(screen.getByText(/Gate B/i)).toBeInTheDocument();
  });
});

describe('FanContextForm — submit validation', () => {
  it('does NOT call onSubmit when gate is empty', () => {
    const { props } = renderForm({
      formData: { currentGate: '', destination: '122', accessibility: [], minutesToKickoff: 30, freeText: '' },
    });
    fireEvent.submit(screen.getByRole('form', { hidden: true }) || screen.getByLabelText(/fan context/i));
    // Find and click submit button
    fireEvent.click(screen.getByRole('button', { name: /get my route/i }));
    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it('does NOT call onSubmit when destination is empty', () => {
    const { props } = renderForm({
      formData: { currentGate: 'A', destination: '', accessibility: [], minutesToKickoff: 30, freeText: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: /get my route/i }));
    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit exactly once when both required fields are filled', () => {
    const { props } = renderForm({
      formData: { currentGate: 'A', destination: '122', accessibility: [], minutesToKickoff: 30, freeText: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: /get my route/i }));
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('calls onSubmit with no arguments (payload is built in App.jsx)', () => {
    const { props } = renderForm({
      formData: { currentGate: 'B', destination: '234', accessibility: ['wheelchair'], minutesToKickoff: 10, freeText: 'hungry' },
    });
    fireEvent.click(screen.getByRole('button', { name: /get my route/i }));
    // The form delegates — no payload argument
    expect(props.onSubmit).toHaveBeenCalledWith();
  });

  it('shows gate error message after submit attempt with empty gate', () => {
    renderForm({
      formData: { currentGate: '', destination: '122', accessibility: [], minutesToKickoff: 30, freeText: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: /get my route/i }));
    expect(screen.getByText(/please select your entry gate/i)).toBeInTheDocument();
  });

  it('destination: "a" with gate filled → submit → onSubmit NOT called (format error)', () => {
    const { props } = renderForm({
      formData: { currentGate: 'A', destination: 'a', accessibility: [], minutesToKickoff: 30, freeText: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: /get my route/i }));
    expect(props.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/please enter a valid section number for this stadium/i)).toBeInTheDocument();
  });

  it('destination: "999" with gate filled → submit → onSubmit NOT called (range error)', () => {
    const { props } = renderForm({
      formData: { currentGate: 'A', destination: '999', accessibility: [], minutesToKickoff: 30, freeText: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: /get my route/i }));
    expect(props.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/please enter a valid section number for this stadium/i)).toBeInTheDocument();
  });

  it('destination: "122" with gate filled → submit → onSubmit called once', () => {
    const { props } = renderForm({
      formData: { currentGate: 'A', destination: '122', accessibility: [], minutesToKickoff: 30, freeText: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: /get my route/i }));
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });
});
