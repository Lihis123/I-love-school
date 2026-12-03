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

  // Sprint / energy aura
  if (isSprinting || sprintBoostActive) {
    ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, radius + 5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle stealth hoodie ring if owned
  if (ownedGear.includes('item_hoodie')) {
    ctx.strokeStyle = 'rgba(109, 40, 217, 0.55)';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.arc(x, y, radius + 2.5 * scale, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2 * scale, radius * 0.95, radius * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(headingRad);

  // 1. Backpack on back (-x)
  ctx.fillStyle = backpack.fill;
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

  // 2. Swinging arms & hands
  ctx.fillStyle = outfit.primary;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.3 * scale;
  // Left arm
  ctx.beginPath();
  ctx.arc(swing, -8.5 * scale, 3.1 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Right arm
  ctx.beginPath();
  ctx.arc(-swing, 8.5 * scale, 3.1 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hands
  ctx.fillStyle = skin.fill;
  ctx.beginPath();
  ctx.arc(swing + 2.2 * scale, -8.5 * scale, 1.9 * scale, 0, Math.PI * 2);
  ctx.arc(-swing + 2.2 * scale, 8.5 * scale, 1.9 * scale, 0, Math.PI * 2);
  ctx.fill();

  // 3. Shoulders / Torso
  ctx.fillStyle = outfit.primary;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.2 * scale, 8.6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (profile.outfitStyle === 'hoodie') {
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.ellipse(-4.5 * scale, 0, 2.2 * scale, 4.4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (profile.outfitStyle === 'sweater') {
    ctx.strokeStyle = outfit.accent;
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.moveTo(0, -7 * scale);
    ctx.lineTo(0, 7 * scale);
    ctx.stroke();
  } else if (profile.outfitStyle === 'jacket') {
    ctx.strokeStyle = outfit.accent;
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.moveTo(3 * scale, -3.5 * scale);
    ctx.lineTo(5 * scale, 0);
    ctx.lineTo(3 * scale, 3.5 * scale);
    ctx.stroke();
  }

  // 4. Head
  ctx.fillStyle = skin.fill;
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.arc(1.2 * scale, 0, 6.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle forward eyes
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(5.1 * scale, -2.1 * scale, 1 * scale, 0, Math.PI * 2);
  ctx.arc(5.1 * scale, 2.1 * scale, 1 * scale, 0, Math.PI * 2);
  ctx.fill();

  if (profile.accessory === 'glasses' || profile.accessory === 'round_glasses') {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.1 * scale;
    ctx.beginPath();
    ctx.arc(5.1 * scale, -2.2 * scale, 1.7 * scale, 0, Math.PI * 2);
    ctx.arc(5.1 * scale, 2.2 * scale, 1.7 * scale, 0, Math.PI * 2);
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

  // 6. Top-down headwear
  if (profile.accessory === 'cap') {
    ctx.fillStyle = outfit.primary;
    ctx.beginPath();
    ctx.arc(1 * scale, 0, 5.8 * scale, 0, Math.PI * 2);
    ctx.fill();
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
    ctx.fillStyle = outfit.accent;
    ctx.beginPath();
    ctx.arc(-1.5 * scale, 0, 2.3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
