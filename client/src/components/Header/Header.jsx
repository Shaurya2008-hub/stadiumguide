import styles from './Header.module.css';

/**
 * Header — sticky navigation bar.
 *
 * Props:
 *   highVisibility {boolean}  - current HV mode state
 *   onToggleHighVisibility {function} - callback to flip HV mode
 */
export default function Header({ highVisibility, onToggleHighVisibility }) {
  return (
    <header className={styles.header} role="banner">
      <div className={styles.inner}>
        {/* ── Brand ──────────────────────────────────────────────────── */}
        <a href="/" className={styles.brand} aria-label="StadiumGuide AI home">
          <span className={styles.brandIcon} aria-hidden="true">⚽</span>
          <span className={styles.brandName}>
            Stadium<span className={styles.brandAccent}>Guide</span>
            <span className={styles.brandAI}> AI</span>
          </span>
        </a>

        {/* ── Right-side controls ─────────────────────────────────────── */}
        <div className={styles.controls}>
          {/* FIFA 2026 badge */}
          <span className={styles.eventBadge} aria-label="FIFA World Cup 2026">
            FIFA 2026 🏆
          </span>

          {/* High-visibility toggle */}
          <button
            id="high-visibility-toggle"
            className={`${styles.hvToggle} ${highVisibility ? styles.hvActive : ''}`}
            onClick={onToggleHighVisibility}
            type="button"
            aria-pressed={highVisibility}
            aria-label={
              highVisibility
                ? 'Disable high-visibility mode'
                : 'Enable high-visibility mode for increased contrast and larger text'
            }
            title="Toggle high-visibility mode"
          >
            <span className={styles.hvIcon} aria-hidden="true">
              {highVisibility ? '👁️' : '👁'}
            </span>
            <span className={styles.hvLabel}>
              {highVisibility ? 'HV: ON' : 'HV: OFF'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
