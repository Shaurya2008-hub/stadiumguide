import styles from './RouteAssistant.module.css';

/**
 * RouteAssistant — displays the AI-generated route plan.
 *
 * The outer container uses aria-live="polite" so screen readers
 * automatically announce the response when it arrives.
 *
 * Props:
 *   routePlan {object|null} - response from /api/guide
 *   loading   {boolean}
 *   error     {string|null}
 *   stadium   {object}      - selected stadium (for context)
 *   language  {object}      - selected language object
 */
export default function RouteAssistant({ routePlan, loading, error, stadium, language }) {
  return (
    <section
      className={`${styles.panel} ${routePlan?.isEmergency ? styles.emergencyPanel : ''}`}
      aria-label="AI Route Assistant"
      aria-live="polite"
      aria-atomic="false"
    >
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>
          <span className={styles.aiIcon} aria-hidden="true">
            {routePlan?.isEmergency ? '🚨' : '🤖'}
          </span>
          {routePlan?.isEmergency ? 'Emergency Route' : 'Route Assistant'}
        </h2>
        {language && (
          <span className={styles.languageBadge} aria-label={`Response language: ${language.label}`}>
            {language.flag} {language.nativeLabel}
          </span>
        )}
      </div>

      {/* ── Loading state ─────────────────────────────────────────────── */}
      {loading && (
        <div className={styles.loadingState} role="status" aria-label="Generating your route, please wait">
          <div className={styles.loadingPulse} aria-hidden="true">
            <span /><span /><span />
          </div>
          <p className={styles.loadingText}>
            Analysing {stadium?.name} and generating your personalised route…
          </p>
        </div>
      )}

      {/* ── Error state ───────────────────────────────────────────────── */}
      {!loading && error && (
        <div className={styles.errorState} role="alert">
          <span className={styles.errorIcon} aria-hidden="true">⚠️</span>
          <div>
            <p className={styles.errorTitle}>Route generation failed</p>
            <p className={styles.errorMsg}>{error}</p>
          </div>
        </div>
      )}

      {/* ── Empty / initial state ─────────────────────────────────────── */}
      {!loading && !error && !routePlan && (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon} aria-hidden="true">🗺️</div>
          <p className={styles.emptyTitle}>Your route will appear here</p>
          <p className={styles.emptySubtitle}>
            Fill in the form and press <strong>Get My Route</strong>, or try one
            of the Quick Actions below.
          </p>
          <ul className={styles.featureList} aria-label="Available guidance features">
            <li>♿ Step-free routes from your gate</li>
            <li>🚻 Nearest accessible facilities</li>
            <li>🥘 Halal &amp; vegan food on your route</li>
            <li>🏥 First aid &amp; sensory rooms</li>
            <li>🌍 Responses in your language</li>
          </ul>
        </div>
      )}

      {/* ── Route plan ───────────────────────────────────────────────── */}
      {!loading && !error && routePlan && (
        <div className={styles.routeResult}>
          {/* Urgency flag */}
          {routePlan.urgencyFlag && (
            <div
              className={`${styles.urgencyBanner} ${
                routePlan.urgencyFlag === 'high'
                  ? styles.urgencyHigh
                  : routePlan.urgencyFlag === 'medium'
                  ? styles.urgencyMed
                  : styles.urgencyLow
              }`}
              role="status"
            >
              {routePlan.urgencyFlag === 'high'
                ? '🔴 High urgency — proceed immediately'
                : routePlan.urgencyFlag === 'medium'
                ? '🟡 Moderate urgency — move steadily'
                : '🟢 You have plenty of time'}
            </div>
          )}

          {/* Recommended gate */}
          {routePlan.recommendedGate && (
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Recommended Gate</span>
              <span className={styles.summaryValue}>
                Gate {routePlan.recommendedGate}
              </span>
            </div>
          )}

          {/* Estimated time */}
          {routePlan.estimatedMinutes != null && (
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Estimated Time</span>
              <span className={styles.summaryValue}>
                ⏱ {routePlan.estimatedMinutes} min
              </span>
            </div>
          )}

          {/* Step-by-step route */}
          {routePlan.route?.length > 0 && (
            <div className={styles.routeSteps}>
              <h3 className={styles.sectionTitle}>📍 Step-by-Step Route</h3>
              <ol className={styles.stepList}>
                {routePlan.route.map((step, i) => (
                  <li key={i} className={styles.step}>
                    <span className={styles.stepNum} aria-hidden="true">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Accessibility notes */}
          {routePlan.accessibilityNotes && (
            <div className={styles.infoBlock} data-type="accessibility">
              <h3 className={styles.infoTitle}>♿ Accessibility Notes</h3>
              <p>{routePlan.accessibilityNotes}</p>
            </div>
          )}

          {/* Food on route */}
          {routePlan.foodOnRoute?.length > 0 && (
            <div className={styles.infoBlock} data-type="food">
              <h3 className={styles.infoTitle}>🍽️ Food On Your Route</h3>
              <ul className={styles.infoList}>
                {routePlan.foodOnRoute.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Alternative route */}
          {routePlan.alternativeRoute?.length > 0 && (
            <div className={styles.infoBlock} data-type="alternative">
              <h3 className={styles.infoTitle}>🔄 Alternative Route</h3>
              <ol className={styles.stepList}>
                {routePlan.alternativeRoute.map((step, i) => (
                  <li key={i} className={styles.step}>
                    <span className={styles.stepNum} aria-hidden="true">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
