import React, { useEffect, useState } from 'react';

interface PixelArtBoxProps {
  assetKey: string;
  label: string;
  badge?: string;
  compact?: boolean;
  tone?: 'cyan' | 'magenta' | 'amber' | 'green';
}

const TONE_PALETTE: Record<NonNullable<PixelArtBoxProps['tone']>, [string, string]> = {
  cyan: ['#2ae8dc', '#103444'],
  magenta: ['#ff3e8a', '#3d102a'],
  amber: ['#ffb703', '#3b2608'],
  green: ['#4ade80', '#0f3620'],
};

function buildPixelSvgPlaceholder(label: string, accent: string, bg: string): string {
  const short = label.slice(0, 4);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 80" shape-rendering="crispEdges">
    <rect width="64" height="80" fill="#0d111c"/>
    <rect x="4" y="4" width="56" height="72" fill="${bg}" opacity="0.55"/>
    <rect x="6" y="8" width="12" height="6" fill="${accent}" opacity="0.35"/>
    <rect x="44" y="14" width="14" height="5" fill="#ff3e8a" opacity="0.4"/>
    <rect x="20" y="16" width="24" height="22" fill="#232c45"/>
    <rect x="22" y="18" width="20" height="18" fill="#d9a882"/>
    <rect x="20" y="14" width="24" height="8" fill="#161a26"/>
    <rect x="25" y="25" width="4" height="3" fill="#111520"/>
    <rect x="35" y="25" width="4" height="3" fill="#111520"/>
    <rect x="14" y="40" width="36" height="34" fill="#1a2135"/>
    <rect x="16" y="42" width="32" height="30" fill="#283552"/>
    <rect x="14" y="40" width="2" height="34" fill="${accent}" opacity="0.7"/>
    <text x="32" y="75" font-family="monospace" font-size="7" text-anchor="middle" fill="#eef2ff">${short}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const PixelArtBox: React.FC<PixelArtBoxProps> = ({
  assetKey,
  label,
  badge,
  compact = false,
  tone = 'cyan',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [assetKey]);

  const [accent, bg] = TONE_PALETTE[tone];
  const src = imgFailed
    ? buildPixelSvgPlaceholder(label, accent, bg)
    : `./assets/${assetKey}.png`;

  return (
    <div className={`portrait-frame ${compact ? 'compact' : ''}`}>
      <img
        key={assetKey}
        src={src}
        alt={label}
        onError={() => {
          if (!imgFailed) setImgFailed(true);
        }}
      />
      <div className="portrait-tag">
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
        {badge && <span style={{ color: accent, flexShrink: 0 }}>{badge}</span>}
      </div>
    </div>
  );
};
