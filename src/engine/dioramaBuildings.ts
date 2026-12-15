import type { DayPhase, LocationDef, MapId, RoadNetworkDef } from '../types/game';
import { getLocationOpenStatus } from './worldClock';

export interface DioramaBuildingSpec {
  id: string;
  locationId: string;
  /** Bounds in 0..100 map percentage */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Y coordinate in map% used for Y-sorting (usually front ground line y2) */
  yAnchor: number;
  /** Visual extrusion height in map% above y1/y2 */
  heightPct: number;
  style:
    | 'harbor'
    | 'factory'
    | 'skyscraper'
    | 'plaza_fountain'
    | 'campus'
    | 'training'
    | 'old_town'
    | 'mall_left'
    | 'mall_right'
    | 'hospital'
    | 'police'
    | 'tenement'
    | 'night_market'
    | 'villa'
    | 'park_gazebo'
    | 'stadium'
    | 'apartment'
    | 'delivery'
    | 'club'
    | 'scrap'
    | 'tavern';
  wallColor: string;
  wallShade: string;
  roofColor: string;
  roofRim: string;
  neonColor: string;
  labelSign?: string;
}

export interface DioramaPropSpec {
  id: string;
  x: number;
  y: number;
  kind: 'sakura' | 'pine' | 'planter' | 'lamp' | 'arch' | 'lantern_post';
  heightPx: number;
  radiusPct: number;
}

export const DIORAMA_BUILDINGS: Record<MapId, DioramaBuildingSpec[]> = {
  business: [
    {
      id: 'b_dock',
      locationId: 'dock_suburb',
      x1: 2,
      y1: 5,
      x2: 26,
      y2: 15,
      yAnchor: 15,
      heightPct: 9,
      style: 'harbor',
      wallColor: '#1e3a5f',
      wallShade: '#0f2540',
      roofColor: '#334155',
      roofRim: '#38bdf8',
      neonColor: '#06b6d4',
      labelSign: '码头仓库',
    },
    {
      id: 'b_ind',
      locationId: 'industrial_park',
      x1: 12,
      y1: 20,
      x2: 29,
      y2: 35,
      yAnchor: 35,
      heightPct: 10,
      style: 'factory',
      wallColor: '#3f3f46',
      wallShade: '#27272a',
      roofColor: '#52525b',
      roofRim: '#fb923c',
      neonColor: '#f59e0b',
      labelSign: '智造工园',
    },
    {
      id: 'b_cbd_west',
      locationId: 'cbd_office',
      x1: 39,
      y1: 2,
      x2: 49,
      y2: 23,
      yAnchor: 23,
      heightPct: 16,
      style: 'skyscraper',
      wallColor: '#1e3a5f',
      wallShade: '#0f172a',
      roofColor: '#334155',
      roofRim: '#38bdf8',
      neonColor: '#2ae8dc',
      labelSign: 'CBD',
    },
    {
      id: 'b_cbd_east',
      locationId: 'cbd_office',
      x1: 52,
      y1: 3,
      x2: 63,
      y2: 23,
      yAnchor: 23,
      heightPct: 18,
      style: 'skyscraper',
      wallColor: '#172554',
      wallShade: '#090d16',
      roofColor: '#1e293b',
      roofRim: '#fbbf24',
      neonColor: '#fbbf24',
      labelSign: '金融塔',
    },
    {
      id: 'b_plaza_fountain',
      locationId: 'city_plaza',
      x1: 47,
      y1: 26.5,
      x2: 55,
      y2: 31.5,
      yAnchor: 31.5,
      heightPct: 4,
      style: 'plaza_fountain',
      wallColor: '#38bdf8',
      wallShade: '#0284c7',
      roofColor: '#7dd3fc',
      roofRim: '#e0f2fe',
      neonColor: '#2ae8dc',
    },
    {
      id: 'b_univ',
      locationId: 'university_town',
      x1: 73,
      y1: 5,
      x2: 86,
      y2: 28,
      yAnchor: 28,
      heightPct: 11,
      style: 'campus',
      wallColor: '#7c2d12',
      wallShade: '#431407',
      roofColor: '#b45309',
      roofRim: '#fde68a',
      neonColor: '#fbbf24',
      labelSign: '大学城',
    },
    {
      id: 'b_train',
      locationId: 'training_center',
      x1: 88,
      y1: 11,
      x2: 99,
      y2: 34,
      yAnchor: 34,
      heightPct: 10,
      style: 'training',
      wallColor: '#1e293b',
      wallShade: '#0f172a',
      roofColor: '#3b82f6',
      roofRim: '#93c5fd',
      neonColor: '#38bdf8',
      labelSign: '技能中心',
    },
    {
      id: 'b_oldtown',
      locationId: 'old_town',
      x1: 2,
      y1: 48,
      x2: 29,
      y2: 67,
      yAnchor: 67,
      heightPct: 10.5,
      style: 'old_town',
      wallColor: '#57534e',
      wallShade: '#292524',
      roofColor: '#44403c',
      roofRim: '#d6d3d1',
      neonColor: '#f59e0b',
      labelSign: '老城当铺',
    },
    {
      id: 'b_mall_l',
      locationId: 'commercial_street',
      x1: 38.5,
      y1: 48,
      x2: 47.5,
      y2: 67,
      yAnchor: 67,
      heightPct: 12.5,
      style: 'mall_left',
      wallColor: '#312e81',
      wallShade: '#1e1b4b',
      roofColor: '#4338ca',
      roofRim: '#ff3e8a',
      neonColor: '#ff3e8a',
      labelSign: '百货',
    },
    {
      id: 'b_mall_r',
      locationId: 'commercial_street',
      x1: 54.5,
      y1: 48,
      x2: 63.5,
      y2: 67,
      yAnchor: 67,
      heightPct: 12.5,
      style: 'mall_right',
      wallColor: '#1e293b',
      wallShade: '#0f172a',
      roofColor: '#0f766e',
      roofRim: '#2ae8dc',
      neonColor: '#2ae8dc',
      labelSign: '潮玩街',
    },
    {
      id: 'b_hosp',
      locationId: 'hospital',
      x1: 72.5,
      y1: 48,
      x2: 85.5,
      y2: 67,
      yAnchor: 67,
      heightPct: 12,
      style: 'hospital',
      wallColor: '#cbd5e1',
      wallShade: '#64748b',
      roofColor: '#e2e8f0',
      roofRim: '#ef4444',
      neonColor: '#4ade80',
      labelSign: '中心医院',
    },
    {
      id: 'b_police',
      locationId: 'police_station',
      x1: 88.5,
      y1: 48,
      x2: 99,
      y2: 67,
      yAnchor: 67,
      heightPct: 10.5,
      style: 'police',
      wallColor: '#1e3a8a',
      wallShade: '#172554',
      roofColor: '#1d4ed8',
      roofRim: '#93c5fd',
      neonColor: '#3b82f6',
      labelSign: '派出所',
    },
    {
      id: 'b_village',
      locationId: 'urban_village',
      x1: 2,
      y1: 80,
      x2: 29,
      y2: 96,
      yAnchor: 96,
      heightPct: 13.5,
      style: 'tenement',
      wallColor: '#475569',
      wallShade: '#1e293b',
      roofColor: '#1e40af',
      roofRim: '#fbbf24',
      neonColor: '#ffb703',
      labelSign: '城中村',
    },
    {
      id: 'b_market',
      locationId: 'night_market',
      x1: 39,
      y1: 81,
      x2: 64,
      y2: 96,
      yAnchor: 96,
      heightPct: 8.5,
      style: 'night_market',
      wallColor: '#7f1d1d',
      wallShade: '#450a0a',
      roofColor: '#dc2626',
      roofRim: '#fef08a',
      neonColor: '#ffb703',
      labelSign: '不夜食街',
    },
  ],
  living: [
    {
      id: 'l_villa',
      locationId: 'upscale_residence',
      x1: 3,
      y1: 5,
      x2: 30,
      y2: 29,
      yAnchor: 29,
      heightPct: 12,
      style: 'villa',
      wallColor: '#e2e8f0',
      wallShade: '#94a3b8',
      roofColor: '#92400e',
      roofRim: '#fbbf24',
      neonColor: '#fbbf24',
      labelSign: '御景华府',
    },
    {
      id: 'l_park_gazebo',
      locationId: 'park',
      x1: 51,
      y1: 14,
      x2: 60,
      y2: 22,
      yAnchor: 22,
      heightPct: 8,
      style: 'park_gazebo',
      wallColor: '#78350f',
      wallShade: '#451a03',
      roofColor: '#059669',
      roofRim: '#6ee7b7',
      neonColor: '#4ade80',
    },
    {
      id: 'l_stadium',
      locationId: 'stadium',
      x1: 75,
      y1: 8,
      x2: 96,
      y2: 28,
      yAnchor: 28,
      heightPct: 9.5,
      style: 'stadium',
      wallColor: '#334155',
      wallShade: '#1e293b',
      roofColor: '#991b1b',
      roofRim: '#fca5a5',
      neonColor: '#38bdf8',
      labelSign: '体育中心',
    },
    {
      id: 'l_lowres',
      locationId: 'low_residence',
      x1: 3,
      y1: 47,
      x2: 19.5,
      y2: 63.5,
      yAnchor: 63.5,
      heightPct: 11.5,
      style: 'apartment',
      wallColor: '#78716c',
      wallShade: '#44403c',
      roofColor: '#57534e',
      roofRim: '#cbd5e1',
      neonColor: '#fbbf24',
      labelSign: '幸福里',
    },
    {
      id: 'l_lowres_b',
      locationId: 'low_residence',
      x1: 25.5,
      y1: 35,
      x2: 37.5,
      y2: 51.5,
      yAnchor: 51.5,
      heightPct: 11,
      style: 'apartment',
      wallColor: '#64748b',
      wallShade: '#334155',
      roofColor: '#475569',
      roofRim: '#94a3b8',
      neonColor: '#2ae8dc',
    },
    {
      id: 'l_delivery',
      locationId: 'delivery_hub',
      x1: 44,
      y1: 60.5,
      x2: 55,
      y2: 68.5,
      yAnchor: 68.5,
      heightPct: 7.5,
      style: 'delivery',
      wallColor: '#0e7490',
      wallShade: '#155e75',
      roofColor: '#22d3ee',
      roofRim: '#fef08a',
      neonColor: '#2ae8dc',
      labelSign: '疾风驿站',
    },
    {
      id: 'l_club',
      locationId: 'club',
      x1: 76.5,
      y1: 41,
      x2: 97,
      y2: 64.5,
      yAnchor: 64.5,
      heightPct: 13.5,
      style: 'club',
      wallColor: '#3b0764',
      wallShade: '#1e1b4b',
      roofColor: '#581c87',
      roofRim: '#ff3e8a',
      neonColor: '#ff3e8a',
      labelSign: 'NEO CLUB',
    },
    {
      id: 'l_waste',
      locationId: 'waste_yard',
      x1: 5,
      y1: 73,
      x2: 33.5,
      y2: 94.5,
      yAnchor: 94.5,
      heightPct: 8.5,
      style: 'scrap',
      wallColor: '#3f6212',
      wallShade: '#1a2e05',
      roofColor: '#4d7c0f',
      roofRim: '#fde047',
      neonColor: '#4ade80',
      labelSign: '再生回收',
    },
    {
      id: 'l_bar',
      locationId: 'bar',
      x1: 58.5,
      y1: 74.5,
      x2: 79.5,
      y2: 91.5,
      yAnchor: 91.5,
      heightPct: 9.5,
      style: 'tavern',
      wallColor: '#7c2d12',
      wallShade: '#431407',
      roofColor: '#9a3412',
      roofRim: '#fbbf24',
      neonColor: '#ffb703',
      labelSign: '夜猫酒馆',
    },
  ],
};

export const DIORAMA_PROPS: Record<MapId, DioramaPropSpec[]> = {
  business: [
    { id: 'bp1', x: 35, y: 42.5, kind: 'lamp', heightPx: 30, radiusPct: 2.2 },
    { id: 'bp2', x: 68, y: 42.5, kind: 'lamp', heightPx: 30, radiusPct: 2.2 },
    { id: 'bp3', x: 35, y: 74, kind: 'lamp', heightPx: 30, radiusPct: 2.2 },
    { id: 'bp4', x: 68, y: 74, kind: 'lamp', heightPx: 30, radiusPct: 2.2 },
    { id: 'bp5', x: 51, y: 39.5, kind: 'lamp', heightPx: 30, radiusPct: 2.2 },
    { id: 'bt1', x: 71, y: 35, kind: 'sakura', heightPx: 34, radiusPct: 3.2 },
    { id: 'bt2', x: 93, y: 37.5, kind: 'pine', heightPx: 32, radiusPct: 3.0 },
    { id: 'bt3', x: 41, y: 34, kind: 'sakura', heightPx: 32, radiusPct: 3.0 },
    { id: 'bt4', x: 60, y: 34, kind: 'sakura', heightPx: 32, radiusPct: 3.0 },
    { id: 'bt5', x: 70.5, y: 66, kind: 'pine', heightPx: 32, radiusPct: 3.0 },
    { id: 'bt6', x: 68, y: 88, kind: 'lantern_post', heightPx: 30, radiusPct: 2.4 },
    { id: 'bt7', x: 34, y: 88, kind: 'lantern_post', heightPx: 30, radiusPct: 2.4 },
  ],
  living: [
    { id: 'lp1', x: 34, y: 22, kind: 'lamp', heightPx: 30, radiusPct: 2.2 },
    { id: 'lp2', x: 19.5, y: 69, kind: 'lamp', heightPx: 30, radiusPct: 2.2 },
    { id: 'lp3', x: 41, y: 83, kind: 'lamp', heightPx: 30, radiusPct: 2.2 },
    { id: 'lp4', x: 70, y: 64.5, kind: 'lamp', heightPx: 30, radiusPct: 2.2 },
    { id: 'lp5', x: 74.5, y: 49, kind: 'lamp', heightPx: 30, radiusPct: 2.2 },
    { id: 'lt1', x: 44, y: 18, kind: 'sakura', heightPx: 36, radiusPct: 3.2 },
    { id: 'lt2', x: 65, y: 18, kind: 'sakura', heightPx: 36, radiusPct: 3.2 },
    { id: 'lt3', x: 47, y: 28, kind: 'pine', heightPx: 34, radiusPct: 3.0 },
    { id: 'lt4', x: 66, y: 30, kind: 'sakura', heightPx: 34, radiusPct: 3.0 },
    { id: 'lt5', x: 31, y: 31, kind: 'sakura', heightPx: 32, radiusPct: 3.0 },
    { id: 'lt6', x: 75, y: 69, kind: 'lantern_post', heightPx: 30, radiusPct: 2.4 },
    { id: 'lt7', x: 52, y: 80, kind: 'pine', heightPx: 32, radiusPct: 3.0 },
  ],
};

/**
 * Bake the rich oblique HD-2D street, plaza, grass meadow, harbor water & raised sidewalk floor once per resize/map.
 */
export function bakeDioramaGround(
  mapId: MapId,
  width: number,
  height: number,
  roadNet?: RoadNetworkDef,
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(width));
  off.height = Math.max(1, Math.round(height));
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  const toX = (p: number) => (p / 100) * off.width;
  const toY = (p: number) => (p / 100) * off.height;

  // 1. Base rich soil / midnight asphalt terrain
  ctx.fillStyle = mapId === 'business' ? '#141926' : '#121c1d';
  ctx.fillRect(0, 0, off.width, off.height);

  // Subtle pixel cobblestone checkerboard micro-texture
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  const tile = 16;
  for (let y = 0; y < off.height; y += tile) {
    for (let x = ((y / tile) % 2) * tile; x < off.width; x += tile * 2) {
      ctx.fillRect(x, y, tile, tile);
    }
  }

  // 2. District terrain pads (water, lawns, stone plazas, sports track)
  if (mapId === 'business') {
    // Harbor water basin top-left
    const waterGrad = ctx.createLinearGradient(0, 0, toX(31), toY(18));
    waterGrad.addColorStop(0, '#071c33');
    waterGrad.addColorStop(1, '#0d2e4d');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, 0, toX(30), toY(18));
    // Timber harbor pier deck
    ctx.fillStyle = '#4a3525';
    ctx.fillRect(toX(2), toY(13), toX(25), toY(5));
    ctx.fillStyle = '#2d1e14';
    for (let px = 3; px < 26; px += 2) {
      ctx.fillRect(toX(px), toY(13), 2, toY(5));
    }

    // CBD marble civic plaza (center-top)
    ctx.fillStyle = '#232b42';
    ctx.fillRect(toX(37), toY(23), toX(28), toY(14));
    ctx.strokeStyle = '#38bdf8';
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2;
    ctx.strokeRect(toX(38), toY(24), toX(26), toY(12));
    ctx.globalAlpha = 1;

    // University manicured green campus
    ctx.fillStyle = '#183629';
    ctx.fillRect(toX(72), toY(2), toX(27), toY(35));
    // Track oval on east side
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = Math.max(4, off.width * 0.008);
    ctx.beginPath();
    ctx.ellipse(toX(93), toY(20), toX(4.5), toY(7), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Old town brick alley & Commercial street warm pavers
    ctx.fillStyle = '#262028';
    ctx.fillRect(toX(2), toY(47), toX(28), toY(21));
    ctx.fillStyle = '#1f2336';
    ctx.fillRect(toX(37), toY(47), toX(28), toY(21));

    // Hospital clean lawn & Police concrete apron
    ctx.fillStyle = '#182b2e';
    ctx.fillRect(toX(72), toY(47), toX(15), toY(21));

    // Urban village & Night market warm street mats
    ctx.fillStyle = '#2a1c22';
    ctx.fillRect(toX(37), toY(79), toX(28), toY(19));
  } else {
    // Living map: Upscale villa manicured green estate
    ctx.fillStyle = '#17382b';
    ctx.fillRect(toX(1), toY(2), toX(31), toY(29));
    // Turquoise villa pool
    ctx.fillStyle = '#0891b2';
    ctx.fillRect(toX(14), toY(19), toX(8), toY(5));

    // Central park meadow & scenic pond
    ctx.fillStyle = '#1a422d';
    ctx.fillRect(toX(38), toY(4), toX(32), toY(32));
    ctx.fillStyle = '#0e4a6b';
    ctx.beginPath();
    ctx.ellipse(toX(49), toY(21), toX(7.5), toY(5), 0, 0, Math.PI * 2);
    ctx.fill();

    // Athletics stadium crimson track & emerald pitch
    ctx.fillStyle = '#19352a';
    ctx.fillRect(toX(73), toY(4), toX(25), toY(30));
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(toX(85.5), toY(18), toX(9), toY(9.5), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.ellipse(toX(85.5), toY(18), toX(6), toY(6), 0, 0, Math.PI * 2);
    ctx.fill();

    // Waste yard earth/steel & Nightlife bar/club courtyard
    ctx.fillStyle = '#24231b';
    ctx.fillRect(toX(3), toY(72), toX(31), toY(24));
    ctx.fillStyle = '#231630';
    ctx.fillRect(toX(75), toY(40), toX(24), toY(26));
    ctx.fillStyle = '#291e1a';
    ctx.fillRect(toX(57), toY(74), toX(24), toY(20));
  }

  // 3. Raised Concrete Sidewalks along walkEdges (with 3D beveled curb drop!)
  if (roadNet) {
    const sidewalkW = Math.max(18, off.width * 0.025);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Shadow curb drop underneath sidewalks
    ctx.strokeStyle = '#070b14';
    ctx.lineWidth = sidewalkW + 5;
    for (const [u, v] of roadNet.walkEdges) {
      const a = roadNet.walkNodes[u];
      const b = roadNet.walkNodes[v];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(toX(a[0]), toY(a[1]) + 3);
      ctx.lineTo(toX(b[0]), toY(b[1]) + 3);
      ctx.stroke();
    }

    // Sidewalk stone surface
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = sidewalkW;
    for (const [u, v] of roadNet.walkEdges) {
      const a = roadNet.walkNodes[u];
      const b = roadNet.walkNodes[v];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(toX(a[0]), toY(a[1]));
      ctx.lineTo(toX(b[0]), toY(b[1]));
      ctx.stroke();
    }

    // Top sun-kissed sidewalk lip
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.22)';
    ctx.lineWidth = sidewalkW - 4;
    for (const [u, v] of roadNet.walkEdges) {
      const a = roadNet.walkNodes[u];
      const b = roadNet.walkNodes[v];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(toX(a[0]), toY(a[1]) - 1);
      ctx.lineTo(toX(b[0]), toY(b[1]) - 1);
      ctx.stroke();
    }

    // 4. Asphalt vehicle roads along carEdges
    const roadW = Math.max(28, off.width * 0.044);
    ctx.strokeStyle = '#111622';
    ctx.lineWidth = roadW + 4;
    for (const [u, v] of roadNet.carEdges) {
      const a = roadNet.carNodes[u];
      const b = roadNet.carNodes[v];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(toX(a[0]), toY(a[1]));
      ctx.lineTo(toX(b[0]), toY(b[1]));
      ctx.stroke();
    }

    ctx.strokeStyle = '#1e2433';
    ctx.lineWidth = roadW;
    for (const [u, v] of roadNet.carEdges) {
      const a = roadNet.carNodes[u];
      const b = roadNet.carNodes[v];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(toX(a[0]), toY(a[1]));
      ctx.lineTo(toX(b[0]), toY(b[1]));
      ctx.stroke();
    }

    // Crisp yellow dashed lane dividers
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.52)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    for (const [u, v] of roadNet.carEdges) {
      const a = roadNet.carNodes[u];
      const b = roadNet.carNodes[v];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(toX(a[0]), toY(a[1]));
      ctx.lineTo(toX(b[0]), toY(b[1]));
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  return off;
}

export function drawDioramaBuilding(
  ctx: CanvasRenderingContext2D,
  b: DioramaBuildingSpec,
  opts: {
    width: number;
    height: number;
    dayPhase: DayPhase;
    isOpen: boolean;
    heroPos: { x: number; y: number };
    bizStars: number;
    hasTrend: boolean;
    timeSec: number;
  },
): void {
  const { width, height, dayPhase, isOpen, heroPos, bizStars, hasTrend, timeSec } = opts;
  const x1 = (b.x1 / 100) * width;
  const x2 = (b.x2 / 100) * width;
  const y1 = (b.y1 / 100) * height;
  const y2 = (b.y2 / 100) * height;
  const w = Math.max(20, x2 - x1);
  const footH = Math.max(12, y2 - y1);
  const facadeH = Math.max(18, (b.heightPct / 100) * height);

  // Check Y-Sort Foreground Occlusion: if Hero stands behind building base (hero.y < yAnchor)
  // AND horizontally inside building visual footprint, turn building foreground semi-transparent!
  const heroPxX = (heroPos.x / 100) * width;
  const heroPxY = (heroPos.y / 100) * height;
  const roofTopY = y1 - facadeH;
  const isOccludingHero =
    heroPxY < y2 - 2 &&
    heroPxY >= roofTopY - 8 &&
    heroPxX >= x1 - 10 &&
    heroPxX <= x2 + 10;

  ctx.save();
  if (isOccludingHero) {
    ctx.globalAlpha = 0.42;
  }

  // Oblique ground cast shadow shifting with Sun / Moon time
  const shadowShiftX =
    dayPhase === 'dawn' ? -14 : dayPhase === 'dusk' ? 16 : dayPhase === 'night' ? 10 : 6;
  const shadowShiftY = dayPhase === 'day' ? 5 : 9;
  ctx.fillStyle = 'rgba(4, 6, 14, 0.45)';
  ctx.beginPath();
  ctx.moveTo(x1, y2);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x2 + shadowShiftX, y2 + shadowShiftY);
  ctx.lineTo(x1 + shadowShiftX, y2 + shadowShiftY);
  ctx.closePath();
  ctx.fill();

  const isLitTime = dayPhase === 'dusk' || dayPhase === 'night';
  const dimFactor = isOpen ? 1 : 0.45;

  // Special open park gazebo
  if (b.style === 'park_gazebo') {
    const cx = (x1 + x2) * 0.5;
    // Wooden pillars
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x1 + 6, y2 - facadeH, 5, facadeH);
    ctx.fillRect(x2 - 11, y2 - facadeH, 5, facadeH);
    // Pagoda-like pitched roof
    ctx.fillStyle = b.roofColor;
    ctx.beginPath();
    ctx.moveTo(x1 - 6, y2 - facadeH + 4);
    ctx.lineTo(cx, y1 - facadeH - 6);
    ctx.lineTo(x2 + 6, y2 - facadeH + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = b.roofRim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Fountain centerpiece
  if (b.style === 'plaza_fountain') {
    const cx = (x1 + x2) * 0.5;
    const cy = (y1 + y2) * 0.5;
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.52, footH * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, w * 0.42, footH * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    // Animated water jet spark
    const jet = 6 + Math.sin(timeSec * 6) * 2.5;
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(cx - 2, cy - 6 - jet, 4, jet + 4);
    ctx.restore();
    return;
  }

  // Stadium open-air stands + bright floodlights
  if (b.style === 'stadium') {
    ctx.fillStyle = b.wallShade;
    ctx.fillRect(x1, y2 - facadeH * 0.55, w, facadeH * 0.55);
    ctx.fillStyle = b.roofColor;
    ctx.fillRect(x1 - 3, y1 - facadeH * 0.4, w + 6, footH * 0.38);
    ctx.strokeStyle = b.roofRim;
    ctx.lineWidth = 2;
    ctx.strokeRect(x1 - 3, y1 - facadeH * 0.4, w + 6, footH * 0.38);
    ctx.restore();
    return;
  }

  // Standard 2.5D Oblique Extruded Block:
  // Front wall spans [x1..x2, (y2 - facadeH)..y2]
  // Rooftop slab spans [x1..x2, (y1 - facadeH)..(y2 - facadeH)]
  const frontTopY = y2 - facadeH;
  const roofBackY = y1 - facadeH;

  // Front vertical wall + right bevel shading
  ctx.fillStyle = b.wallColor;
  ctx.fillRect(x1, frontTopY, w, facadeH);
  ctx.fillStyle = b.wallShade;
  ctx.fillRect(x2 - Math.max(8, w * 0.16), frontTopY, Math.max(8, w * 0.16), facadeH);

  // Rooftop plane (elevated slab with recessed inner parapet, eaves trim & architectural roof props)
  const roofH = Math.max(10, frontTopY - roofBackY);
  ctx.fillStyle = b.roofColor;
  ctx.fillRect(x1, roofBackY, w, roofH);

  // Recessed interior gravel/tile deck inside parapet wall
  if (w > 28 && roofH > 16) {
    ctx.fillStyle = 'rgba(10, 14, 26, 0.34)';
    ctx.fillRect(x1 + 5, roofBackY + 5, w - 10, roofH - 10);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x1 + 5, roofBackY + 5, w - 10, roofH - 10);
  }

  ctx.strokeStyle = b.roofRim;
  ctx.lineWidth = 2;
  ctx.strokeRect(x1, roofBackY, w, roofH);

  // Architectural roof specialization per style so every district reads clearly in diorama view
  if (b.style === 'villa' || b.style === 'campus' || b.style === 'old_town' || b.style === 'tavern') {
    // Pitched hip/gable ridge line + shingle ribs
    const ridgeY = roofBackY + roofH * 0.5;
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1 + 10, ridgeY);
    ctx.lineTo(x2 - 10, ridgeY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 1;
    for (let rx = x1 + 14; rx < x2 - 10; rx += 14) {
      ctx.beginPath();
      ctx.moveTo(rx, roofBackY + 4);
      ctx.lineTo(rx, frontTopY - 4);
      ctx.stroke();
    }
  } else if (b.style === 'skyscraper') {
    // Glass grid skylight & heli/beacon pad + spire
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x1 + w * 0.5, roofBackY + roofH * 0.5, Math.min(w, roofH) * 0.26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x1 + w * 0.5 - 2, roofBackY - 14, 3, 14);
    ctx.fillStyle = Math.floor(timeSec * 2) % 2 === 0 ? '#ef4444' : '#38bdf8';
    ctx.fillRect(x1 + w * 0.5 - 3, roofBackY - 16, 5, 4);
  } else if (b.style === 'hospital') {
    // Rooftop Red Cross helipad emblem
    const rcx = x1 + w * 0.5;
    const rcy = roofBackY + roofH * 0.5;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(rcx, rcy, Math.min(w, roofH) * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(rcx - 3, rcy - 9, 6, 18);
    ctx.fillRect(rcx - 9, rcy - 3, 18, 6);
  } else if (b.style === 'club') {
    // Neon rooftop lounge terrace, laser beam bar & VIP skylight
    ctx.strokeStyle = b.neonColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(x1 + 10, roofBackY + 9, w - 20, roofH - 18);
    ctx.fillStyle = isLitTime ? 'rgba(255, 62, 138, 0.28)' : 'rgba(168, 85, 247, 0.2)';
    ctx.fillRect(x1 + 14, roofBackY + 13, w - 28, roofH - 26);
  } else if (b.style === 'scrap' || b.style === 'factory' || b.style === 'harbor') {
    // Stacked industrial crates / corrugated sawtooth skylights
    const crateColors = ['#b91c1c', '#1d4ed8', '#d97706', '#047857'];
    for (let cx = x1 + 8, idx = 0; cx < x2 - 22; cx += 24, idx++) {
      ctx.fillStyle = crateColors[idx % crateColors.length];
      ctx.fillRect(cx, roofBackY + 7, 18, Math.min(12, roofH * 0.45));
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx, roofBackY + 7, 18, Math.min(12, roofH * 0.45));
    }
  } else if (b.style === 'tenement' || b.style === 'apartment') {
    // Clustered urban village AC condensers, blue tin sheds & rooftop water tanks
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(x1 + 10, roofBackY + 8, Math.max(16, w * 0.28), Math.min(16, roofH * 0.42));
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(x2 - 18, roofBackY + 14, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Parapet bevel line separating roof & front wall
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.fillRect(x1, frontTopY, w, 3);

  // Rooftop HVAC condensers
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x1 + 8, roofBackY + 5, 9, 6);
  if (w > 85) {
    ctx.fillRect(x1 + 22, roofBackY + 6, 8, 5);
  }
  if (b.style === 'night_market') {
    // Festive striped market awnings along front edge
    for (let sx = x1 + 4; sx < x2 - 14; sx += 18) {
      ctx.fillStyle = Math.floor(sx / 18) % 2 === 0 ? '#ef4444' : '#fbbf24';
      ctx.fillRect(sx, frontTopY + facadeH * 0.25, 14, 10);
    }
  } else if (b.style === 'club' || b.style === 'mall_left' || b.style === 'mall_right' || b.style === 'tavern') {
    // Colorful ground storefront awning
    ctx.fillStyle = b.neonColor;
    ctx.fillRect(x1 + 6, y2 - 11, w - 12, 6);
  }

  // Facade windows (day glass vs dusk/night warm/neon glow vs midnight closed)
  const cols = Math.max(2, Math.floor((w - 16) / 14));
  const rows = Math.max(1, Math.floor((facadeH - 12) / 13));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x1 + 9 + c * ((w - 18) / cols);
      const wy = frontTopY + 7 + r * 12;
      const litHash = (c * 7 + r * 13 + b.id.charCodeAt(0)) % 5 !== 0;
      if (isLitTime && isOpen && litHash) {
        ctx.fillStyle =
          b.style === 'club' || b.style === 'mall_left'
            ? '#ff75b5'
            : b.style === 'skyscraper' || b.style === 'training'
              ? '#67e8f9'
              : '#fde68a';
      } else if (!isOpen) {
        ctx.fillStyle = '#0f172a';
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      }
      ctx.fillRect(wx, wy, 7, 7);
    }
  }

  // Illuminated rooftop/facade pixel sign + Trend / Owned stars
  if (b.labelSign) {
    const signW = Math.min(w - 6, b.labelSign.length * 10 + 12);
    const signX = x1 + (w - signW) * 0.5;
    const signY = frontTopY - 8;
    ctx.fillStyle = 'rgba(9, 13, 24, 0.92)';
    ctx.fillRect(signX, signY, signW, 14);
    ctx.strokeStyle = isOpen ? b.neonColor : '#475569';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(signX, signY, signW, 14);
    ctx.fillStyle = isOpen ? '#fef08a' : '#94a3b8';
    ctx.globalAlpha *= dimFactor;
    ctx.font = 'bold 9px "Fusion Pixel 12px", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.labelSign, signX + signW * 0.5, signY + 10);
  }

  if (bizStars > 0 || hasTrend) {
    const badgeTxt = `${hasTrend ? '🔥' : ''}${'★'.repeat(Math.min(3, bizStars))}`;
    ctx.font = 'bold 10px "Fusion Pixel 12px", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(badgeTxt, x2 - 4, roofBackY + 12);
  }

  ctx.restore();
}

export function drawDioramaProp(
  ctx: CanvasRenderingContext2D,
  prop: DioramaPropSpec,
  opts: {
    width: number;
    height: number;
    dayPhase: DayPhase;
    heroPos: { x: number; y: number };
    timeSec: number;
  },
): void {
  const { width, height, dayPhase, heroPos, timeSec } = opts;
  const px = (prop.x / 100) * width;
  const py = (prop.y / 100) * height;
  const heroPxX = (heroPos.x / 100) * width;
  const heroPxY = (heroPos.y / 100) * height;

  const depthScale = 0.85 + (prop.y / 100) * 0.28;
  const h = prop.heightPx * depthScale;

  // Translucent crown occlusion if hero walks behind tree/lamp
  const isOccluding =
    heroPxY < py &&
    heroPxY >= py - h - 4 &&
    Math.abs(heroPxX - px) <= (prop.radiusPct / 100) * width + 6;

  ctx.save();
  if (isOccluding) ctx.globalAlpha = 0.42;

  // Soft ground oval shadow
  ctx.fillStyle = 'rgba(4, 6, 12, 0.52)';
  ctx.beginPath();
  ctx.ellipse(px + 3, py + 1, 9 * depthScale, 3.2 * depthScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const sway = Math.sin(timeSec * 1.8 + px * 0.05) * 1.3;

  if (prop.kind === 'sakura' || prop.kind === 'pine') {
    // Trunk
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(px - 2.5 * depthScale, py - h * 0.45, 5 * depthScale, h * 0.45);
    // Canopy puffs
    if (prop.kind === 'sakura') {
      ctx.fillStyle = dayPhase === 'night' ? '#831843' : '#f472b6';
      ctx.beginPath();
      ctx.arc(px + sway, py - h * 0.65, 11 * depthScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dayPhase === 'night' ? '#be185d' : '#fbcfe8';
      ctx.beginPath();
      ctx.arc(px - 4 * depthScale + sway, py - h * 0.72, 6 * depthScale, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = dayPhase === 'night' ? '#14532d' : '#22c55e';
      ctx.beginPath();
      ctx.moveTo(px + sway, py - h);
      ctx.lineTo(px - 11 * depthScale, py - h * 0.35);
      ctx.lineTo(px + 11 * depthScale, py - h * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Ornate streetlamp or night-market lantern post
    ctx.fillStyle = '#334155';
    ctx.fillRect(px - 1.5, py - h, 3, h);
    ctx.fillStyle = prop.kind === 'lantern_post' ? '#ef4444' : '#fde047';
    ctx.fillRect(px - 4, py - h - 4, 8, 6);
  }

  ctx.restore();
}

export function getLocationStatusListForBuildings(
  locations: LocationDef[],
  clockMinutes?: number,
): Map<string, boolean> {
  const m = new Map<string, boolean>();
  for (const l of locations) {
    m.set(l.id, getLocationOpenStatus(l, clockMinutes).open);
  }
  return m;
}
