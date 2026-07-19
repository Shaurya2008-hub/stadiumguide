'use strict';

/**
 * stadiumsData.js — Server-side stadium lookup map.
 *
 * This is the authoritative data source for the Express server.
 * The client has a parallel copy (client/src/data/stadiums.js) that
 * is used purely for rendering — the server never trusts client-sent data.
 *
 * Keys match the stadium IDs used in API requests.
 */

const STADIUMS_MAP = {
  metlife: {
    id: 'metlife',
    name: 'MetLife Stadium',
    city: 'East Rutherford, NJ',
    capacity: 82500,
    gates: [
      { id: 'A', label: 'Gate A', side: 'North',     crowdLevel: 'low',    hasRamp: true,  hasElevator: true  },
      { id: 'B', label: 'Gate B', side: 'South-East', crowdLevel: 'high',   hasRamp: false, hasElevator: false },
      { id: 'C', label: 'Gate C', side: 'South-West', crowdLevel: 'medium', hasRamp: true,  hasElevator: true  },
      { id: 'D', label: 'Gate D', side: 'West',       crowdLevel: 'low',    hasRamp: false, hasElevator: false },
    ],
    sections: [
      { range: '100-199', label: '100s Lower Bowl' },
      { range: '200-299', label: '200s Club Level' },
      { range: '300-399', label: '300s Upper Bowl' },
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
    stepFreeRoutes: {
      A: { destination: 'Section 122', steps: ['Enter Gate A', 'Take elevator at Gate A pillar', 'Follow Concourse B to Section 122'], estimatedMinutes: 5, redirect: null },
      B: { destination: 'Section 122', steps: ['⚠️ Gate B has no ramp/elevator', 'Redirect to Gate A', 'Take elevator at Gate A pillar', 'Follow Concourse B to Section 122'], estimatedMinutes: 10, redirect: 'A' },
      C: { destination: 'Section 130', steps: ['Enter Gate C', 'Take elevator at Gate C pillar', 'Follow concourse to Section 130 NW'], estimatedMinutes: 4, redirect: null },
      D: { destination: 'Section 122', steps: ['⚠️ Gate D has no ramp/elevator', 'Redirect to Gate A', 'Take elevator at Gate A pillar', 'Follow Concourse B to Section 122'], estimatedMinutes: 8, redirect: 'A' },
    },
  },

  sofi: {
    id: 'sofi',
    name: 'SoFi Stadium',
    city: 'Inglewood, CA',
    capacity: 70240,
    gates: [
      { id: '1', label: 'Gate 1', side: 'North', crowdLevel: 'medium', hasRamp: true,  hasElevator: true  },
      { id: '2', label: 'Gate 2', side: 'East',  crowdLevel: 'high',   hasRamp: false, hasElevator: true  },
      { id: '3', label: 'Gate 3', side: 'South', crowdLevel: 'low',    hasRamp: true,  hasElevator: true  },
      { id: '4', label: 'Gate 4', side: 'West',  crowdLevel: 'low',    hasRamp: true,  hasElevator: false },
    ],
    sections: [
      { range: '100-199', label: '100s Field Level' },
      { range: '200-299', label: '200s Club Level'  },
      { range: '300-399', label: '300s Upper Level' },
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
    stepFreeRoutes: {
      '1': { destination: 'Section 110', steps: ['Enter Gate 1', 'Take elevator at Gate 1 interior', 'Follow Field Level to Section 110'], estimatedMinutes: 5, redirect: null },
      '2': { destination: 'Section 110', steps: ['Enter Gate 2', 'Take elevator at Gate 2 interior', 'Follow concourse to Section 110'], estimatedMinutes: 7, redirect: null },
      '3': { destination: 'Section 110', steps: ['Enter Gate 3', 'Take elevator at Gate 3 interior', 'Follow Field Level to Section 110'], estimatedMinutes: 6, redirect: null },
      '4': { destination: 'Section 225', steps: ['Enter Gate 4', 'Use ramp to Club Level', 'Follow concourse to Section 225'], estimatedMinutes: 8, redirect: null },
    },
  },

  atandt: {
    id: 'atandt',
    name: 'AT&T Stadium',
    city: 'Arlington, TX',
    capacity: 80000,
    gates: [
      { id: 'A', label: 'Gate A', side: 'North', crowdLevel: 'low',    hasRamp: true,  hasElevator: true  },
      { id: 'B', label: 'Gate B', side: 'East',  crowdLevel: 'medium', hasRamp: true,  hasElevator: false },
      { id: 'C', label: 'Gate C', side: 'South', crowdLevel: 'high',   hasRamp: false, hasElevator: false },
      { id: 'D', label: 'Gate D', side: 'West',  crowdLevel: 'medium', hasRamp: true,  hasElevator: true  },
    ],
    sections: [
      { range: '100-199', label: '100s Lower Level' },
      { range: '200-299', label: '200s Suite Level' },
      { range: '300-399', label: '300s Upper Level' },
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
    stepFreeRoutes: {
      A: { destination: 'Section 112', steps: ['Enter Gate A', 'Take elevator at Gate A pillar', 'Follow Lower Level to Section 112'], estimatedMinutes: 5, redirect: null },
      B: { destination: 'Section 112', steps: ['Enter Gate B', 'Use ramp to Lower Level', 'Follow concourse to Section 112'], estimatedMinutes: 7, redirect: null },
      C: { destination: 'Section 228', steps: ['⚠️ Gate C has no ramp/elevator', 'Redirect to Gate A', 'Take elevator at Gate A pillar', 'Follow Suite Level to Section 228'], estimatedMinutes: 12, redirect: 'A' },
      D: { destination: 'Section 112', steps: ['Enter Gate D', 'Take elevator at Gate D pillar', 'Follow Lower Level to Section 112'], estimatedMinutes: 5, redirect: null },
    },
  },
};

module.exports = STADIUMS_MAP;
