import { useState } from 'react';
import styles from './FanContextForm.module.css';
import { ACCESSIBILITY_OPTIONS } from '../../data/stadiums.js';

// ─── Section validation ───────────────────────────────────────────────────────
const SECTION_FORMAT_RE = /^[1-9]\d{0,2}[a-zA-Z]?$/;

/**
 * Returns true if destination is a valid section number for the given stadium.
 * Format: 1–3 digits + optional letter (e.g. "122", "115A").
 * Range:  numeric part must fall within one of the stadium's known section ranges.
 */
function isValidSection(destination, stadium) {
  if (!destination || !SECTION_FORMAT_RE.test(destination)) return false;
  const num = parseInt(destination.replace(/[a-zA-Z]/g, ''), 10);
  return stadium.sections.some((section) => {
    const [min, max] = section.range.split(/[-–]/).map(Number);
    return num >= min && num <= max;
  });
}

/**
 * FanContextForm — main form for fan context input.
 *
 * Props:
 *   stadium  {object}   - selected stadium object (for gate/section options)
 *   formData {object}   - { currentGate, destination, accessibility, minutesToKickoff, freeText }
 *   onChange {function} - (field, value) => void
 *   onSubmit {function} - () => void — triggers API call
 *   onClear  {function} - () => void — clears the form
 *   loading  {boolean}  - disables submit while loading
 */
export default function FanContextForm({ stadium, formData, onChange, onSubmit, onClear, loading }) {
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const handleAccessibilityChange = (value) => {
    const current = formData.accessibility || [];
    const updated = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onChange('accessibility', updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitAttempted(true);
    if (!formData.currentGate || !isValidSection(formData.destination, stadium)) return;
    onSubmit();
  };

  const gateError = submitAttempted && !formData.currentGate;
  const destError = submitAttempted && !isValidSection(formData.destination, stadium);

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
      aria-label="Fan context form"
    >
      <div className={styles.formHeader}>
        <h2 className={styles.formTitle}>🗺️ Get Your Route</h2>
        <p className={styles.formSubtitle}>
          Tell us where you are and where you're headed.
        </p>
      </div>

      {/* ── Gate selector ──────────────────────────────────────────────── */}
      <div className={styles.fieldGroup}>
        <label htmlFor="current-gate" className={styles.label}>
          Current Gate <span className={styles.required} aria-hidden="true">*</span>
        </label>
        <div className={styles.selectWrapper}>
          <select
            id="current-gate"
            className={`${styles.select} ${gateError ? styles.selectError : ''}`}
            value={formData.currentGate}
            onChange={(e) => onChange('currentGate', e.target.value)}
            aria-required="true"
            aria-invalid={gateError}
            aria-describedby={gateError ? 'gate-error' : undefined}
          >
            <option value="">— Select your entry gate —</option>
            {stadium.gates.map((gate) => (
              <option key={gate.id} value={gate.id}>
                {gate.label} ({gate.side}) — crowd: {gate.crowdLevel}
                {gate.hasRamp ? ' ♿' : ''}
                {gate.hasElevator ? ' 🛗' : ''}
              </option>
            ))}
          </select>
          <span className={styles.chevron} aria-hidden="true">▾</span>
        </div>
        {gateError && (
          <p id="gate-error" className={styles.errorMsg} role="alert">
            Please select your entry gate.
          </p>
        )}

        {/* Gate accessibility chip */}
        {formData.currentGate && (() => {
          const gate = stadium.gates.find((g) => g.id === formData.currentGate);
          if (!gate) return null;
          return (
            <div className={styles.gateChips}>
              {gate.hasRamp && (
                <span className={styles.chip} data-type="good">♿ Ramp available</span>
              )}
              {gate.hasElevator && (
                <span className={styles.chip} data-type="good">🛗 Elevator available</span>
              )}
              {!gate.hasRamp && !gate.hasElevator && (
                <span className={styles.chip} data-type="warn">⚠️ No ramp or elevator</span>
              )}
              <span className={styles.chip} data-type={
                gate.crowdLevel === 'low' ? 'good' :
                gate.crowdLevel === 'medium' ? 'neutral' : 'warn'
              }>
                👥 {gate.crowdLevel.charAt(0).toUpperCase() + gate.crowdLevel.slice(1)} crowd
              </span>
            </div>
          );
        })()}
      </div>

      {/* ── Destination section ─────────────────────────────────────────── */}
      <div className={styles.fieldGroup}>
        <label htmlFor="destination" className={styles.label}>
          Destination Section <span className={styles.required} aria-hidden="true">*</span>
        </label>
        <input
          id="destination"
          type="text"
          className={`${styles.input} ${destError ? styles.inputError : ''}`}
          value={formData.destination}
          onChange={(e) => onChange('destination', e.target.value)}
          placeholder="e.g. 122, 234, 310"
          maxLength={4}
          aria-required="true"
          aria-invalid={destError}
          aria-describedby={`dest-hint ${destError ? 'dest-error' : ''}`.trim()}
        />
        <p id="dest-hint" className={styles.hint}>
          {stadium.sections.map((s) => s.label).join(' · ')}
        </p>
        {destError && (
          <p id="dest-error" className={styles.errorMsg} role="alert">
            Please enter a valid section number for this stadium (e.g., 122, 215)
          </p>
        )}
      </div>

      {/* ── Time to kickoff ─────────────────────────────────────────────── */}
      <div className={styles.fieldGroup}>
        <label htmlFor="minutes-to-kickoff" className={styles.label}>
          ⏱️ Minutes to Kickoff:{' '}
          <span className={styles.timeValue}>{formData.minutesToKickoff} min</span>
        </label>
        <input
          id="minutes-to-kickoff"
          type="range"
          className={styles.rangeInput}
          min={1}
          max={120}
          value={formData.minutesToKickoff}
          onChange={(e) => onChange('minutesToKickoff', Number(e.target.value))}
          aria-label={`Minutes to kickoff: ${formData.minutesToKickoff} minutes`}
        />
        <div className={styles.rangeLabels}>
          <span>1 min</span>
          <span
            className={
              formData.minutesToKickoff <= 10
                ? styles.urgentLabel
                : formData.minutesToKickoff <= 30
                ? styles.warningLabel
                : ''
            }
          >
            {formData.minutesToKickoff <= 10
              ? '🔴 Very urgent!'
              : formData.minutesToKickoff <= 30
              ? '🟡 Moderate urgency'
              : '🟢 Plenty of time'}
          </span>
          <span>120 min</span>
        </div>
      </div>

      {/* ── Accessibility needs ─────────────────────────────────────────── */}
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>♿ Accessibility Needs</legend>
        <div className={styles.checkboxGrid}>
          {ACCESSIBILITY_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`${styles.checkboxLabel} ${
                formData.accessibility?.includes(opt.value)
                  ? styles.checkboxChecked
                  : ''
              }`}
              htmlFor={`access-${opt.value}`}
            >
              <input
                id={`access-${opt.value}`}
                type="checkbox"
                className={styles.checkbox}
                checked={formData.accessibility?.includes(opt.value) || false}
                onChange={() => handleAccessibilityChange(opt.value)}
                aria-label={opt.label}
              />
              {opt.label}
            </label>
          ))}
        </div>
      </fieldset>

      {/* ── Free text ───────────────────────────────────────────────────── */}
      <div className={styles.fieldGroup}>
        <label htmlFor="free-text" className={styles.label}>
          💬 Additional Info
          <span className={styles.optional}> (optional)</span>
        </label>
        <textarea
          id="free-text"
          className={styles.textarea}
          rows={3}
          maxLength={200}
          value={formData.freeText}
          onChange={(e) => onChange('freeText', e.target.value)}
          placeholder="e.g. I am hungry, I need first aid, travelling with elderly parent…"
          aria-describedby="freetext-counter"
        />
        <p id="freetext-counter" className={styles.counter}>
          {(formData.freeText || '').length}/200 characters
        </p>
      </div>

      {/* ── Actions ──────────────────────────────────────────────────────── */}
      <div className={styles.actionRow}>
        <button
          type="button"
          className={styles.clearBtn}
          onClick={() => {
            setSubmitAttempted(false);
            if (onClear) onClear();
          }}
          disabled={loading}
        >
          Clear
        </button>
        <button
          id="get-route-btn"
          type="submit"
          className={styles.submitBtn}
          disabled={loading}
          aria-busy={loading}
        >
          {loading ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              Generating Route…
            </>
          ) : (
            <>⚡ Get My Route</>
          )}
        </button>
      </div>
    </form>
  );
}
