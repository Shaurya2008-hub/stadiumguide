/**
 * stadiums.js — Static stadium data for StadiumGuide AI
 *
 * Contains:
 *   STADIUMS       — Full data for MetLife, SoFi, AT&T stadiums
 *   LANGUAGES      — Supported UI/response languages
 *   DEMO_SCENARIOS — Pre-filled test cases for quick QA
 */

// ─── Stadium Data ────────────────────────────────────────────────────────────

export const STADIUMS = [
  {
    id: 'metlife',
    name: 'MetLife Stadium',
    city: 'East Rutherford, NJ',
    capacity: 82500,

    gates: [
      {
        id: 'A',
        label: 'Gate A',
        side: 'North',
        crowdLevel: 'low',
        hasRamp: true,
        hasElevator: true,
      },
      {
        id: 'B',
        label: 'Gate B',
        side: 'South-East',
        crowdLevel: 'high',
        hasRamp: false,
        hasElevator: false,
      },
      {
        id: 'C',
        label: 'Gate C',
        side: 'South-West',
        crowdLevel: 'medium',
        hasRamp: true,
        hasElevator: true,
      },
      {
        id: 'D',
        label: 'Gate D',
        side: 'West',
        crowdLevel: 'low',
        hasRamp: false,
        hasElevator: false,
      },
    ],

    sections: [
      { range: '100–199', label: '100s Lower Bowl' },
      { range: '200–299', label: '200s Club Level' },
      { range: '300–399', label: '300s Upper Bowl' },
    ],

    facilities: {
      accessibleRestrooms: ['Section 114', 'Section 122', 'Section 234', 'Concourse B'],
      sensoryRooms: ['Section 130 NW', 'Section 108 S'],
      firstAid: ['Gate A', 'Section 150', 'Gate C'],
      halalFood: ['Concourse B Stand 4', 'Section 312'],
      veganFood: ['Section 115', 'Section 215'],
      familyZone: ['Section 140'],
    },

    elevators: ['Gate A pillar', 'Gate C pillar', 'Section 115 pillar'],

    /**
     * stepFreeRoutes: pre-computed accessible paths keyed by entry gate.
     * Inferred from hasRamp / hasElevator flags per spec.
     */
    stepFreeRoutes: {
      A: {
        destination: 'Section 122',
        steps: [
          'Enter through Gate A (North — low crowd, ramp + elevator available)',
          'Take the elevator at Gate A pillar to Concourse B level',
          'Follow Concourse B signage eastward to Section 122',
          'Accessible restroom available at Section 122',
        ],
        estimatedMinutes: 5,
        redirect: null,
      },
      B: {
        destination: 'Section 122',
        steps: [
          '⚠️ Gate B (South-East) has no ramp or elevator',
          'Redirect: Walk around the exterior to Gate A (North side)',
          'Enter through Gate A — low crowd, ramp + elevator available',
          'Take the elevator at Gate A pillar to Concourse B level',
          'Follow Concourse B signage to Section 122',
        ],
        estimatedMinutes: 10,
        redirect: 'A',
      },
      C: {
        destination: 'Section 130',
        steps: [
          'Enter through Gate C (South-West — medium crowd, ramp + elevator available)',
          'Take the elevator at Gate C pillar to main concourse',
          'Follow North-West concourse signs to Section 130 NW',
          'Sensory room available at Section 130 NW',
        ],
        estimatedMinutes: 4,
        redirect: null,
      },
      D: {
        destination: 'Section 122',
        steps: [
          '⚠️ Gate D (West) has no ramp or elevator',
          'Redirect: Use Gate A (North) for step-free access',
          'Enter through Gate A, take elevator at Gate A pillar',
          'Follow Concourse B to Section 122',
        ],
        estimatedMinutes: 8,
        redirect: 'A',
      },
    },
  },

  // ── SoFi Stadium ──────────────────────────────────────────────────────────
  {
    id: 'sofi',
    name: 'SoFi Stadium',
    city: 'Inglewood, CA',
    capacity: 70240,

    gates: [
      {
        id: '1',
        label: 'Gate 1',
        side: 'North',
        crowdLevel: 'medium',
        hasRamp: true,
        hasElevator: true,
      },
      {
        id: '2',
        label: 'Gate 2',
        side: 'East',
        crowdLevel: 'high',
        hasRamp: false,
        hasElevator: true,
      },
      {
        id: '3',
        label: 'Gate 3',
        side: 'South',
        crowdLevel: 'low',
        hasRamp: true,
        hasElevator: true,
      },
      {
        id: '4',
        label: 'Gate 4',
        side: 'West',
        crowdLevel: 'low',
        hasRamp: true,
        hasElevator: false,
      },
    ],

    sections: [
      { range: '100–199', label: '100s Field Level' },
      { range: '200–299', label: '200s Club Level' },
      { range: '300–399', label: '300s Upper Level' },
    ],

    facilities: {
      accessibleRestrooms: ['Section 110', 'Section 225', 'Section 320'],
      sensoryRooms: ['Section 118 W'],
      firstAid: ['Gate 1', 'Gate 3', 'Section 200'],
      halalFood: ['East Concourse Stand 7', 'Section 310'],
      veganFood: ['South Concourse Stand 3', 'Section 220'],
      familyZone: ['Section 135'],
    },

    elevators: ['Gate 1 interior', 'Gate 2 interior', 'Gate 3 interior'],

    // Step-free routes inferred from hasRamp / hasElevator flags
    stepFreeRoutes: {
      '1': {
        destination: 'Section 110',
        steps: [
          'Enter through Gate 1 (North — medium crowd, ramp + elevator available)',
          'Take the elevator at Gate 1 interior to Field Level',
          'Follow Field Level concourse west to Section 110',
          'Accessible restroom available at Section 110',
        ],
        estimatedMinutes: 5,
        redirect: null,
      },
      '2': {
        destination: 'Section 110',
        steps: [
          'Enter through Gate 2 (East — elevator available, no ramp)',
          'Take the elevator at Gate 2 interior to Field Level',
          'Follow the inner concourse west around to Section 110',
          'Accessible restroom at Section 110',
        ],
        estimatedMinutes: 7,
        redirect: null,
      },
      '3': {
        destination: 'Section 110',
        steps: [
          'Enter through Gate 3 (South — low crowd, ramp + elevator available)',
          'Take the elevator at Gate 3 interior to Field Level',
          'Follow Field Level concourse north to Section 110',
          'Accessible restroom at Section 110',
        ],
        estimatedMinutes: 6,
        redirect: null,
      },
      '4': {
        destination: 'Section 225',
        steps: [
          'Enter through Gate 4 (West — low crowd, ramp available)',
          'Use the ramp from Gate 4 to reach Club Level (200s)',
          'Follow Club Level concourse to Section 225',
          'Accessible restroom at Section 225',
          '⚠️ No elevator at Gate 4; for upper levels use Gate 1 or Gate 3',
        ],
        estimatedMinutes: 8,
        redirect: null,
      },
    },
  },

  // ── AT&T Stadium ──────────────────────────────────────────────────────────
  {
    id: 'atandt',
    name: 'AT&T Stadium',
    city: 'Arlington, TX',
    capacity: 80000,

    gates: [
      {
        id: 'A',
        label: 'Gate A',
        side: 'North',
        crowdLevel: 'low',
        hasRamp: true,
        hasElevator: true,
      },
      {
        id: 'B',
        label: 'Gate B',
        side: 'East',
        crowdLevel: 'medium',
        hasRamp: true,
        hasElevator: false,
      },
      {
        id: 'C',
        label: 'Gate C',
        side: 'South',
        crowdLevel: 'high',
        hasRamp: false,
        hasElevator: false,
      },
      {
        id: 'D',
        label: 'Gate D',
        side: 'West',
        crowdLevel: 'medium',
        hasRamp: true,
        hasElevator: true,
      },
    ],

    sections: [
      { range: '100–199', label: '100s Lower Level' },
      { range: '200–299', label: '200s Suite Level' },
      { range: '300–399', label: '300s Upper Level' },
    ],

    facilities: {
      accessibleRestrooms: ['Section 112', 'Section 228', 'Section 315'],
      sensoryRooms: ['Section 120 E'],
      firstAid: ['Gate A', 'Gate D', 'Section 150'],
      halalFood: ['North Concourse Stand 2', 'Section 305'],
      veganFood: ['East Concourse Stand 5'],
      familyZone: ['Section 130'],
    },

    elevators: ['Gate A pillar', 'Gate D pillar', 'Section 120 pillar'],

    // Step-free routes inferred from hasRamp / hasElevator flags
    stepFreeRoutes: {
      A: {
        destination: 'Section 112',
        steps: [
          'Enter through Gate A (North — low crowd, ramp + elevator available)',
          'Take the elevator at Gate A pillar to Lower Level',
          'Follow Lower Level concourse east to Section 112',
          'Accessible restroom at Section 112',
        ],
        estimatedMinutes: 5,
        redirect: null,
      },
      B: {
        destination: 'Section 112',
        steps: [
          'Enter through Gate B (East — medium crowd, ramp available)',
          'Use the ramp from Gate B to reach Lower Level',
          'Follow Lower Level concourse west to Section 112',
          'Accessible restroom at Section 112',
          '⚠️ No elevator at Gate B; for upper levels use Gate A or Gate D',
        ],
        estimatedMinutes: 7,
        redirect: null,
      },
      C: {
        destination: 'Section 228',
        steps: [
          '⚠️ Gate C (South) has no ramp or elevator',
          'Redirect: Walk around the exterior to Gate A (North) or Gate D (West)',
          'From Gate A: take the elevator at Gate A pillar to Suite Level',
          'Follow Suite Level concourse to Section 228',
          'Or from Gate D: take elevator at Gate D pillar to Suite Level',
        ],
        estimatedMinutes: 12,
        redirect: 'A',
      },
      D: {
        destination: 'Section 112',
        steps: [
          'Enter through Gate D (West — medium crowd, ramp + elevator available)',
          'Take the elevator at Gate D pillar to Lower Level',
          'Follow Lower Level concourse east to Section 112',
          'Accessible restroom at Section 112',
        ],
        estimatedMinutes: 5,
        redirect: null,
      },
    },
  },
];

// ─── Languages ───────────────────────────────────────────────────────────────

export const LANGUAGES = [
  { code: 'en', label: 'English',  nativeLabel: 'English',    flag: '🇬🇧' },
  { code: 'hi', label: 'Hindi',    nativeLabel: 'हिंदी',       flag: '🇮🇳' },
  { code: 'es', label: 'Spanish',  nativeLabel: 'Español',    flag: '🇪🇸' },
  { code: 'fr', label: 'French',   nativeLabel: 'Français',   flag: '🇫🇷' },
  { code: 'ar', label: 'Arabic',   nativeLabel: 'العربية',    flag: '🇸🇦' },
];

// ─── Demo Scenarios ───────────────────────────────────────────────────────────

export const DEMO_SCENARIOS = [
  {
    label: '♿ Wheelchair user — MetLife Gate B → Section 122 (Hindi, 15 min)',
    stadium: 'metlife',
    currentGate: 'B',
    destination: '122',
    accessibility: ['wheelchair'],
    language: 'hi',
    minutesToKickoff: 15,
    freeText: 'I am hungry and need food on my way to the seat.',
  },
  {
    label: '👁️ Low vision fan — SoFi Gate 2 → Section 115 (Spanish, 30 min)',
    stadium: 'sofi',
    currentGate: '2',
    // Section 115 is the fan's seat; nearest accessible restroom is Section 110
    destination: '115',
    accessibility: ['low-vision'],
    language: 'es',
    minutesToKickoff: 30,
    freeText: 'I need to find the nearest accessible restroom along the way.',
  },
  {
    label: '👨‍👩‍👧 Family with unwell child — AT&T Gate C → Section 130 (French, 45 min)',
    stadium: 'atandt',
    currentGate: 'C',
    destination: '130',
    accessibility: ['family'],
    language: 'fr',
    minutesToKickoff: 45,
    freeText: 'My child is not feeling well and we need to find first aid.',
  },
];

// ─── Accessibility options (used by FanContextForm checkboxes) ────────────────

export const ACCESSIBILITY_OPTIONS = [
  { value: 'wheelchair',   label: '♿ Wheelchair user' },
  { value: 'low-vision',   label: '👁️ Low / no vision' },
  { value: 'hard-of-hearing', label: '🦻 Hard of hearing' },
  { value: 'sensory',      label: '🧠 Sensory sensitivity' },
  { value: 'family',       label: '👨‍👩‍👧 Family with children' },
  { value: 'elderly',      label: '🧓 Elderly / reduced mobility' },
];
