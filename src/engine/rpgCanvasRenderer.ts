import type { DayPhase, MapId, RoadNetworkDef, TrashNode } from '../types/game';
import {
  bakeDioramaGround,
  DIORAMA_BUILDINGS,
  DIORAMA_PROPS,
  drawDioramaBuilding,
  drawDioramaProp,
} from './dioramaBuildings';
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
  dayPhase: DayPhase;
  rainy: boolean;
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
  locationOpenMap: Map<string, boolean>;
  locationTrendSet: Set<string>;
  locationBizStars: Map<string, number>;
}

const groundCache: {
  key: string;
  canvas: HTMLCanvasElement | null;
} = { key: '', canvas: null };

let blurBufferCanvas: HTMLCanvasElement | null = null;

function getDepthScale(pctY: number): number {
  return 0.85 + Math.max(0, Math.min(100, pctY)) * 0.0028;
}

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
  const bob = opts.isMoving
    ? Math.abs(Math.sin(opts.walkPhase)) * -1.5 * u
    : Math.sin(opts.walkPhase * 0.35) * 0.35 * u;
  const stride = opts.isMoving ? Math.sin(opts.walkPhase) * 1.15 * u : 0;

  // Soft diorama drop shadow
  ctx.fillStyle = 'rgba(4, 6, 12, 0.58)';
  ctx.beginPath();
  ctx.ellipse(px, py + 0.5 * u, 4.4 * u, 1.5 * u, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts.highlightColor) {
    ctx.strokeStyle = opts.highlightColor;
    ctx.lineWidth = Math.max(1.5, u * 0.58);
    ctx.beginPath();
    ctx.ellipse(px, py + 0.5 * u, 5.8 * u, 2.1 * u, 0, 0, Math.PI * 2);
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

  // Clothing stage
  if (opts.wealthTier === 0 && !opts.isNpc) {
    ctx.fillStyle = '#fef08a';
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

  if (!opts.isNpc && opts.wealthTier === 0) {
    ctx.fillStyle = opts.trim;
    ctx.fillRect(px - 2.8 * u, baseY - 13.3 * u, 5.6 * u, 1.2 * u);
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

export function renderRpgWorld(input: RpgRenderFrameInput): void {
  const {
    ctx,
    width,
    height,
    camTx,
    camTy,
    scale,
    timeSec,
    mapId,
    dayPhase,
    rainy,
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
    locationOpenMap,
    locationTrendSet,
    locationBizStars,
  } = input;

  // Bake or reuse offscreen diorama terrain slab
  const gKey = `${mapId}_${Math.round(width)}x${Math.round(height)}`;
  if (!groundCache.canvas || groundCache.key !== gKey) {
    groundCache.canvas = bakeDioramaGround(mapId, width, height, roadNet);
    groundCache.key = gKey;
  }

  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#070910';
  ctx.fillRect(0, 0, width, height);

  ctx.translate(camTx, camTy);
  ctx.scale(scale, scale);

  const toX = (pctX: number) => (pctX / 100) * width;
  const toY = (pctY: number) => (pctY / 100) * height;
  const baseUnit = Math.max(2.1, width / 360);

  // 1. Baked HD-2D Oblique Ground, Harbor, Lawns, Cobblestones & Sunken Roads
  if (groundCache.canvas) {
    ctx.drawImage(groundCache.canvas, 0, 0, width, height);
  }

  // Animated water shimmer ripples (business harbor & living park pond)
  ctx.fillStyle = 'rgba(125, 211, 252, 0.24)';
  if (mapId === 'business') {
    for (let i = 0; i < 7; i++) {
      const rx = toX(4 + ((i * 3.8 + timeSec * 1.1) % 24));
      const ry = toY(3 + (i % 4) * 2.4);
      ctx.fillRect(rx, ry, 14, 2);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const rx = toX(45 + ((i * 2.5 + timeSec * 0.9) % 8));
      const ry = toY(18.5 + (i % 3) * 1.8);
      ctx.fillRect(rx, ry, 10, 2);
    }
  }

  // Wet ground neon puddle reflections when rainy
  const buildings = DIORAMA_BUILDINGS[mapId] ?? [];
  if (rainy) {
    for (const b of buildings) {
      if (locationOpenMap.get(b.locationId) === false) continue;
      const cx = toX((b.x1 + b.x2) * 0.5);
      const ry = toY(b.y2 + 2.2);
      const puddleGrad = ctx.createRadialGradient(cx, ry, 2, cx, ry, 26);
      puddleGrad.addColorStop(0, `${b.neonColor}44`);
      puddleGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = puddleGrad;
      ctx.beginPath();
      ctx.ellipse(cx, ry, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Thief stealth zones & ground-click breadcrumb path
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
    ctx.ellipse(tx, ty, 38, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (walkPathPoints.length >= 2 && walkDestPoint) {
    ctx.save();
    ctx.strokeStyle = 'rgba(42, 232, 220, 0.78)';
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

  // 3. Road Traffic Vehicles
  if (roadNet) {
    for (const v of vehicles) {
      const { x, y, angleDeg } = getVehicleRenderCoords(v, roadNet);
      const vx = toX(x);
      const vy = toY(y);
      const dScale = getDepthScale(y);
      ctx.save();
      ctx.translate(vx, vy);
      ctx.rotate((angleDeg * Math.PI) / 180);

      const bw = (v.kind === 'van' ? 7.4 : 6.2) * baseUnit * dScale;
      const bh = 3.2 * baseUnit * dScale;

      if (dayPhase !== 'day') {
        const hGrad = ctx.createLinearGradient(bw * 0.5, 0, bw * 0.5 + 22, 0);
        hGrad.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
        hGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.moveTo(bw * 0.4, -bh * 0.35);
        ctx.lineTo(bw * 0.4 + 22, -bh * 1.15);
        ctx.lineTo(bw * 0.4 + 22, bh * 1.15);
        ctx.lineTo(bw * 0.4, bh * 0.35);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = v.color;
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bw * 0.05, -bh * 0.35, bw * 0.25, bh * 0.7);
      ctx.fillStyle = '#ff3e8a';
      ctx.fillRect(-bw * 0.5 - 1.5, -bh * 0.35, 2, bh * 0.7);
      ctx.restore();
    }

    if (showPolicePatrol && policeCar) {
      const pc = getVehicleRenderCoords(policeCar, roadNet);
      drawPoliceCruiser(ctx, toX(pc.x), toY(pc.y), baseUnit * getDepthScale(pc.y), timeSec);
    }
  }

  if (parkedCopPoint) {
    drawPoliceCruiser(
      ctx,
      toX(parkedCopPoint[0]),
      toY(parkedCopPoint[1] + 5.2),
      baseUnit * getDepthScale(parkedCopPoint[1]),
      timeSec,
    );
  }

  // 4. Unified Y-Sort Pass (2.5D Buildings + Trees + Lamps + Walkers + NPCs + Trash + Hero)
  interface DrawItem {
    y: number;
    draw: () => void;
  }
  const drawables: DrawItem[] = [];

  for (const b of buildings) {
    drawables.push({
      y: toY(b.yAnchor),
      draw: () => {
        drawDioramaBuilding(ctx, b, {
          width,
          height,
          dayPhase,
          isOpen: locationOpenMap.get(b.locationId) ?? true,
          heroPos: { x: hero.x, y: hero.y },
          bizStars: locationBizStars.get(b.locationId) ?? 0,
          hasTrend: locationTrendSet.has(b.locationId),
          timeSec,
        });
      },
    });
  }

  for (const prop of DIORAMA_PROPS[mapId] ?? []) {
    drawables.push({
      y: toY(prop.y),
      draw: () => {
        drawDioramaProp(ctx, prop, {
          width,
          height,
          dayPhase,
          heroPos: { x: hero.x, y: hero.y },
          timeSec,
        });
      },
    });
  }

  if (roadNet) {
    for (const w of walkers) {
      const wc = getWalkerRenderCoords(w, roadNet);
      const wx = toX(wc.x);
      const wy = toY(wc.y);
      const dScale = getDepthScale(wc.y);
      drawables.push({
        y: wy,
        draw: () => {
          drawPixelPerson(ctx, wx, wy, {
            scalePx: baseUnit * 0.56 * dScale,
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
    const dScale = getDepthScale(wn.y);
    const isNear = nearby?.kind === 'npc' && nearby.worldNpc.npc.id === wn.npc.id;
    drawables.push({
      y: ny,
      draw: () => {
        drawPixelPerson(ctx, nx, ny, {
          scalePx: baseUnit * 0.88 * dScale,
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
        const nameY = ny - baseUnit * 16.5 * dScale;
        ctx.fillStyle = isNear ? 'rgba(69, 26, 3, 0.94)' : 'rgba(11, 15, 26, 0.88)';
        ctx.fillRect(nx - tw / 2, nameY, tw, 13);
        ctx.strokeStyle = isNear ? '#fbbf24' : wn.accentColor;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(nx - tw / 2, nameY, tw, 13);
        ctx.fillStyle = isNear ? '#fef08a' : '#f1f5f9';
        ctx.textAlign = 'center';
        ctx.fillText(shortName, nx, nameY + 10);
      },
    });
  }

  // Hero Sprite with vertical perspective scaling
  const hx = toX(hero.x);
  const hy = toY(hero.y);
  const heroDepth = getDepthScale(hero.y);
  drawables.push({
    y: hy,
    draw: () => {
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
        const auraR = 14 * heroDepth + Math.sin(timeSec * 4) * 2;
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
        scalePx: baseUnit * 1.06 * heroDepth,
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

  // 5. Day/Night Grading Pass + Additive HD-2D Bloom Lighting Cones
  if (dayPhase === 'night') {
    ctx.fillStyle = 'rgba(8, 12, 34, 0.42)';
    ctx.fillRect(0, 0, width, height);
  } else if (dayPhase === 'dusk') {
    const duskGrad = ctx.createLinearGradient(0, 0, 0, height);
    duskGrad.addColorStop(0, 'rgba(139, 92, 246, 0.16)');
    duskGrad.addColorStop(1, 'rgba(249, 115, 22, 0.18)');
    ctx.fillStyle = duskGrad;
    ctx.fillRect(0, 0, width, height);
  } else if (dayPhase === 'dawn') {
    const dawnGrad = ctx.createLinearGradient(0, 0, width, height);
    dawnGrad.addColorStop(0, 'rgba(56, 189, 248, 0.11)');
    dawnGrad.addColorStop(1, 'rgba(253, 186, 116, 0.09)');
    ctx.fillStyle = dawnGrad;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = 'rgba(254, 249, 195, 0.04)';
    ctx.fillRect(0, 0, width, height);
  }

  // Additive Bloom Light Pools (streetlamps, open neon storefronts & trend rings)
  const bloomIntensity = dayPhase === 'night' ? 1.0 : dayPhase === 'dusk' ? 0.68 : 0.25;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lampPulse = 0.85 + Math.sin(timeSec * 2.4) * 0.15;
  for (const lamp of streetLamps) {
    const lx = toX(lamp.x);
    const ly = toY(lamp.y);
    const rad = 52 * lampPulse;
    const grad = ctx.createRadialGradient(lx, ly - 10, 2, lx, ly - 10, rad);
    grad.addColorStop(0, `rgba(255, 210, 110, ${(0.34 * bloomIntensity).toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(251, 146, 60, ${(0.12 * bloomIntensity).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lx, ly - 10, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const b of buildings) {
    if (locationOpenMap.get(b.locationId) === false) continue;
    const bx = toX((b.x1 + b.x2) * 0.5);
    const by = toY(b.y2 - 2);
    const rad = Math.max(36, (toX(b.x2) - toX(b.x1)) * 0.55);
    const grad = ctx.createRadialGradient(bx, by, 3, bx, by, rad);
    const alphaMain = (0.24 * bloomIntensity).toFixed(2);
    grad.addColorStop(0, `${b.neonColor}${Math.round(Number(alphaMain) * 255).toString(16).padStart(2, '0')}`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Drifting Dawn / Rain Mist wisps
  if (rainy || dayPhase === 'dawn') {
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const mx = ((timeSec * (14 + i * 3) + i * 240) % (width + 240)) - 120;
      const my = ((i * 127 + 60) % (height * 0.85)) + 30;
      const mist = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
      mist.addColorStop(0, rainy ? 'rgba(186, 230, 253, 0.08)' : 'rgba(224, 242, 254, 0.06)');
      mist.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mist;
      ctx.fillRect(mx - 130, my - 55, 260, 110);
    }
    ctx.restore();
  }

  ctx.restore();

  // 6. Screen-space Rain Streaks & Tilt-Shift Miniature Depth-of-Field (景深虚化)
  if (rainy) {
    ctx.save();
    ctx.strokeStyle = 'rgba(147, 217, 255, 0.34)';
    ctx.lineWidth = 1.25;
    const count = 64;
    const shift = (timeSec * 440) % height;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const rx = ((i * 97 + timeSec * 130) % (width + 80)) - 40;
      const ry = ((i * 73 + shift) % (height + 60)) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 26);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Tilt-Shift Soft Blur Bands (top & bottom ~12% miniature optic blur + edge vignette)
  applyTiltShiftDoF(ctx, width, height);
}

function applyTiltShiftDoF(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  const bw = Math.max(64, Math.floor(width * 0.25));
  const bh = Math.max(36, Math.floor(height * 0.25));
  if (!blurBufferCanvas) {
    blurBufferCanvas = document.createElement('canvas');
  }
  if (blurBufferCanvas.width !== bw || blurBufferCanvas.height !== bh) {
    blurBufferCanvas.width = bw;
    blurBufferCanvas.height = bh;
  }
  const bCtx = blurBufferCanvas.getContext('2d');
  if (!bCtx) return;

  // Downsample top & bottom strips -> upsampling softly with bilinear smoothing yields cheap miniature tilt-shift blur
  bCtx.clearRect(0, 0, bw, bh);
  bCtx.drawImage(ctx.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height, 0, 0, bw, bh);

  const bandTop = Math.round(height * 0.14);
  const bandBotStart = Math.round(height * 0.85);

  ctx.save();
  ctx.imageSmoothingEnabled = true;

  ctx.globalAlpha = 0.42;
  ctx.drawImage(
    blurBufferCanvas,
    0,
    0,
    bw,
    Math.max(1, Math.round(bh * 0.14)),
    0,
    0,
    width,
    bandTop,
  );
  ctx.drawImage(
    blurBufferCanvas,
    0,
    Math.max(0, Math.round(bh * 0.85)),
    bw,
    Math.max(1, bh - Math.round(bh * 0.85)),
    0,
    bandBotStart,
    width,
    height - bandBotStart,
  );

  // Delicate warm/cool edge miniature vignette
  const topGrad = ctx.createLinearGradient(0, 0, 0, bandTop * 1.25);
  topGrad.addColorStop(0, 'rgba(6, 9, 18, 0.36)');
  topGrad.addColorStop(1, 'rgba(6, 9, 18, 0)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, bandTop * 1.25);

  const botGrad = ctx.createLinearGradient(0, bandBotStart * 0.96, 0, height);
  botGrad.addColorStop(0, 'rgba(6, 9, 18, 0)');
  botGrad.addColorStop(1, 'rgba(6, 9, 18, 0.42)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, bandBotStart * 0.96, width, height - bandBotStart * 0.96);

  ctx.restore();
}
