import { useState } from 'react';
import styles from './JudgeUpload.module.css';

/**
 * JudgeUpload — paste CSV crowd data for judge review.
 *
 * Accepts CSV pasted into a textarea; POSTs JSON {format, data, stadium}
 * to /api/upload. The backend validates gate names against the selected
 * stadium's gate list and validates crowdLevel ∈ {low, medium, high}.
 *
 * CSV format (no header row):
 *   Gate A,low
 *   Gate B,high
 *   Gate C,medium
 *
 * Props:
 *   onUpload  {function}    - called with parsed crowd data object (or null to clear)
 *   crowdData {object|null} - current crowd data (to show active state)
 *   stadium   {object}      - currently selected stadium (id + name sent in request body)
 */
export default function JudgeUpload({ onUpload, crowdData, stadium }) {
  const [textValue, setTextValue] = useState('');
  const [status, setStatus] = useState('idle'); // idle | uploading | success | error
  const [statusMsg, setStatusMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!textValue.trim()) {
      setStatus('error');
      setStatusMsg('Please paste crowd data before submitting.');
      return;
    }

    setStatus('uploading');
    setStatusMsg('');

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ format: 'csv', data: textValue, stadium: stadium.id }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || `Upload failed (${res.status})`);
      }

      onUpload(data.crowdData);
      setStatus('success');
      setStatusMsg(`Crowd data loaded for ${stadium.name}`);
      setTextValue('');
    } catch (err) {
      setStatus('error');
      setStatusMsg(err.message || 'Upload failed. Please try again.');
    }
  };

  const handleClear = () => {
    onUpload(null);
    setStatus('idle');
    setStatusMsg('');
    setTextValue('');
  };

  return (
    <div className={styles.wrapper}>
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className={styles.header}>
        <p className={styles.sectionLabel}>📊 Crowd Data Upload</p>
        <span className={styles.badge}>Judge Tool</span>
      </div>

      <p className={styles.description}>
        Paste CSV crowd data below — one gate per line:{' '}
        <code style={{ fontSize: '0.78rem', opacity: 0.8 }}>Gate A,low</code>
      </p>

      {/* ── Paste form ──────────────────────────────────────────────────── */}
      <form onSubmit={handleSubmit}>
        <textarea
          id="crowd-paste"
          className={styles.pasteArea}
          value={textValue}
          onChange={(e) => setTextValue(e.target.value)}
          placeholder={`Gate A,low\nGate B,high\nGate C,medium`}
          rows={4}
          aria-label="Paste crowd data CSV — one gate per line"
          disabled={status === 'uploading'}
          spellCheck={false}
          autoComplete="off"
        />

        <div className={styles.uploadArea}>
          <button
            type="submit"
            className={styles.submitBtn}
            disabled={status === 'uploading' || !textValue.trim()}
            aria-busy={status === 'uploading'}
          >
            {status === 'uploading' ? (
              <>
                <span className={styles.spinner} aria-hidden="true" />
                Uploading…
              </>
            ) : (
              <>📤 Load Crowd Data</>
            )}
          </button>

          {crowdData && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={handleClear}
              aria-label="Clear crowd data"
            >
              ✕ Clear
            </button>
          )}
        </div>
      </form>

      {/* ── Status message ───────────────────────────────────────────────── */}
      {statusMsg && (
        <p
          className={`${styles.statusMsg} ${
            status === 'error' ? styles.statusError : styles.statusSuccess
          }`}
          role={status === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {status === 'success' ? '✓ ' : '⚠️ '}
          {statusMsg}
        </p>
      )}

      {/* ── Active crowd data indicator ──────────────────────────────────── */}
      {crowdData && status !== 'error' && (
        <div className={styles.activeIndicator} role="status">
          <span className={styles.activeDot} aria-hidden="true" />
          Crowd data active — will be included in next route request
        </div>
      )}
    </div>
  );
}
