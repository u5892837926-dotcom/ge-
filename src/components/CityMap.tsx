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
import { getCareerState } from '../engine/careerEngine';
import { formatMoney, getAgeAndQuarter } from '../engine/formatters';
import { getMoveDurationMs, type AnimationSpeed } from '../engine/settings';
import { getEffectiveEnergyMax } from '../engine/stressEngine';
import {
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
}

const SEASON_THEMES: Record<number, { name: string; className: string }> = {
  1: { name: '春夜·微雨霓虹', className: 'season-q1' },
  2: { name: '夏夜·炽热霓虹', className: 'season-q2' },
  3: { name: '秋夜·琥珀街灯', className: 'season-q3' },
  4: { name: '冬夜·冷冽深巷', className: 'season-q4' },
};

export const CityMap: React.FC<CityMapProps> = ({
  state,
  config,
  animationSpeed,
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
}) => {
  const moveDurationMs = getMoveDurationMs(animationSpeed);
  const effectiveEnergyMax = getEffectiveEnergyMax(state, config);
  const origin = config.origins.find((o) => o.id === state.originId);
  const cs = getCareerState(state);

  const activeMapId: MapId = state.activeMapId ?? origin?.startMapId ?? 'business';
  const mapLocations = config.locations.filter((l) => l.mapId === activeMapId);
  const rememberedLocId =
    state.mapLocations?.[activeMapId] ??
    state.currentLocationId ??
    mapLocations[0]?.id ??
    'urban_village';
  const currentLocation =
    mapLocations.find((l) => l.id === rememberedLocId) ?? mapLocations[0];

  const [isMoving, setIsMoving] = useState(false);
  const [openLocId, setOpenLocId] = useState<string | null>(null);
  const [showAssetsOverview, setShowAssetsOverview] = useState(false);
  const [mapImgFailed, setMapImgFailed] = useState(false);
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

  const moveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    setMapImgFailed(false);
  }, [activeMapId]);

  useEffect(() => {
    return () => {
      if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
    };
  }, []);

  const ageInfo = getAgeAndQuarter(state.turn, state.maxTurns);
  const season = SEASON_THEMES[ageInfo.quarter] ?? SEASON_THEMES[1];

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

    setShowAssetsOverview(false);
    if (loc.mapId !== activeMapId) {
      setOpenLocId(null);
      onSwitchMap(loc.mapId);
      onMoveToLocation(loc.id, loc.mapId);
      setOpenLocId(loc.id);
      return;
    }

    if (loc.id === currentLocation.id) {
      setOpenLocId(loc.id);
      return;
    }

    setOpenLocId(null);
    setIsMoving(true);
    onMoveToLocation(loc.id, loc.mapId);
    if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
    moveTimerRef.current = window.setTimeout(() => {
      setIsMoving(false);
      setOpenLocId(loc.id);
    }, moveDurationMs + 30);
  };

  const handleMapArrowClick = (targetMap: MapId) => {
    if (isMoving || targetMap === activeMapId) return;
    setOpenLocId(null);
    setShowAssetsOverview(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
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
    <main className="pixel-panel city-map-shell">
      <div className="phase-bar">
        <div className="phase-steps">
          <span className={`phase-pill ${phaseIndex === 1 ? 'active' : ''}`}>1.经营</span>
          <span className={`phase-pill ${phaseIndex === 2 ? 'active' : ''}`}>2.行动 ({state.stats.energy}/{effectiveEnergyMax}AP)</span>
          <span className={`phase-pill ${phaseIndex === 3 ? 'active' : ''}`}>3.事件</span>
          <span className={`phase-pill ${phaseIndex === 4 ? 'active' : ''}`}>4.季结</span>
          <span className="phase-pill" style={{ borderColor: 'var(--neon-cyan)', color: 'var(--neon-cyan)' }}>
            {activeMapId === 'business' ? '🗺️ 产业区' : '🏡 生活区'}
          </span>
          <span className="phase-pill" style={{ borderColor: 'var(--border-highlight)', color: 'var(--text-secondary)' }}>
            {season.name}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            className="pixel-btn"
            onClick={() => {
              setOpenLocId(null);
              setShowAssetsOverview((v) => !v);
            }}
          >
            🏢 产业 ({state.businesses.length})
          </button>
          {state.phase === 'business' && (
            <button className="pixel-btn primary" onClick={onProceedToAction}>
              进入行动
            </button>
          )}
          {state.phase === 'action' && (
            <button className="pixel-btn primary" onClick={onFinishQuarterActions}>
              结束行动→抽事件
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
        </div>
      </div>

      {activeTrends.length > 0 && (
        <div className="trend-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div>
            {activeTrends.map(({ def, rem }) => (
              <span key={def!.id}>
                <strong>🔥 当季风口：{def!.name}</strong>（余 {rem} 季 · 收益 ×{def!.revenueMultiplier}）
              </span>
            ))}
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
            {cs.activeCareer === 'cleaner'
              ? '🧹 保洁员激活中：点击闪烁垃圾堆可直接清扫捡物'
              : '点击地图左右边缘箭头可切换「产业区 / 生活区」'}
          </span>
        </div>
      )}

      {/* 双地图可切换像素城市视口 */}
      <div className={`city-map-frame ${season.className}`}>
        {/* 左右地图切换箭头按钮 */}
        {activeMapId === 'living' && (
          <button
            type="button"
            className="map-edge-arrow left"
            onClick={() => handleMapArrowClick('business')}
            title="切换至产业区地图"
          >
            ◀<br />产<br />业<br />区
          </button>
        )}
        {activeMapId === 'business' && (
          <button
            type="button"
            className="map-edge-arrow right"
            onClick={() => handleMapArrowClick('living')}
            title="切换至生活区地图"
          >
            ▶<br />生<br />活<br />区
          </button>
        )}

        <div
          className="city-map-viewport"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <div
            key={activeMapId}
            className="city-map-canvas map-slide-in"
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

            {activeMapId === 'business' && state.stats.heat >= 40 && (
              <div className="patrol-car-track" title="风声渐紧：警车正在城区巡逻">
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
              const localBusinesses = state.businesses.filter(
                (b) => routePrimaryLocation.get(b.routeId) === loc.id,
              );
              const isPoliceAlert =
                (loc.id === 'police_station' && state.stats.heat >= 40) ||
                (loc.id === 'dock_suburb' && state.stats.heat >= 55);
              const isDangerAlert =
                (loc.id === 'police_station' && state.stats.heat >= 60) ||
                policeParkedLocId === loc.id;

              return (
                <button
                  key={loc.id}
                  type="button"
                  className={`map-hotspot ${isCurrent ? 'current' : ''} ${hasTrend ? 'trending' : ''} ${isPoliceAlert ? 'heat-warn' : ''} ${isDangerAlert ? 'heat-danger' : ''}`}
                  style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
                  disabled={isMoving}
                  onClick={() => handleLocationClick(loc)}
                >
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
                    <div className="hotspot-buildings">
                      {localBusinesses.slice(0, 3).map((biz) => {
                        const def = config.routes.find((r) => r.id === biz.routeId);
                        return (
                          <BusinessBuildingSprite
                            key={biz.instanceId}
                            tier={def?.tier ?? 1}
                            level={biz.level}
                            branches={biz.branches}
                            category={biz.category}
                            name={biz.name}
                          />
                        );
                      })}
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

            {/* 主角像素小人 */}
            <div
              className="map-hero-anchor"
              style={{
                left: `${currentLocation.x}%`,
                top: `${currentLocation.y}%`,
                transitionDuration: `${moveDurationMs}ms`,
              }}
            >
              <ProtagonistSprite originId={state.originId} isMoving={isMoving} />
            </div>
          </div>
        </div>

        {openedLocation && (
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
        )}

        {showAssetsOverview && (
          <div className="location-drawer" style={{ maxHeight: '70%' }}>
            <div className="location-drawer-header">
              <strong>🏢 名下产业总览 ({state.businesses.length})</strong>
              <button className="pixel-btn" onClick={() => setShowAssetsOverview(false)}>
                ✕ 关闭
              </button>
            </div>
            <div className="location-drawer-body">
              {state.businesses.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  暂无名下产业，请点击地图上的「城中村」「夜市街」「CBD 写字楼」等地点立项开干！
                </div>
              ) : (
                state.businesses.map((biz) => {
                  const targetLocId = routePrimaryLocation.get(biz.routeId) ?? 'urban_village';
                  const targetLoc = config.locations.find((l) => l.id === targetLocId);
                  return (
                    <div key={biz.instanceId} className="pixel-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <span className={`tag ${biz.category}`} style={{ marginRight: 6 }}>
                          {biz.category === 'legal' ? '合法' : biz.category === 'gray' ? '灰色' : '非法'}
                        </span>
                        <strong>{biz.name}</strong>
                        <span style={{ marginLeft: 8, fontSize: 11, color: 'var(--neon-amber)' }}>
                          Lv.{biz.level} · {biz.branches} 店 · 估值 {formatMoney(biz.valuation)}
                        </span>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                          所在区域：{targetLoc?.name} · 上季净利 {biz.lastQuarterNet >= 0 ? '+' : ''}{formatMoney(biz.lastQuarterNet)}
                        </div>
                      </div>
                      <button
                        className="pixel-btn primary"
                        onClick={() => {
                          if (targetLoc) handleLocationClick(targetLoc);
                        }}
                      >
                        前往管理 →
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* 底部快捷切换、缩放与打开当前面板 */}
      <div className="map-footer-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>
            位置：<strong style={{ color: 'var(--neon-cyan)' }}>{activeMapId === 'business' ? '产业区' : '生活区'} · {currentLocation.name}</strong>
            {isMoving ? '（移动中...）' : ''}
          </span>
          <button
            className="pixel-btn"
            style={{ padding: '4px 8px', fontSize: 11 }}
            onClick={() => handleMapArrowClick(activeMapId === 'business' ? 'living' : 'business')}
          >
            ⇄ 切至{activeMapId === 'business' ? '生活区' : '产业区'}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {[1, 1.4, 1.8].map((z) => (
            <button
              key={z}
              className={`pixel-btn ${zoom === z ? 'primary' : ''}`}
              style={{ padding: '4px 8px', fontSize: 11 }}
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
            onClick={() => setOpenLocId(currentLocation.id)}
            disabled={isMoving}
          >
            打开「{currentLocation.name}」面板
          </button>
        </div>
      </div>
    </main>
  );
};
