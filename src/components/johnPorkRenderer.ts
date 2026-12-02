export const JOHN_PORK_DURATION_MS = 3800;

interface Crumb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  color: string;
  spawnMs: number;
}

const CRUMBS: Crumb[] = [
  { x: 162, y: 122, vx: -95, vy: -120, rot: 0.2, vrot: -6, w: 12, h: 8, color: '#FFFBEB', spawnMs: 1120 },
  { x: 166, y: 128, vx: -60, vy: -155, rot: -0.4, vrot: 7, w: 9, h: 9, color: '#FDE68A', spawnMs: 1140 },
  { x: 158, y: 132, vx: 55, vy: -135, rot: 0.6, vrot: 5, w: 10, h: 7, color: '#FFFBEB', spawnMs: 1160 },
  { x: 150, y: 125, vx: -115, vy: -95, rot: 0.1, vrot: -8, w: 13, h: 8, color: '#FFFBEB', spawnMs: 1520 },
  { x: 154, y: 134, vx: -40, vy: -165, rot: -0.2, vrot: 6, w: 10, h: 10, color: '#FACC15', spawnMs: 1540 },
  { x: 146, y: 128, vx: 70, vy: -110, rot: 0.8, vrot: -5, w: 9, h: 7, color: '#DC2626', spawnMs: 1560 },
  { x: 140, y: 126, vx: -88, vy: -140, rot: 0.3, vrot: 9, w: 14, h: 9, color: '#FFFBEB', spawnMs: 1920 },
  { x: 144, y: 136, vx: 45, vy: -145, rot: -0.5, vrot: -7, w: 11, h: 8, color: '#FDE68A', spawnMs: 1940 },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawAuditoriumBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  // Deep auditorium backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2B0912');
  bg.addColorStop(0.75, '#4C0D1D');
  bg.addColorStop(1, '#1F070D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Velvet curtain folds
  const foldCount = 11;
  const foldW = w / foldCount;
  for (let i = 0; i < foldCount; i++) {
    const fx = i * foldW;
    const fg = ctx.createLinearGradient(fx, 0, fx + foldW, 0);
    fg.addColorStop(0, '#580B1C');
    fg.addColorStop(0.45, '#9F1239');
    fg.addColorStop(0.75, '#BE123C');
    fg.addColorStop(1, '#4C0519');
    ctx.fillStyle = fg;
    ctx.fillRect(fx, 0, foldW + 1, h * 0.78);
  }

  // Warm wooden stage floor
  const floorY = h * 0.76;
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#92400E');
  floorGrad.addColorStop(0.35, '#B45309');
  floorGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  // Floorboard perspective lines
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.45)';
  ctx.lineWidth = 1.5;
  for (let i = -3; i <= 10; i++) {
    const topX = i * (w / 7);
    const botX = topX + (topX - w * 0.5) * 0.55;
    ctx.beginPath();
    ctx.moveTo(topX, floorY);
    ctx.lineTo(botX, h);
    ctx.stroke();
  }

  // Dramatic warm spotlight cone
  const spot = ctx.createRadialGradient(w * 0.42, h * 0.15, 10, w * 0.42, h * 0.65, w * 0.55);
  spot.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
  spot.addColorStop(0.55, 'rgba(253, 224, 71, 0.12)');
  spot.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);
}

function drawPodiumAndDiploma(
  ctx: CanvasRenderingContext2D,
  bites: number,
  shakeX: number,
  shakeY: number
) {
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Podium shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(115, 225, 62, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Podium body
  const podGrad = ctx.createLinearGradient(72, 136, 158, 224);
  podGrad.addColorStop(0, '#92400E');
  podGrad.addColorStop(1, '#451A03');
  ctx.fillStyle = podGrad;
  ctx.strokeStyle = '#1C0A00';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 76, 138, 78, 86, 4);
  ctx.fill();
  ctx.stroke();

  // Podium inset panel
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.2)';
  ctx.lineWidth = 1.6;
  drawRoundedRect(ctx, 86, 150, 58, 62, 3);
  ctx.stroke();

  // Slanted podium top
  const topGrad = ctx.createLinearGradient(60, 118, 170, 145);
  topGrad.addColorStop(0, '#D97706');
  topGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = topGrad;
  ctx.strokeStyle = '#1C0A00';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(62, 134);
  ctx.lineTo(168, 122);
  ctx.lineTo(164, 142);
  ctx.lineTo(66, 144);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Diploma on podium (progressively eaten!)
  ctx.save();
  ctx.translate(118, 124);
  ctx.rotate(-0.11);

  ctx.beginPath();
  ctx.roundRect(-44, -22, 88, 34, 4);
  ctx.clip();

  // Cream parchment
  const dipGrad = ctx.createLinearGradient(-44, -22, 44, 12);
  dipGrad.addColorStop(0, '#FFFBEB');
  dipGrad.addColorStop(1, '#FDE68A');
  ctx.fillStyle = dipGrad;
  ctx.fillRect(-44, -22, 88, 34);

  // Border & lines
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 2;
  ctx.strokeRect(-42, -20, 84, 30);

  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-30, -11);
  ctx.lineTo(20, -11);
  ctx.moveTo(-30, -3);
  ctx.lineTo(14, -3);
  ctx.moveTo(-30, 5);
  ctx.lineTo(2, 5);
  ctx.stroke();

  // Gold wax seal + red ribbon
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(16, 4);
  ctx.lineTo(12, 14);
  ctx.lineTo(18, 10);
  ctx.lineTo(24, 14);
  ctx.lineTo(20, 4);
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(18, 1, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Carve out jagged bites!
  ctx.globalCompositeOperation = 'destination-out';
  if (bites >= 1) {
    ctx.beginPath();
    ctx.arc(36, -8, 16, 0, Math.PI * 2);
    ctx.arc(28, 6, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  if (bites >= 2) {
    ctx.beginPath();
    ctx.arc(16, -10, 18, 0, Math.PI * 2);
    ctx.arc(8, 6, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  if (bites >= 3) {
    ctx.beginPath();
    ctx.arc(-10, -8, 22, 0, Math.PI * 2);
    ctx.arc(-20, 8, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

function drawJohnPork(
  ctx: CanvasRenderingContext2D,
  opts: {
    x: number;
    y: number;
    scaleX?: number;
    scaleY?: number;
    tilt?: number;
    legPhase: number;
    jawOpen: number; // 0..1
    eyesClosed?: boolean;
    smug?: boolean;
    patPhase?: number;
    paperInMouth?: boolean;
  }
) {
  const {
    x,
    y,
    scaleX = 1,
    scaleY = 1,
    tilt = 0,
    legPhase,
    jawOpen,
    eyesClosed = false,
    smug = false,
    patPhase = 0,
    paperInMouth = false,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scaleX, scaleY);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 54, 42, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Curly tail
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(40, 12);
  ctx.bezierCurveTo(56, 4, 58, -10, 48, -12);
  ctx.bezierCurveTo(40, -13, 44, -2, 54, -4);
  ctx.stroke();

  // Running legs / trotters
  const l1 = Math.sin(legPhase) * 14;
  const l2 = Math.sin(legPhase + Math.PI) * 14;
  const drawLeg = (lx: number, lift: number) => {
    ctx.save();
    ctx.translate(lx, 34 - Math.max(0, lift * 0.45));
    ctx.rotate(lift * 0.02);
    ctx.fillStyle = '#F9A8D4';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -8, 0, 16, 18, 6);
    ctx.fill();
    ctx.stroke();
    // Hoof
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, -8, 12, 16, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  drawLeg(16, l2);
  drawLeg(-16, l1);

  // Suit torso with painterly gradient
  const suitGrad = ctx.createRadialGradient(-8, -6, 6, 0, 6, 48);
  suitGrad.addColorStop(0, '#334155');
  suitGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = suitGrad;
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, 6, 42, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crisp white shirt V + red tie
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, -16);
  ctx.lineTo(-4, 18);
  ctx.lineTo(12, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.moveTo(-8, -10);
  ctx.lineTo(-13, 18);
  ctx.lineTo(-5, 26);
  ctx.lineTo(1, 17);
  ctx.lineTo(-2, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head with 3D spherical shading
  const headGrad = ctx.createRadialGradient(-16, -42, 6, -4, -32, 42);
  headGrad.addColorStop(0, '#FCE7F3');
  headGrad.addColorStop(0.55, '#F9A8D4');
  headGrad.addColorStop(1, '#EC4899');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(-4, -32, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Floppy ears
  const earWiggle = Math.sin(legPhase * 1.2) * 0.14;
  const drawEar = (ex: number, ey: number, dir: number) => {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(dir * earWiggle);
    ctx.fillStyle = '#F472B6';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(dir * 16, -24, dir * 24, -4);
    ctx.quadraticCurveTo(dir * 14, 6, 0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  drawEar(-20, -56, -1);
  drawEar(14, -56, 1);

  // Rosy cheek highlight
  ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
  ctx.beginPath();
  ctx.ellipse(10, -24, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  const drawEye = (ex: number, ey: number) => {
    if (eyesClosed) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey);
      ctx.quadraticCurveTo(ex, ey - 6, ex + 6, ey);
      ctx.stroke();
      return;
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 6.5, smug ? 4.8 : 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(ex - 1.8, ey, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 2.8, ey - 1.5, 1.2, 0, Math.PI * 2);
    ctx.fill();

    if (smug) {
      // Heavy half-lidded smug brow
      ctx.fillStyle = '#F9A8D4';
      ctx.fillRect(ex - 7, ey - 8, 14, 5);
      ctx.beginPath();
      ctx.moveTo(ex - 7, ey - 3);
      ctx.lineTo(ex + 7, ey - 3);
      ctx.stroke();
    }
  };
  drawEye(-24, -39);
  drawEye(-2, -39);

  // Eyebrows
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-31, -49);
  ctx.lineTo(-18, smug ? -45 : -47);
  ctx.moveTo(5, -49);
  ctx.lineTo(-8, smug ? -45 : -47);
  ctx.stroke();

  // Mouth / Hinged Jaw
  ctx.save();
  ctx.translate(-22, -16);
  const mouthAngle = jawOpen * 0.55;
  ctx.rotate(-mouthAngle);
  if (jawOpen > 0.05) {
    ctx.fillStyle = '#7F1D1D';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 4, 15, 6 + jawOpen * 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Teeth
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-10, -4, 5, 5);
    ctx.fillRect(-2, -4, 5, 5);
    ctx.fillRect(6, -4, 5, 5);
  } else {
    // Smug grin
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.quadraticCurveTo(0, 9, 13, -1);
    ctx.stroke();

    if (paperInMouth) {
      ctx.fillStyle = '#FFFBEB';
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 1.4;
      ctx.save();
      ctx.translate(-12, 3);
      ctx.rotate(-0.35);
      ctx.fillRect(-6, -2, 12, 9);
      ctx.strokeRect(-6, -2, 12, 9);
      ctx.restore();
    }
  }
  ctx.restore();

  // Big glossy snout
  const snoutGrad = ctx.createRadialGradient(-36, -27, 2, -32, -23, 18);
  snoutGrad.addColorStop(0, '#FBCFE8');
  snoutGrad.addColorStop(1, '#F472B6');
  ctx.fillStyle = snoutGrad;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(-32, -23, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#831843';
  ctx.beginPath();
  ctx.ellipse(-37, -23, 2.8, 4.4, 0, 0, Math.PI * 2);
  ctx.ellipse(-27, -23, 2.8, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front arm (reaching during charge, or patting belly in aftermath)
  ctx.save();
  if (smug) {
    ctx.translate(4, 8 + Math.sin(patPhase) * 4);
    ctx.rotate(0.45 + Math.sin(patPhase) * 0.16);
  } else {
    ctx.translate(-26, -2);
    ctx.rotate(-0.35 + Math.sin(legPhase) * 0.25);
  }
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 2.4;
  drawRoundedRect(ctx, -22, -6, 24, 12, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F9A8D4';
  ctx.beginPath();
  ctx.arc(-24, 0, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawJohnPorkFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsedMs: number,
  badgeText: string
) {
  const t = Math.max(0, Math.min(JOHN_PORK_DURATION_MS, elapsedMs));

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Subtle global camera shake during chomp impacts
  let shakeX = 0;
  let shakeY = 0;
  for (const impact of [1100, 1500, 1900]) {
    const dt = t - impact;
    if (dt >= 0 && dt < 220) {
      const mag = (1 - dt / 220) * 6;
      shakeX = Math.sin(dt * 0.12) * mag;
      shakeY = Math.cos(dt * 0.16) * mag;
    }
  }

  drawAuditoriumBackground(ctx, w, h);

  // Determine bites already taken
  const bites = t >= 1900 ? 3 : t >= 1500 ? 2 : t >= 1100 ? 1 : 0;
  drawPodiumAndDiploma(ctx, bites, shakeX * 0.6, shakeY * 0.6);

  // Dust puffs while charging
  if (t < 1100) {
    const p = t / 1100;
    for (let i = 0; i < 3; i++) {
      const puffT = (p * 3 + i * 0.33) % 1;
      const px = 410 - p * 185 + puffT * 38;
      const py = 198 - puffT * 18;
      ctx.fillStyle = `rgba(254, 243, 199, ${(1 - puffT) * 0.6})`;
      ctx.beginPath();
      ctx.arc(px, py, 6 + puffT * 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // John Pork choreography
  if (t < 1050) {
    // Phase 1: Sprint across stage from right to podium
    const p = easeOutCubic(t / 1050);
    const px = 445 - p * 235;
    const bounce = Math.abs(Math.sin(t * 0.018)) * -10;
    drawJohnPork(ctx, {
      x: px,
      y: 158 + bounce,
      tilt: -0.08,
      legPhase: t * 0.028,
      jawOpen: 0.35 + Math.sin(t * 0.02) * 0.2,
    });

    // "OINK!!" bubble
    if (t > 220) {
      const pop = easeOutCubic((t - 220) / 180);
      ctx.save();
      ctx.translate(px + 28, 72);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.4;
      drawRoundedRect(ctx, -40, -16, 80, 30, 15);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9F1239';
      ctx.font = '900 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('OINK!! 🐷', 0, -1);
      ctx.restore();
    }
  } else if (t < 2350) {
    // Phase 2: 3 rapid lunges & chomps into the diploma
    const local = t - 1050;
    const chompCycle = (local % 400) / 400;
    const jawOpen = Math.max(0, Math.sin(chompCycle * Math.PI * 2) * 0.5 + 0.45);
    const lunge = Math.sin(chompCycle * Math.PI) * -14;
    drawJohnPork(ctx, {
      x: 206 + lunge + shakeX,
      y: 146 + shakeY,
      scaleX: 1.06,
      scaleY: 0.96,
      tilt: -0.18,
      legPhase: t * 0.012,
      jawOpen,
      eyesClosed: true,
    });
  } else {
    // Phase 3: Smug belly-patting aftermath
    const local = t - 2350;
    const settle = easeOutCubic(local / 300);
    drawJohnPork(ctx, {
      x: 210 + settle * 26,
      y: 146 + settle * 12,
      tilt: -0.18 * (1 - settle),
      legPhase: 0,
      jawOpen: 0,
      smug: true,
      patPhase: local * 0.015,
      paperInMouth: true,
    });
  }

  // Flying torn paper crumbs with gravity
  for (const c of CRUMBS) {
    const dt = (t - c.spawnMs) / 1000;
    if (dt < 0 || dt > 1.1) continue;
    const cx = c.x + c.vx * dt;
    const cy = c.y + c.vy * dt + 260 * dt * dt;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(c.rot + c.vrot * dt);
    ctx.globalAlpha = Math.max(0, 1 - dt / 1.1);
    ctx.fillStyle = c.color;
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.strokeRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }

  // CHOMP! Stamp Badge
  if (t >= 1150) {
    const slam = easeOutCubic((t - 1150) / 220);
    const scale = 1.8 - slam * 0.8;
    ctx.save();
    ctx.translate(74, 28);
    ctx.rotate(-0.07);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -56, -15, 112, 30, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, 0, 1);
    ctx.restore();
  }

  ctx.restore();
}
