// Everything the eye sees: the star system, the ship, the HUD and the screens.
// One canvas, one logical field of 1280x720, scaled to the window. The HUD is laid
// out to stay readable when the frame is shrunk to ~400px wide: FUEL big top-left,
// the nova timer under it, SAMPLES and SURVEYED big top-right, the objective
// top-centre, the discovery log bottom-left and a minimap bottom-right.

import { FIELD, FONT, ORBIT_SCALE, PALETTE, ROUTE, STAR } from './config.js';
import { SYSTEMS } from './systems.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let ox = 0;
  let oy = 0;
  let buttons = { systems: [], modes: [], start: null, again: null, title: null, route: null };

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ox = (canvas.width - FIELD.width * scale) / 2;
    oy = (canvas.height - FIELD.height * scale) / 2;
  }

  function begin() {
    resize();
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  function text(str, x, y, size, color, align = 'left', weight = 600) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  // A label with a dark pill behind it: the name stays readable over the star's
  // glow, a planet's ring or a route line crossing behind it.
  function pillText(str, x, y, size, color, align = 'center', weight = 700) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    const w = ctx.measureText(str).width;
    const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.fillStyle = 'rgba(5,7,15,0.78)';
    ctx.beginPath();
    ctx.roundRect(left - 6, y - size - 4, w + 12, size + 8, 6);
    ctx.fill();
    text(str, x, y, size, color, align, weight);
  }

  function panel(x, y, w, h, fill = PALETTE.panel, edge = PALETTE.panelEdge) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
  }

  function wrapLines(str, maxChars) {
    const words = str.split(' ');
    const lines = [''];
    for (const w of words) {
      if ((lines[lines.length - 1] + ' ' + w).trim().length > maxChars) lines.push(w);
      else lines[lines.length - 1] = `${lines[lines.length - 1]} ${w}`.trim();
    }
    return lines;
  }

  function drawStarfield(state) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const n of state.nebulae) {
      const hue = ['#1a2a4a', '#2a1a3a', '#0f2a2a', '#3a1a2a'][Math.floor(n.hue * 4) % 4];
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, hue);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = g;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
      ctx.globalAlpha = 1;
    }
    for (const s of state.stars) {
      const tw = 0.5 + 0.5 * Math.sin(state.time * 1.5 + s.tw);
      ctx.globalAlpha = 0.35 + 0.65 * tw;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(state) {
    const sys = state.system;
    const swell = 1 + 0.06 * Math.sin(state.time * 0.6);
    const r = 46 * swell;
    const glow = ctx.createRadialGradient(STAR.x, STAR.y, 0, STAR.x, STAR.y, 150);
    glow.addColorStop(0, sys.starGlow);
    glow.addColorStop(0.35, sys.starColor);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    const core = ctx.createRadialGradient(STAR.x - 10, STAR.y - 12, 4, STAR.x, STAR.y, r);
    core.addColorStop(0, '#fff6e0');
    core.addColorStop(0.55, sys.starColor);
    core.addColorStop(1, '#7a1e08');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The star's name, drawn in the labels pass so no planet ever covers it.
  // Just the name — "dying star" is already the whole game's premise.
  function drawStarLabel(state) {
    const sys = state.system;
    const r = 46 * (1 + 0.06 * Math.sin(state.time * 0.6));
    pillText(sys.star, STAR.x, STAR.y + r + 20, 13, PALETTE.muted, 'center', 500);
  }

  function drawOrbitRings(state) {
    ctx.strokeStyle = 'rgba(180,200,255,0.10)';
    ctx.lineWidth = 1;
    for (const p of state.system.planets) {
      ctx.beginPath();
      ctx.ellipse(STAR.x, STAR.y, p.orbit * ORBIT_SCALE, p.orbit * ORBIT_SCALE * 0.92, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawPlanet(p, state) {
    const g = ctx.createRadialGradient(p.x - p.radius * 0.35, p.y - p.radius * 0.4, 2, p.x, p.y, p.radius);
    g.addColorStop(0, p.color);
    g.addColorStop(1, p.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface marks: fixed blotches from the planet's own angle, so they never jump.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 3; i += 1) {
      const a = p.angle * 7 + i * 2.1;
      const bx = p.x + Math.cos(a) * p.radius * 0.45;
      const by = p.y + Math.sin(a) * p.radius * 0.45;
      ctx.beginPath();
      ctx.arc(bx, by, p.radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p.ring) {
      ctx.strokeStyle = p.ringColor;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.7, p.radius * 0.5, -0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (p.scanned) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(p.x + p.radius * 0.8, p.y - p.radius * 0.8, 8, 0, Math.PI * 2);
      ctx.fill();
      text('✓', p.x + p.radius * 0.8, p.y - p.radius * 0.8 + 4.5, 11, '#10130f', 'center', 800);
    }
  }

  // A planet's name, drawn in the labels pass so a later planet's body can
  // never cover it.
  function drawPlanetLabel(p) {
    pillText(p.name, p.x, p.y - p.radius - 8, 14, p.scanned ? PALETTE.gold : PALETTE.text, 'center', 700);
  }

  function drawAnomaly(a, state) {
    ctx.save();
    ctx.translate(a.x, a.y);
    if (a.kind === 'derelict') {
      ctx.fillStyle = '#c8ccd8';
      ctx.fillRect(-11, -4, 22, 8);
      ctx.fillRect(-4, -9, 8, 5);
      ctx.strokeStyle = '#c8ccd8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.fillStyle = '#ff5a4e';
      ctx.beginPath();
      ctx.arc(0, -16, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.kind === 'asteroids') {
      ctx.fillStyle = a.color;
      const spots = [[-9, 3], [2, -7], [9, 5], [-3, 9], [6, -1]];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (a.kind === 'comet') {
      const tail = ctx.createLinearGradient(-34, 0, 0, 0);
      tail.addColorStop(0, 'rgba(159,224,232,0)');
      tail.addColorStop(1, 'rgba(159,224,232,0.8)');
      ctx.strokeStyle = tail;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = '#e8fbff';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (a.kind === 'storm') {
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        ctx.globalAlpha = 0.9 - i * 0.25;
        ctx.beginPath();
        ctx.arc(0, 0, 5 + i * 4, state.time * 2 + i, state.time * 2 + i + 4.2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      const pulse = 1 + 0.15 * Math.sin(state.time * 3);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = PALETTE.gold;
      const s = 8 * pulse;
      ctx.fillRect(-s / 2, -s / 2, s, s);
    }
    ctx.restore();
  }

  // An anomaly's name, drawn in the labels pass so a later body's drawing can
  // never cover it.
  function drawAnomalyLabel(a) {
    if (!a.scanned) pillText(a.name, a.x, a.y + a.radius + 14, 12, PALETTE.muted, 'center', 500);
    else pillText(`✓ ${a.name}`, a.x, a.y + a.radius + 14, 12, PALETTE.gold, 'center', 600);
  }

  function drawRoute(state) {
    if (state.route.length < 1) return;
    ctx.strokeStyle = PALETTE.route;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(STAR.x, STAR.y + 95);
    for (const p of state.route) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  function drawShip(state) {
    const ship = state.ship;
    // Thrust trail: the drift you can see — long and bright so the ship's path
    // reads even when the frame is shrunk.
    if (ship.trail.length > 1) {
      for (let i = 1; i < ship.trail.length; i += 1) {
        ctx.strokeStyle = `rgba(142,241,255,${(i / ship.trail.length) * 0.7})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ship.trail[i - 1].x, ship.trail[i - 1].y);
        ctx.lineTo(ship.trail[i].x, ship.trail[i].y);
        ctx.stroke();
      }
    }
    // Soft glow around the ship so it never drowns in the star's glow.
    const glow = ctx.createRadialGradient(ship.x, ship.y, 0, ship.x, ship.y, 34);
    glow.addColorStop(0, 'rgba(142,241,255,0.28)');
    glow.addColorStop(1, 'rgba(142,241,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    // Drawn 2.0x its collision size so the ship reads at a glance, even when the
    // frame is shrunk: a bright silhouette, a flame and a trail.
    ctx.scale(2.0, 2.0);
    if (ship.thrusting) {
      const flick = ship.boosting ? 26 + Math.random() * 10 : 14 + Math.random() * 8;
      const flame = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
      flame.addColorStop(0, '#ffd27a');
      flame.addColorStop(1, 'rgba(255,90,60,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-10, -5);
      ctx.lineTo(-10 - flick, 0);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fill();
    }
    // Shuttle silhouette: bright nose, swept wings, cockpit dot.
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.lineTo(-11, -10);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.arc(6, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawScan(state, world) {
    const scan = state.scanning;
    if (!scan) return;
    const b = scan.body;
    ctx.strokeStyle = PALETTE.scanRing;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + SCAN_RANGE_RING, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Progress ring around the body.
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * scan.progress);
    ctx.stroke();
    pillText(`SCANNING ${Math.floor(scan.progress * 100)}%`, b.x, b.y + b.radius + 30, 14, PALETTE.scanRing, 'center', 800);
  }

  const SCAN_RANGE_RING = 62;

  function drawHud(state, world) {
    // Top-left: FUEL big, nova timer under it.
    panel(18, 14, 250, 92, 'rgba(11,18,32,0.82)');
    text('FUEL', 30, 34, 14, PALETTE.muted, 'left', 700);
    const fuelW = 150;
    ctx.fillStyle = '#1c2438';
    ctx.fillRect(96, 20, fuelW, 14);
    ctx.fillStyle = state.fuel > 25 ? PALETTE.fuel : PALETTE.danger;
    ctx.fillRect(96, 20, fuelW * (state.fuel / 100), 14);
    text(`${Math.round(state.fuel)}`, 30, 62, 24, state.fuel > 25 ? PALETTE.text : PALETTE.danger, 'left', 800);
    text('/ 100', 76, 62, 14, PALETTE.muted, 'left', 600);
    if (state.mode === 'survey') {
      const urgent = state.novaLeft <= 60;
      text(`NOVA IN ${fmtTime(state.novaLeft)}`, 30, 90, urgent ? 21 : 18, urgent ? PALETTE.danger : PALETTE.text, 'left', 800);
    } else {
      text('FREE DRIFT — no nova', 30, 90, 16, PALETTE.samples, 'left', 700);
    }

    // Top-right: SAMPLES big, SURVEYED under it.
    panel(1012, 14, 250, 92, 'rgba(11,18,32,0.82)');
    text('SAMPLES', 1024, 40, 15, PALETTE.muted, 'left', 700);
    text(`${state.samples}`, 1024, 66, 30, PALETTE.samples, 'left', 800);
    text(`SURVEYED ${state.surveyed}/7`, 1150, 40, 15, PALETTE.text, 'left', 700);
    text(`ANOMALIES ${state.anomaliesFound}/5`, 1150, 66, 15, PALETTE.muted, 'left', 600);

    // Top-centre: system name + current objective, each on its own pill so
    // they stay readable even when a planet's orbit carries it behind them.
    const next = world.nearestUnscanned();
    pillText(state.system.name, 640, 34, 20, PALETTE.text, 'center', 800);
    pillText(next ? `Objective: scan ${next.body.name}` : 'All planets surveyed', 640, 58, 15, PALETTE.gold, 'center', 600);

    // Bottom-left: discovery log, last 3 lines.
    panel(18, 606, 520, 96, 'rgba(11,18,32,0.82)');
    text('DISCOVERY LOG', 30, 628, 13, PALETTE.muted, 'left', 700);
    const lines = state.log.length > 0 ? state.log : ['No discoveries yet — fly to a planet and press E to scan.'];
    lines.forEach((line, i) => {
      text(line, 30, 652 + i * 18, 14, i === lines.length - 1 ? PALETTE.text : PALETTE.muted, 'left', i === lines.length - 1 ? 700 : 500);
    });

    // Bottom-right: minimap of the whole system.
    const mw = 170;
    const mh = 100;
    const mx = 1280 - 18 - mw;
    const my = 720 - 18 - mh;
    panel(mx - 8, my - 8, mw + 16, mh + 16, 'rgba(11,18,32,0.82)');
    const k = mw / 640;
    const cx = mx + mw / 2;
    const cy = my + mh / 2;
    ctx.fillStyle = state.system.starColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    for (const p of world.planets()) {
      const px = cx + (p.x - STAR.x) * k;
      const py = cy + (p.y - STAR.y) * k;
      ctx.fillStyle = p.scanned ? p.color : 'rgba(220,228,245,0.85)';
      ctx.beginPath();
      ctx.arc(px, py, p.scanned ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + (state.ship.x - STAR.x) * k, cy + (state.ship.y - STAR.y) * k, 4, 0, Math.PI * 2);
    ctx.fill();

    // Rules, one line, bottom centre.
    text('Scan it before the star dies. Fuel is the bet, discovery pays the next jump.', 640, 712, 13, PALETTE.muted, 'center', 500);

    // ROUTE card, bottom centre: the leg to the next planet, flown one of two
    // ways — BURN (fast, thirsty) or SLINGSHOT (slow, thrifty). The choice is
    // the game's central decision, so it sits in the frame with its costs.
    const nextLeg = world.nearestUnscanned();
    const rx = 556;
    const ry = 606;
    const rw = 520;
    const rh = 96;
    panel(rx, ry, rw, rh, 'rgba(11,18,32,0.82)');
    buttons.route = { x: rx, y: ry, w: rw, h: rh };
    text(nextLeg ? `ROUTE → ${nextLeg.body.name}` : 'ROUTE — all planets surveyed', rx + 14, ry + 22, 14, PALETTE.muted, 'left', 700);
    const burnOn = state.routeMode === 'burn';
    const optW = 240;
    const optH = 50;
    const oy = ry + 30;
    const bx = rx + 14;
    const sx2 = rx + rw - 14 - optW;
    // BURN option.
    panel(bx, oy, optW, optH, burnOn ? '#2a2410' : 'rgba(11,18,32,0.6)', burnOn ? PALETTE.gold : PALETTE.panelEdge);
    text(`BURN ${burnOn ? '●' : '○'}`, bx + 12, oy + 22, 16, burnOn ? PALETTE.gold : PALETTE.text, 'left', 800);
    text('1.5× thrust · 1.4× drain · FAST', bx + 12, oy + 44, 12, PALETTE.muted, 'left', 500);
    // SLINGSHOT option.
    panel(sx2, oy, optW, optH, !burnOn ? '#10241a' : 'rgba(11,18,32,0.6)', !burnOn ? PALETTE.samples : PALETTE.panelEdge);
    text(`SLINGSHOT ${!burnOn ? '●' : '○'}`, sx2 + 12, oy + 22, 16, !burnOn ? PALETTE.samples : PALETTE.text, 'left', 800);
    text('0.65× thrust · 0.4× drain · SLOW', sx2 + 12, oy + 44, 12, PALETTE.muted, 'left', 500);
    text('Q or click to switch — burn spends fuel, slingshot spends nova time.', rx + rw / 2, ry + rh - 4, 11, PALETTE.muted, 'center', 500);
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const alpha = Math.min(1, state.bannerTime / 0.6);
    ctx.globalAlpha = alpha;
    ctx.font = `800 52px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 24;
    ctx.fillStyle = state.banner.startsWith('NOVA') ? PALETTE.danger : PALETTE.gold;
    ctx.fillText(state.banner, 640, 240);
    ctx.shadowBlur = 0;
    // A dark pill behind the sub-line so it reads over the star's glow.
    ctx.font = `600 18px ${FONT}`;
    const w = ctx.measureText(state.bannerSub).width;
    ctx.fillStyle = 'rgba(5,7,15,0.72)';
    ctx.beginPath();
    ctx.roundRect(640 - w / 2 - 12, 272 - 18 - 6, w + 24, 18 + 12, 8);
    ctx.fill();
    text(state.bannerSub, 640, 272, 18, PALETTE.text, 'center', 600);
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, best) {
    // `best` is the whole best-survey map (system id -> samples) in the live
    // game, or 0 in a screenshot scene: read it defensively.
    const bestMap = (best && typeof best === 'object') ? best : {};
    const bestHere = bestMap[state.system.id] || 0;
    const charted = SYSTEMS.filter((s) => (bestMap[s.id] || 0) > 0).length;
    ctx.fillStyle = 'rgba(5,7,15,0.85)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    buttons = { systems: [], modes: [], start: null, again: null, title: null, route: null };
    text('NOVA SURVEY', 640, 108, 72, PALETTE.text, 'center', 900);
    text('chart a dying star system before it blows', 640, 142, 22, PALETTE.gold, 'center', 600);
    text('Every scan costs fuel. Every discovery pays the next jump.', 640, 172, 17, PALETTE.muted, 'center', 500);
    text('Arrows / WASD fly · Space boost · E scan · Q route · Down brake · P pause · R restart', 640, 196, 15, PALETTE.muted, 'center', 500);

    // System cards, three across and two down.
    SYSTEMS.forEach((sys, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 20 + col * 420;
      const y = 228 + row * 128;
      const w = 400;
      const h = 116;
      const selected = state.systemIndex === i;
      const sysBest = bestMap[sys.id] || 0;
      panel(x, y, w, h, selected ? '#16233d' : PALETTE.panel, selected ? PALETTE.gold : PALETTE.panelEdge);
      ctx.fillStyle = sys.starColor;
      ctx.beginPath();
      ctx.arc(x + 28, y + 30, 12, 0, Math.PI * 2);
      ctx.fill();
      text(sys.name, x + 50, y + 36, 22, PALETTE.text, 'left', 800);
      text('7 planets · 5 anomalies · 24 discoveries', x + 20, y + 66, 14, PALETTE.muted, 'left', 500);
      wrapLines(sys.nova, 48).forEach((line, li) => {
        text(line, x + 20, y + 92 + li * 17, 13, PALETTE.muted, 'left', 500);
      });
      if (selected) text('SELECTED', x + w - 20, y + 30, 12, PALETTE.gold, 'right', 800);
      else if (sysBest > 0) text(`✓ SURVEYED · best ${sysBest}`, x + w - 20, y + 30, 12, PALETTE.gold, 'right', 700);
      buttons.systems.push({ x, y, w, h, index: i });
    });

    // Mode buttons.
    const modes = [
      { label: 'SURVEY — nova in 5:00', mode: 'survey' },
      { label: 'FREE DRIFT — no timer', mode: 'drift' },
    ];
    modes.forEach((m, i) => {
      const x = 340 + i * 320;
      const y = 488;
      const w = 300;
      const h = 48;
      const selected = state.mode === m.mode;
      panel(x, y, w, h, selected ? '#16233d' : PALETTE.panel, selected ? PALETTE.gold : PALETTE.panelEdge);
      text(m.label, x + w / 2, y + 31, 16, selected ? PALETTE.gold : PALETTE.text, 'center', 700);
      buttons.modes.push({ x, y, w, h, mode: m.mode });
    });

    // Start button.
    const sx = 490;
    const sy = 556;
    panel(sx, sy, 300, 60, '#1c2f1e', PALETTE.ok);
    text(state.mode === 'survey' ? 'START SURVEY' : 'START FREE DRIFT', 640, sy + 39, 24, PALETTE.ok, 'center', 800);
    buttons.start = { x: sx, y: sy, w: 300, h: 60 };
    text('Click a system, pick a mode, then start — or press Enter.', 640, 640, 14, PALETTE.muted, 'center', 500);
    if (bestHere > 0) text(`Best survey on ${state.system.name}: ${bestHere} samples`, 640, 666, 14, PALETTE.gold, 'center', 600);
    // Progression strip: which systems are charted, which are still uncharted.
    const strip = `CHARTED ${charted}/6 SYSTEMS`;
    ctx.font = `700 13px ${FONT}`;
    const stripW = ctx.measureText(strip).width;
    const dotGap = 24;
    const dotsW = SYSTEMS.length * dotGap;
    const totalW = stripW + 16 + dotsW;
    let dx = 640 - totalW / 2;
    text(strip, dx, 694, 13, PALETTE.muted, 'left', 700);
    dx += stripW + 16;
    SYSTEMS.forEach((sys, i) => {
      const done = (bestMap[sys.id] || 0) > 0;
      ctx.fillStyle = done ? PALETTE.gold : 'rgba(147,163,194,0.45)';
      ctx.beginPath();
      ctx.arc(dx + i * dotGap + 6, 689, 6, 0, Math.PI * 2);
      ctx.fill();
      if (done) text('✓', dx + i * dotGap + 6, 693, 9, '#10130f', 'center', 800);
    });
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5,7,15,0.7)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', 640, 340, 56, PALETTE.text, 'center', 900);
    text('P or Enter to resume · R to restart', 640, 380, 18, PALETTE.muted, 'center', 500);
  }

  function drawResults(state, best) {
    const bestMap = (best && typeof best === 'object') ? best : {};
    const charted = SYSTEMS.filter((s) => (bestMap[s.id] || 0) > 0).length;
    const r = state.result;
    buttons = { systems: [], modes: [], start: null, again: null, title: null, route: null };
    ctx.fillStyle = 'rgba(5,7,15,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 96, 700, 568, PALETTE.panel, PALETTE.panelEdge);
    const title = r.complete ? 'SURVEY COMPLETE' : 'NOVA — SURVEY CUT SHORT';
    text(title, 640, 158, 40, r.complete ? PALETTE.gold : PALETTE.danger, 'center', 900);
    text(`Rank: ${r.rank}`, 640, 200, 26, PALETTE.text, 'center', 800);
    const rows = [
      ['Planets surveyed', `${r.surveyed} / 7`],
      ['Anomalies charted', `${r.anomalies} / 5`],
      ['Samples banked', `${r.samples}`],
      ['Time used', fmtTime(r.timeUsed)],
    ];
    if (r.timeLeft !== null) rows.push(['Nova time left', fmtTime(r.timeLeft)]);
    rows.push(['Fuel left', `${r.fuelLeft}`]);
    rows.forEach(([label, value], i) => {
      const y = 242 + i * 30;
      text(label, 360, y, 18, PALETTE.muted, 'left', 600);
      text(value, 920, y, 18, PALETTE.text, 'right', 700);
    });
    const featsY = 242 + rows.length * 30 + 12;
    if (r.feats.length > 0) {
      text('Feats', 360, featsY, 15, PALETTE.gold, 'left', 700);
      const shown = r.feats.slice(0, 5);
      shown.forEach((f, i) => {
        text(`★ ${f}`, 360, featsY + 24 + i * 20, 14, PALETTE.text, 'left', 500);
      });
      if (r.feats.length > 5) text(`+ ${r.feats.length - 5} more feats`, 360, featsY + 24 + shown.length * 20, 14, PALETTE.muted, 'left', 500);
    }
    // Progression strip: which of the six systems are charted so far.
    const strip = `SYSTEMS ${charted}/6 CHARTED`;
    ctx.font = `700 13px ${FONT}`;
    const stripW = ctx.measureText(strip).width;
    const dotGap = 24;
    const dotsW = SYSTEMS.length * dotGap;
    const totalW = stripW + 16 + dotsW;
    let dx = 640 - totalW / 2;
    text(strip, dx, 578, 13, PALETTE.muted, 'left', 700);
    dx += stripW + 16;
    SYSTEMS.forEach((sys, i) => {
      const done = (bestMap[sys.id] || 0) > 0;
      ctx.fillStyle = done ? PALETTE.gold : 'rgba(147,163,194,0.45)';
      ctx.beginPath();
      ctx.arc(dx + i * dotGap + 6, 573, 6, 0, Math.PI * 2);
      ctx.fill();
      if (done) text('✓', dx + i * dotGap + 6, 577, 9, '#10130f', 'center', 800);
    });
    const by = 606;
    panel(370, by, 220, 44, '#1c2f1e', PALETTE.ok);
    text('PLAY AGAIN', 480, by + 29, 18, PALETTE.ok, 'center', 800);
    buttons.again = { x: 370, y: by, w: 220, h: 44 };
    panel(610, by, 220, 44, PALETTE.panel, PALETTE.panelEdge);
    text('CHANGE SYSTEM', 720, by + 29, 18, PALETTE.text, 'center', 700);
    buttons.title = { x: 610, y: by, w: 220, h: 44 };
    text('R restarts · Enter returns to the title screen.', 640, 678, 13, PALETTE.muted, 'center', 500);
  }

  return {
    getButtons() {
      return buttons;
    },
    draw(world, screen, best) {
      const state = world.state;
      // On the title screen the map shows behind the menu with its labels hidden,
      // so no planet name bleeds through the title text.
      const showLabels = screen !== SCREEN_TITLE;
      begin();
      drawStarfield(state);
      drawOrbitRings(state);
      // Bodies first, labels second: a label is never covered by a body drawn
      // after it (the R1 "Pale Choir" case).
      drawStar(state);
      drawRoute(state);
      for (const a of world.anomalies()) drawAnomaly(a, state);
      for (const p of world.planets()) drawPlanet(p, state);
      if (showLabels) {
        drawStarLabel(state);
        for (const a of world.anomalies()) drawAnomalyLabel(a);
        for (const p of world.planets()) drawPlanetLabel(p);
      }
      drawShip(state);
      drawScan(state, world);
      if (screen === SCREEN_TITLE) {
        drawTitle(state, best);
        return;
      }
      drawHud(state, world);
      drawBanner(state);
      if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawResults(state, best);
    },
  };
}
