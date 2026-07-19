import styles from './StadiumSelector.module.css';

/**
 * StadiumSelector — dropdown to pick the current stadium.
 *
 * Props:
 *   stadiums   {object[]} - STADIUMS array from stadiums.js
 *   selectedId {string}   - currently selected stadium id
 *   onChange   {function} - called with new stadium id string
 */
export default function StadiumSelector({ stadiums, selectedId, onChange }) {
  const selected = stadiums.find((s) => s.id === selectedId) || stadiums[0];

  return (
    <div className={styles.wrapper}>
      <label htmlFor="stadium-select" className={styles.label}>
        🏟️ Stadium
      </label>

      <div className={styles.selectWrapper}>
        <select
          id="stadium-select"
          className={styles.select}
          value={selectedId}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Select a FIFA 2026 stadium"
        >
          {stadiums.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <span className={styles.chevron} aria-hidden="true">▾</span>
      </div>

      {/* Capacity badge */}
      <p className={styles.meta}>
        <span className={styles.city}>{selected.city}</span>
        <span className={styles.capacity}>
          {selected.capacity.toLocaleString()} cap.
        </span>
      </p>
    </div>
  );
}
