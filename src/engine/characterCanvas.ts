import { resolveCharacterVisuals } from './character';
import type { CharacterProfile, GearItemId } from './types';

export interface TopDownCharacterOptions {
  x: number;
  y: number;
  headingRad: number;
  radius: number;
  walkPhase?: number;
  isMoving?: boolean;
  isSprinting?: boolean;
  sprintBoostActive?: boolean;
  character?: Partial<CharacterProfile>;
  ownedGear?: GearItemId[];
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Draws the customized student character from a top-down perspective on a 2D canvas.
 * Used by both the live hallway/campus map and the Character Creator hallway preview.
 */
export function drawTopDownCharacter(
  ctx: CanvasRenderingContext2D,
  opts: TopDownCharacterOptions
): void {
  const {
    x,
    y,
    headingRad,
    radius,
    walkPhase = 0,
    isMoving = false,
    isSprinting = false,
    sprintBoostActive = false,
    character,
    ownedGear = [],
  } = opts;

  const { profile, skin, hair, outfit, backpack } = resolveCharacterVisuals(character);
  const scale = radius / 10;
  const swing = isMoving ? Math.sin(walkPhase) * 3.2 * scale : 0;

  // Gradient helpers that degrade to flat fills on partial Canvas implementations
  const linearFill = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    stops: Array<[number, string]>,
  ): string | CanvasGradient => {
    if (typeof ctx.createLinearGradient !== 'function') return stops[stops.length - 1][1];
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [off, col] of stops) g.addColorStop(off, col);
    return g;
  };
  const radialFill = (
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
    stops: Array<[number, string]>,
  ): string | CanvasGradient => {
    if (typeof ctx.createRadialGradient !== 'function') return stops[0][1];
    const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
    for (const [off, col] of stops) g.addColorStop(off, col);
    return g;
  };

  // Sprint / energy aura — soft radial glow + dashed motion ring
  if (isSprinting || sprintBoostActive) {
    ctx.fillStyle = radialFill(x, y, radius * 0.4, x, y, radius + 7 * scale, [
      [0, 'rgba(56, 189, 248, 0.34)'],
      [1, 'rgba(56, 189, 248, 0)'],
    ]);
    ctx.beginPath();
    ctx.arc(x, y, radius + 7 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.65)';
    ctx.lineWidth = 1.6 * scale;
    if (typeof ctx.setLineDash === 'function') {
      ctx.setLineDash([4 * scale, 3 * scale]);
      ctx.beginPath();
      ctx.arc(x, y, radius + 3.5 * scale, walkPhase * 0.6, walkPhase * 0.6 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Subtle stealth hoodie ring if owned
  if (ownedGear.includes('item_hoodie')) {
    ctx.strokeStyle = 'rgba(109, 40, 217, 0.55)';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.arc(x, y, radius + 2.5 * scale, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow (two soft layers)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.13)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2.5 * scale, radius * 1.08, radius * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2 * scale, radius * 0.92, radius * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(headingRad);

  // 0. Shoes peeking out while walking (offset opposite to arm swing)
  if (isMoving) {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.1 * scale;
    for (const side of [-1, 1]) {
      const shoeX = (side < 0 ? swing : -swing) * 0.8 + 1.5 * scale;
      ctx.beginPath();
      ctx.ellipse(shoeX, side * 4.6 * scale, 2.6 * scale, 1.8 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 0.9 * scale;
      ctx.beginPath();
      ctx.arc(shoeX + 1.8 * scale, side * 4.6 * scale, 1.2 * scale, -1.1, 1.1);
      ctx.stroke();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.1 * scale;
    }
  }

  // 1. Backpack on back (-x) with pocket, flap and rolled mat
  ctx.fillStyle = linearFill(-11 * scale, -6 * scale, -5 * scale, 6 * scale, [
    [0, backpack.trim],
    [0.35, backpack.fill],
    [1, backpack.fill],
  ]);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.4 * scale;
  traceRoundedRect(ctx, -10.5 * scale, -5.5 * scale, 5.5 * scale, 11 * scale, 2 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = backpack.trim;
  ctx.lineWidth = 1.2 * scale;
  ctx.beginPath();
  ctx.moveTo(-8.5 * scale, -3.5 * scale);
  ctx.lineTo(-8.5 * scale, 3.5 * scale);
  ctx.stroke();
  // Front pocket + zipper pull
  ctx.fillStyle = backpack.fill;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1 * scale;
  traceRoundedRect(ctx, -9.6 * scale, -2.6 * scale, 2.6 * scale, 5.2 * scale, 1.2 * scale);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = backpack.trim;
  ctx.beginPath();
  ctx.arc(-8.3 * scale, 0, 0.8 * scale, 0, Math.PI * 2);
  ctx.fill();

  // 2. Swinging arms & hands (sleeve + cuff + hand)
  ctx.fillStyle = outfit.primary;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.3 * scale;
  for (const side of [-1, 1]) {
    const ax = (side < 0 ? swing : -swing);
    ctx.beginPath();
    ctx.arc(ax, side * 8.5 * scale, 3.1 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cuff band
    ctx.strokeStyle = outfit.accent;
    ctx.lineWidth = 1.1 * scale;
    ctx.beginPath();
    ctx.arc(ax + 1.4 * scale, side * 8.5 * scale, 2.2 * scale, -0.9, 0.9);
    ctx.stroke();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.3 * scale;
  }

  // Hands
  ctx.fillStyle = skin.fill;
  ctx.beginPath();
  ctx.arc(swing + 2.2 * scale, -8.5 * scale, 1.9 * scale, 0, Math.PI * 2);
  ctx.arc(-swing + 2.2 * scale, 8.5 * scale, 1.9 * scale, 0, Math.PI * 2);
  ctx.fill();

  // 3. Shoulders / Torso with accent sheen along one shoulder
  ctx.fillStyle = outfit.primary;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.2 * scale, 8.6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  if (typeof ctx.clip === 'function') {
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.ellipse(0, -5.5 * scale, 6.2 * scale, 3.4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.2 * scale, 8.6 * scale, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (profile.outfitStyle === 'hoodie') {
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.ellipse(-4.5 * scale, 0, 2.2 * scale, 4.4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    // Kangaroo pocket arc
    ctx.strokeStyle = outfit.accent;
    ctx.lineWidth = 1.2 * scale;
    ctx.beginPath();
    ctx.arc(1.5 * scale, 0, 3 * scale, -1.2, 1.2);
    ctx.stroke();
  } else if (profile.outfitStyle === 'sweater') {
    ctx.strokeStyle = outfit.accent;
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.moveTo(0, -7 * scale);
    ctx.lineTo(0, 7 * scale);
    ctx.stroke();
    ctx.lineWidth = 1 * scale;
    ctx.beginPath();
    ctx.moveTo(-1.6 * scale, -6 * scale);
    ctx.lineTo(-1.6 * scale, 6 * scale);
    ctx.moveTo(1.6 * scale, -6 * scale);
    ctx.lineTo(1.6 * scale, 6 * scale);
    ctx.stroke();
  } else if (profile.outfitStyle === 'jacket') {
    ctx.strokeStyle = outfit.accent;
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.moveTo(3 * scale, -3.5 * scale);
    ctx.lineTo(5 * scale, 0);
    ctx.lineTo(3 * scale, 3.5 * scale);
    ctx.stroke();
    // Zipper teeth
    ctx.fillStyle = '#E2E8F0';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(4.2 * scale, i * 1.6 * scale, 0.55 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Tshirt: chest stripe + small logo dot
    ctx.strokeStyle = outfit.accent;
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.moveTo(-1 * scale, -6.5 * scale);
    ctx.lineTo(-1 * scale, 6.5 * scale);
    ctx.stroke();
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.arc(2.5 * scale, 0, 1.4 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Head (radial sheen) + ears
  ctx.fillStyle = radialFill(-1 * scale, -2 * scale, 1 * scale, 1.2 * scale, 0, 7 * scale, [
    [0, skin.fill],
    [1, skin.shade],
  ]);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.arc(1.2 * scale, 0, 6.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Ears
  ctx.fillStyle = skin.shade;
  ctx.lineWidth = 1.1 * scale;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(0.4 * scale, side * 6.1 * scale, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Subtle forward eyes with glint
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(5.1 * scale, -2.1 * scale, 1 * scale, 0, Math.PI * 2);
  ctx.arc(5.1 * scale, 2.1 * scale, 1 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(5.5 * scale, -2.5 * scale, 0.35 * scale, 0, Math.PI * 2);
  ctx.arc(5.5 * scale, 1.7 * scale, 0.35 * scale, 0, Math.PI * 2);
  ctx.fill();

  if (profile.accessory === 'glasses' || profile.accessory === 'round_glasses') {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.1 * scale;
    ctx.beginPath();
    ctx.arc(5.1 * scale, -2.2 * scale, 1.7 * scale, 0, Math.PI * 2);
    ctx.arc(5.1 * scale, 2.2 * scale, 1.7 * scale, 0, Math.PI * 2);
    ctx.stroke();
    // Temple arms back to ears
    ctx.lineWidth = 0.9 * scale;
    ctx.beginPath();
    ctx.moveTo(4.4 * scale, -3.4 * scale);
    ctx.lineTo(0.6 * scale, -5.6 * scale);
    ctx.moveTo(4.4 * scale, 3.4 * scale);
    ctx.lineTo(0.6 * scale, 5.6 * scale);
    ctx.stroke();
  }

  // 5. Top-down hair
  ctx.fillStyle = hair.fill;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.3 * scale;
  if (profile.hairStyle === 'long') {
    ctx.beginPath();
    ctx.ellipse(-2.8 * scale, 0, 6.8 * scale, 5.8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'spiky') {
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = Math.PI * 0.45 + (i / 6) * Math.PI * 1.1;
      const r = i % 2 === 0 ? 7.6 * scale : 5.2 * scale;
      const hx = 0.5 * scale + Math.cos(ang) * r;
      const hy = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'curly') {
    for (const [cx, cy, cr] of [
      [-2.5, -3.5, 3.2],
      [-2.5, 3.5, 3.2],
      [-4.2, 0, 3.4],
      [0, -4.5, 2.8],
      [0, 4.5, 2.8],
    ]) {
      ctx.beginPath();
      ctx.arc(cx * scale, cy * scale, cr * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (profile.hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.arc(-0.5 * scale, 0, 5.8 * scale, Math.PI * 0.45, Math.PI * 1.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-7.5 * scale, 0, 3.2 * scale, 2.4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (profile.hairStyle === 'bob') {
    ctx.beginPath();
    ctx.arc(-0.8 * scale, 0, 6.4 * scale, Math.PI * 0.35, Math.PI * 1.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // short
    ctx.beginPath();
    ctx.arc(-0.3 * scale, 0, 5.8 * scale, Math.PI * 0.48, Math.PI * 1.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Hair sheen arcs (clipped roughly to the head top)
  if (typeof ctx.clip === 'function') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(1.2 * scale, 0, 6.2 * scale, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = hair.highlight;
    ctx.lineWidth = 1.1 * scale;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(-1.5 * scale, 0, 4.6 * scale, Math.PI * 0.7, Math.PI * 1.35);
    ctx.stroke();
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.arc(-2.5 * scale, 0, 2.8 * scale, Math.PI * 0.8, Math.PI * 1.25);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // Equipped headphones (top-down band + ear cups)
  if (ownedGear.includes('item_headphones')) {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8 * scale;
    ctx.beginPath();
    ctx.arc(0.8 * scale, 0, 6.4 * scale, Math.PI * 0.25, Math.PI * 1.75);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.lineWidth = 1.1 * scale;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(-0.6 * scale, side * 6.3 * scale, 1.8 * scale, 2.4 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = outfit.accent;
      ctx.beginPath();
      ctx.arc(-0.6 * scale, side * 6.3 * scale, 0.7 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
    }
  }

  // 6. Top-down headwear
  if (profile.accessory === 'cap') {
    ctx.fillStyle = outfit.primary;
    ctx.beginPath();
    ctx.arc(1 * scale, 0, 5.8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Panel seams + button
    ctx.strokeStyle = outfit.accent;
    ctx.lineWidth = 1 * scale;
    ctx.beginPath();
    ctx.moveTo(1 * scale, 0);
    ctx.lineTo(-3.5 * scale, -3.8 * scale);
    ctx.moveTo(1 * scale, 0);
    ctx.lineTo(-3.5 * scale, 3.8 * scale);
    ctx.moveTo(1 * scale, 0);
    ctx.lineTo(-4.5 * scale, 0);
    ctx.stroke();
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.arc(1 * scale, 0, 1.1 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.2 * scale;
    ctx.stroke();
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.ellipse(6.5 * scale, 0, 3.4 * scale, 4.5 * scale, 0, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    ctx.stroke();
  } else if (profile.accessory === 'beanie') {
    ctx.fillStyle = outfit.primary;
    ctx.beginPath();
    ctx.arc(0.5 * scale, 0, 6 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rib arcs
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 0.9 * scale;
    for (const rr of [2.2, 3.6, 5]) {
      ctx.beginPath();
      ctx.arc(0.5 * scale, 0, rr * scale, Math.PI * 0.3, Math.PI * 1.7);
      ctx.stroke();
    }
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.arc(-1.5 * scale, 0, 2.3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.2 * scale;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(-2.2 * scale, -0.8 * scale, 0.8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}
