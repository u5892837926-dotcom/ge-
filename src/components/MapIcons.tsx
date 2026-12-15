import React from 'react';
import type { LocationIconType, RouteCategory } from '../types/game';

export const ProtagonistSprite: React.FC<{
  originId: string;
  isMoving: boolean;
}> = ({ originId, isMoving }) => {
  const jacketColor =
    originId === 'rich_second_gen'
      ? '#ff3e8a'
      : originId === 'small_town_grind'
        ? '#38bdf8'
        : originId === 'demolition_heir'
          ? '#ffb703'
          : originId === 'migrant_worker'
            ? '#fb923c'
            : '#2ae8dc';

  return (
    <div className={`map-hero-sprite ${isMoving ? 'walking' : ''}`} title="主角当前位置">
      <svg viewBox="0 0 24 28" width="32" height="36" shapeRendering="crispEdges">
        <ellipse cx="12" cy="25" rx="7" ry="2" fill="rgba(0,0,0,0.65)" />
        {/* hair */}
        <rect x="7" y="2" width="10" height="4" fill="#151822" />
        {/* face */}
        <rect x="8" y="6" width="8" height="6" fill="#e5b893" />
        <rect x="9" y="8" width="2" height="2" fill="#111520" />
        <rect x="13" y="8" width="2" height="2" fill="#111520" />
        {/* jacket */}
        <rect x="6" y="12" width="12" height="8" fill={jacketColor} />
        <rect x="9" y="12" width="6" height="8" fill="#1e2538" />
        {/* legs */}
        <rect x="7" y="20" width="4" height="5" fill="#1b2234" />
        <rect x="13" y="20" width="4" height="5" fill="#1b2234" />
        {/* neon outline highlight */}
        <rect x="6" y="12" width="1" height="8" fill="#ffffff" opacity="0.4" />
      </svg>
      <span className="hero-pin-label">我</span>
    </div>
  );
};

export const BusinessBuildingSprite: React.FC<{
  tier: 1 | 2 | 3;
  level: number;
  branches: number;
  category: RouteCategory;
  name: string;
}> = ({ tier, level, branches, category, name }) => {
  const effectiveTier = tier === 3 || level >= 3 || branches >= 4 ? 3 : tier === 2 || branches >= 2 ? 2 : 1;
  const accent =
    category === 'legal' ? '#4ade80' : category === 'gray' ? '#ffb703' : '#ff3e8a';

  if (effectiveTier === 1) {
    // 小推车 / 摊位
    return (
      <svg viewBox="0 0 20 20" width="20" height="20" shapeRendering="crispEdges">
        <title>{`${name}（基础摊点）`}</title>
        <rect x="2" y="3" width="16" height="4" fill={accent} />
        <rect x="3" y="7" width="14" height="6" fill="#283552" />
        <rect x="4" y="8" width="5" height="3" fill="#fef08a" />
        <rect x="4" y="13" width="3" height="3" fill="#0f172a" />
        <rect x="13" y="13" width="3" height="3" fill="#0f172a" />
      </svg>
    );
  }

  if (effectiveTier === 2) {
    // 霓虹店面
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" shapeRendering="crispEdges">
        <title>{`${name}（霓虹门店）`}</title>
        <rect x="3" y="4" width="18" height="16" fill="#1e293b" />
        <rect x="2" y="6" width="20" height="3" fill={accent} />
        <rect x="5" y="11" width="5" height="5" fill="#38bdf8" />
        <rect x="13" y="11" width="6" height="9" fill="#0f172a" />
        <rect x="14" y="12" width="4" height="4" fill="#fef08a" />
      </svg>
    );
  }

  // 霓虹大楼
  return (
    <svg viewBox="0 0 26 28" width="26" height="28" shapeRendering="crispEdges">
      <title>{`${name}（旗舰大楼）`}</title>
      <rect x="5" y="2" width="16" height="24" fill="#172036" />
      <rect x="7" y="0" width="12" height="2" fill={accent} />
      <rect x="4" y="5" width="18" height="2" fill={accent} />
      <rect x="7" y="9" width="4" height="3" fill="#2ae8dc" />
      <rect x="15" y="9" width="4" height="3" fill="#2ae8dc" />
      <rect x="7" y="14" width="4" height="3" fill="#fef08a" />
      <rect x="15" y="14" width="4" height="3" fill="#2ae8dc" />
      <rect x="10" y="20" width="6" height="6" fill="#ff3e8a" />
    </svg>
  );
};

export const PoliceCarSprite: React.FC<{ alertLabel?: string }> = ({ alertLabel }) => (
  <div className="police-cruiser-icon" title={alertLabel ?? '警方巡逻中'}>
    <svg viewBox="0 0 24 16" width="24" height="16" shapeRendering="crispEdges">
      <rect x="3" y="5" width="18" height="7" fill="#e2e8f0" />
      <rect x="6" y="2" width="12" height="4" fill="#1e293b" />
      <rect x="9" y="0" width="3" height="2" fill="#ff3b3b" className="siren-red" />
      <rect x="12" y="0" width="3" height="2" fill="#38bdf8" className="siren-blue" />
      <rect x="1" y="8" width="22" height="3" fill="#1d4ed8" />
      <rect x="5" y="12" width="4" height="3" fill="#090d16" />
      <rect x="15" y="12" width="4" height="3" fill="#090d16" />
    </svg>
  </div>
);

export const DistrictBadgeIcon: React.FC<{
  type: LocationIconType;
  heatLevel?: number;
}> = ({ type, heatLevel = 0 }) => {
  const policeColor =
    heatLevel >= 60 ? '#ff3b3b' : heatLevel >= 40 ? '#ffb703' : '#38bdf8';

  switch (type) {
    case 'police':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="3" width="12" height="11" fill="#1e293b" />
          <rect x="5" y="1" width="6" height="3" fill={policeColor} />
          <rect x="6" y="6" width="4" height="4" fill={policeColor} />
        </svg>
      );
    case 'hospital':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="2" width="12" height="12" fill="#e2e8f0" />
          <rect x="7" y="4" width="2" height="8" fill="#ef4444" />
          <rect x="4" y="7" width="8" height="2" fill="#ef4444" />
        </svg>
      );
    case 'cbd':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="4" y="1" width="8" height="14" fill="#0f172a" />
          <rect x="5" y="3" width="2" height="2" fill="#2ae8dc" />
          <rect x="9" y="3" width="2" height="2" fill="#2ae8dc" />
          <rect x="5" y="7" width="2" height="2" fill="#ff3e8a" />
          <rect x="9" y="7" width="2" height="2" fill="#2ae8dc" />
        </svg>
      );
    case 'night_market':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="4" width="12" height="3" fill="#ff3e8a" />
          <rect x="3" y="7" width="3" height="5" fill="#ffb703" />
          <rect x="10" y="7" width="3" height="5" fill="#ffb703" />
        </svg>
      );
    case 'urban_village':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="4" width="5" height="10" fill="#334155" />
          <rect x="8" y="2" width="6" height="12" fill="#475569" />
          <rect x="3" y="6" width="2" height="2" fill="#ffb703" />
          <rect x="10" y="5" width="2" height="2" fill="#2ae8dc" />
        </svg>
      );
    case 'commercial':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="3" width="12" height="11" fill="#312e81" />
          <rect x="2" y="3" width="12" height="3" fill="#ff3e8a" />
          <rect x="4" y="8" width="8" height="4" fill="#2ae8dc" />
        </svg>
      );
    case 'dock':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="1" y="11" width="14" height="4" fill="#0369a1" />
          <rect x="3" y="6" width="8" height="5" fill="#f97316" />
          <rect x="11" y="2" width="2" height="9" fill="#94a3b8" />
        </svg>
      );
    case 'park':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="11" width="12" height="3" fill="#15803d" />
          <rect x="5" y="4" width="6" height="6" fill="#4ade80" />
          <rect x="7" y="9" width="2" height="3" fill="#92400e" />
        </svg>
      );
    case 'stadium':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="3" width="12" height="10" fill="#dc2626" />
          <rect x="4" y="5" width="8" height="6" fill="#22c55e" />
          <rect x="7" y="5" width="2" height="6" fill="#ffffff" />
        </svg>
      );
    case 'bar':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="3" y="3" width="10" height="2" fill="#2ae8dc" />
          <rect x="4" y="5" width="8" height="3" fill="#ff3e8a" />
          <rect x="7" y="8" width="2" height="4" fill="#e2e8f0" />
          <rect x="5" y="12" width="6" height="2" fill="#e2e8f0" />
        </svg>
      );
    case 'club':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="3" width="12" height="11" fill="#4c1d95" />
          <rect x="2" y="3" width="12" height="3" fill="#f472b6" />
          <rect x="5" y="8" width="6" height="3" fill="#ffb703" />
        </svg>
      );
    case 'upscale_res':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="3" y="2" width="10" height="12" fill="#1e3a8a" />
          <rect x="4" y="4" width="3" height="2" fill="#fde047" />
          <rect x="9" y="4" width="3" height="2" fill="#fde047" />
          <rect x="4" y="8" width="3" height="2" fill="#38bdf8" />
          <rect x="9" y="8" width="3" height="2" fill="#38bdf8" />
        </svg>
      );
    case 'low_res':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="4" width="12" height="10" fill="#78350f" />
          <rect x="4" y="6" width="2" height="2" fill="#fef08a" />
          <rect x="10" y="6" width="2" height="2" fill="#fef08a" />
          <rect x="6" y="10" width="4" height="4" fill="#451a03" />
        </svg>
      );
    case 'delivery_hub':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="4" width="12" height="8" fill="#0284c7" />
          <rect x="4" y="6" width="8" height="4" fill="#facc15" />
          <rect x="3" y="12" width="3" height="2" fill="#0f172a" />
          <rect x="10" y="12" width="3" height="2" fill="#0f172a" />
        </svg>
      );
    case 'waste_yard':
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="8" width="12" height="6" fill="#57534e" />
          <rect x="4" y="5" width="4" height="4" fill="#84cc16" />
          <rect x="8" y="4" width="4" height="5" fill="#d97706" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges">
          <rect x="2" y="3" width="12" height="10" fill="#1e293b" />
          <rect x="4" y="5" width="3" height="3" fill="#2ae8dc" />
          <rect x="9" y="5" width="3" height="3" fill="#ffb703" />
        </svg>
      );
  }
};
