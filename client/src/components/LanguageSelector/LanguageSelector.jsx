import styles from './LanguageSelector.module.css';

/**
 * LanguageSelector — dropdown for response language.
 *
 * Props:
 *   languages    {object[]} - LANGUAGES array from stadiums.js
 *   selectedCode {string}   - current language code (e.g. 'en')
 *   onChange     {function} - called with new language code string
 */
export default function LanguageSelector({ languages, selectedCode, onChange }) {
  return (
    <div className={styles.wrapper}>
      <label htmlFor="language-select" className={styles.label}>
        🌐 Language
      </label>

      <div className={styles.selectWrapper}>
        <select
          id="language-select"
          className={styles.select}
          value={selectedCode}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Select the language for AI responses"
        >
          {languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.flag} {lang.nativeLabel}
            </option>
          ))}
        </select>
        <span className={styles.chevron} aria-hidden="true">▾</span>
      </div>

      <p className={styles.hint}>AI responses will be in this language</p>
    </div>
  );
}
