import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { clamp, formatMoney, getAgeAndQuarter } from '../engine/formatters';
import {
  buildAdjacency,
  createAmbientTraffic,
  distPct,
  findNearestNode,
  findShortestNodePath,
  samplePolylineAtDist,
  stepAmbientTraffic,
  type AmbientVehicleState,
  type AmbientWalkerState,
  type Point2D,
} from '../engine/roadGraph';
import { renderRpgWorld } from '../engine/rpgCanvasRenderer';
import {
  buildMapNpcEntities,
  computeCameraTransform,
  findNearestInteractable,
  findRpgGroundPath,
  getLocationStandPoint,
  trySlideMoveHero,
  type HeroFacingDir,
  type NearbyInteractable,
} from '../engine/rpgWorld';
import { type AnimationSpeed } from '../engine/settings';
import { getEffectiveEnergyMax } from '../engine/stressEngine';
import {
  getLocationActionBadges,
  getWealthStage,
  isRainyQuarter,
} from '../engine/visualMeta';
import { BottomDialogueBox } from './BottomDialogueBox';
import { LocationPanel } from './LocationPanel';
import {
  BusinessBuildingSprite,
  DistrictBadgeIcon,
  getOriginAccentColor,
  PoliceCarSprite,
} from './MapIcons';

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
  onNpcInteract: (npcId: string, optionId: string) => string | void;
  onSpendSprintStamina?: () => void;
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

const STREET_LAMPS_BY_MAP: Record<MapId, Array<{ x: number; y: number }>> = {
  business: [
    { x: 34, y: 42.5 },
    { x: 68, y: 42.5 },
    { x: 34, y: 73.5 },
    { x: 68, y: 73.5 },
    { x: 51, y: 39.5 },
  ],
  living: [
    { x: 34, y: 22 },
    { x: 19.5, y: 69 },
    { x: 41, y: 83 },
    { x: 70, y: 64.5 },
    { x: 74.5, y: 49 },
  ],
};

function interactableKey(n: NearbyInteractable | null): string {
  if (!n) return '';
  if (n.kind === 'trash') return `trash:${n.trash.id}`;
  if (n.kind === 'npc') return `npc:${n.worldNpc.npc.id}`;
  if (n.kind === 'portal') return `portal:${n.targetMap}`;
  return `loc:${n.location.id}`;
}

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
  onSpendSprintStamina,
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
  const heroAccentColor = getOriginAccentColor(state.originId);

  const activeMapId: MapId = state.activeMapId ?? origin?.startMapId ?? 'business';
  const roadNet = config.roads?.[activeMapId];
  const mapLocations = useMemo(
    () => config.locations.filter((l) => l.mapId === activeMapId),
    [config.locations, activeMapId],
  );
  const worldNpcs = useMemo(
    () => buildMapNpcEntities(activeMapId, config, roadNet),
    [activeMapId, config, roadNet],
  );

  const rememberedLocId =
    state.mapLocations?.[activeMapId] ??
    state.currentLocationId ??
    mapLocations[0]?.id ??
    'urban_village';
  const currentLocation =
    mapLocations.find((l) => l.id === rememberedLocId) ?? mapLocations[0];

  const [isMoving, setIsMoving] = useState(false);
  const [openLocId, setOpenLocId] = useState<string | null>(null);
  const [openNpcId, setOpenNpcId] = useState<string | null>(null);
  const [hoveredLocId, setHoveredLocId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1.0);
  const [nearby, setNearby] = useState<NearbyInteractable | null>(null);
  const [heroHudLocName, setHeroHudLocName] = useState<string>(currentLocation?.name ?? '');

  // Viewport, Canvas, and synchronized DOM overlay refs
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const bgImgCacheRef = useRef<Record<string, HTMLImageElement>>({});

  // Continuous RPG hero state updated cleanly inside rAF (zero React re-renders per frame)
  const initialStand = currentLocation
    ? getLocationStandPoint(currentLocation, roadNet)
    : ([50, 50] as Point2D);
  const heroPosRef = useRef<{
    x: number;
    y: number;
    facing: HeroFacingDir;
    sprinting: boolean;
  }>({
    x: initialStand[0],
    y: initialStand[1],
    facing: 'down',
    sprinting: false,
  });

  const cameraRef = useRef<{ tx: number; ty: number; scale: number; initialized: boolean }>({
    tx: 0,
    ty: 0,
    scale: 1,
    initialized: false,
  });

  const keysRef = useRef<Set<string>>(new Set());
  const sprintAccumRef = useRef<number>(0);
  const nearbyKeyRef = useRef<string>('');
  const lastSyncMapRef = useRef<MapId>(activeMapId);
  const lastSyncSeedRef = useRef<number>(state.seed);
  const onSpendSprintRef = useRef(onSpendSprintStamina);
  onSpendSprintRef.current = onSpendSprintStamina;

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

  const heroWalkRef = useRef<{
    active: boolean;
    points: Point2D[];
    totalDist: number;
    elapsedMs: number;
    durationMs: number;
    destPoint: Point2D | null;
    targetLoc: LocationDef | null;
    targetNpcId: string | null;
  }>({
    active: false,
    points: [],
    totalDist: 0,
    elapsedMs: 0,
    durationMs: 0,
    destPoint: null,
    targetLoc: null,
    targetNpcId: null,
  });

  // Preload crisp raster map images once
  useEffect(() => {
    const urls: Record<MapId, string> = {
      business: './assets/map/city_map.png',
      living: './assets/map/living_map.png',
    };
    for (const [m, url] of Object.entries(urls)) {
      if (!bgImgCacheRef.current[m]) {
        const img = new Image();
        img.src = url;
        bgImgCacheRef.current[m] = img;
      }
    }
  }, []);

  // Re-initialize ambient traffic & snap hero to entrance when active map or game seed changes
  useEffect(() => {
    const mapChanged = lastSyncMapRef.current !== activeMapId;
    const seedChanged = lastSyncSeedRef.current !== state.seed;
    lastSyncMapRef.current = activeMapId;
    lastSyncSeedRef.current = state.seed;

    if (mapChanged || seedChanged) {
      const stand = currentLocation
        ? getLocationStandPoint(currentLocation, roadNet)
        : ([50, 50] as Point2D);
      heroPosRef.current = { x: stand[0], y: stand[1], facing: 'down', sprinting: false };
      heroWalkRef.current.active = false;
      heroWalkRef.current.destPoint = null;
      cameraRef.current.initialized = false;
      setIsMoving(false);
      setOpenNpcId(null);
      setHeroHudLocName(currentLocation?.name ?? '');
    }

    if (!roadNet) {
      trafficRef.current = { mapId: activeMapId, vehicles: [], walkers: [], police: null };
      return;
    }

    if (trafficRef.current.mapId !== activeMapId || trafficRef.current.vehicles.length === 0) {
      const { vehicles, walkers } = createAmbientTraffic(roadNet, 8, 10);
      const firstEdge = roadNet.carEdges[0];
      const police: AmbientVehicleState | null =
        firstEdge && roadNet.carNodes[firstEdge[0]] && roadNet.carNodes[firstEdge[1]]
          ? {
              id: 'police_patrol',
              fromId: firstEdge[0],
              toId: firstEdge[1],
              progress: 0,
              segLen: Math.max(
                1,
                distPct(roadNet.carNodes[firstEdge[0]], roadNet.carNodes[firstEdge[1]]),
              ),
              speed: 10.5,
              kind: 'police',
              color: '#1d4ed8',
            }
          : null;
      trafficRef.current = { mapId: activeMapId, vehicles, walkers, police };
    }
  }, [activeMapId, state.seed, roadNet, currentLocation]);

  // Handle jump-to-location requests coming from Character Profile Business tab
  useEffect(() => {
    if (!focusLocationRequest) return;
    const loc = config.locations.find((l) => l.id === focusLocationRequest.locationId);
    if (loc) {
      const stand = getLocationStandPoint(loc, config.roads?.[loc.mapId]);
      heroPosRef.current = { x: stand[0], y: stand[1], facing: 'down', sprinting: false };
      heroWalkRef.current.active = false;
      heroWalkRef.current.destPoint = null;
      cameraRef.current.initialized = false;
      setOpenNpcId(null);
      setOpenLocId(loc.id);
      setHeroHudLocName(loc.name);
    }
  }, [focusLocationRequest, config.locations, config.roads]);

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

  const routePrimaryLocation = useMemo(() => {
    const map = new Map<string, string>();
    for (const loc of config.locations) {
      for (const rId of loc.routeIds) {
        if (!map.has(rId)) map.set(rId, loc.id);
      }
    }
    return map;
  }, [config.locations]);

  const highRiskBiz =
    state.businesses.find((b) => b.category === 'illegal') ??
    state.businesses.find((b) => b.category === 'gray') ??
    state.businesses[0];
  const policeParkedLocId =
    state.stats.heat >= 60 && highRiskBiz
      ? routePrimaryLocation.get(highRiskBiz.routeId) ?? null
      : null;

  const parkedCopPoint = useMemo((): Point2D | null => {
    if (!policeParkedLocId) return null;
    const loc = mapLocations.find((l) => l.id === policeParkedLocId);
    return loc ? getLocationStandPoint(loc, roadNet) : null;
  }, [policeParkedLocId, mapLocations, roadNet]);

  const thiefZones = useMemo(() => {
    if (cs.activeCareer !== 'thief') return [];
    const targetIds = ['upscale_residence', 'commercial_street', 'low_residence', 'urban_village'];
    return mapLocations
      .filter((l) => targetIds.includes(l.id))
      .map((l) => ({
        x: l.x,
        y: l.y,
        alert: cs.theftAlertByZone[l.id] ?? 0,
      }));
  }, [cs.activeCareer, cs.theftAlertByZone, mapLocations]);

  const visibleTrashNodes = useMemo(
    () =>
      cs.activeCareer === 'cleaner'
        ? (state.streetTrashNodes ?? []).filter((n) => n.mapId === activeMapId)
        : [],
    [cs.activeCareer, state.streetTrashNodes, activeMapId],
  );

  // Trigger E-key or bubble interaction on the nearest interactable entity
  const triggerNearbyInteraction = useCallback(
    (target: NearbyInteractable | null) => {
      if (!target) return;
      if (target.kind === 'trash') {
        pixelAudio.play('coin');
        onCollectTrash(target.trash.id);
        return;
      }
      if (target.kind === 'npc') {
        pixelAudio.play('click');
        setOpenLocId(null);
        setOpenNpcId(target.worldNpc.npc.id);
        return;
      }
      if (target.kind === 'portal') {
        pixelAudio.play('move');
        setOpenLocId(null);
        setOpenNpcId(null);
        onSwitchMap(target.targetMap);
        return;
      }
      if (target.kind === 'location') {
        pixelAudio.play('click');
        setOpenNpcId(null);
        onMoveToLocation(target.location.id, target.location.mapId);
        setHeroHudLocName(target.location.name);
        setOpenLocId((prev) =>
          prev === target.location.id ? null : target.location.id,
        );
      }
    },
    [onCollectTrash, onSwitchMap, onMoveToLocation],
  );

  // Keyboard listener for WASD / Arrow movement, Shift sprint, and E / Spacebar interact
  useEffect(() => {
    if (!isMapActive || state.phase === 'event' || state.phase === 'ended') {
      keysRef.current.clear();
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const k = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)
      ) {
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
          e.preventDefault();
        }
        keysRef.current.add(k);
        if (k !== 'shift') {
          heroWalkRef.current.active = false;
          heroWalkRef.current.destPoint = null;
          setOpenNpcId(null);
        }
      } else if (k === 'e' && !openNpcId) {
        e.preventDefault();
        const latestNear = findNearestInteractable(
          [heroPosRef.current.x, heroPosRef.current.y],
          activeMapId,
          mapLocations,
          worldNpcs,
          visibleTrashNodes,
          cs.activeCareer === 'cleaner',
          roadNet,
        );
        triggerNearbyInteraction(latestNear);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    isMapActive,
    state.phase,
    openNpcId,
    activeMapId,
    mapLocations,
    worldNpcs,
    visibleTrashNodes,
    cs.activeCareer,
    roadNet,
    triggerNearbyInteraction,
  ]);

  const speedScale =
    animationSpeed === 'fast' ? 1.5 : animationSpeed === 'slow' ? 0.72 : 1.0;

  // Refs synced inside rAF so the animation loop never resets on trivial React state flips
  const worldStateRef = useRef({
    rainy,
    quarter: ageInfo.quarter,
    heat: state.stats.heat,
    stamina: state.stats.stamina,
    wealthTier: wealthStage.tier,
    heroAccentColor,
    parkedCopPoint,
    worldNpcs,
    visibleTrashNodes,
    canCollectTrash: cs.activeCareer === 'cleaner',
    thiefZones,
    zoom,
    mapLocations,
  });
  worldStateRef.current = {
    rainy,
    quarter: ageInfo.quarter,
    heat: state.stats.heat,
    stamina: state.stats.stamina,
    wealthTier: wealthStage.tier,
    heroAccentColor,
    parkedCopPoint,
    worldNpcs,
    visibleTrashNodes,
    canCollectTrash: cs.activeCareer === 'cleaner',
    thiefZones,
    zoom,
    mapLocations,
  };

  // Main 60fps HTML5 Canvas + Camera + Physics + Traffic loop
  useEffect(() => {
    if (!isMapActive) return;

    let rafId = 0;
    let lastTime = performance.now();
    let wasHeroMoving = false;
    const carAdj = roadNet ? buildAdjacency(roadNet.carEdges) : new Map<string, string[]>();

    const frame = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(frame);
        return;
      }

      const dtSec = Math.min(0.06, Math.max(0.001, (now - lastTime) / 1000));
      const timeSec = now / 1000;
      lastTime = now;

      const ws = worldStateRef.current;

      // 1. Update ambient road traffic & sidewalk pedestrians
      const tr = trafficRef.current;
      if (roadNet && tr.mapId === activeMapId) {
        stepAmbientTraffic(roadNet, tr.vehicles, tr.walkers, dtSec, speedScale);
        if (tr.police && ws.heat >= 40) {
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
        }
      }

      // 2. Hero manual WASD/Arrows movement OR road/ground auto-walk
      const keys = keysRef.current;
      let moveX = 0;
      let moveY = 0;
      if (keys.has('w') || keys.has('arrowup')) moveY -= 1;
      if (keys.has('s') || keys.has('arrowdown')) moveY += 1;
      if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
      if (keys.has('d') || keys.has('arrowright')) moveX += 1;

      const hasKeyInput = moveX !== 0 || moveY !== 0;
      let heroMovingNow = false;
      let sprintingNow = false;

      if (hasKeyInput) {
        const mag = Math.hypot(moveX, moveY) || 1;
        const nx = moveX / mag;
        const ny = moveY / mag;
        sprintingNow = keys.has('shift') && ws.stamina > 5;
        const walkSpeedPct = 13.5 * (sprintingNow ? 1.65 : 1) * speedScale;
        const nextPt = trySlideMoveHero(
          [heroPosRef.current.x, heroPosRef.current.y],
          nx * walkSpeedPct * dtSec,
          ny * walkSpeedPct * dtSec,
          roadNet,
        );
        heroPosRef.current.x = nextPt[0];
        heroPosRef.current.y = nextPt[1];
        heroMovingNow = true;

        if (Math.abs(nx) >= Math.abs(ny)) {
          heroPosRef.current.facing = nx < 0 ? 'left' : 'right';
        } else {
          heroPosRef.current.facing = ny < 0 ? 'up' : 'down';
        }

        if (sprintingNow) {
          sprintAccumRef.current += dtSec;
          if (sprintAccumRef.current >= 2.4) {
            sprintAccumRef.current = 0;
            onSpendSprintRef.current?.();
          }
        }
      } else if (heroWalkRef.current.active) {
        const hw = heroWalkRef.current;
        const prevPos: Point2D = [heroPosRef.current.x, heroPosRef.current.y];
        hw.elapsedMs += dtSec * 1000;
        const t = Math.min(1, hw.elapsedMs / Math.max(1, hw.durationMs));
        const pos = samplePolylineAtDist(hw.points, hw.totalDist * t);
        const dx = pos.x - prevPos[0];
        const dy = pos.y - prevPos[1];
        heroPosRef.current.x = pos.x;
        heroPosRef.current.y = pos.y;
        if (Math.hypot(dx, dy) > 0.01) {
          if (Math.abs(dx) >= Math.abs(dy)) {
            heroPosRef.current.facing = dx < 0 ? 'left' : 'right';
          } else {
            heroPosRef.current.facing = dy < 0 ? 'up' : 'down';
          }
        }
        heroMovingNow = true;

        if (t >= 1) {
          const arrivedLoc = hw.targetLoc;
          const arrivedNpc = hw.targetNpcId;
          hw.active = false;
          hw.destPoint = null;
          heroMovingNow = false;
          if (arrivedNpc) {
            pixelAudio.play('click');
            setOpenLocId(null);
            setOpenNpcId(arrivedNpc);
          } else if (arrivedLoc) {
            pixelAudio.play('click');
            setOpenNpcId(null);
            setOpenLocId(arrivedLoc.id);
            setHeroHudLocName(arrivedLoc.name);
          }
        }
      }

      heroPosRef.current.sprinting = sprintingNow;
      if (heroMovingNow !== wasHeroMoving) {
        wasHeroMoving = heroMovingNow;
        setIsMoving(heroMovingNow);
      }

      // 3. Evaluate nearest interactable for E-key bubble (re-render React only when target changes)
      const nearNow = findNearestInteractable(
        [heroPosRef.current.x, heroPosRef.current.y],
        activeMapId,
        ws.mapLocations,
        ws.worldNpcs,
        ws.visibleTrashNodes,
        ws.canCollectTrash,
        roadNet,
      );
      const nearKey = interactableKey(nearNow);
      if (nearKey !== nearbyKeyRef.current) {
        nearbyKeyRef.current = nearKey;
        setNearby(nearNow);
        if (nearNow?.kind === 'location') {
          setHeroHudLocName(nearNow.location.name);
        }
      }

      // 4. Camera follow & HiDPI Canvas rendering
      const vp = viewportRef.current;
      const canvas = canvasRef.current;
      if (vp && canvas) {
        const W = vp.clientWidth;
        const H = vp.clientHeight;
        if (W > 0 && H > 0) {
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const targetPxW = Math.round(W * dpr);
          const targetPxH = Math.round(H * dpr);
          if (canvas.width !== targetPxW || canvas.height !== targetPxH) {
            canvas.width = targetPxW;
            canvas.height = targetPxH;
          }

          const targetCam = computeCameraTransform(
            W,
            H,
            [heroPosRef.current.x, heroPosRef.current.y],
            ws.zoom,
          );
          if (!cameraRef.current.initialized) {
            cameraRef.current = {
              tx: targetCam.tx,
              ty: targetCam.ty,
              scale: targetCam.scale,
              initialized: true,
            };
          } else {
            const blend = 1 - Math.exp(-10 * dtSec);
            cameraRef.current.tx += (targetCam.tx - cameraRef.current.tx) * blend;
            cameraRef.current.ty += (targetCam.ty - cameraRef.current.ty) * blend;
            cameraRef.current.scale += (targetCam.scale - cameraRef.current.scale) * blend;
          }

          if (overlayRef.current) {
            overlayRef.current.style.transform = `translate3d(${cameraRef.current.tx.toFixed(2)}px, ${cameraRef.current.ty.toFixed(2)}px, 0) scale(${cameraRef.current.scale.toFixed(4)})`;
          }

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            renderRpgWorld({
              ctx,
              width: W,
              height: H,
              camTx: cameraRef.current.tx,
              camTy: cameraRef.current.ty,
              scale: cameraRef.current.scale,
              timeSec,
              mapId: activeMapId,
              quarter: ws.quarter,
              rainy: ws.rainy,
              bgImage: bgImgCacheRef.current[activeMapId] ?? null,
              roadNet,
              vehicles: tr.vehicles,
              walkers: tr.walkers,
              policeCar: tr.police,
              showPolicePatrol: ws.heat >= 40,
              parkedCopPoint: ws.parkedCopPoint,
              worldNpcs: ws.worldNpcs,
              trashNodes: ws.visibleTrashNodes,
              hero: {
                x: heroPosRef.current.x,
                y: heroPosRef.current.y,
                facing: heroPosRef.current.facing,
                isMoving: heroMovingNow,
                sprinting: sprintingNow,
                wealthTier: ws.wealthTier,
                accentColor: ws.heroAccentColor,
              },
              walkPathPoints: heroWalkRef.current.active ? heroWalkRef.current.points : [],
              walkDestPoint: heroWalkRef.current.active ? heroWalkRef.current.destPoint : null,
              thiefZones: ws.thiefZones,
              nearby: nearNow,
              streetLamps: STREET_LAMPS_BY_MAP[activeMapId],
            });
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [isMapActive, activeMapId, roadNet, speedScale]);

  // Walk along sidewalk network from Hero's current free-roam coordinate to any point / location / NPC
  const startAutoWalkTo = (
    targetPt: Point2D,
    opts: { targetLoc?: LocationDef | null; targetNpcId?: string | null },
  ) => {
    const startPt: Point2D = [heroPosRef.current.x, heroPosRef.current.y];
    const path = findRpgGroundPath(roadNet, startPt, targetPt);

    // Also try road-network routing when going to a named location from current position
    let points = path.points;
    let totalDist = path.totalDist;
    if (opts.targetLoc && roadNet) {
      const sGate = findNearestNode(startPt, roadNet.walkNodes);
      const eGate =
        roadNet.locationNodeMap[opts.targetLoc.id] ??
        findNearestNode(targetPt, roadNet.walkNodes);
      if (sGate && eGate) {
        const nodeIds = findShortestNodePath(
          roadNet.walkNodes,
          roadNet.walkEdges,
          sGate,
          eGate,
        );
        const built: Point2D[] = [startPt];
        for (const id of nodeIds) {
          const c = roadNet.walkNodes[id];
          if (c) built.push([c[0], c[1]]);
        }
        built.push(targetPt);
        points = built;
        totalDist = 0;
        for (let i = 1; i < points.length; i++) {
          totalDist += distPct(points[i - 1], points[i]);
        }
      }
    }

    const msPerUnit =
      animationSpeed === 'fast' ? 8 : animationSpeed === 'slow' ? 28 : 16;
    const durationMs = Math.max(180, Math.round(totalDist * msPerUnit));
    heroWalkRef.current = {
      active: true,
      points,
      totalDist,
      elapsedMs: 0,
      durationMs,
      destPoint: targetPt,
      targetLoc: opts.targetLoc ?? null,
      targetNpcId: opts.targetNpcId ?? null,
    };
    setOpenLocId(null);
    setOpenNpcId(null);
    setIsMoving(true);
    pixelAudio.play('move');
  };

  const handleLocationClick = (loc: LocationDef) => {
    if (loc.mapId !== activeMapId) {
      setOpenLocId(null);
      setOpenNpcId(null);
      pixelAudio.play('move');
      onSwitchMap(loc.mapId);
      onMoveToLocation(loc.id, loc.mapId);
      setOpenLocId(loc.id);
      return;
    }

    const stand = getLocationStandPoint(loc, roadNet);
    const dGate = distPct([heroPosRef.current.x, heroPosRef.current.y], stand);
    const dBody = distPct([heroPosRef.current.x, heroPosRef.current.y], [loc.x, loc.y]);

    if (dGate <= 6.5 || dBody <= 9.2) {
      pixelAudio.play('click');
      setOpenNpcId(null);
      onMoveToLocation(loc.id, loc.mapId);
      setHeroHudLocName(loc.name);
      setOpenLocId((prev) => (prev === loc.id ? null : loc.id));
      return;
    }

    onMoveToLocation(loc.id, loc.mapId);
    startAutoWalkTo(stand, { targetLoc: loc });
  };

  const handleViewportClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (state.phase === 'event' || state.phase === 'ended') return;
    const el = e.target as HTMLElement | null;
    if (
      el?.closest(
        '.map-hotspot, .map-edge-arrow, .map-trash-node, .rpg-npc-hitbox, .rpg-e-bubble',
      )
    ) {
      return;
    }
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const cam = cameraRef.current;
    const worldX = (localX - cam.tx) / Math.max(0.5, cam.scale);
    const worldY = (localY - cam.ty) / Math.max(0.5, cam.scale);
    const pctX = clamp((worldX / Math.max(1, rect.width)) * 100, 2, 98);
    const pctY = clamp((worldY / Math.max(1, rect.height)) * 100, 3.5, 97);

    // Check if click landed near a visible street NPC
    const clickedNpc = worldNpcs.find((w) => distPct([pctX, pctY], [w.x, w.y]) <= 3.6);
    if (clickedNpc) {
      const distHeroToNpc = distPct(
        [heroPosRef.current.x, heroPosRef.current.y],
        [clickedNpc.x, clickedNpc.y],
      );
      if (distHeroToNpc <= 5.5) {
        pixelAudio.play('click');
        setOpenLocId(null);
        setOpenNpcId(clickedNpc.npc.id);
      } else {
        startAutoWalkTo([clickedNpc.x, clickedNpc.y], { targetNpcId: clickedNpc.npc.id });
      }
      return;
    }

    startAutoWalkTo([pctX, pctY], {});
  };

  const handleViewportWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey) return;
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom((prev) => Number(clamp(prev + delta, 0.75, 1.5).toFixed(2)));
  };

  const handleMapArrowClick = (targetMap: MapId) => {
    if (targetMap === activeMapId) return;
    heroWalkRef.current.active = false;
    setOpenLocId(null);
    setOpenNpcId(null);
    setZoom(1.0);
    pixelAudio.play('click');
    onSwitchMap(targetMap);
  };

  const phaseIndex =
    state.phase === 'business' ? 1 : state.phase === 'action' ? 2 : state.phase === 'event' ? 3 : 4;

  const openedLocation = openLocId
    ? config.locations.find((l) => l.id === openLocId) ?? null
    : null;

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

      {/* 全屏 RPG Canvas + DOM 同步映射视口 */}
      <div className={`city-map-frame fullscreen-frame ${season.className} ${rainy ? 'weather-rainy' : ''}`}>
        {/* 像素跨区路牌按钮 */}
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
          ref={viewportRef}
          className="city-map-viewport fullscreen-viewport"
          onClick={handleViewportClick}
          onWheel={handleViewportWheel}
        >
          {/* Layer 1: HTML5 HiDPI Pixel RPG Canvas */}
          <canvas ref={canvasRef} className="rpg-world-canvas" />

          {/* Layer 2: Synchronized 60fps DOM Interactive Hotspots & Proximity Bubble */}
          <div ref={overlayRef} className="rpg-world-overlay">
            {/* 保洁垃圾点击兜底按钮（除 E 键拾取外也可直接点击） */}
            {visibleTrashNodes.map((node) => (
              <button
                key={node.id}
                type="button"
                className="map-trash-node"
                style={{ left: `${node.x}%`, top: `${node.y}%`, opacity: 0.01, width: 28, height: 24 }}
                onClick={(e) => {
                  e.stopPropagation();
                  const dist = distPct([heroPosRef.current.x, heroPosRef.current.y], [node.x, node.y]);
                  if (dist <= 6.2) {
                    onCollectTrash(node.id);
                  } else {
                    startAutoWalkTo([node.x, node.y], {});
                  }
                }}
                title={`点击走近拾取：${node.label}`}
              />
            ))}

            {/* 街头 NPC 点击命中区（Canvas 绘制立绘/名字，DOM 提供点击寻路与悬停提示） */}
            {worldNpcs.map((wn) => (
              <button
                key={wn.npc.id}
                type="button"
                className="rpg-npc-hitbox"
                style={{ left: `${wn.x}%`, top: `${wn.y}%` }}
                title={`点击前往与「${wn.npc.name}」交谈`}
                onClick={(e) => {
                  e.stopPropagation();
                  const d = distPct([heroPosRef.current.x, heroPosRef.current.y], [wn.x, wn.y]);
                  if (d <= 5.5) {
                    pixelAudio.play('click');
                    setOpenLocId(null);
                    setOpenNpcId(wn.npc.id);
                  } else {
                    startAutoWalkTo([wn.x, wn.y], { targetNpcId: wn.npc.id });
                  }
                }}
              />
            ))}

            {/* 区域热点牌匾 */}
            {mapLocations.map((loc) => {
              const trendNames = getLocationTrends(loc);
              const hasTrend = trendNames.length > 0;
              const isNearThis =
                (nearby?.kind === 'location' && nearby.location.id === loc.id) ||
                loc.id === openLocId;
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
                  className={`map-hotspot ${isNearThis ? 'current' : ''} ${hasTrend ? 'trending' : ''} ${isPoliceAlert ? 'heat-warn' : ''} ${isDangerAlert ? 'heat-danger' : ''} ${isDeliveryRainSurge ? 'rain-hot' : ''}`}
                  style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
                  onMouseEnter={() => {
                    setHoveredLocId(loc.id);
                    pixelAudio.play('hover');
                  }}
                  onMouseLeave={() => setHoveredLocId((prev) => (prev === loc.id ? null : prev))}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLocationClick(loc);
                  }}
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
                </button>
              );
            })}

            {/* 近距离交互 E 键气泡 */}
            {nearby && !openNpcId && state.phase !== 'event' && (
              <button
                type="button"
                className="rpg-e-bubble"
                style={{ left: `${nearby.x}%`, top: `${nearby.y}%` }}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerNearbyInteraction(nearby);
                }}
              >
                <span className="e-key-cap">E</span>
                <span>{nearby.prompt.replace(/^按\s*E\s*/, '')}</span>
              </button>
            )}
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

        {/* 底部金边 NPC RPG 对话框 */}
        {openNpcId && (
          <BottomDialogueBox
            npcId={openNpcId}
            state={state}
            config={config}
            onInteract={onNpcInteract}
            onClose={() => setOpenNpcId(null)}
          />
        )}
      </div>

      {/* 左下角操作提示、位置、缩放 + 右下角浮动按钮组 */}
      <div className="map-hud-bottom">
        <div className="map-footer-mini">
          <span>
            📍 <strong style={{ color: 'var(--neon-cyan)' }}>{activeMapId === 'business' ? '产业区' : '生活区'} · {heroHudLocName || currentLocation.name}</strong>
            {isMoving ? '（步行中...）' : ''}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>
            WASD/点击地面行走 · Shift冲刺 · E互动 · 滚轮缩放
          </span>
          <button
            className="pixel-btn"
            style={{ padding: '4px 8px', fontSize: 11 }}
            onClick={() => handleMapArrowClick(activeMapId === 'business' ? 'living' : 'business')}
          >
            ⇄ 切至{activeMapId === 'business' ? '生活区' : '产业区'}
          </button>
          {[0.75, 1.0, 1.25, 1.5].map((z) => (
            <button
              key={z}
              className={`pixel-btn ${Math.abs(zoom - z) < 0.06 ? 'primary' : ''}`}
              style={{ padding: '4px 6px', fontSize: 11 }}
              onClick={() => setZoom(z)}
              title="地图缩放倍数 (0.75x ~ 1.5x)"
            >
              {z}x
            </button>
          ))}
          <button
            className="pixel-btn primary"
            style={{ padding: '4px 8px', fontSize: 11 }}
            onClick={() => setOpenLocId(currentLocation.id)}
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

        {/* 右下角核心操作按钮组 */}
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
                setOpenNpcId(null);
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
