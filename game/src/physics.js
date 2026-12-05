// Ship flight: rotate, thrust, drift. The ship is a point with a heading and a
// velocity; thrust accelerates along the heading, drag bleeds speed off, and boost
// spends fuel for a harder burn. Nothing here knows about screens or drawing.

import { FUEL, SCAN, SHIP, STAR } from './config.js';

/** A fresh ship, parked just off the star, nose up. */
export function createShip() {
  return {
    x: STAR.x,
    y: STAR.y + 95,
    angle: -Math.PI / 2,
    vx: 0,
    vy: 0,
    speed: 0,
    thrusting: false,
    boosting: false,
    braking: false,
    trail: [],
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

/**
 * One fixed step of flight. `drive` is { steer: -1..1, throttle: 0..1, braking,
 * boost, scan, route: { thrustMul, drainMul } }. `fuel` is the ship's fuel, used
 * to decide whether the burn is a full burn or the emergency reserve. Returns
 * the fuel the step burned.
 */
export function stepShip(ship, drive, fuel, dt) {
  const fullBurn = fuel > 0;
  const power = fullBurn ? 1 : FUEL.emergencyThrust;
  const route = drive.route || { thrustMul: 1, drainMul: 1 };
  ship.angle += drive.steer * SHIP.turn * dt;
  let burned = 0;
  ship.thrusting = false;
  ship.boosting = false;
  ship.braking = !!drive.braking;
  if (drive.throttle > 0) {
    const accel = SHIP.thrust * power * (drive.boost && fullBurn ? SHIP.boostThrust : 1) * route.thrustMul;
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    ship.thrusting = true;
    ship.boosting = !!(drive.boost && fullBurn);
    if (fullBurn) burned += FUEL.thrustDrain * route.drainMul * dt + (drive.boost ? FUEL.boostDrain * dt : 0);
  }
  if (drive.braking) {
    const sp = shipSpeed(ship);
    if (sp > 1) {
      const cut = Math.min(sp, SHIP.brake * dt);
      ship.vx -= (ship.vx / sp) * cut;
      ship.vy -= (ship.vy / sp) * cut;
    }
  }
  // Drag, then a soft cap so the ship never outruns the map.
  const decay = Math.exp(-SHIP.drag * dt);
  ship.vx *= decay;
  ship.vy *= decay;
  const sp = shipSpeed(ship);
  if (sp > SHIP.maxSpeed) {
    ship.vx = (ship.vx / sp) * SHIP.maxSpeed;
    ship.vy = (ship.vy / sp) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The star system is the whole field: bounce softly off its edge instead of leaving.
  const margin = 30;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 1280 - margin) { ship.x = 1280 - margin; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 720 - margin) { ship.y = 720 - margin; ship.vy = -Math.abs(ship.vy) * 0.5; }
  ship.speed = shipSpeed(ship);
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 40) ship.trail.shift();
  return burned;
}

/** Distance from the ship to a body (planet or anomaly) at its current orbit spot. */
export function distanceTo(ship, body) {
  return Math.hypot(ship.x - body.x, ship.y - body.y);
}

/** Whether the ship is close enough and slow enough to hold a scan on this body. */
export function inScanRange(ship, body) {
  return distanceTo(ship, body) <= body.radius + SCAN.range && ship.speed <= SCAN.holdSpeed + 60;
}

/** Whether the ship is close enough to the star to scoop fuel from it. */
export function inScoopRange(ship) {
  return Math.hypot(ship.x - STAR.x, ship.y - STAR.y) <= FUEL.scoopRange;
}
