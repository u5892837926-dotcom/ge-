import type { MapId, RoadNetworkDef, TrashNode } from '../types/game';
import {
  getVehicleRenderCoords,
  getWalkerRenderCoords,
  type AmbientVehicleState,
  type AmbientWalkerState,
  type Point2D,
} from './roadGraph';
import type { HeroFacingDir, NearbyInteractable, WorldNpcEntity } from './rpgWorld';

export interface RpgRenderFrameInput {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  camTx: number;
  camTy: number;
  scale: number;
  timeSec: number;
  mapId: MapId;
  quarter: number;
  rainy: boolean;
  bgImage: HTMLImageElement | null;
  roadNet?: RoadNetworkDef;
  vehicles: AmbientVehicleState[];
  walkers: AmbientWalkerState[];
  policeCar: AmbientVehicleState | null;
  showPolicePatrol: boolean;
  parkedCopPoint: Point2D | null;
  worldNpcs: WorldNpcEntity[];
  trashNodes: TrashNode[];
  hero: {
    x: number;
    y: number;
    facing: HeroFacingDir;
    isMoving: boolean;
    sprinting: boolean;
    wealthTier: 0 | 1 | 2 | 3;
    accentColor: string;
  };
  walkPathPoints: Point2D[];
  walkDestPoint: Point2D | null;
  thiefZones: Array<{ x: number; y: number; alert: number }>;
  nearby: NearbyInteractable | null;
  streetLamps: Array<{ x: number; y: number }>;
}

const SEASON_TINT: Record<number, string> = {
  1: 'rgba(16, 185, 129, 0.06)',
  2: 'rgba(236, 72, 153, 0.07)',
  3: 'rgba(245, 158, 11, 0.08)',
  4: 'rgba(56, 189, 248, 0.10)',
};

function drawPixelPerson(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  opts: {
    scalePx: number;
    shirt: string;
    coat: string;
    trim: string;
    facing: HeroFacingDir;
    walkPhase: number;
    isMoving: boolean;
    wealthTier?: 0 | 1 | 2 | 3;
    isNpc?: boolean;
    highlightColor?: string;
  },
) {
  const u = opts.scalePx;
  const bob = opts.isMoving ? Math.abs(Math.sin(opts.walkPhase)) * -1.4 * u : Math.sin(opts.walkPhase * 0.35) * 0.35 * u;
  const stride = opts.isMoving ? Math.sin(opts.walkPhase) * 1.15 * u : 0;

  // Ground oval shadow
  ctx.fillStyle = 'rgba(4, 6, 12, 0.68)';
  ctx.beginPath();
  ctx.ellipse(px, py + 0.5 * u, 4.2 * u, 1.45 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional interaction highlight ring at feet
  if (opts.highlightColor) {
    ctx.strokeStyle = opts.highlightColor;
    ctx.lineWidth = Math.max(1.5, u * 0.6);
    ctx.beginPath();
    ctx.ellipse(px, py + 0.5 * u, 5.6 * u, 2.0 * u, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const baseY = py + bob;

  // Legs
  ctx.fillStyle = '#141a29';
  ctx.fillRect(px - 2.3 * u, baseY - 3.2 * u + stride * 0.4, 1.8 * u, 3.2 * u);
  ctx.fillRect(px + 0.5 * u, baseY - 3.2 * u - stride * 0.4, 1.8 * u, 3.2 * u);

  // Shoes
  ctx.fillStyle = '#090d16';
  ctx.fillRect(px - 2.5 * u, baseY - 0.8 * u + stride * 0.4, 2.0 * u, 0.9 * u);
  ctx.fillRect(px + 0.5 * u, baseY - 0.8 * u - stride * 0.4, 2.0 * u, 0.9 * u);

  // Arms
  ctx.fillStyle = opts.coat;
  ctx.fillRect(px - 3.8 * u, baseY - 7.4 * u - stride * 0.5, 1.3 * u, 3.6 * u);
  ctx.fillRect(px + 2.5 * u, baseY - 7.4 * u + stride * 0.5, 1.3 * u, 3.6 * u);

  // Torso
  ctx.fillStyle = opts.coat;
  const torsoH = opts.wealthTier === 3 ? 5.6 * u : 4.5 * u;
  ctx.fillRect(px - 2.6 * u, baseY - 7.6 * u, 5.2 * u, torsoH);

  // Shirt / Apron / Suit Tie / Tycoon Collar
  if (opts.wealthTier === 0 && !opts.isNpc) {
    ctx.fillStyle = '#fef08a'; // apron
    ctx.fillRect(px - 1.7 * u, baseY - 6.8 * u, 3.4 * u, 3.8 * u);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(px - 1.4 * u, baseY - 7.6 * u, 0.8 * u, 1.0 * u);
    ctx.fillRect(px + 0.6 * u, baseY - 7.6 * u, 0.8 * u, 1.0 * u);
  } else if (opts.wealthTier === 2) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(px - 1.3 * u, baseY - 7.6 * u, 2.6 * u, 3.6 * u);
    ctx.fillStyle = opts.trim;
    ctx.fillRect(px - 0.45 * u, baseY - 7.3 * u, 0.9 * u, 3.2 * u);
  } else if (opts.wealthTier === 3) {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(px - 1.2 * u, baseY - 7.6 * u, 2.4 * u, 4.0 * u);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(px - 2.6 * u, baseY - 7.6 * u, 0.7 * u, 5.6 * u);
    ctx.fillRect(px + 1.9 * u, baseY - 7.6 * u, 0.7 * u, 5.6 * u);
  } else {
    ctx.fillStyle = opts.shirt;
    ctx.fillRect(px - 1.3 * u, baseY - 7.6 * u, 2.6 * u, 4.2 * u);
  }

  // Head & Face
  ctx.fillStyle = '#e5b893';
  ctx.fillRect(px - 2.3 * u, baseY - 11.8 * u, 4.6 * u, 4.2 * u);

  // Hair & Directional Face Details
  ctx.fillStyle = '#151822';
  if (opts.facing === 'up') {
    ctx.fillRect(px - 2.5 * u, baseY - 12.6 * u, 5.0 * u, 4.6 * u);
  } else {
    ctx.fillRect(px - 2.5 * u, baseY - 12.6 * u, 5.0 * u, 1.8 * u);
    ctx.fillStyle = '#0f172a';
    if (opts.facing === 'left') {
      ctx.fillRect(px - 1.8 * u, baseY - 10.1 * u, 1.0 * u, 1.1 * u);
      ctx.fillRect(px + 0.8 * u, baseY - 12.0 * u, 1.7 * u, 2.2 * u);
    } else if (opts.facing === 'right') {
      ctx.fillRect(px + 0.8 * u, baseY - 10.1 * u, 1.0 * u, 1.1 * u);
      ctx.fillRect(px - 2.5 * u, baseY - 12.0 * u, 1.7 * u, 2.2 * u);
    } else {
      ctx.fillRect(px - 1.5 * u, baseY - 10.1 * u, 0.95 * u, 1.1 * u);
      ctx.fillRect(px + 0.55 * u, baseY - 10.1 * u, 0.95 * u, 1.1 * u);
    }
  }

  // Origin Accent Cap for tier 0 / hero badge
  if (!opts.isNpc && opts.wealthTier === 0) {
    ctx.fillStyle = opts.trim;
    ctx.fillRect(px - 2.8 * u, baseY - 13.3 * u, 5.6 * u, 1.2 * u);
  }
}

export function renderRpgWorld(input: RpgRenderFrameInput): void {
  const {
    ctx,
    width,
    height,
    camTx,
    camTy,
    scale,
    timeSec,
    quarter,
    rainy,
    bgImage,
    roadNet,
    vehicles,
    walkers,
    policeCar,
    showPolicePatrol,
    parkedCopPoint,
    worldNpcs,
    trashNodes,
    hero,
    walkPathPoints,
    walkDestPoint,
    thiefZones,
    nearby,
    streetLamps,
  } = input;

  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#070910';
  ctx.fillRect(0, 0, width, height);

  // World-space transform matching synchronized DOM overlay
  ctx.translate(camTx, camTy);
  ctx.scale(scale, scale);

  const toX = (pctX: number) => (pctX / 100) * width;
  const toY = (pctY: number) => (pctY / 100) * height;
  const spriteUnit = clampMin(width / 360, 2.1);

  // 1. Background Pixel City Raster (crisp nearest-neighbor)
  ctx.imageSmoothingEnabled = false;
  if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
    ctx.drawImage(bgImage, 0, 0, width, height);
  } else {
    ctx.fillStyle = '#0b101d';
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Season tint overlay
  ctx.fillStyle = SEASON_TINT[quarter] ?? SEASON_TINT[1];
  ctx.fillRect(0, 0, width, height);

  // 3. Streetlamp halos
  const lampPulse = 0.72 + Math.sin(timeSec * 2.2) * 0.22;
  for (const lamp of streetLamps) {
    const lx = toX(lamp.x);
    const ly = toY(lamp.y);
    const r = 34 * spriteUnit * 0.45;
    const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, r);
    grad.addColorStop(0, `rgba(255, 204, 96, ${(0.24 * lampPulse).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(255, 175, 50, ${(0.08 * lampPulse).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 175, 50, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Thief stealth perimeter zones (when Thief active)
  for (const tz of thiefZones) {
    const tx = toX(tz.x);
    const ty = toY(tz.y);
    const pulse = 0.55 + Math.sin(timeSec * 4) * 0.3;
    ctx.strokeStyle =
      tz.alert >= 50
        ? `rgba(244, 63, 94, ${pulse.toFixed(2)})`
        : `rgba(192, 132, 252, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(tx, ty, 38, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 5. Auto-walk breadcrumb path & ground destination ring
  if (walkPathPoints.length >= 2 && walkDestPoint) {
    ctx.save();
    ctx.strokeStyle = 'rgba(42, 232, 220, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -timeSec * 26;
    ctx.beginPath();
    ctx.moveTo(toX(walkPathPoints[0][0]), toY(walkPathPoints[0][1]));
    for (let i = 1; i < walkPathPoints.length; i++) {
      ctx.lineTo(toX(walkPathPoints[i][0]), toY(walkPathPoints[i][1]));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const rx = toX(walkDestPoint[0]);
    const ry = toY(walkDestPoint[1]);
    const ringR = 8 + Math.sin(timeSec * 6) * 3;
    ctx.strokeStyle = '#2ae8dc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(rx, ry, ringR * 1.35, ringR * 0.7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Road traffic vehicles (strictly bounded within viewport cull)
  if (roadNet) {
    for (const v of vehicles) {
      const { x, y, angleDeg } = getVehicleRenderCoords(v, roadNet);
      const vx = toX(x);
      const vy = toY(y);
      ctx.save();
      ctx.translate(vx, vy);
      ctx.rotate((angleDeg * Math.PI) / 180);

      const bw = (v.kind === 'van' ? 7.4 : 6.2) * spriteUnit;
      const bh = 3.2 * spriteUnit;

      // Headlight beam
      const hGrad = ctx.createLinearGradient(bw * 0.5, 0, bw * 0.5 + 16, 0);
      hGrad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
      hGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.moveTo(bw * 0.4, -bh * 0.35);
      ctx.lineTo(bw * 0.4 + 16, -bh * 0.9);
      ctx.lineTo(bw * 0.4 + 16, bh * 0.9);
      ctx.lineTo(bw * 0.4, bh * 0.35);
      ctx.closePath();
      ctx.fill();

      // Car body
      ctx.fillStyle = v.color;
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
      // Windshield
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bw * 0.05, -bh * 0.35, bw * 0.25, bh * 0.7);
      // Taillight glow
      ctx.fillStyle = '#ff3e8a';
      ctx.fillRect(-bw * 0.5 - 1.5, -bh * 0.35, 2, bh * 0.7);
      ctx.restore();
    }

    // Patrol Police Cruiser
    if (showPolicePatrol && policeCar) {
      const pc = getVehicleRenderCoords(policeCar, roadNet);
      drawPoliceCruiser(ctx, toX(pc.x), toY(pc.y), spriteUnit, timeSec);
    }
  }

  if (parkedCopPoint) {
    drawPoliceCruiser(
      ctx,
      toX(parkedCopPoint[0]),
      toY(parkedCopPoint[1] + 5.5),
      spriteUnit,
      timeSec,
    );
  }

  // 7. Y-sorted character & object drawables (walkers, NPCs, trash piles, hero)
  interface DrawItem {
    y: number;
    draw: () => void;
  }
  const drawables: DrawItem[] = [];

  if (roadNet) {
    for (const w of walkers) {
      const wc = getWalkerRenderCoords(w, roadNet);
      const wx = toX(wc.x);
      const wy = toY(wc.y);
      drawables.push({
        y: wy,
        draw: () => {
          drawPixelPerson(ctx, wx, wy, {
            scalePx: spriteUnit * 0.56,
            shirt: w.color,
            coat: w.color,
            trim: '#f8fafc',
            facing: wc.facingLeft ? 'left' : 'right',
            walkPhase: timeSec * 10 + w.progress,
            isMoving: w.pauseTimer <= 0,
            wealthTier: 1,
            isNpc: true,
          });
        },
      });
    }
  }

  for (const node of trashNodes) {
    const nx = toX(node.x);
    const ny = toY(node.y);
    const isNear = nearby?.kind === 'trash' && nearby.trash.id === node.id;
    drawables.push({
      y: ny,
      draw: () => {
        const pulseR = (isNear ? 12 : 9) + Math.sin(timeSec * 5) * 2;
        ctx.fillStyle = isNear ? 'rgba(74, 222, 128, 0.36)' : 'rgba(74, 222, 128, 0.2)';
        ctx.beginPath();
        ctx.ellipse(nx, ny, pulseR, pulseR * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#14532d';
        ctx.fillRect(nx - 6, ny - 9, 12, 10);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(nx - 6, ny - 9, 12, 10);
        ctx.fillStyle = '#dcfce7';
        ctx.font = 'bold 9px "Fusion Pixel 12px", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(node.label, nx, ny - 13);
      },
    });
  }

  for (const wn of worldNpcs) {
    const nx = toX(wn.x);
    const ny = toY(wn.y);
    const isNear = nearby?.kind === 'npc' && nearby.worldNpc.npc.id === wn.npc.id;
    drawables.push({
      y: ny,
      draw: () => {
        drawPixelPerson(ctx, nx, ny, {
          scalePx: spriteUnit * 0.85,
          shirt: wn.shirtColor,
          coat: wn.shirtColor,
          trim: wn.accentColor,
          facing: 'down',
          walkPhase: timeSec * 2 + nx * 0.1,
          isMoving: false,
          wealthTier: 1,
          isNpc: true,
          highlightColor: isNear ? '#fbbf24' : undefined,
        });
        const shortName = wn.npc.name.split('（')[0];
        ctx.font = 'bold 10px "Fusion Pixel 12px", sans-serif';
        const tw = ctx.measureText(shortName).width + 10;
        ctx.fillStyle = isNear ? 'rgba(69, 26, 3, 0.94)' : 'rgba(11, 15, 26, 0.86)';
        ctx.fillRect(nx - tw / 2, ny - spriteUnit * 16.5, tw, 13);
        ctx.strokeStyle = isNear ? '#fbbf24' : wn.accentColor;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(nx - tw / 2, ny - spriteUnit * 16.5, tw, 13);
        ctx.fillStyle = isNear ? '#fef08a' : '#f1f5f9';
        ctx.textAlign = 'center';
        ctx.fillText(shortName, nx, ny - spriteUnit * 16.5 + 10);
      },
    });
  }

  // Hero Sprite
  const hx = toX(hero.x);
  const hy = toY(hero.y);
  drawables.push({
    y: hy,
    draw: () => {
      // Sprint dust puffs behind feet
      if (hero.isMoving) {
        const puffCount = hero.sprinting ? 3 : 1;
        for (let i = 0; i < puffCount; i++) {
          const offset = ((timeSec * 18 + i * 5) % 10) * 0.8;
          const dirX = hero.facing === 'left' ? 1 : hero.facing === 'right' ? -1 : 0;
          const dirY = hero.facing === 'up' ? 1 : hero.facing === 'down' ? -1 : 0;
          ctx.fillStyle = hero.sprinting ? 'rgba(255, 183, 3, 0.45)' : 'rgba(226, 232, 240, 0.35)';
          ctx.fillRect(hx + dirX * offset - 2, hy + dirY * offset * 0.4 - 2, 3, 3);
        }
      }

      if (hero.wealthTier === 3) {
        const auraR = 14 + Math.sin(timeSec * 4) * 2;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(hx, hy, auraR, auraR * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const coatColor =
        hero.wealthTier === 3
          ? '#111827'
          : hero.wealthTier === 2
            ? '#1e293b'
            : hero.wealthTier === 1
              ? hero.accentColor
              : '#334155';

      drawPixelPerson(ctx, hx, hy, {
        scalePx: spriteUnit * 1.04,
        shirt: hero.wealthTier >= 2 ? '#f8fafc' : '#1e2538',
        coat: coatColor,
        trim: hero.wealthTier === 3 ? '#fbbf24' : hero.wealthTier === 2 ? '#ef4444' : hero.accentColor,
        facing: hero.facing,
        walkPhase: hero.isMoving ? timeSec * (hero.sprinting ? 18 : 11.5) : timeSec * 2.2,
        isMoving: hero.isMoving,
        wealthTier: hero.wealthTier,
        highlightColor: hero.sprinting ? '#fbbf24' : '#2ae8dc',
      });
    },
  });

  drawables.sort((a, b) => a.y - b.y);
  for (const item of drawables) {
    item.draw();
  }

  // 8. Rain streaks layer in screen space
  ctx.restore();
  if (rainy) {
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
    ctx.lineWidth = 1.2;
    const count = 56;
    const shift = (timeSec * 420) % height;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const rx = ((i * 97 + timeSec * 120) % (width + 80)) - 40;
      const ry = ((i * 73 + shift) % (height + 60)) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 24);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function drawPoliceCruiser(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  unit: number,
  timeSec: number,
) {
  const bw = 7.4 * unit;
  const bh = 3.8 * unit;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(-bw * 0.5 + 1, -bh * 0.5 + 1.5, bw, bh);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-bw * 0.12, -bh * 0.5, bw * 0.35, bh);

  const flashRed = Math.floor(timeSec * 6) % 2 === 0;
  ctx.fillStyle = flashRed ? '#ef4444' : '#38bdf8';
  ctx.fillRect(-bw * 0.14, -bh * 0.65, bw * 0.18, bh * 0.35);
  ctx.fillStyle = flashRed ? '#38bdf8' : '#ef4444';
  ctx.fillRect(bw * 0.04, -bh * 0.65, bw * 0.18, bh * 0.35);
  ctx.restore();
}

function clampMin(v: number, min: number): number {
  return v < min ? min : v;
}
