// The survey itself: phases, planets on their orbits, scanning, discoveries, the
// log, the nova timer and the results. The renderer only reads this state; the
// autopilot only steers the ship and presses scan.

import { BANNER_SECONDS, COUNTDOWN, FUEL, NOVA_SECONDS, ORBIT_SCALE, ROUTE, SCAN, STAR, STEP } from './config.js';
import { ANOMALY_FINDS, DISCOVERIES, SYSTEMS, rankFor } from './systems.js';
import { createShip, distanceTo, inScanRange, inScoopRange, stepShip } from './physics.js';

export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_PLAYING = 'playing';
export const PHASE_OVER = 'over';

export const EVENT_GO = 1;
export const EVENT_DISCOVERY = 2;
export const EVENT_FINISH = 4;
export const EVENT_NOVA_WARNING = 8;

/** Planets drift slowly around the star, so the map is alive but a route can be learned. */
const ORBIT_SPEED = 0.008;

function bodyPosition(body, time) {
  const angle = body.angle + time * ORBIT_SPEED * (body.orbit < 180 ? 1 : -1);
  const orbit = body.orbit * ORBIT_SCALE;
  return { x: STAR.x + Math.cos(angle) * orbit, y: STAR.y + Math.sin(angle) * orbit * 0.92 };
}

export function createWorld(random) {
  // The starfield and nebulae are drawn once from the seed, so every visit to a
  // system looks the same.
  const stars = [];
  for (let i = 0; i < 220; i += 1) {
    stars.push({ x: random() * 1280, y: random() * 720, r: 0.4 + random() * 1.4, tw: random() * Math.PI * 2 });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({ x: random() * 1280, y: random() * 720, r: 90 + random() * 160, hue: random() });
  }

  const state = {
    random,
    stars,
    nebulae,
    systemIndex: 0,
    system: SYSTEMS[0],
    mode: 'survey', // 'survey' (nova timer) or 'drift' (no timer)
    phase: PHASE_COUNTDOWN,
    attract: true, // title screen: the map turns, the clock never runs
    time: 0,
    countdown: COUNTDOWN,
    novaLeft: NOVA_SECONDS,
    novaWarned: false,
    ship: createShip(),
    fuel: FUEL.start,
    samples: 0,
    surveyed: 0,
    anomaliesFound: 0,
    discoveries: 0,
    log: [],
    banner: null,
    bannerTime: 0,
    bannerSub: '',
    scanning: null, // { body, kind: 'planet'|'anomaly', progress, seconds }
    scanFlash: 0,
    route: [],
    routeMode: 'burn', // 'burn' (fast, thirsty) or 'sling' (slow, thrifty) — the route decision
    slingLegs: 0, // planet scans completed while flying slingshot
    feats: [],
    result: null, // { complete, reason, rank, samples, surveyed, timeLeft, fuelLeft, feats }
    best: 0,
  };

  function planetStates() {
    return state.system.planets.map((p) => ({ ...p, ...bodyPosition(p, state.time) }));
  }

  function anomalyStates() {
    return state.system.anomalies.map((a) => ({ ...a, ...bodyPosition(a, state.time) }));
  }

  function nearestUnscanned() {
    const planets = planetStates();
    let bestBody = null;
    let bestDist = Infinity;
    for (const p of planets) {
      if (p.scanned) continue;
      const d = distanceTo(state.ship, p);
      if (d < bestDist) { bestDist = d; bestBody = { body: p, kind: 'planet' }; }
    }
    return bestBody;
  }

  function addLog(text) {
    state.log.push(text);
    if (state.log.length > 3) state.log.shift();
  }

  function grantFeat(name) {
    if (!state.feats.includes(name)) state.feats.push(name);
  }

  function finish(complete, reason) {
    state.phase = PHASE_OVER;
    const timeLeft = state.mode === 'survey' ? Math.max(0, state.novaLeft) : null;
    const rank = rankFor(state.samples);
    if (state.surveyed >= 7) grantFeat('FULL HOUSE — all 7 planets surveyed');
    if (state.fuel >= 50) grantFeat('FUEL MISER — finished with 50+ fuel');
    if (complete && state.mode === 'survey' && state.time < 180) grantFeat('SWIFT SURVEY — done in under 3 minutes');
    if (state.anomaliesFound >= 2) grantFeat('ANOMALY HUNTER — 2+ anomalies charted');
    if (state.discoveries >= 1) grantFeat('FIRST LIGHT — first discovery logged');
    if (complete && state.system.id === 'hollow-reach') grantFeat('HOLLOW LIGHT — charted the white dwarf');
    if (complete && state.system.id === 'cinderfall') grantFeat('CINDERLIGHT — charted the ember dwarf');
    if (complete && state.system.id === 'vesper-deep') grantFeat('VESPER LIGHT — charted the pulsar');
    if (state.slingLegs >= 3) grantFeat('SLINGSHOT SAVER — 3+ legs on the slingshot');
    if (state.samples >= 450) grantFeat('SAMPLE HAUL — 450+ samples banked');
    state.result = {
      complete,
      reason,
      rank,
      samples: state.samples,
      surveyed: state.surveyed,
      anomalies: state.anomaliesFound,
      timeLeft,
      timeUsed: state.time,
      fuelLeft: Math.round(state.fuel),
      feats: [...state.feats],
    };
    return EVENT_FINISH;
  }

  function completeScan() {
    const scan = state.scanning;
    if (!scan) return 0;
    const body = scan.body;
    // The scan target is a position copy: mark the source body surveyed so it sticks.
    const source = scan.kind === 'planet'
      ? state.system.planets.find((p) => p.name === body.name)
      : state.system.anomalies.find((a) => a.name === body.name);
    if (source) source.scanned = true;
    let events = 0;
    if (scan.kind === 'planet') {
      const find = DISCOVERIES[body.discovery];
      state.samples += find.samples;
      state.fuel = Math.min(FUEL.max, state.fuel - FUEL.scanCost + FUEL.discoveryRefund);
      state.surveyed += 1;
      state.discoveries += 1;
      if (state.routeMode === 'sling') state.slingLegs += 1;
      state.route.push({ x: body.x, y: body.y });
      addLog(`Found: ${body.discovery} on ${body.name} — +${find.samples} samples, +${FUEL.discoveryRefund - FUEL.scanCost} fuel`);
      state.banner = 'DISCOVERY!';
      state.bannerSub = `${body.discovery} on ${body.name}`;
      state.bannerTime = BANNER_SECONDS;
      state.scanFlash = 1;
      events |= EVENT_DISCOVERY;
      if (state.surveyed >= 7) return finish(true, 'survey') | events;
    } else {
      const find = ANOMALY_FINDS[body.find];
      state.samples += find.samples;
      state.fuel = Math.min(FUEL.max, state.fuel - FUEL.anomalyCost + FUEL.anomalyRefund);
      state.anomaliesFound += 1;
      state.discoveries += 1;
      addLog(`Found: ${body.find} at ${body.name} — +${find.samples} samples, +${FUEL.anomalyRefund - FUEL.anomalyCost} fuel`);
      state.banner = 'DISCOVERY!';
      state.bannerSub = `${body.find} at ${body.name}`;
      state.bannerTime = BANNER_SECONDS;
      state.scanFlash = 1;
      events |= EVENT_DISCOVERY;
    }
    state.scanning = null;
    return events;
  }

  const world = {
    state,

    /** The title screen's slow drift: the map turns under a parked ship. */
    attract(systemIndex) {
      state.systemIndex = systemIndex;
      state.system = SYSTEMS[systemIndex];
      state.phase = PHASE_COUNTDOWN;
      state.attract = true;
      state.time = 0;
      state.countdown = COUNTDOWN;
      state.novaLeft = NOVA_SECONDS;
      state.ship = createShip();
      state.fuel = FUEL.start;
      state.samples = 0;
      state.surveyed = 0;
      state.anomaliesFound = 0;
      state.discoveries = 0;
      state.log = [];
      state.banner = null;
      state.scanning = null;
      state.route = [];
      state.routeMode = 'burn';
      state.slingLegs = 0;
      state.feats = [];
      state.result = null;
      for (const p of state.system.planets) p.scanned = false;
      for (const a of state.system.anomalies) a.scanned = false;
    },

    /** Start a fresh survey on the chosen system and mode. */
    reset(systemIndex, mode) {
      world.attract(systemIndex);
      state.mode = mode;
      state.attract = false;
      state.countdown = COUNTDOWN;
      state.novaLeft = NOVA_SECONDS;
      state.novaWarned = false;
      state.phase = PHASE_COUNTDOWN;
    },

    planets: planetStates,
    anomalies: anomalyStates,
    nearestUnscanned,

    /** Pick the route for the next leg: 'burn' or 'sling'. */
    setRoute(mode) {
      if (mode === 'burn' || mode === 'sling') state.routeMode = mode;
    },

    /** Flip the route (Q, or click the ROUTE card). */
    toggleRoute() {
      state.routeMode = state.routeMode === 'burn' ? 'sling' : 'burn';
    },

    /** One fixed step. `drive` is the pilot's input; returns an event bitmask. */
    step(dt, drive) {
      let events = 0;
      if (state.phase === PHASE_OVER) return events;
      state.time += dt;
      // On the title screen the map turns and nothing else happens.
      if (state.attract) return events;
      if (state.bannerTime > 0) {
        state.bannerTime -= dt;
        if (state.bannerTime <= 0) state.banner = null;
      }
      if (state.scanFlash > 0) state.scanFlash = Math.max(0, state.scanFlash - dt * 1.5);
      if (state.phase === PHASE_COUNTDOWN) {
        state.countdown -= dt;
        if (state.countdown <= 0) {
          state.phase = PHASE_PLAYING;
          state.banner = 'SURVEY START';
          state.bannerSub = state.mode === 'survey'
            ? 'Chart all 7 planets before Veyl blows.'
            : 'Free drift — no nova, no clock. Chart it all.';
          state.bannerTime = 2.2;
          events |= EVENT_GO;
        }
        return events;
      }

      // The nova clock only runs in Survey mode.
      if (state.mode === 'survey') {
        state.novaLeft -= dt;
        if (state.novaLeft <= 60 && !state.novaWarned) {
          state.novaWarned = true;
          state.banner = 'NOVA IN 60s';
          state.bannerSub = 'The star is swelling — finish the survey.';
          state.bannerTime = 2.6;
          events |= EVENT_NOVA_WARNING;
        }
        if (state.novaLeft <= 0) {
          state.novaLeft = 0;
          return finish(false, 'nova') | events;
        }
      }

      const burned = stepShip(state.ship, { ...drive, route: ROUTE[state.routeMode] }, state.fuel, dt);
      state.fuel = Math.max(0, state.fuel - burned);
      // Solar scoop: park near the star and the panels drink light.
      if (inScoopRange(state.ship) && state.fuel < FUEL.max) {
        state.fuel = Math.min(FUEL.max, state.fuel + FUEL.scoopRate * dt);
      }

      // Scanning: E (or a click on the body) starts it; drifting out of range pauses it.
      const planets = planetStates();
      const anomalies = anomalyStates();
      const bodies = [
        ...planets.map((p) => ({ body: p, kind: 'planet' })),
        ...anomalies.map((a) => ({ body: a, kind: 'anomaly' })),
      ];
      if (state.scanning) {
        const scan = state.scanning;
        // Match by kind + name: each step rebuilds the bodies' position copies.
        const live = bodies.find((b) => b.kind === scan.kind && b.body.name === scan.body.name);
        if (!live || !inScanRange(state.ship, live.body)) {
          state.scanning = null;
        } else {
          scan.body = live.body;
          scan.progress += dt / scan.seconds;
          if (scan.progress >= 1) events |= completeScan();
        }
      } else if (drive.scan) {
        // Start a scan on the nearest unscanned body in range.
        let target = null;
        let targetDist = Infinity;
        for (const b of bodies) {
          if (b.body.scanned) continue;
          const d = distanceTo(state.ship, b.body);
          if (d <= b.body.radius + SCAN.range && d < targetDist) { target = b; targetDist = d; }
        }
        if (target) {
          state.scanning = {
            body: target.body,
            kind: target.kind,
            progress: 0,
            seconds: target.kind === 'planet' ? SCAN.planetSeconds : SCAN.anomalySeconds,
          };
        }
      }
      return events;
    },
  };
  return world;
}
