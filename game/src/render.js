// Dawnline Angler — all drawing: sky and water by time of day, four spot scenes, the angler,
// procedural fish that look like their species, particles, the HUD and every panel.
import { SPECIES, SPOTS, RODS, LINES, BAITS, MEDALS, RARITY_NAMES, RARITY_COLORS, speciesById } from './data.js';
import { VIEW } from './world.js';

const W = VIEW.width;
const H = VIEW.height;
const WATER_Y = VIEW.waterY;
export const buttons = [];

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
function font(size, weight = 700) { return `${weight} ${size}px ${FONT}`; }

function hexLerp(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mix = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

const SKY_STOPS = [
  { t: 0.0, top: '#3a4a7a', mid: '#e88a5a', bot: '#ffd9a0', sun: '#ffb52e', waterTop: '#4a7a9e', waterBot: '#1d3a52', hill: '#2c3a5e' },
  { t: 0.25, top: '#4a90d9', mid: '#8fc7f2', bot: '#dff3ff', sun: '#ffe98a', waterTop: '#3f9ec9', waterBot: '#155e86', hill: '#4a7a5e' },
  { t: 0.5, top: '#2f7fd0', mid: '#7ec3f5', bot: '#e8f8ff', sun: '#fff6b0', waterTop: '#35a8d8', waterBot: '#0f5f8a', hill: '#3f7d52' },
  { t: 0.78, top: '#4a6ab0', mid: '#e8a06a', bot: '#ffd9a8', sun: '#ffb52e', waterTop: '#4a86b0', waterBot: '#1a4462', hill: '#33503e' },
  { t: 1.0, top: '#2c2a5e', mid: '#b0526b', bot: '#ff9d5c', sun: '#ff7a3c', waterTop: '#3a5a80', waterBot: '#12283e', hill: '#1d2a3a' },
];

function palette(dayT) {
  let i = 0;
  while (i < SKY_STOPS.length - 2 && dayT > SKY_STOPS[i + 1].t) i++;
  const a = SKY_STOPS[i];
  const b = SKY_STOPS[i + 1];
  const t = Math.max(0, Math.min(1, (dayT - a.t) / (b.t - a.t)));
  const out = {};
  for (const k of ['top', 'mid', 'bot', 'sun', 'waterTop', 'waterBot', 'hill']) out[k] = hexLerp(a[k], b[k], t);
  return out;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.92) {
  ctx.save();
  ctx.fillStyle = `rgba(10, 26, 40, ${alpha})`;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160, 220, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 700) {
  ctx.save();
  ctx.font = font(size, weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function addButton(x, y, w, h, action, data, label, opts = {}) {
  buttons.push({ x, y, w, h, action, data, label, disabled: !!opts.disabled });
  return { x, y, w, h };
}

function drawButton(ctx, x, y, w, h, label, opts = {}) {
  const { fill = '#1f7a4d', disabled = false, size = 17, textColor = '#ffffff' } = opts;
  ctx.save();
  ctx.fillStyle = disabled ? '#3a4a55' : fill;
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, disabled ? '#9fb3c0' : textColor, 'center');
  ctx.restore();
}

function drawCoin(ctx, x, y, r = 9) {
  ctx.save();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9971c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#a87a10';
  ctx.font = font(r * 1.15, 800);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
  ctx.restore();
}

// ---------- fish ----------
export function fishLengthPx(kg) {
  return Math.min(170, 42 + Math.pow(kg, 0.42) * 30);
}

export function drawFish(ctx, species, x, y, len, opts = {}) {
  const { flip = false, silhouette = false, wiggle = 0, alpha = 1, angle = 0 } = opts;
  const hgt = len / species.shape;
  const c = species.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.sin(wiggle) * 0.06);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  const body = silhouette ? 'rgba(12,34,52,0.85)' : c.body;
  const belly = silhouette ? 'rgba(12,34,52,0.85)' : c.belly;
  const fin = silhouette ? 'rgba(12,34,52,0.85)' : c.fin;
  const mark = silhouette ? 'rgba(12,34,52,0.85)' : c.mark;
  const tailSway = Math.sin(wiggle * 1.7) * len * 0.07;

  // Tail fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.62, -hgt * 0.52 + tailSway);
  ctx.quadraticCurveTo(-len * 0.52, tailSway * 0.4, -len * 0.62, hgt * 0.52 + tailSway);
  ctx.closePath();
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.78, len * 0.22, -hgt * 0.4);
  ctx.closePath();
  ctx.fill();
  // Body.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.28, -hgt * 0.55, -len * 0.1, -hgt * 0.48);
    ctx.quadraticCurveTo(-len * 0.38, -hgt * 0.4, -len * 0.44, 0);
    ctx.quadraticCurveTo(-len * 0.38, hgt * 0.4, -len * 0.1, hgt * 0.48);
    ctx.quadraticCurveTo(len * 0.28, hgt * 0.55, len * 0.5, 0);
    ctx.closePath();
  };
  bodyPath();
  ctx.fillStyle = body;
  ctx.fill();
  // Belly.
  ctx.save();
  bodyPath();
  ctx.clip();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(len * 0.05, hgt * 0.42, len * 0.42, hgt * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pattern.
  ctx.fillStyle = mark;
  if (species.pattern === 'stripes') {
    ctx.globalAlpha = alpha * 0.75;
    for (let i = 0; i < 5; i++) {
      const sx = -len * 0.3 + i * len * 0.15;
      ctx.beginPath();
      ctx.ellipse(sx, 0, len * 0.03, hgt * 0.52, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'bands') {
    ctx.globalAlpha = alpha * 0.8;
    for (let i = 0; i < 3; i++) {
      const sx = -len * 0.22 + i * len * 0.2;
      ctx.fillRect(sx, -hgt * 0.55, len * 0.07, hgt * 1.1);
    }
  } else if (species.pattern === 'spots') {
    ctx.globalAlpha = alpha * 0.8;
    const spots = [[-0.3, -0.15], [-0.12, 0.12], [0.02, -0.2], [0.16, 0.08], [0.28, -0.1], [-0.2, 0.22], [0.1, 0.24]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(len * fx, hgt * fy, Math.max(2, len * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.globalAlpha = alpha * 0.5;
    ctx.fillRect(-len * 0.4, -1.5, len * 0.8, 3);
  }
  ctx.restore();
  // Pectoral fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.14, hgt * 0.18, len * 0.11, hgt * 0.16, 0.6 + Math.sin(wiggle * 2) * 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Gill + eye + mouth.
  if (!silhouette) {
    ctx.strokeStyle = mark;
    ctx.lineWidth = Math.max(1.5, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.26, 0, hgt * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.12, Math.max(2.5, len * 0.045), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#12222e';
    ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.12, Math.max(1.5, len * 0.026), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = mark;
    ctx.beginPath();
    ctx.arc(len * 0.47, hgt * 0.05, len * 0.035, 0.4, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- scene ----------
function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.bot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);
  // Sun on its arc.
  const sunX = 130 + world.dayT * 1020;
  const sunY = WATER_Y - 40 - Math.sin(world.dayT * Math.PI) * 215;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 120);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 120, sunY - 120, 240, 240);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();
  // Clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  const drift = world.weather.id === 'windy' ? 26 : 8;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + world.time * drift) % (W + 260)) - 130;
    const cy = 42 + (i % 3) * 34;
    const s = 0.8 + (i % 3) * 0.25;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * s, cy + 4, 38 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36 * s, cy + 5, 34 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (world.weather.id === 'cloudy' || world.weather.id === 'rainy') {
    ctx.fillStyle = 'rgba(70,85,105,0.35)';
    ctx.fillRect(0, 0, W, WATER_Y);
  }
  // Distant hills.
  ctx.fillStyle = pal.hill;
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 80) {
    ctx.lineTo(x, WATER_Y - 46 - Math.sin(x * 0.008 + world.spot * 2.1) * 30 - Math.cos(x * 0.021) * 12);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawSpotScenery(ctx, world, pal) {
  const t = world.time;
  if (world.spot === 0) {
    // Willow Pond: great willow on the left bank, lily pads, reeds.
    ctx.fillStyle = '#5d4a33';
    ctx.beginPath();
    ctx.moveTo(20, WATER_Y + 4);
    ctx.quadraticCurveTo(46, WATER_Y - 150, 30, WATER_Y - 215);
    ctx.lineTo(66, WATER_Y - 215);
    ctx.quadraticCurveTo(70, WATER_Y - 120, 84, WATER_Y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4e7d3a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const sx = 6 + i * 7.5;
      const sway = Math.sin(t * 0.8 + i) * 5;
      ctx.beginPath();
      ctx.moveTo(sx + 30, WATER_Y - 222 + (i % 5) * 6);
      ctx.quadraticCurveTo(sx + 26 + sway, WATER_Y - 140, sx + 34 + sway * 1.6, WATER_Y - 60 - (i % 4) * 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#3f7d52';
    for (const [lx, ly, r] of [[520, WATER_Y + 46, 26], [610, WATER_Y + 66, 19], [1050, WATER_Y + 52, 23], [1140, WATER_Y + 80, 16]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly + Math.sin(t + lx) * 1.5, r, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ff9db8';
    ctx.beginPath(); ctx.arc(524, WATER_Y + 40, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1054, WATER_Y + 46, 5, 0, Math.PI * 2); ctx.fill();
    drawReeds(ctx, 1180, t, 9);
    drawReeds(ctx, 330, t, 5);
  } else if (world.spot === 1) {
    // Reed River: rocks, reed beds, a far bank.
    ctx.fillStyle = '#6d7a72';
    for (const [rx, ry, r] of [[420, WATER_Y + 8, 30], [860, WATER_Y + 4, 22], [1120, WATER_Y + 10, 36]]) {
      ctx.beginPath(); ctx.ellipse(rx, ry, r, r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    }
    drawReeds(ctx, 470, t, 8);
    drawReeds(ctx, 930, t, 10);
    drawReeds(ctx, 1210, t, 7);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const y = WATER_Y + 30 + i * 34;
      const off = (t * 60 + i * 140) % 300;
      ctx.beginPath();
      ctx.moveTo(340 + off, y);
      ctx.lineTo(420 + off, y);
      ctx.stroke();
    }
  } else if (world.spot === 2) {
    // Mirror Lake: snowy peaks, pines, mist.
    ctx.fillStyle = '#5a7a9e';
    ctx.beginPath();
    ctx.moveTo(300, WATER_Y);
    ctx.lineTo(520, WATER_Y - 170);
    ctx.lineTo(700, WATER_Y - 70);
    ctx.lineTo(880, WATER_Y - 200);
    ctx.lineTo(1080, WATER_Y - 60);
    ctx.lineTo(1280, WATER_Y - 140);
    ctx.lineTo(1280, WATER_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (const [px, py] of [[520, WATER_Y - 170], [880, WATER_Y - 200], [1280, WATER_Y - 140]]) {
      ctx.beginPath();
      ctx.moveTo(px - 26, py + 34);
      ctx.lineTo(px, py);
      ctx.lineTo(px + 26, py + 34);
      ctx.lineTo(px + 10, py + 22);
      ctx.lineTo(px, py + 32);
      ctx.lineTo(px - 12, py + 20);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(700 + Math.sin(t * 0.2 + i * 2) * 40, WATER_Y - 16 - i * 10, 340, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawPines(ctx, 1150, t);
  } else {
    // Ember Pier: pier posts, lanterns, gulls.
    ctx.fillStyle = '#6b4a2f';
    for (const px of [340, 560, 800, 1040]) {
      ctx.fillRect(px, WATER_Y - 6, 14, 90);
    }
    ctx.fillStyle = '#8a5f3a';
    ctx.fillRect(300, WATER_Y - 14, 980, 10);
    for (let x = 310; x < 1270; x += 42) {
      ctx.fillStyle = x % 84 === 0 ? '#7d5433' : '#96683f';
      ctx.fillRect(x, WATER_Y - 16, 38, 6);
    }
    const lanternGlow = world.isDusk() || world.dayT < 0.1 ? 1 : 0.25;
    for (const lx of [420, 700, 980, 1210]) {
      ctx.strokeStyle = '#4a3220';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx, WATER_Y - 14); ctx.lineTo(lx, WATER_Y - 58); ctx.stroke();
      const g = ctx.createRadialGradient(lx, WATER_Y - 66, 2, lx, WATER_Y - 66, 44);
      g.addColorStop(0, `rgba(255,190,80,${0.75 * lanternGlow})`);
      g.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = g;
      ctx.fillRect(lx - 44, WATER_Y - 110, 88, 88);
      ctx.fillStyle = '#ffb52e';
      roundRect(ctx, lx - 7, WATER_Y - 74, 14, 17, 3);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(30,45,60,0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const gx = ((t * 22 + i * 320) % (W + 120)) - 60;
      const gy = 90 + i * 26 + Math.sin(t * 2 + i) * 5;
      const flap = Math.sin(t * 6 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(gx - 11, gy + flap);
      ctx.quadraticCurveTo(gx, gy - 4, gx + 11, gy + flap);
      ctx.stroke();
    }
  }
}

function drawReeds(ctx, x, t, count) {
  ctx.strokeStyle = '#3f7d4a';
  ctx.lineWidth = 3;
  for (let i = 0; i < count; i++) {
    const rx = x + i * 9;
    const sway = Math.sin(t * 1.3 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(rx, WATER_Y + 26);
    ctx.quadraticCurveTo(rx + sway, WATER_Y - 16, rx + sway * 1.8, WATER_Y - 42 - (i % 3) * 10);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#7a5a33';
      ctx.beginPath();
      ctx.ellipse(rx + sway * 1.8, WATER_Y - 48 - (i % 3) * 10, 3.4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPines(ctx, x, t) {
  for (let i = 0; i < 4; i++) {
    const px = x + i * 34;
    const hgt = 52 + (i % 2) * 16;
    ctx.fillStyle = '#4a3626';
    ctx.fillRect(px - 2, WATER_Y - 12, 5, 14);
    ctx.fillStyle = '#2c5d3a';
    for (let j = 0; j < 3; j++) {
      const wdt = 30 - j * 7;
      const y = WATER_Y - 12 - j * (hgt / 3);
      ctx.beginPath();
      ctx.moveTo(px - wdt / 2, y);
      ctx.lineTo(px, y - hgt / 3 - 8);
      ctx.lineTo(px + wdt / 2, y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawWater(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun reflection shimmer.
  const sunX = 130 + world.dayT * 1020;
  ctx.fillStyle = pal.sun;
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 8 + i * 13;
    const wdt = 26 + i * 5 + Math.sin(world.time * 2 + i) * 10;
    ctx.globalAlpha = 0.16 - i * 0.004;
    ctx.fillRect(sunX - wdt / 2 + Math.sin(world.time * 1.4 + i * 1.3) * 8, y, wdt, 3);
  }
  ctx.globalAlpha = 1;
  // Animated wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const y = WATER_Y + 16 + row * 30;
    ctx.beginPath();
    for (let x = 290; x <= W; x += 24) {
      const yy = y + Math.sin(world.time * 1.8 + x * 0.03 + row * 1.4) * 2.6;
      if (x === 290) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.globalAlpha = 0.5 - row * 0.07;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Underwater light rays at bright hours.
  if (world.dayT > 0.2 && world.dayT < 0.75 && world.weather.id !== 'rainy') {
    ctx.fillStyle = 'rgba(255,255,220,0.07)';
    for (let i = 0; i < 5; i++) {
      const x = 420 + i * 170 + Math.sin(world.time * 0.4 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y);
      ctx.lineTo(x + 40, WATER_Y);
      ctx.lineTo(x + 90, H);
      ctx.lineTo(x + 10, H);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Ambient little fish silhouettes drifting deep.
  for (let i = 0; i < 4; i++) {
    const fx = 420 + ((world.time * (9 + i * 3) + i * 260) % 820);
    const fy = WATER_Y + 190 + i * 44 + Math.sin(world.time + i * 2) * 8;
    drawFish(ctx, SPECIES[(i * 5 + world.spot * 2) % SPECIES.length], fx, fy, 44, { silhouette: true, alpha: 0.35, wiggle: world.time * 3 + i * 2 });
  }
  // Rain.
  if (world.weather.id === 'rainy') {
    ctx.strokeStyle = 'rgba(200,230,255,0.55)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 70; i++) {
      const rx = (i * 97 + world.time * 320) % W;
      const ry = (i * 61 + world.time * 520) % H;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 13);
      ctx.stroke();
    }
    for (let i = 0; i < 10; i++) {
      const rx = 330 + ((i * 173 + Math.floor(world.time * 2) * 91) % 900);
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.ellipse(rx, WATER_Y + 12 + (i % 4) * 22, 8 + (world.time * 14 + i * 5) % 10, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawBank(ctx, world) {
  // Left bank / dock the angler stands on.
  if (world.spot === 3) {
    ctx.fillStyle = '#7d5433';
    ctx.fillRect(0, WATER_Y - 8, VIEW.shoreX + 40, 12);
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(40, WATER_Y + 2, 16, 80);
    ctx.fillRect(240, WATER_Y + 2, 16, 80);
    ctx.fillStyle = '#96683f';
    for (let x = 6; x < VIEW.shoreX + 30; x += 40) ctx.fillRect(x, WATER_Y - 12, 36, 6);
  } else {
    ctx.fillStyle = '#4e7d3a';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, WATER_Y - 26);
    ctx.quadraticCurveTo(150, WATER_Y - 40, VIEW.shoreX + 10, WATER_Y + 6);
    ctx.quadraticCurveTo(VIEW.shoreX + 40, WATER_Y + 90, VIEW.shoreX - 30, H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d8f45';
    ctx.beginPath();
    ctx.ellipse(120, WATER_Y - 18, 150, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f7d4a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const gx = 20 + i * 20;
      ctx.beginPath();
      ctx.moveTo(gx, WATER_Y - 12);
      ctx.lineTo(gx + Math.sin(world.time * 2 + i) * 2, WATER_Y - 26 - (i % 3) * 4);
      ctx.stroke();
    }
  }
  // Creel bucket beside the angler.
  const bx = VIEW.anglerX - 58;
  const by = WATER_Y - 12;
  ctx.fillStyle = '#8a5f3a';
  ctx.beginPath();
  ctx.moveTo(bx - 16, by - 18);
  ctx.lineTo(bx + 16, by - 18);
  ctx.lineTo(bx + 12, by + 4);
  ctx.lineTo(bx - 12, by + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (world.creel.length > 0) {
    const top = world.creel[world.creel.length - 1];
    drawFish(ctx, speciesById(top.speciesId), bx, by - 22, 34, { wiggle: world.time * 6, angle: -0.4 });
  }
}

function rodTip(world) {
  const handX = VIEW.anglerX + 34;
  const handY = WATER_Y - 74;
  const tension01 = world.fight ? Math.min(1, world.fight.tension / world.rod().maxTension) : 0;
  const castSwing = world.phase === 'charge' ? -world.power * 0.35 : world.phase === 'fly' ? 0.5 : 0;
  const baseAngle = -0.72 + castSwing;
  const len = 150;
  const bend = tension01 * 46;
  return {
    handX, handY,
    tipX: handX + Math.cos(baseAngle) * len - bend * 0.35,
    tipY: handY + Math.sin(baseAngle) * len + bend,
    bend,
    angle: baseAngle,
    len,
  };
}

function drawAngler(ctx, world) {
  const x = VIEW.anglerX;
  const groundY = WATER_Y - 10;
  const bob = Math.sin(world.time * 1.6) * 1.5;
  ctx.save();
  ctx.translate(x, groundY + bob);
  // Legs + boots.
  ctx.fillStyle = '#3a4a63';
  ctx.fillRect(-13, -34, 10, 32);
  ctx.fillRect(4, -34, 10, 32);
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(-15, -4, 14, 5);
  ctx.fillRect(3, -4, 14, 5);
  // Body (jacket).
  ctx.fillStyle = '#c9552e';
  roundRect(ctx, -17, -78, 34, 48, 9);
  ctx.fill();
  ctx.fillStyle = '#a8431f';
  ctx.fillRect(-17, -46, 34, 5);
  // Head + hat.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(2, -90, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b93c';
  ctx.beginPath(); ctx.ellipse(2, -99, 21, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -100, 12, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#12222e';
  ctx.beginPath(); ctx.arc(8, -90, 1.8, 0, Math.PI * 2); ctx.fill();
  // Arm to the rod.
  const rod = rodTip(world);
  ctx.strokeStyle = '#c9552e';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -68);
  ctx.lineTo(rod.handX - x, rod.handY - (groundY + bob));
  ctx.stroke();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(rod.handX - x, rod.handY - (groundY + bob), 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Rod with bend.
  ctx.strokeStyle = world.equipped.rod === 'dawnline' ? '#ffd94d' : '#5d4a33';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rod.handX, rod.handY);
  const midX = rod.handX + Math.cos(rod.angle) * rod.len * 0.55;
  const midY = rod.handY + Math.sin(rod.angle) * rod.len * 0.55 + rod.bend * 0.4;
  ctx.quadraticCurveTo(midX, midY, rod.tipX, rod.tipY);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#8a97a5';
  ctx.beginPath(); ctx.arc(rod.handX + 4, rod.handY + 8, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a6672';
  ctx.lineWidth = 2;
  const spin = world.time * (world.fight ? 14 : 0);
  ctx.beginPath();
  ctx.moveTo(rod.handX + 4, rod.handY + 8);
  ctx.lineTo(rod.handX + 4 + Math.cos(spin) * 8, rod.handY + 8 + Math.sin(spin) * 8);
  ctx.stroke();
  return rod;
}

function drawLineAndBobber(ctx, world, rod) {
  const phase = world.phase;
  let endX = null;
  let endY = null;
  if (phase === 'fly') {
    endX = world.bobber.x; endY = world.bobber.y;
  } else if (phase === 'wait' || phase === 'bite') {
    endX = world.bobber.x; endY = WATER_Y + world.bobber.dip * 12;
  } else if (phase === 'fight' && world.fight) {
    const f = world.fight;
    if (f.state === 'leap') {
      const lt = Math.min(1, f.leapT);
      endX = f.fishX;
      endY = WATER_Y - Math.sin(lt * Math.PI) * 86;
    } else {
      endX = f.fishX; endY = WATER_Y + 8;
    }
  } else if (phase === 'caught') {
    endX = VIEW.shoreX + 40; endY = WATER_Y - 30;
  }
  if (endX === null) {
    // Idle: line hangs from the tip with the bobber dangling.
    endX = rod.tipX + 6;
    endY = rod.tipY + 42 + Math.sin(world.time * 1.8) * 3;
  }
  const tension01 = world.fight ? Math.min(1.2, world.fight.tension / world.rod().maxTension) : 0;
  const sag = (1 - Math.min(1, tension01)) * 46;
  ctx.strokeStyle = tension01 > 0.85 ? 'rgba(255,120,90,0.95)' : 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(rod.tipX, rod.tipY);
  ctx.quadraticCurveTo((rod.tipX + endX) / 2, (rod.tipY + endY) / 2 + sag, endX, endY);
  ctx.stroke();
  // Bobber.
  if (phase !== 'fight' && phase !== 'caught') {
    ctx.save();
    ctx.translate(endX, endY);
    ctx.fillStyle = '#e84a3c';
    ctx.beginPath(); ctx.arc(0, 0, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(-1.5, -13, 3, 7);
    ctx.restore();
    if (phase === 'wait' || phase === 'bite') {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      const r = 12 + (world.time * 18) % 16;
      ctx.beginPath(); ctx.ellipse(endX, WATER_Y + 3, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  return { endX, endY };
}

function drawFightFish(ctx, world) {
  const f = world.fight;
  if (!f) return;
  const len = fishLengthPx(f.fish.kg);
  if (f.state === 'leap') {
    const lt = Math.min(1, f.leapT);
    const y = WATER_Y - Math.sin(lt * Math.PI) * 86;
    const angle = -0.7 + lt * 1.5;
    // Shadow on the water.
    ctx.fillStyle = 'rgba(10,30,45,0.35)';
    ctx.beginPath(); ctx.ellipse(f.fishX, WATER_Y + 6, len * 0.4, 7, 0, 0, Math.PI * 2); ctx.fill();
    drawFish(ctx, f.species, f.fishX, y, len, { flip: true, wiggle: world.time * 16, angle });
    if (lt > 0.05 && lt < 0.2) { /* splash handled by particles */ }
  } else {
    // Thrashing at the surface: back and tail breaking the water.
    const thrash = Math.sin(world.time * 9) * 4;
    drawFish(ctx, f.species, f.fishX, WATER_Y + 14 + thrash * 0.4, len, {
      flip: true, wiggle: world.time * 12, angle: Math.sin(world.time * 7) * 0.12,
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = len * 0.3 + ((world.time * 40 + i * 18) % 30);
      ctx.beginPath(); ctx.ellipse(f.fishX, WATER_Y + 4, r, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (f.state === 'surgeWarn') {
      text(ctx, 'SURGE!', f.fishX, WATER_Y - 46, 26, '#ff9d5c', 'center', 900);
    } else if (f.state === 'surge') {
      text(ctx, 'IT RUNS!', f.fishX, WATER_Y - 46, 22, '#ff7a5c', 'center', 900);
    } else if (f.state === 'tired') {
      text(ctx, 'TIRED…', f.fishX, WATER_Y - 46, 20, '#b8ffc9', 'center', 900);
    }
  }
}

function drawShadowFish(ctx, world) {
  const s = world.shadow;
  if (!s || world.phase !== 'wait') return;
  const flip = s.targetX < s.x;
  const len = fishLengthPx((s.species.minKg + s.species.maxKg) / 3);
  drawFish(ctx, s.species, s.x, s.y, len, { flip, silhouette: true, alpha: 0.8, wiggle: world.time * 6 });
  // Faint species-colored hint as it nears the bobber: reading the water pays.
  if (Math.abs(s.targetX - s.x) < 120) {
    drawFish(ctx, s.species, s.x, s.y, len, { flip, alpha: 0.35, wiggle: world.time * 6 });
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const k = 1 - p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, k);
    if (p.type === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      const r = p.size * (p.life / p.maxLife) + 4;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (p.type === 'spark') {
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 5);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * k + 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

// ---------- HUD ----------
function clockText(world) {
  const h = world.clockHour();
  const hh = Math.floor(h);
  const mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function drawWeatherIcon(ctx, id, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'sunny') {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.stroke();
    }
  } else if (id === 'cloudy' || id === 'rainy') {
    ctx.fillStyle = '#cfe3f2';
    ctx.beginPath();
    ctx.ellipse(0, 1, 13, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(-6, 4, 9, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(7, 4, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (id === 'rainy') {
      ctx.strokeStyle = '#7ec3f5'; ctx.lineWidth = 2;
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath(); ctx.moveTo(dx, 9); ctx.lineTo(dx - 2, 15); ctx.stroke();
      }
    }
  } else {
    ctx.strokeStyle = '#dff3ff'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (const dy of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(-12, dy);
      ctx.quadraticCurveTo(2, dy - 3, 10, dy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHUD(ctx, world) {
  // Top bar.
  panel(ctx, 10, 10, W - 20, 54, 0.88);
  text(ctx, `DAY ${world.day}`, 26, 37, 22, '#ffe9b0', 'left', 900);
  text(ctx, clockText(world), 118, 37, 20, '#ffffff', 'left', 800);
  // Sun arc mini.
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(215, 48, 22, Math.PI, 0); ctx.stroke();
  const sa = Math.PI - world.dayT * Math.PI;
  ctx.fillStyle = world.isGoldenHour() ? '#ffb52e' : '#ffe98a';
  ctx.beginPath(); ctx.arc(215 + Math.cos(sa) * 22, 48 - Math.sin(sa) * 22, 5, 0, Math.PI * 2); ctx.fill();
  drawWeatherIcon(ctx, world.weather.id, 262, 36);
  text(ctx, world.weather.name, 284, 37, 16, '#d9f2ff');
  if (world.isGoldenHour()) text(ctx, 'GOLDEN HOUR!', 380, 37, 16, '#ffb52e', 'left', 900);
  // Spot selector.
  text(ctx, world.spotData().name, W / 2, 30, 20, '#ffffff', 'center', 900);
  for (let i = 0; i < 4; i++) {
    const sx = W / 2 - 66 + i * 44;
    const unlocked = world.owned.spots[i];
    ctx.fillStyle = i === world.spot ? '#ffd94d' : unlocked ? '#7fd08a' : '#5a6a75';
    ctx.beginPath(); ctx.arc(sx, 50, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, String(i + 1), sx, 50, 11, '#12222e', 'center', 900);
  }
  // Right side: coins, creel, log, streak.
  drawCoin(ctx, W - 520, 37, 10);
  text(ctx, `${world.coins}`, W - 504, 37, 20, '#ffd94d', 'left', 900);
  text(ctx, `Creel ${world.creel.length} · ${world.creelValue()}¢`, W - 420, 30, 15, '#d9f2ff');
  text(ctx, `Log ${world.speciesCount()}/24 · Caught ${world.totalCaught}`, W - 420, 50, 15, '#d9f2ff');
  if (world.streak >= 2) {
    text(ctx, `STREAK ×${world.streak} (+${Math.round((world.comboMult() - 1) * 100)}%)`, W - 24, 37, 16, '#ff9d5c', 'right', 900);
  }

  // Gear panel (top right under the bar), hidden while a big panel is open.
  if (!world.logOpen && !world.shopOpen) {
    panel(ctx, W - 252, 74, 242, 118, 0.85);
  text(ctx, 'GEAR', W - 236, 92, 14, '#9fd8ff', 'left', 900);
  text(ctx, world.rod().name, W - 236, 114, 16, '#ffffff');
  text(ctx, `tension ${world.rod().maxTension} · reel ${world.rod().reelSpeed}`, W - 236, 132, 12.5, '#bcd8ea', 'left', 600);
  text(ctx, world.line().name, W - 236, 152, 16, '#ffffff');
  text(ctx, world.bait().name, W - 236, 174, 16, '#ffffff');
  const medalCount = Object.keys(world.medalsEarned).length;
  text(ctx, `Medals ${medalCount}/12`, W - 24, 92, 14, '#ffd94d', 'right', 900);
  }

  // Message banner.
  if (world.message.timer > 0 && world.message.text) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.message.timer);
    ctx.font = font(19, 800);
    const wdt = ctx.measureText(world.message.text).width + 36;
    panel(ctx, W / 2 - wdt / 2, 74, wdt, 38, 0.85);
    text(ctx, world.message.text, W / 2, 93, 19, world.message.color, 'center', 800);
    ctx.restore();
  }

  // Power meter while charging.
  if (world.phase === 'charge') {
    const x = VIEW.anglerX + 96;
    const y = WATER_Y - 190;
    panel(ctx, x - 8, y - 26, 46, 190, 0.85);
    text(ctx, 'POWER', x + 15, y - 12, 12, '#9fd8ff', 'center', 900);
    ctx.fillStyle = '#233544';
    ctx.fillRect(x, y, 30, 150);
    const ph = world.power * 150;
    const grad = ctx.createLinearGradient(0, y + 150, 0, y);
    grad.addColorStop(0, '#7fd08a');
    grad.addColorStop(0.7, '#ffd94d');
    grad.addColorStop(1, '#ff7a5c');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y + 150 - ph, 30, ph);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, 30, 150);
    text(ctx, 'release!', x + 15, y + 164, 12, '#ffffff', 'center', 800);
  }

  // Bite prompt.
  if (world.phase === 'bite') {
    const bx = world.bobber.x;
    const by = WATER_Y - 58;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(bx, by, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9971c'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '!', bx, by + 1, 30, '#7d4f00', 'center', 900);
    text(ctx, 'STRIKE! Space / Click', bx, by - 40, 19, '#ffd94d', 'center', 900);
  }

  // Fight meters.
  if (world.phase === 'fight' && world.fight) drawFightMeters(ctx, world);

  // Bottom controls strip.
  panel(ctx, 10, H - 40, W - 20, 30, 0.8);
  text(ctx, 'Hold Space/Click: charge & cast · Reel: hold Space · Steer: A/D or ←/→ · 1–4: spot · L: log · S: shop · P: pause · M: mute', W / 2, H - 25, 14.5, '#d9f2ff', 'center', 600);
}

function drawFightMeters(ctx, world) {
  const f = world.fight;
  const rod = world.rod();
  const x = 330;
  const y = H - 148;
  const wdt = 620;
  panel(ctx, x - 14, y - 34, wdt + 28, 104, 0.9);
  text(ctx, `TENSION — ${f.species.name} · ${f.fish.kg} kg`, x, y - 16, 16, RARITY_COLORS[f.species.rarity], 'left', 900);
  // Tension bar with zones.
  const maxScale = 150;
  ctx.fillStyle = '#233544';
  ctx.fillRect(x, y, wdt, 22);
  const safeW = (rod.maxTension * 0.72 / maxScale) * wdt;
  const warnW = (rod.maxTension / maxScale) * wdt;
  ctx.fillStyle = '#3fae5a';
  ctx.fillRect(x, y, safeW, 22);
  ctx.fillStyle = '#e8b93c';
  ctx.fillRect(x + safeW, y, warnW - safeW, 22);
  ctx.fillStyle = '#e84a3c';
  ctx.fillRect(x + warnW, y, wdt - warnW, 22);
  const tx = x + (f.tension / maxScale) * wdt;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(tx - 3, y - 5, 6, 32);
  ctx.strokeStyle = '#12222e';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, wdt, 22);
  text(ctx, 'SAFE', x + safeW / 2, y + 11, 12, '#0d2a18', 'center', 900);
  text(ctx, 'SNAP!', x + (warnW + wdt) / 2, y + 11, 12, '#ffffff', 'center', 900);
  // Snap meter.
  if (f.snapMeter > 0.02) {
    ctx.fillStyle = `rgba(255,60,40,${0.5 + Math.sin(world.time * 16) * 0.3})`;
    ctx.fillRect(x, y + 26, wdt * Math.min(1, f.snapMeter), 7);
    text(ctx, 'LINE ABOUT TO SNAP — RELEASE!', x + wdt / 2, y + 44, 15, '#ff9d8a', 'center', 900);
  }
  // Stamina + distance.
  text(ctx, 'Fish stamina', x, y + 58, 13, '#bcd8ea');
  ctx.fillStyle = '#233544';
  ctx.fillRect(x + 96, y + 51, 200, 12);
  ctx.fillStyle = '#5ab0ff';
  ctx.fillRect(x + 96, y + 51, 200 * Math.max(0, f.stamina) / 100, 12);
  text(ctx, 'Line out', x + 330, y + 58, 13, '#bcd8ea');
  ctx.fillStyle = '#233544';
  ctx.fillRect(x + 392, y + 51, 228, 12);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(x + 392, y + 51, 228 * Math.max(0, Math.min(1, f.dist / (f.maxDist + 150))), 12);
  // Pull direction coach.
  if (f.pullDir !== 0) {
    const arrow = f.pullDir < 0 ? '◀◀ STEER LEFT (A)' : 'STEER RIGHT (D) ▶▶';
    text(ctx, `It pulls ${f.pullDir < 0 ? 'LEFT' : 'RIGHT'} — ${arrow}`, x + wdt / 2, y + 84, 16, '#ffe9b0', 'center', 900);
  } else {
    text(ctx, 'Reel steady… ease off before the red!', x + wdt / 2, y + 84, 15, '#d9f2ff', 'center', 700);
  }
}

// ---------- panels ----------
function rarityStars(ctx, rarity, x, y, size = 18, align = 'left') {
  let s = '';
  for (let i = 0; i < 5; i++) s += i <= rarity ? '★' : '☆';
  text(ctx, s, x, y, size, RARITY_COLORS[rarity], align, 900);
}

function drawCatchCard(ctx, world) {
  const card = world.caughtCard;
  if (!card) return;
  const { fish, species } = card;
  const wdt = 560;
  const hgt = 400;
  const x = W / 2 - wdt / 2;
  const y = 120;
  panel(ctx, x, y, wdt, hgt, 0.95);
  text(ctx, `CATCH #${world.totalCaught}`, x + 24, y + 30, 16, '#9fd8ff', 'left', 900);
  if (card.isNew) {
    ctx.fillStyle = '#ffd94d';
    roundRect(ctx, x + wdt - 196, y + 14, 172, 32, 8);
    ctx.fill();
    text(ctx, 'NEW SPECIES!', x + wdt - 110, y + 30, 16, '#7d4f00', 'center', 900);
  } else if (card.isBest) {
    ctx.fillStyle = '#5ab0ff';
    roundRect(ctx, x + wdt - 196, y + 14, 172, 32, 8);
    ctx.fill();
    text(ctx, 'NEW BEST!', x + wdt - 110, y + 30, 16, '#ffffff', 'center', 900);
  }
  // Portrait disc.
  const cx = x + wdt / 2;
  const cy = y + 140;
  const disc = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120);
  disc.addColorStop(0, '#7ec3f5');
  disc.addColorStop(1, '#155e86');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = RARITY_COLORS[species.rarity];
  ctx.lineWidth = 4;
  ctx.stroke();
  drawFish(ctx, species, cx, cy, Math.min(200, fishLengthPx(fish.kg) * 1.35), { wiggle: world.time * 5 });
  text(ctx, species.name, cx, y + 272, 30, '#ffffff', 'center', 900);
  rarityStars(ctx, species.rarity, cx - 90, y + 300, 20, 'center');
  text(ctx, RARITY_NAMES[species.rarity].toUpperCase(), cx + 62, y + 300, 17, RARITY_COLORS[species.rarity], 'left', 900);
  text(ctx, `${fish.kg} kg`, cx - 130, y + 334, 21, '#ffe9b0', 'center', 900);
  text(ctx, `${fish.cm} cm`, cx, y + 334, 21, '#ffe9b0', 'center', 900);
  drawCoin(ctx, cx + 96, y + 334, 10);
  text(ctx, `${fish.value}`, cx + 128, y + 334, 21, '#ffd94d', 'center', 900);
  if (card.combo > 1) text(ctx, `includes ×${card.combo.toFixed(1)} streak bonus`, cx, y + 358, 14, '#ff9d5c', 'center', 700);
  text(ctx, `In the creel: ${world.creel.length} fish worth ${world.creelValue()}¢ — Space / Click to keep fishing`, cx, y + 380, 14.5, '#bcd8ea', 'center', 600);
}

function drawLogPanel(ctx, world) {
  const wdt = 1040;
  const hgt = 560;
  const x = W / 2 - wdt / 2;
  const y = 84;
  panel(ctx, x, y, wdt, hgt, 0.96);
  const pct = Math.round((world.speciesCount() / 24) * 100);
  text(ctx, `SPECIES LOG — ${world.speciesCount()}/24 (${pct}%)`, x + 26, y + 32, 24, '#ffe9b0', 'left', 900);
  text(ctx, 'L or click outside to close', x + wdt - 26, y + 32, 14, '#9fb3c0', 'right', 600);
  const cols = 6;
  const cw = (wdt - 52 - (cols - 1) * 10) / cols;
  const ch = 96;
  SPECIES.forEach((sp, i) => {
    const cx = x + 26 + (i % cols) * (cw + 10);
    const cy = y + 56 + Math.floor(i / cols) * (ch + 8);
    const entry = world.log[sp.id];
    ctx.fillStyle = entry ? 'rgba(38,80,110,0.9)' : 'rgba(24,40,54,0.9)';
    roundRect(ctx, cx, cy, cw, ch, 9);
    ctx.fill();
    ctx.strokeStyle = entry ? RARITY_COLORS[sp.rarity] : 'rgba(140,170,195,0.4)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (entry) {
      drawFish(ctx, sp, cx + cw / 2, cy + 30, 74, { wiggle: world.time * 3 + i });
      text(ctx, sp.name, cx + cw / 2, cy + 62, 13, '#ffffff', 'center', 800);
      text(ctx, `best ${entry.bestKg} kg · ×${entry.count}`, cx + cw / 2, cy + 80, 12, '#bcd8ea', 'center', 600);
    } else {
      drawFish(ctx, sp, cx + cw / 2, cy + 30, 74, { silhouette: true, alpha: 0.7, wiggle: world.time * 2 + i });
      text(ctx, '???', cx + cw / 2, cy + 62, 15, '#7d95a8', 'center', 900);
      text(ctx, SPOTS[sp.spot].name, cx + cw / 2, cy + 80, 12, '#7d95a8', 'center', 600);
    }
  });
  // Medals row.
  const my = y + 56 + 4 * (ch + 8) + 16;
  text(ctx, 'MEDALS', x + 26, my, 16, '#ffd94d', 'left', 900);
  MEDALS.forEach((medal, i) => {
    const mx = x + 26 + i * 82;
    const earned = !!world.medalsEarned[medal.id];
    ctx.fillStyle = earned ? '#ffd94d' : '#33475a';
    ctx.beginPath(); ctx.arc(mx + 16, my + 26, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, earned ? '★' : '☆', mx + 16, my + 27, 15, earned ? '#7d4f00' : '#8aa3b8', 'center', 900);
    const words = medal.name.split(' ');
    text(ctx, words[0], mx + 16, my + 50, 10.5, earned ? '#ffe9b0' : '#7d95a8', 'center', 700);
    if (words[1]) text(ctx, words.slice(1).join(' '), mx + 16, my + 63, 10.5, earned ? '#ffe9b0' : '#7d95a8', 'center', 700);
  });
}

function shopRows(world) {
  if (world.shopTab === 'rods') return RODS.map((r) => ({ id: r.id, name: r.name, price: r.price, stats: `tension ${r.maxTension} · reel ${r.reelSpeed}`, blurb: r.blurb, owned: world.owned.rods[r.id], equipped: world.equipped.rod === r.id }));
  if (world.shopTab === 'lines') return LINES.map((l) => ({ id: l.id, name: l.name, price: l.price, stats: `snap grace ${l.snapGrace}s`, blurb: l.blurb, owned: world.owned.lines[l.id], equipped: world.equipped.line === l.id }));
  if (world.shopTab === 'baits') return BAITS.map((b) => ({ id: b.id, name: b.name, price: b.price, stats: `bite ×${b.biteMult}${b.rareBoost ? ` · rare +${Math.round(b.rareBoost * 100)}%` : ''}`, blurb: b.blurb, owned: world.owned.baits[b.id], equipped: world.equipped.bait === b.id }));
  return SPOTS.map((s, i) => ({ id: String(i), name: s.name, price: s.unlockCost, stats: `bite rate ×${s.biteRate} · 6 species`, blurb: s.blurb, owned: world.owned.spots[i], equipped: world.spot === i }));
}

function drawShopPanel(ctx, world) {
  const wdt = 1040;
  const hgt = 560;
  const x = W / 2 - wdt / 2;
  const y = 84;
  panel(ctx, x, y, wdt, hgt, 0.96);
  text(ctx, 'TACKLE SHOP', x + 26, y + 32, 24, '#ffe9b0', 'left', 900);
  drawCoin(ctx, x + wdt - 190, y + 32, 11);
  text(ctx, `${world.coins} coins`, x + wdt - 172, y + 32, 20, '#ffd94d', 'left', 900);
  const tabs = [['rods', 'Rods'], ['lines', 'Lines'], ['baits', 'Baits'], ['spots', 'Spots']];
  tabs.forEach(([id, label], i) => {
    const tx = x + 26 + i * 130;
    const active = world.shopTab === id;
    drawButton(ctx, tx, y + 54, 118, 34, label, { fill: active ? '#1f7a4d' : '#2c4a63', size: 16 });
    addButton(tx, y + 54, 118, 34, 'shopTab', id, label);
  });
  const rows = shopRows(world);
  rows.forEach((row, i) => {
    const ry = y + 102 + i * 66;
    ctx.fillStyle = 'rgba(38,80,110,0.75)';
    roundRect(ctx, x + 26, ry, 660, 58, 9);
    ctx.fill();
    text(ctx, row.name, x + 42, ry + 20, 18, '#ffffff', 'left', 900);
    text(ctx, row.stats, x + 42, ry + 42, 13.5, '#9fd8ff', 'left', 700);
    text(ctx, row.blurb, x + 320, ry + 30, 13.5, '#bcd8ea', 'left', 600);
    const bx = x + 548;
    if (row.equipped) {
      drawButton(ctx, bx, ry + 12, 122, 34, world.shopTab === 'spots' ? 'FISHING HERE' : 'EQUIPPED', { fill: '#3fae5a', size: 14 });
    } else if (row.owned) {
      drawButton(ctx, bx, ry + 12, 122, 34, world.shopTab === 'spots' ? 'GO FISH' : 'EQUIP', { fill: '#2c6bb0', size: 15 });
      addButton(bx, ry + 12, 122, 34, 'shopBuy', row.id, 'equip');
    } else {
      const afford = world.coins >= row.price;
      drawButton(ctx, bx, ry + 12, 122, 34, `${row.price}¢`, { fill: afford ? '#c9971c' : '#3a4a55', disabled: !afford, size: 16 });
      addButton(bx, ry + 12, 122, 34, 'shopBuy', row.id, 'buy', { disabled: !afford });
    }
  });
  // Creel / sell column.
  const cx = x + 712;
  panel(ctx, cx, y + 102, 302, 400, 0.9);
  text(ctx, `CREEL — ${world.creel.length} fish`, cx + 18, y + 128, 17, '#ffe9b0', 'left', 900);
  const shown = world.creel.slice(-9);
  shown.forEach((f, i) => {
    const sp = speciesById(f.speciesId);
    drawFish(ctx, sp, cx + 44, y + 158 + i * 30, 52, { wiggle: world.time * 4 + i });
    text(ctx, `${sp.name} ${f.kg}kg`, cx + 86, y + 158 + i * 30, 13.5, '#ffffff', 'left', 700);
    text(ctx, `${f.value}¢`, cx + 282, y + 158 + i * 30, 14, '#ffd94d', 'right', 900);
  });
  if (world.creel.length === 0) text(ctx, 'Empty — go catch something!', cx + 18, y + 170, 14, '#9fb3c0');
  drawButton(ctx, cx + 18, y + 442, 266, 44, `SELL CREEL · ${world.creelValue()}¢`, { fill: '#1f7a4d', size: 17, disabled: world.creel.length === 0 });
  addButton(cx + 18, y + 442, 266, 44, 'sell', null, 'sell', { disabled: world.creel.length === 0 });
  text(ctx, 'S or click outside to close', x + wdt - 26, y + hgt - 18, 13, '#9fb3c0', 'right', 600);
}

function drawDayEnd(ctx, world) {
  const s = world.daySummary;
  if (!s) return;
  const wdt = 640;
  const hgt = 500;
  const x = W / 2 - wdt / 2;
  const y = 96;
  panel(ctx, x, y, wdt, hgt, 0.96);
  text(ctx, `DAY ${s.day} — WHAT THE DAY WAS WORTH`, W / 2, y + 36, 24, '#ffe9b0', 'center', 900);
  text(ctx, `${s.catches} fish landed · creel sold for ${s.haul}¢`, W / 2, y + 68, 17, '#d9f2ff', 'center', 700);
  const list = [...s.haulList].sort((a, b) => b.value - a.value).slice(0, 7);
  list.forEach((f, i) => {
    const sp = speciesById(f.speciesId);
    const ry = y + 104 + i * 34;
    drawFish(ctx, sp, x + 70, ry, 58, { wiggle: world.time * 4 + i });
    text(ctx, sp.name, x + 118, ry, 16, '#ffffff', 'left', 800);
    rarityStars(ctx, sp.rarity, x + 330, ry, 14, 'left');
    text(ctx, `${f.kg} kg`, x + 430, ry, 15, '#bcd8ea', 'left', 700);
    text(ctx, `${f.value}¢`, x + wdt - 30, ry, 16, '#ffd94d', 'right', 900);
  });
  if (list.length === 0) text(ctx, 'No fish today. The water keeps its secrets…', W / 2, y + 130, 16, '#9fb3c0', 'center');
  const by = y + 104 + Math.max(list.length, 1) * 34 + 14;
  if (s.best) text(ctx, `Best of the day: ${speciesById(s.best.speciesId).name}, ${s.best.kg} kg`, W / 2, by, 16, '#ffe9b0', 'center', 800);
  if (s.medals.length > 0) {
    text(ctx, `Medals earned: ${s.medals.map((m) => m.name).join(' · ')}`, W / 2, by + 28, 15, '#ffd94d', 'center', 800);
  }
  text(ctx, `Coins: ${s.coins} · Species logged: ${s.speciesCount}/24 · Lifetime catches: ${world.totalCaught}`, W / 2, by + 58, 15, '#d9f2ff', 'center', 700);
  drawButton(ctx, W / 2 - 130, y + hgt - 66, 260, 46, `START DAY ${s.day + 1}`, { fill: '#1f7a4d', size: 19 });
  addButton(W / 2 - 130, y + hgt - 66, 260, 46, 'nextDay', null, 'next');
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6,18,30,0.45)';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  text(ctx, 'DAWNLINE', cx, 150, 76, '#ffe9b0', 'center', 900);
  text(ctx, 'ANGLER', cx, 216, 76, '#7ec3f5', 'center', 900);
  text(ctx, '24 species · 4 spots · 15 gear items · 12 medals · dawn-to-dusk days', cx, 264, 19, '#ffffff', 'center', 800);
  text(ctx, 'Cast, read the water, and win the fight against the line itself.', cx, 292, 16, '#d9f2ff', 'center', 600);
  drawButton(ctx, cx - 150, 330, 300, 54, 'START FISHING', { fill: '#1f7a4d', size: 22 });
  addButton(cx - 150, 330, 300, 54, 'start', null, 'start');
  drawButton(ctx, cx - 150, 396, 300, 44, 'HOW TO PLAY', { fill: '#2c6bb0', size: 18 });
  addButton(cx - 150, 396, 300, 44, 'help', null, 'help');
  panel(ctx, cx - 330, 462, 660, 150, 0.88);
  const lines = [
    'Hold Space / mouse to charge the cast, release to throw the bobber.',
    'Watch the shadow approach — strike (Space / click) the instant it dips!',
    'In the fight: hold to reel, release to cool the tension, steer A/D with the pull.',
    'Sell your creel, upgrade gear, unlock new spots, fill the 24-species log.',
  ];
  lines.forEach((line, i) => text(ctx, line, cx, 492 + i * 28, 15.5, '#eaf6ff', 'center', 600));
  // A leaping fish mascot.
  const lt = (world.time % 3.2) / 3.2;
  const fx = 880 + Math.sin(world.time * 0.7) * 30;
  const fy = WATER_Y - Math.sin(lt * Math.PI) * 110;
  drawFish(ctx, speciesById('goldenkoi'), fx, fy, 120, { flip: true, wiggle: world.time * 12, angle: -0.6 + lt * 1.2 });
}

function drawHelp(ctx, world) {
  const wdt = 720;
  const hgt = 500;
  const x = W / 2 - wdt / 2;
  const y = 100;
  panel(ctx, x, y, wdt, hgt, 0.97);
  text(ctx, 'HOW TO PLAY', W / 2, y + 36, 26, '#ffe9b0', 'center', 900);
  const lines = [
    ['1. CAST', 'Hold Space or mouse: the power meter swings. Release to throw. Farther casts reach warier fish.'],
    ['2. READ THE WATER', 'A shadow swims to your bobber. Nibbles telegraph the bite — strike on the big dip, not before!'],
    ['3. THE FIGHT', 'Hold Space to reel. Tension climbs: keep the needle out of the red or the line snaps.'],
    ['', 'Fish surge (watch for the warning) and leap. Steer with A/D toward the pull to ease the strain.'],
    ['', 'Let go to cool the line, but a surging fish runs and takes line back. Tire it out, then haul.'],
    ['4. THE DAY', 'Days run 06:00–19:00. Dawn, dusk and golden hour wake the rare species. Weather matters too.'],
    ['5. GROW', 'Sell fish for coins. Better rods raise the tension ceiling, lines survive longer, baits draw rarer fish.'],
    ['', 'Unlock Reed River, Mirror Lake and Ember Pier. Log all 24 species and earn 12 medals.'],
    ['KEYS', 'Space/click cast+reel · A/D or ←/→ steer · 1–4 spots · L log · S shop · P pause · M mute'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 84 + i * 42;
    if (head) text(ctx, head, x + 30, ly, 16, '#ffd94d', 'left', 900);
    text(ctx, body, x + 30, ly + 20, 14.5, '#eaf6ff', 'left', 600);
  });
  drawButton(ctx, W / 2 - 110, y + hgt - 58, 220, 42, 'CLOSE', { fill: '#2c6bb0', size: 17 });
  addButton(W / 2 - 110, y + hgt - 58, 220, 42, 'closeHelp', null, 'close');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,18,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', W / 2, H / 2 - 20, 44, '#ffffff', 'center', 900);
  text(ctx, 'Press P to keep fishing', W / 2, H / 2 + 24, 18, '#d9f2ff', 'center', 700);
}

// ---------- frame ----------
export function drawFrame(ctx, world) {
  buttons.length = 0;
  const pal = palette(world.dayT);
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world, pal);
  drawSpotScenery(ctx, world, pal);
  drawWater(ctx, world, pal);
  drawBank(ctx, world);
  drawShadowFish(ctx, world);
  const rod = drawAngler(ctx, world);
  drawLineAndBobber(ctx, world, rod);
  drawFightFish(ctx, world);
  drawParticles(ctx, world);
  ctx.restore();

  if (world.phase === 'title') {
    drawTitle(ctx, world);
  } else {
    drawHUD(ctx, world);
  }
  if (world.logOpen) drawLogPanel(ctx, world);
  if (world.shopOpen) drawShopPanel(ctx, world);
  if (world.phase === 'dayend') drawDayEnd(ctx, world);
  if (world.phase === 'caught') drawCatchCard(ctx, world);
  if (world.helpOpen) drawHelp(ctx, world);
  if (world.paused) drawPaused(ctx);
}
