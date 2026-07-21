import { useState, useCallback, useEffect } from 'react';
import styles from './App.module.css';

import { STADIUMS, LANGUAGES, DEMO_SCENARIOS } from './data/stadiums.js';
import { buildPrompt, buildEmergencyPrompt } from './utils/buildPrompt.js';

import Header from './components/Header/Header.jsx';
import StadiumSelector from './components/StadiumSelector/StadiumSelector.jsx';
import LanguageSelector from './components/LanguageSelector/LanguageSelector.jsx';
import FanContextForm from './components/FanContextForm/FanContextForm.jsx';
import QuickActions from './components/QuickActions/QuickActions.jsx';
import RouteAssistant from './components/RouteAssistant/RouteAssistant.jsx';
import JudgeUpload from './components/JudgeUpload/JudgeUpload.jsx';

// ─── Initial form state ───────────────────────────────────────────────────────
const INITIAL_FORM = {
  currentGate: '',
  destination: '',
  accessibility: [],
  minutesToKickoff: 30,
  freeText: '',
};

// ─── App ─────────────────────────────────────────────────────────────────────
export default function App() {
  // ── UI state ────────────────────────────────────────────────────────────────
  const [highVisibility, setHighVisibility] = useState(false);

  // ── Selection state ──────────────────────────────────────────────────────────
  const [selectedStadiumId, setSelectedStadiumId] = useState(STADIUMS[0].id);
  const [selectedLanguageCode, setSelectedLanguageCode] = useState(LANGUAGES[0].code);

  // ── Form state ───────────────────────────────────────────────────────────────
  const [formData, setFormData] = useState(INITIAL_FORM);

  // ── Crowd data (from JudgeUpload) ────────────────────────────────────────────
  const [crowdData, setCrowdData] = useState(null);

  // ── AI response state ─────────────────────────────────────────────────────────
  const [routePlan, setRoutePlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ── Derived values ────────────────────────────────────────────────────────────
  const selectedStadium = STADIUMS.find((s) => s.id === selectedStadiumId) || STADIUMS[0];
  const selectedLanguage = LANGUAGES.find((l) => l.code === selectedLanguageCode) || LANGUAGES[0];

  // ── High-visibility toggle — adds class to <body> ────────────────────────────
  useEffect(() => {
    if (highVisibility) {
      document.body.classList.add('high-visibility');
    } else {
      document.body.classList.remove('high-visibility');
    }
  }, [highVisibility]);

  // ── Reset gate when stadium changes ──────────────────────────────────────────
  const handleStadiumChange = useCallback((id) => {
    setSelectedStadiumId(id);
    setFormData((prev) => ({ ...prev, currentGate: '', destination: '' }));
    setRoutePlan(null);
    setError(null);
    setCrowdData(null); // gate names are per-stadium — old crowd data is invalid after switch
  }, []);

  // ── Form field updates ────────────────────────────────────────────────────────
  const handleFormChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  // ── Clear form state ──────────────────────────────────────────────────────────
  const handleClear = useCallback(() => {
    setFormData(INITIAL_FORM);
    setRoutePlan(null);
    setError(null);
    setCrowdData(null);
    setLoading(false);
  }, []);

  // ── Core submit — calls /api/guide ────────────────────────────────────────────
  const handleSubmit = useCallback(
    async (overrides = {}) => {
      setLoading(true);
      setError(null);
      setRoutePlan(null);

      const merged = { ...formData, ...overrides };
      const body = buildPrompt({
        stadium: selectedStadiumId,
        ...merged,
        language: selectedLanguageCode,
        crowdData,
      });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15_000);

      try {
        const res = await fetch('/api/guide', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        
        if (res.status === 429) {
          throw new Error("You've reached the request limit — please wait a few minutes and try again.");
        }
        
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || `Server error ${res.status}`);
        }
        setRoutePlan(data.routePlan);
      } catch (err) {
        clearTimeout(timeoutId);
        const msg = err.message.includes('request limit')
          ? err.message
          : 'Unable to generate route. Please try again.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [formData, selectedStadiumId, selectedLanguageCode, crowdData]
  );

  // ── Emergency — calls /api/emergency ─────────────────────────────────────────
  const handleEmergency = useCallback(async () => {
    setLoading(true);
    setError(null);
    setRoutePlan(null);

    const body = buildEmergencyPrompt({
      stadium: selectedStadiumId,
      currentLocation: formData.currentGate || formData.destination || 'unknown',
      accessibility: formData.accessibility,
    });

    try {
      const res = await fetch('/api/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.status === 429) {
        throw new Error("You've reached the request limit — please wait a few minutes and try again.");
      }
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || `Server error ${res.status}`);
      }
      setRoutePlan({ ...data.routePlan, isEmergency: true });
    } catch (err) {
      setError(err.message || 'Emergency route failed. Find the nearest exit immediately.');
    } finally {
      setLoading(false);
    }
  }, [selectedStadiumId, formData]);

  // ── Global emergency keyboard shortcut ('E') ──────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if typing in an input, textarea, or select
      const activeTag = document.activeElement?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) return;
      
      if (e.key.toLowerCase() === 'e') {
        e.preventDefault(); // prevent unwanted side-effects
        handleEmergency();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleEmergency]);

  // ── Quick actions — pre-fill freeText and submit ──────────────────────────────
  const handleQuickAction = useCallback(
    (type) => {
      const freeTextMap = {
        restroom: 'Find the nearest accessible restroom from my current location.',
        food: 'Find the nearest food options nearby — note any halal or vegan options.',
        firstaid: 'I need to find the nearest first aid station urgently.',
      };
      if (type === 'emergency') {
        handleEmergency();
      } else {
        handleSubmit({ freeText: freeTextMap[type] || '' });
      }
    },
    [handleSubmit, handleEmergency]
  );

  // ── Load a demo scenario ──────────────────────────────────────────────────────
  const handleLoadDemo = useCallback((scenario) => {
    setSelectedStadiumId(scenario.stadium);
    setSelectedLanguageCode(scenario.language);
    setFormData({
      currentGate: scenario.currentGate,
      destination: scenario.destination,
      accessibility: scenario.accessibility,
      minutesToKickoff: scenario.minutesToKickoff,
      freeText: scenario.freeText,
    });
    setRoutePlan(null);
    setError(null);
  }, []);

  // ── Crowd data upload callback ────────────────────────────────────────────────
  const handleCrowdUpload = useCallback((parsed) => {
    setCrowdData(parsed);
  }, []);

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className={styles.appShell}>
      {/* ── Accessibility ──────────────────────────────────────────────── */}
      <a href="#main-content" className={styles.skipLink}>
        Skip to main content
      </a>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {loading 
          ? 'Generating your route, please wait.' 
          : routePlan 
            ? 'Route plan generated. See the Route Assistant.' 
            : error 
              ? `Error: ${error}` 
              : ''}
      </div>

      {/* ── Sticky header ──────────────────────────────────────────────── */}
      <Header
        highVisibility={highVisibility}
        onToggleHighVisibility={() => setHighVisibility((v) => !v)}
      />

      {/* ── Main content ───────────────────────────────────────────────── */}
      <main className={styles.main} id="main-content">
        {/* ── Hero banner ──────────────────────────────────────────── */}
        <section className={styles.hero} aria-label="App introduction">
          <div className={styles.heroBadge}>⚽ FIFA World Cup 2026</div>
          <h1 className={styles.heroTitle}>
            Your <span className={styles.heroAccent}>AI Stadium Guide</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Step-free routes, accessible facilities, and emergency guidance for
            MetLife, SoFi, and AT&amp;T stadiums — in your language.
          </p>
        </section>

        {/* ── Demo scenarios strip ──────────────────────────────────── */}
        <section className={styles.demoStrip} aria-label="Demo scenarios">
          <p className={styles.demoLabel}>Try a demo:</p>
          <div className={styles.demoButtons}>
            {DEMO_SCENARIOS.map((scenario, i) => (
              <button
                key={i}
                className={styles.demoBtn}
                onClick={() => handleLoadDemo(scenario)}
                type="button"
                aria-label={`Load demo: ${scenario.label}`}
              >
                {scenario.label}
              </button>
            ))}
          </div>
        </section>

        {/* ── Content grid ─────────────────────────────────────────── */}
        <div className={styles.contentGrid}>
          {/* Left column: form + quick actions + upload */}
          <div className={styles.leftColumn}>
            {/* Stadium + Language row */}
            <div className={styles.selectorRow}>
              <StadiumSelector
                stadiums={STADIUMS}
                selectedId={selectedStadiumId}
                onChange={handleStadiumChange}
              />
              <LanguageSelector
                languages={LANGUAGES}
                selectedCode={selectedLanguageCode}
                onChange={setSelectedLanguageCode}
              />
            </div>

            {/* Main fan context form */}
            <FanContextForm
              stadium={selectedStadium}
              formData={formData}
              onChange={handleFormChange}
              onSubmit={handleSubmit}
              onClear={handleClear}
              loading={loading}
            />

            {/* Quick action buttons */}
            <QuickActions
              onAction={handleQuickAction}
              loading={loading}
            />

            {/* Crowd data upload */}
            <JudgeUpload
              onUpload={handleCrowdUpload}
              crowdData={crowdData}
              stadium={selectedStadium}
            />
          </div>

          {/* Right column: AI route assistant */}
          <div className={styles.rightColumn}>
            <RouteAssistant
              routePlan={routePlan}
              loading={loading}
              error={error}
              stadium={selectedStadium}
              language={selectedLanguage}
            />
          </div>
        </div>
      </main>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer className={styles.footer}>
        <p>
          StadiumGuide AI &mdash; FIFA World Cup 2026 Fan Companion &nbsp;|&nbsp;
          Powered by Gemini AI &nbsp;|&nbsp;
          <span className={styles.footerAccent}>Always follow official stadium safety instructions</span>
        </p>
      </footer>
    </div>
  );
}
