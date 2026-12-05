// The autopilot: the same pilot the sim test and the screenshot scenes use. It
// picks the nearest unscanned planet, flies to it, brakes into its scan ring, holds
// still while the scan runs, then picks the next. It never needs fuel it does not
// have: a discovery always pays back more fuel than the scan cost.

import { SCAN } from './config.js';
import { distanceTo, inScanRange } from './physics.js';

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * One autopilot step: returns the drive input { steer, throttle, braking, boost,
 * scan } for this frame. `world` is the live world; the pilot reads its state.
 */
export function driveShip(world) {
  const state = world.state;
  const ship = state.ship;
  const drive = { steer: 0, throttle: 0, braking: false, boost: false, scan: false };

  // The autopilot flies the route decision too: burn while the tanks are full,
  // slingshot when fuel runs thin — the same trade the player makes with Q.
  world.setRoute(state.fuel < 45 ? 'sling' : 'burn');

  // Hold a scan that is already running: stay slow and stay in range.
  if (state.scanning) {
    const target = state.scanning.body;
    const d = distanceTo(ship, target);
    const want = target.radius + 28;
    const toTarget = Math.atan2(target.y - ship.y, target.x - ship.x);
    const facing = angleDiff(toTarget, ship.angle);
    drive.steer = Math.max(-1, Math.min(1, facing * 2.2));
    if (d > want + 12) drive.throttle = 0.5;
    else if (d < want - 12) drive.braking = true;
    if (ship.speed > 45) drive.braking = true;
    drive.scan = true;
    return drive;
  }

  const next = world.nearestUnscanned();
  if (!next) return drive;
  const target = next.body;
  const d = distanceTo(ship, target);
  const ring = target.radius + 30;

  // In range and slow: start the scan.
  if (inScanRange(ship, target) && ship.speed < SCAN.holdSpeed) {
    drive.scan = true;
    if (ship.speed > 30) drive.braking = true;
    return drive;
  }

  // Fly to the ring: turn toward the target, thrust when lined up, brake when
  // close and fast so the ship settles instead of overshooting.
  const toTarget = Math.atan2(target.y - ship.y, target.x - ship.x);
  const facing = angleDiff(toTarget, ship.angle);
  drive.steer = Math.max(-1, Math.min(1, facing * 2.4));
  const closing = d - ring;
  if (Math.abs(facing) < 0.5) {
    if (closing > 140 && ship.speed < 240) {
      drive.throttle = 1;
      drive.boost = closing > 260;
    } else if (closing > 40) {
      drive.throttle = ship.speed < 150 ? 1 : 0;
    } else if (ship.speed > 55) {
      drive.braking = true;
    } else {
      drive.throttle = 0.4;
    }
  } else if (ship.speed > 120) {
    drive.braking = true;
  }
  return drive;
}
