// NOVA SURVEY — every tuning number and colour in one place. The playfield is a
// fixed 1280x720 logical area; the whole star system fits in it, so one screenshot
// shows the star, every planet, the ship, the route and the HUD. Speeds are in world
// units per second; the ship flies Asteroids-style: rotate, thrust, drift.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Centre of the star system on the logical field. */
export const STAR = { x: 640, y: 365 };

/** Survey mode: the nova blows after this many seconds. Generous on purpose — a
 *  sensible route surveys all 7 planets in well under half of it. */
export const NOVA_SECONDS = 300;

/** Orbits are drawn and flown wider than the data's radii, so a survey takes
 *  longer and the route reads as a real journey across the system. 1.2 keeps
 *  the top of the widest orbit clear of the HUD band at the top of the frame. */
export const ORBIT_SCALE = 1.2;

/** Countdown before the launch, in seconds. */
export const COUNTDOWN = 2;

/** Ship handling. v2: a heavier ship — slower cruise and softer thrust, so the
 *  legs between planets take real time and the route matters. */
export const SHIP = {
  thrust: 220, // world units per second squared
  turn: 3.4, // radians per second
  drag: 1.1, // velocity decay per second (drift fades in about a second)
  brake: 380, // retro-thrust while holding Down/S
  boostThrust: 2.2, // thrust multiplier while boosting
  maxSpeed: 200,
  radius: 13,
};

/** Fuel: the bet on every decision. v2 retune: thrust costs more, a discovery
 *  pays back less, so the fuel gauge actually moves across a survey and the
 *  route — not the refund — decides whether you make it home. */
export const FUEL = {
  start: 100,
  max: 100,
  thrustDrain: 6.0, // per second while thrusting
  boostDrain: 5.0, // extra per second while boosting
  scanCost: 8, // paid when a planet scan completes
  anomalyCost: 4, // paid when an anomaly scan completes
  discoveryRefund: 10, // fuel a planet discovery pays back
  anomalyRefund: 7, // fuel an anomaly discovery pays back
  scoopRate: 4, // fuel per second while scooping near the star
  scoopRange: 130, // distance from the star centre where scooping works
  emergencyThrust: 0.3, // thrust fraction available at 0 fuel, so the ship is never stranded
};

/** Scanning: hold still-ish inside a planet's scan ring and press E. v2: a
 *  planet scan takes eight seconds — long enough to feel like work, short
 *  enough to hold. */
export const SCAN = {
  planetSeconds: 8.0,
  anomalySeconds: 1.8,
  range: 62, // extra reach beyond a body's radius
  holdSpeed: 70, // the ship must be slower than this to hold a scan
};

/** The route decision: every leg to the next planet is flown one of two ways.
 *  BURN is fast and thirsty — 1.5x thrust for 1.4x fuel drain. SLINGSHOT is slow
 *  and thrifty — 0.65x thrust for 0.4x fuel drain, so it spends nova time
 *  instead of fuel. The trade is fuel against the clock, and the choice is the
 *  player's on every leg (Q, or click the ROUTE card). */
export const ROUTE = {
  burn: { thrustMul: 1.5, drainMul: 1.4, label: 'BURN' },
  sling: { thrustMul: 0.65, drainMul: 0.4, label: 'SLINGSHOT' },
};

/** How long the DISCOVERY! banner stays up after a find, in seconds. */
export const BANNER_SECONDS = 2.6;

/** The surface rover: the second mode. Land on an unscanned planet (L) and
 *  drive its rover to collect three sample sites; all three survey the planet
 *  from the ground, the same as an orbit scan. The battery is the rover's fuel:
 *  driving drains it, sunlight recharges it, and at zero it crawls on emergency
 *  power so it can always limp back to a sun patch. Landing and lifting off
 *  each cost ship fuel; the nova clock keeps running on the surface, so a
 *  landing spends time as well as fuel. */
export const ROVER = {
  sites: 3, // sample sites on each planet's surface
  siteSamples: 25, // samples one collected site banks
  collectSeconds: 1.5, // hold E on a site to collect it
  collectRange: 46, // how close the rover must be to collect
  batteryMax: 100,
  driveDrain: 2.5, // battery per second while driving
  idleDrain: 0.3, // battery per second while parked
  sunRecharge: 6, // battery per second standing in sunlight
  landCost: 5, // ship fuel to land
  returnCost: 5, // ship fuel to lift back to orbit
  accel: 420, // rover acceleration, world units per second squared
  maxSpeed: 150,
  drag: 2.2, // velocity decay per second
  crawlSpeed: 34, // max speed at zero battery (emergency crawl)
  radius: 11,
};

export const PALETTE = {
  backdrop: '#05070f',
  panel: '#0b1220',
  panelEdge: '#26324a',
  text: '#eef3ff',
  muted: '#93a3c2',
  gold: '#f2c94c',
  danger: '#ff5a4e',
  ok: '#58c96b',
  fuel: '#ffb347',
  samples: '#6ee7c8',
  ship: '#8ef1ff',
  route: '#f2c94c',
  scanRing: '#6ee7c8',
  starVeyl: '#ff5a3c',
  starKessar: '#9fd0ff',
  starMarrow: '#ff9a3c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey (per system) is kept between visits (this browser only). */
export const BEST_KEY = 'nova-survey.best';
