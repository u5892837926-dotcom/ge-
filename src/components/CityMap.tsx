import React, { useEffect, useRef, useState } from 'react';
import type {
  CareerId,
  GameConfigBundle,
  GameState,
  LocationDef,
  MapId,
  QuarterlyActionType,
  SkillKey,
} from '../types/game';
import { pixelAudio } from '../engine/audio';
import { getCareerState } from '../engine/careerEngine';
import { formatMoney, getAgeAndQuarter } from '../engine/formatters';
import {
  buildAdjacency,
  createAmbientTraffic,
  distPct,
  findHeroWalkPath,
  getVehicleRenderCoords,
  getWalkerRenderCoords,
  samplePolylineAtDist,
  stepAmbientTraffic,
  type AmbientVehicleState,
  type AmbientWalkerState,
  type Point2D,
} from '../engine/roadGraph';
import { type AnimationSpeed } from '../engine/settings';
import { getEffectiveEnergyMax } from '../engine/stressEngine';
import {
  getLocationActionBadges,
  getWealthStage,
  isRainyQuarter,
} from '../engine/visualMeta';
import {
  AmbientWalkerSprite,
  BusinessBuildingSprite,
  DistrictBadgeIcon,
  PoliceCarSprite,
  ProtagonistSprite,
} from './MapIcons';
import { LocationPanel } from './LocationPanel';

interface CityMapProps {
  state: GameState;
  config: GameConfigBundle;
  animationSpeed: AnimationSpeed;
  isMapActive: boolean;
  onSwitchMap: (mapId: MapId) => void;
  onMoveToLocation: (locationId: string, mapId: MapId) => void;
  onStartRoute: (routeId: string) => void;
  onUpgradeRoute: (instanceId: string, targetRouteId: string) => void;
  onOpenBranch: (instanceId: string) => void;
  onAcquireCompetitor: (instanceId: string) => void;
  onHireStaff: (instanceId: string, kind: 'normal' | 'elite') => void;
  onDismissStaff: (instanceId: string) => void;
  onLiquidate: (instanceId: string) => void;
  onLaunder: (instanceId: string, amount: number) => void;
  onRecruitScapegoat: () => void;
  onBuildUmbrella: () => void;
  onRunAway: () => void;
  onProceedToAction: () => void;
  onPerformAction: (
    action: QuarterlyActionType,
    opts?: { skillId?: SkillKey; withProtection?: boolean },
  ) => void;
  onPerformPartTime: (jobId: string) => void;
  onFinishQuarterActions: () => void;
  onAutoAdvance: () => void;
  onNpcInteract: (npcId: string, optionId: string) => void;
  onUnlockCareer: (careerId: CareerId, locationId: string) => void;
  onSwitchCareer: (careerId: CareerId) => void;
  onThiefWork: (locationId: string) => void;
  onSecurityWork: (locationId: string) => void;
  onDeliveryWork: (targetZone: 'low_residence' | 'upscale_residence') => void;
  onSellCategories: (mode: 'fence' | 'waste') => void;
  onBuyItem: (itemId: string) => void;
  onCollectTrash: (nodeId: string) => void;
  onOpenProfile: (tab?: 'overview' | 'skills' | 'businesses' | 'bag' | 'career') => void;
  onToggleLogsDrawer?: () => void;
  focusLocationRequest?: { locationId: string; mapId: MapId; seq: number } | null;
}

const SEASON_THEMES: Record<number, { name: string; className: string }> = {
  1: { name: '春夜·湿润霓虹', className: 'season-q1' },
  2: { name: '夏夜·炽热霓虹', className: 'season-q2' },
  3: { name: '秋夜·琥珀街灯', className: 'season-q3' },
  4: { name: '冬夜·冷冽深巷', className: 'season-q4' },
};

const NEON_SIGNS_BY_MAP: Record<MapId, Array<{ id: string; left: string; top: string; color: string }>> = {
  business: [
    { id: 'bn1', left: '43%', top: '53%', color: '#ff3e8a' },
    { id: 'bn2', left: '57%', top: '52%', color: '#2ae8dc' },
    { id: 'bn3', left: '51%', top: '31%', color: '#ffb703' },
    { id: 'bn4', left: '58%', top: '88%', color: '#ff3e8a' },
    { id: 'bn5', left: '16%', top: '87%', color: '#4ade80' },
  ],
  living: [
    { id: 'ln1', left: '84%', top: '53%', color: '#a855f7' },
    { id: 'ln2', left: '92%', top: '56%', color: '#ff3e8a' },
    { id: 'ln3', left: '62%', top: '82%', color: '#2ae8dc' },
    { id: 'ln4', left: '72%', top: '80%', color: '#ffb703' },
    { id: 'ln5', left: '48%', top: '57%', color: '#38bdf8' },
  ],
};

const STREET_LAMPS_BY_MAP: Record<MapId, Array<{ id: string; left: string; top: string }>> = {
  business: [
    { id: 'bl1', left: '34%', top: '42.5%' },
    { id: 'bl2', left: '68%', top: '42.5%' },
    { id: 'bl3', left: '34%', top: '73.5%' },
    { id: 'bl4', left: '68%', top: '73.5%' },
    { id: 'bl5', left: '51%', top: '39.5%' },
  ],
  living: [
    { id: 'll1', left: '34%', top: '22%' },
    { id: 'll2', left: '19.5%', top: '69%' },
    { id: 'll3', left: '41%', top: '83%' },
    { id: 'll4', left: '70%', top: '64.5%' },
    { id: 'll5', left: '74.5%', top: '49%' },
  ],
};

export const CityMap: React.FC<CityMapProps> = ({
  state,
  config,
  animationSpeed,
  isMapActive,
  onSwitchMap,
  onMoveToLocation,
  onStartRoute,
  onUpgradeRoute,
  onOpenBranch,
  onAcquireCompetitor,
  onHireStaff,
  onDismissStaff,
  onLiquidate,
  onLaunder,
  onRecruitScapegoat,
  onBuildUmbrella,
  onRunAway,
  onProceedToAction,
  onPerformAction,
  onPerformPartTime,
  onFinishQuarterActions,
  onAutoAdvance,
  onNpcInteract,
  onUnlockCareer,
  onSwitchCareer,
  onThiefWork,
  onSecurityWork,
  onDeliveryWork,
  onSellCategories,
  onBuyItem,
  onCollectTrash,
  onOpenProfile,
  onToggleLogsDrawer,
  focusLocationRequest,
}) => {
  const effectiveEnergyMax = getEffectiveEnergyMax(state, config);
  const origin = config.origins.find((o) => o.id === state.originId);
  const cs = getCareerState(state);
  const wealthStage = getWealthStage(state);

  const activeMapId: MapId = state.activeMapId ?? origin?.startMapId ?? 'business';
  const roadNet = config.roads?.[activeMapId];
  const mapLocations = config.locations.filter((l) => l.mapId === activeMapId);
  const rememberedLocId =
    state.mapLocations?.[activeMapId] ??
    state.currentLocationId ??
    mapLocations[0]?.id ??
    'urban_village';
  const currentLocation =
    mapLocations.find((l) => l.id === rememberedLocId) ?? mapLocations[0];

  const [isMoving, setIsMoving] = useState(false);
  const [heroFacingLeft, setHeroFacingLeft] = useState(false);
  const [openLocId, setOpenLocId] = useState<string | null>(null);
  const [hoveredLocId, setHoveredLocId] = useState<string | null>(null);
  const [mapImgFailed, setMapImgFailed] = useState(false);
  const [slideDir, setSlideDir] = useState<'from-left' | 'from-right' | ''>('');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });

  // DOM refs for 60fps requestAnimationFrame updates with zero React re-renders per frame
  const trafficRef = useRef<{
    mapId: MapId;
    vehicles: AmbientVehicleState[];
    walkers: AmbientWalkerState[];
    police: AmbientVehicleState | null;
  }>({
    mapId: activeMapId,
    vehicles: [],
    walkers: [],
    police: null,
  });

  const vehicleElsRef = useRef<Record<string, HTMLDivElement | null>>({});
  const walkerElsRef = useRef<Record<string, HTMLDivElement | null>>({});
  const policeElRef = useRef<HTMLDivElement | null>(null);
  const heroElRef = useRef<HTMLDivElement | null>(null);

  const heroWalkRef = useRef<{
    active: boolean;
    points: Point2D[];
    totalDist: number;
    elapsedMs: number;
    durationMs: number;
    targetLoc: LocationDef | null;
  }>({
    active: false,
    points: [],
    totalDist: 0,
    elapsedMs: 0,
    durationMs: 0,
    targetLoc: null,
  });

  // Track ambient pool identity cleanly so JSX slots match array size
  const [ambientPoolVersion, setAmbientPoolVersion] = useState(0);

  useEffect(() => {
    setMapImgFailed(false);
    if (!roadNet) {
      trafficRef.current = { mapId: activeMapId, vehicles: [], walkers: [], police: null };
      setAmbientPoolVersion((v) => v + 1);
      return;
    }
    const { vehicles, walkers } = createAmbientTraffic(roadNet, 8, 10);
    const firstEdge = roadNet.carEdges[0];
    const police: AmbientVehicleState | null =
      firstEdge && roadNet.carNodes[firstEdge[0]] && roadNet.carNodes[firstEdge[1]]
        ? {
            id: 'police_patrol',
            fromId: firstEdge[0],
            toId: firstEdge[1],
            progress: 0,
            segLen: Math.max(1, distPct(roadNet.carNodes[firstEdge[0]], roadNet.carNodes[firstEdge[1]])),
            speed: 10.5,
            kind: 'police',
            color: '#1d4ed8',
          }
        : null;
    trafficRef.current = { mapId: activeMapId, vehicles, walkers, police };
    heroWalkRef.current.active = false;
    setIsMoving(false);
    setAmbientPoolVersion((v) => v + 1);
  }, [activeMapId, roadNet]);

  // Handle jump-to-location requests coming from Character Profile Business tab
  useEffect(() => {
    if (!focusLocationRequest) return;
    const loc = config.locations.find((l) => l.id === focusLocationRequest.locationId);
    if (loc) {
      setOpenLocId(loc.id);
    }
  }, [focusLocationRequest, config.locations]);

  // Keep hero anchor positioned when idle on currentLocation change
  useEffect(() => {
    if (!heroWalkRef.current.active && heroElRef.current && currentLocation) {
      heroElRef.current.style.left = `${currentLocation.x}%`;
      heroElRef.current.style.top = `${currentLocation.y}%`;
    }
  }, [currentLocation, activeMapId]);

  const speedScale =
    animationSpeed === 'fast' ? 1.85 : animationSpeed === 'slow' ? 0.65 : 1.0;

  // Unified requestAnimationFrame loop driving cars, patrolling police, walkers & hero road pathing
  useEffect(() => {
    if (!isMapActive || !roadNet) return;

    let rafId = 0;
    let lastTime = performance.now();
    const carAdj = buildAdjacency(roadNet.carEdges);

    const frame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(frame);
        return;
      }
      const dtSec = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const tr = trafficRef.current;
      if (tr.mapId === activeMapId) {
        stepAmbientTraffic(roadNet, tr.vehicles, tr.walkers, dtSec, speedScale);

        for (const v of tr.vehicles) {
          const el = vehicleElsRef.current[v.id];
          if (!el) continue;
          const { x, y, angleDeg } = getVehicleRenderCoords(v, roadNet);
          el.style.left = `${x}%`;
          el.style.top = `${y}%`;
          el.style.transform = `translate(-50%, -50%) rotate(${angleDeg.toFixed(1)}deg)`;
        }

        // Patrol cruiser moves along road edges cleanly (never over buildings!)
        if (tr.police && policeElRef.current && state.stats.heat >= 40) {
          tr.police.progress += tr.police.speed * speedScale * dtSec;
          if (tr.police.progress >= tr.police.segLen) {
            const overshoot = tr.police.progress - tr.police.segLen;
            const opts = carAdj.get(tr.police.toId) ?? [];
            const fwd = opts.filter((n) => n !== tr.police!.fromId);
            const pool = fwd.length > 0 ? fwd : opts;
            const nextId = pool[Math.floor(Math.random() * pool.length)] ?? tr.police.fromId;
            tr.police.fromId = tr.police.toId;
            tr.police.toId = nextId;
            const a = roadNet.carNodes[tr.police.fromId];
            const b = roadNet.carNodes[tr.police.toId];
            tr.police.segLen = a && b ? Math.max(1, distPct(a, b)) : 12;
            tr.police.progress = Math.min(tr.police.segLen * 0.85, overshoot);
          }
          const pc = getVehicleRenderCoords(tr.police, roadNet);
          policeElRef.current.style.left = `${pc.x}%`;
          policeElRef.current.style.top = `${pc.y}%`;
          policeElRef.current.style.transform = `translate(-50%, -50%) scaleX(${
            Math.cos((pc.angleDeg * Math.PI) / 180) < -0.1 ? -1 : 1
          })`;
        }

        for (const w of tr.walkers) {
          const el = walkerElsRef.current[w.id];
          if (!el) continue;
          const { x, y, facingLeft } = getWalkerRenderCoords(w, roadNet);
          el.style.left = `${x}%`;
          el.style.top = `${y}%`;
          el.style.transform = `translate(-50%, -90%) scaleX(${facingLeft ? -1 : 1})`;
          el.dataset.paused = w.pauseTimer > 0 ? '1' : '0';
        }
      }

      // Advance Hero along road-network polyline proportionally to distance
      const hw = heroWalkRef.current;
      if (hw.active && heroElRef.current) {
        hw.elapsedMs += dtSec * 1000;
        const t = Math.min(1, hw.elapsedMs / Math.max(1, hw.durationMs));
        const pos = samplePolylineAtDist(hw.points, hw.totalDist * t);
        heroElRef.current.style.left = `${pos.x}%`;
        heroElRef.current.style.top = `${pos.y}%`;
        setHeroFacingLeft((prev) => (prev === pos.facingLeft ? prev : pos.facingLeft));

        if (t >= 1) {
          const arrivedLoc = hw.targetLoc;
          hw.active = false;
          setIsMoving(false);
          if (arrivedLoc) {
            pixelAudio.play('click');
            setOpenLocId(arrivedLoc.id);
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [isMapActive, activeMapId, roadNet, speedScale, state.stats.heat]);

  const ageInfo = getAgeAndQuarter(state.turn, state.maxTurns);
  const season = SEASON_THEMES[ageInfo.quarter] ?? SEASON_THEMES[1];
  const rainy = isRainyQuarter(state.seed, state.turn);
  const deliverySurge = rainy && cs.activeCareer === 'delivery';

  const activeTrends = state.activeTrends
    .map((at) => ({
      def: config.trends.find((t) => t.id === at.trendId),
      rem: at.remainingQuarters,
    }))
    .filter((x) => x.def);

  const getLocationTrends = (loc: LocationDef): string[] => {
    const locRoutes = config.routes.filter((r) => loc.routeIds.includes(r.id));
    const names: string[] = [];
    for (const tr of activeTrends) {
      if (!tr.def) continue;
      if (locRoutes.some((r) => tr.def!.tags.some((t) => r.trendTags.includes(t)))) {
        names.push(tr.def.name);
      }
    }
    return names;
  };

  const routePrimaryLocation = new Map<string, string>();
  for (const loc of config.locations) {
    for (const rId of loc.routeIds) {
      if (!routePrimaryLocation.has(rId)) {
        routePrimaryLocation.set(rId, loc.id);
      }
    }
  }

  const highRiskBiz =
    state.businesses.find((b) => b.category === 'illegal') ??
    state.businesses.find((b) => b.category === 'gray') ??
    state.businesses[0];
  const policeParkedLocId =
    state.stats.heat >= 60 && highRiskBiz
      ? routePrimaryLocation.get(highRiskBiz.routeId) ?? null
      : null;

  const handleLocationClick = (loc: LocationDef) => {
    if (dragRef.current.moved || isMoving) return;

    if (loc.mapId !== activeMapId) {
      setSlideDir(loc.mapId === 'living' ? 'from-right' : 'from-left');
      setOpenLocId(null);
      pixelAudio.play('move');
      onSwitchMap(loc.mapId);
      onMoveToLocation(loc.id, loc.mapId);
      setOpenLocId(loc.id);
      return;
    }

    if (loc.id === currentLocation.id) {
      pixelAudio.play('click');
      setOpenLocId((prev) => (prev === loc.id ? null : loc.id));
      return;
    }

    // Hero pathfinds along sidewalk network!
    setOpenLocId(null);
    const route = findHeroWalkPath(roadNet, currentLocation, loc);
    const msPerUnit =
      animationSpeed === 'fast' ? 8 : animationSpeed === 'slow' ? 34 : 20;
    const durationMs = Math.max(240, Math.round(route.totalDist * msPerUnit));

    heroWalkRef.current = {
      active: true,
      points: route.points,
      totalDist: route.totalDist,
      elapsedMs: 0,
      durationMs,
      targetLoc: loc,
    };
    setIsMoving(true);
    pixelAudio.play('move');
    onMoveToLocation(loc.id, loc.mapId);
  };

  const handleMapArrowClick = (targetMap: MapId) => {
    if (isMoving || targetMap === activeMapId) return;
    setSlideDir(targetMap === 'living' ? 'from-right' : 'from-left');
    setOpenLocId(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    pixelAudio.play('click');
    onSwitchMap(targetMap);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragRef.current.moved = true;
      const limit = 220 * (zoom - 1);
      setPan({
        x: Math.max(-limit, Math.min(limit, dragRef.current.origX + dx)),
        y: Math.max(-limit, Math.min(limit, dragRef.current.origY + dy)),
      });
    }
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 40);
  };

  const phaseIndex =
    state.phase === 'business' ? 1 : state.phase === 'action' ? 2 : state.phase === 'event' ? 3 : 4;

  const openedLocation = openLocId
    ? config.locations.find((l) => l.id === openLocId) ?? null
    : null;

  const mapAssetUrl =
    activeMapId === 'living'
      ? './assets/map/living_map.png'
      : './assets/map/city_map.png';

  const visibleTrashNodes =
    cs.activeCareer === 'cleaner'
      ? (state.streetTrashNodes ?? []).filter((n) => n.mapId === activeMapId)
      : [];

  return (
    <main className="fullscreen-map-shell">
      {/* 精简浮动顶部状态条 */}
      <div className="map-top-pills">
        <div className="phase-steps">
          <span className={`phase-pill ${phaseIndex === 1 ? 'active' : ''}`}>1.经营</span>
          <span className={`phase-pill ${phaseIndex === 2 ? 'active' : ''}`}>
            2.行动 ({state.stats.energy}/{effectiveEnergyMax}AP)
          </span>
          <span className={`phase-pill ${phaseIndex === 3 ? 'active' : ''}`}>3.事件</span>
          <span className={`phase-pill ${phaseIndex === 4 ? 'active' : ''}`}>4.季结</span>
          <span className="phase-pill" style={{ borderColor: 'var(--neon-cyan)', color: 'var(--neon-cyan)' }}>
            {activeMapId === 'business' ? '🗺️ 产业区' : '🏡 生活区'}
          </span>
          <span className="phase-pill" style={{ borderColor: 'var(--border-highlight)', color: 'var(--text-secondary)' }}>
            {rainy ? `🌧️ 雨夜 · ${season.name}` : season.name}
          </span>
          {rainy && (
            <span
              className="phase-pill rain-surge-pill"
              title="暴雨夜打车/点外卖暴增，前往生活区外卖站点跑单极易爆单！"
            >
              ⚡ 雨夜外卖爆单{deliverySurge ? '（加成中!）' : ''}
            </span>
          )}
        </div>

        {activeTrends.length > 0 && (
          <div className="trend-chip">
            {activeTrends.map(({ def, rem }) => (
              <span key={def!.id}>
                🔥 风口：<strong>{def!.name}</strong>（余 {rem} 季 · ×{def!.revenueMultiplier}）
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 全屏双地图像素城市视口 */}
      <div className={`city-map-frame fullscreen-frame ${season.className} ${rainy ? 'weather-rainy' : ''}`}>
        {/* 像素路牌切换按钮 */}
        {activeMapId === 'living' && (
          <button
            type="button"
            className="map-edge-arrow map-roadsign left"
            onClick={() => handleMapArrowClick('business')}
            title="沿高架切换至产业区地图"
          >
            <span className="roadsign-dir">◀</span>
            <span className="roadsign-text">产业区</span>
          </button>
        )}
        {activeMapId === 'business' && (
          <button
            type="button"
            className="map-edge-arrow map-roadsign right"
            onClick={() => handleMapArrowClick('living')}
            title="沿天桥切换至生活区地图"
          >
            <span className="roadsign-dir">▶</span>
            <span className="roadsign-text">生活区</span>
          </button>
        )}

        <div
          className="city-map-viewport fullscreen-viewport"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <div
            key={activeMapId}
            className={`city-map-canvas ${slideDir ? `map-${slideDir}` : 'map-slide-in'}`}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
          >
            {!mapImgFailed ? (
              <img
                src={mapAssetUrl}
                alt={activeMapId === 'business' ? '产业区像素全景地图' : '生活区像素全景地图'}
                className="city-map-bg"
                draggable={false}
                onError={() => setMapImgFailed(true)}
              />
            ) : (
              <svg className="city-map-bg" viewBox="0 0 160 90" preserveAspectRatio="none">
                <rect width="160" height="90" fill="#0b101d" />
              </svg>
            )}

            <div className="city-season-tint" />

            {/* 环境动画层：全部基于 roads_*.json 路网 & rAF 驱动，不穿建筑 */}
            <div className="city-ambient-layer" data-pool={ambientPoolVersion} aria-hidden="true">
              {STREET_LAMPS_BY_MAP[activeMapId].map((lamp) => (
                <span
                  key={lamp.id}
                  className="streetlamp-halo"
                  style={{ left: lamp.left, top: lamp.top }}
                />
              ))}

              {NEON_SIGNS_BY_MAP[activeMapId].map((sign, i) => (
                <span
                  key={sign.id}
                  className={`neon-sign-blip flicker-${i % 3}`}
                  style={{
                    left: sign.left,
                    top: sign.top,
                    borderColor: sign.color,
                    boxShadow: `0 0 10px ${sign.color}`,
                  }}
                />
              ))}

              {/* 沿道路中线靠右行驶的车辆 */}
              {trafficRef.current.vehicles.map((v) => (
                <div
                  key={`${activeMapId}_${v.id}`}
                  ref={(el) => {
                    vehicleElsRef.current[v.id] = el;
                  }}
                  className={`road-vehicle ${v.kind}`}
                  style={{ left: '50%', top: '50%' }}
                >
                  <span className="vehicle-body" style={{ background: v.color }} />
                  <span className="vehicle-headlight" />
                  <span className="vehicle-taillight" />
                </div>
              ))}

              {/* 沿人行道行走的小人（支持路边停留） */}
              {trafficRef.current.walkers.map((w) => (
                <div
                  key={`${activeMapId}_${w.id}`}
                  ref={(el) => {
                    walkerElsRef.current[w.id] = el;
                  }}
                  className="road-walker"
                  data-paused="0"
                  style={{ left: '50%', top: '50%' }}
                >
                  <AmbientWalkerSprite color={w.color} />
                  <span className="walker-pause-dot">📱</span>
                </div>
              ))}

              {rainy && (
                <>
                  <div className="rain-streaks-layer" />
                  <div className="rain-wet-shimmer" />
                </>
              )}
            </div>

            {/* 沿路巡逻的警车 */}
            {state.stats.heat >= 40 && trafficRef.current.police && (
              <div
                ref={policeElRef}
                className="road-police-patrol"
                style={{ left: '50%', top: '50%' }}
                title="风声渐紧：警车正在城区街道巡逻"
              >
                <PoliceCarSprite alertLabel="城区警车巡逻中" />
              </div>
            )}

            {/* 保洁员激活时显示街道垃圾点 */}
            {visibleTrashNodes.map((node) => (
              <button
                key={node.id}
                type="button"
                className="map-trash-node"
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
                onClick={() => onCollectTrash(node.id)}
                title={`点击收集：${node.label}（耗 4 体力，占 1 格背包）`}
              >
                🗑️ {node.label}
              </button>
            ))}

            {/* 区域热点 */}
            {mapLocations.map((loc) => {
              const trendNames = getLocationTrends(loc);
              const hasTrend = trendNames.length > 0;
              const isCurrent = loc.id === currentLocation.id;
              const isHovered = hoveredLocId === loc.id;
              const localBusinesses = state.businesses.filter(
                (b) => routePrimaryLocation.get(b.routeId) === loc.id,
              );
              const localNetSum = localBusinesses.reduce((s, b) => s + b.lastQuarterNet, 0);
              const isDeliveryRainSurge = rainy && loc.id === 'delivery_hub';
              const isPoliceAlert =
                (loc.id === 'police_station' && state.stats.heat >= 40) ||
                (loc.id === 'dock_suburb' && state.stats.heat >= 55);
              const isDangerAlert =
                (loc.id === 'police_station' && state.stats.heat >= 60) ||
                policeParkedLocId === loc.id;
              const actionBadges = getLocationActionBadges(loc, config);

              return (
                <button
                  key={loc.id}
                  type="button"
                  className={`map-hotspot ${isCurrent ? 'current' : ''} ${hasTrend ? 'trending' : ''} ${isPoliceAlert ? 'heat-warn' : ''} ${isDangerAlert ? 'heat-danger' : ''} ${isDeliveryRainSurge ? 'rain-hot' : ''}`}
                  style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
                  disabled={isMoving}
                  onMouseEnter={() => {
                    setHoveredLocId(loc.id);
                    pixelAudio.play('hover');
                  }}
                  onMouseLeave={() => setHoveredLocId((prev) => (prev === loc.id ? null : prev))}
                  onClick={() => handleLocationClick(loc)}
                >
                  {hasTrend && <span className="trend-gold-ring" />}

                  {isHovered && (
                    <div className="hotspot-hover-tip">
                      <div className="tip-title">{loc.name} · {loc.subtitle}</div>
                      <div className="tip-badges">
                        {actionBadges.map((b) => (
                          <span key={b} className="tip-badge">{b}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {isDeliveryRainSurge && (
                    <span className="hotspot-rain-badge">🌧️ 爆单!</span>
                  )}

                  <div className="hotspot-header">
                    <DistrictBadgeIcon
                      type={loc.iconType}
                      heatLevel={loc.id === 'police_station' ? state.stats.heat : 0}
                    />
                    <span className="hotspot-name">{loc.name}</span>
                    {hasTrend && (
                      <span className="hotspot-trend-badge" title={`风口：${trendNames.join(' / ')}`}>
                        🔥
                      </span>
                    )}
                  </div>

                  {localBusinesses.length > 0 && (
                    <div className="hotspot-biz-wrap">
                      <div className="hotspot-buildings">
                        {localBusinesses.slice(0, 3).map((biz) => {
                          const def = config.routes.find((r) => r.id === biz.routeId);
                          return (
                            <div key={biz.instanceId} className="hotspot-biz-item">
                              <BusinessBuildingSprite
                                tier={def?.tier ?? 1}
                                level={biz.level}
                                branches={biz.branches}
                                category={biz.category}
                                name={biz.name}
                              />
                              <span className="biz-star-badge">
                                {'★'.repeat(Math.min(3, biz.level))}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <span
                        className={`biz-profit-chip ${localNetSum >= 0 ? 'pos' : 'neg'}`}
                        title="本地产业上季累计净收益"
                      >
                        {localNetSum >= 0 ? '+' : ''}
                        {formatMoney(localNetSum)}
                      </span>
                    </div>
                  )}

                  {policeParkedLocId === loc.id && (
                    <div className="hotspot-parked-cop">
                      <PoliceCarSprite alertLabel="警方已盯梢此产业门口！" />
                    </div>
                  )}

                  {loc.npcIds.length > 0 && (
                    <div className="hotspot-npcs">
                      {loc.npcIds.slice(0, 2).map((nid) => {
                        const npc = config.npcs.find((n) => n.id === nid);
                        return npc ? (
                          <span key={nid} className="npc-dot">
                            {npc.name.split('（')[0]}
                          </span>
                        ) : null;
                      })}
                    </div>
                  )}
                </button>
              );
            })}

            {/* 主角像素小人（按道路寻路行走，不穿建筑） */}
            <div
              ref={heroElRef}
              className="map-hero-road-anchor"
              style={{
                left: `${currentLocation.x}%`,
                top: `${currentLocation.y}%`,
                transform: `translate(-50%, -95%) scaleX(${heroFacingLeft ? -1 : 1})`,
              }}
            >
              <ProtagonistSprite
                originId={state.originId}
                isMoving={isMoving}
                wealthTier={wealthStage.tier}
              />
            </div>
          </div>
        </div>

        {/* 右侧滑入：地点操作抽屉 */}
        {openedLocation && (
          <div className="map-right-drawer location-drawer">
            <LocationPanel
              location={openedLocation}
              state={state}
              config={config}
              hasTrendHere={getLocationTrends(openedLocation).length > 0}
              trendNamesHere={getLocationTrends(openedLocation)}
              onClose={() => setOpenLocId(null)}
              onStartRoute={onStartRoute}
              onUpgradeRoute={onUpgradeRoute}
              onOpenBranch={onOpenBranch}
              onAcquireCompetitor={onAcquireCompetitor}
              onHireStaff={onHireStaff}
              onDismissStaff={onDismissStaff}
              onLiquidate={onLiquidate}
              onLaunder={onLaunder}
              onRecruitScapegoat={onRecruitScapegoat}
              onBuildUmbrella={onBuildUmbrella}
              onRunAway={onRunAway}
              onPerformAction={onPerformAction}
              onPerformPartTime={onPerformPartTime}
              onNpcInteract={onNpcInteract}
              onUnlockCareer={onUnlockCareer}
              onSwitchCareer={onSwitchCareer}
              onThiefWork={onThiefWork}
              onSecurityWork={onSecurityWork}
              onDeliveryWork={onDeliveryWork}
              onSellCategories={onSellCategories}
              onBuyItem={onBuyItem}
            />
          </div>
        )}
      </div>

      {/* 左下角位置与缩放条 + 右下角浮动操作按钮组 */}
      <div className="map-hud-bottom">
        <div className="map-footer-mini">
          <span>
            📍 <strong style={{ color: 'var(--neon-cyan)' }}>{activeMapId === 'business' ? '产业区' : '生活区'} · {currentLocation.name}</strong>
            {isMoving ? '（沿街赶路中...）' : ''}
          </span>
          <button
            className="pixel-btn"
            style={{ padding: '4px 8px', fontSize: 11 }}
            onClick={() => handleMapArrowClick(activeMapId === 'business' ? 'living' : 'business')}
          >
            ⇄ 切至{activeMapId === 'business' ? '生活区' : '产业区'}
          </button>
          {[1, 1.4, 1.8].map((z) => (
            <button
              key={z}
              className={`pixel-btn ${zoom === z ? 'primary' : ''}`}
              style={{ padding: '4px 7px', fontSize: 11 }}
              onClick={() => {
                setZoom(z);
                if (z === 1) setPan({ x: 0, y: 0 });
              }}
              title="地图缩放倍数"
            >
              {z}x
            </button>
          ))}
          <button
            className="pixel-btn primary"
            style={{ padding: '4px 8px', fontSize: 11 }}
            onClick={() => setOpenLocId(currentLocation.id)}
            disabled={isMoving}
          >
            打开「{currentLocation.name}」
          </button>
          {onToggleLogsDrawer && (
            <button
              className="pixel-btn"
              style={{ padding: '4px 8px', fontSize: 11 }}
              onClick={onToggleLogsDrawer}
            >
              📜 日志 ({state.logs.length})
            </button>
          )}
        </div>

        {/* 右下角核心操作按钮组：结束本季 / 自动推进 / 背包 / 档案 */}
        <div className="map-fab-dock">
          {state.phase === 'business' && (
            <button className="pixel-btn primary" onClick={onProceedToAction}>
              进入行动 →
            </button>
          )}
          {state.phase === 'action' && (
            <button className="pixel-btn primary" onClick={onFinishQuarterActions}>
              结束本季 →
            </button>
          )}
          {(state.phase === 'business' || state.phase === 'action') && (
            <button
              className="pixel-btn auto"
              onClick={() => {
                setOpenLocId(null);
                onAutoAdvance();
              }}
            >
              ⚡ 自动推进
            </button>
          )}
          <button className="pixel-btn primary" onClick={() => onOpenProfile('bag')}>
            🎒 背包 (B)
          </button>
          <button className="pixel-btn auto" onClick={() => onOpenProfile('overview')}>
            📋 档案 (C)
          </button>
        </div>
      </div>
    </main>
  );
};
