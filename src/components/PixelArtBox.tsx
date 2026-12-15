import React, { useEffect, useState } from 'react';

interface PixelArtBoxProps {
  assetKey: string;
  label: string;
  badge?: string;
  compact?: boolean;
  eventHero?: boolean;
  tone?: 'cyan' | 'magenta' | 'amber' | 'green';
  moodClass?: 'mood-relaxed' | 'mood-tense' | 'mood-anxious' | 'mood-depressed';
  moodBadge?: string;
}

const TONE_PALETTE: Record<NonNullable<PixelArtBoxProps['tone']>, [string, string]> = {
  cyan: ['#2ae8dc', '#103444'],
  magenta: ['#ff3e8a', '#3d102a'],
  amber: ['#ffb703', '#3b2608'],
  green: ['#4ade80', '#0f3620'],
};

interface CharSpriteSpec {
  skyBg: string;
  leftGlow: string;
  rightGlow: string;
  skin: string;
  skinShade: string;
  hair: string;
  coat: string;
  coatShade: string;
  shirt: string;
  accessory?: 'glasses' | 'sunglasses' | 'cop_cap' | 'flat_cap' | 'helmet' | 'pen' | 'gold_chain' | 'teacup' | 'scar' | 'apron' | 'trench' | 'milktea';
  smirk?: 'stern' | 'smile' | 'smug';
}

const CHAR_SPECS: Record<string, CharSpriteSpec> = {
  'portraits/protagonist/rich_second_gen': {
    skyBg: '#120d22',
    leftGlow: '#2ae8dc',
    rightGlow: '#ff3e8a',
    skin: '#ebc09a',
    skinShade: '#c6936c',
    hair: '#1f1628',
    coat: '#6b1634',
    coatShade: '#420d20',
    shirt: '#f1f5f9',
    accessory: 'gold_chain',
    smirk: 'smug',
  },
  'portraits/protagonist/migrant_worker': {
    skyBg: '#0c1520',
    leftGlow: '#2ae8dc',
    rightGlow: '#fb923c',
    skin: '#d49d73',
    skinShade: '#aa744e',
    hair: '#14171f',
    coat: '#f97316',
    coatShade: '#1e3a5f',
    shirt: '#334155',
    accessory: 'helmet',
    smirk: 'stern',
  },
  'portraits/protagonist/entrepreneur': {
    skyBg: '#0f1624',
    leftGlow: '#2ae8dc',
    rightGlow: '#ffb703',
    skin: '#e5b48c',
    skinShade: '#be8a62',
    hair: '#181c28',
    coat: '#334155',
    coatShade: '#1e293b',
    shirt: '#0f172a',
    accessory: 'pen',
    smirk: 'smile',
  },
  'portraits/protagonist/tycoon': {
    skyBg: '#090c18',
    leftGlow: '#ffb703',
    rightGlow: '#2ae8dc',
    skin: '#e2b189',
    skinShade: '#b8855d',
    hair: '#1e2433',
    coat: '#181e2c',
    coatShade: '#0d111a',
    shirt: '#7f1d1d',
    accessory: 'trench',
    smirk: 'smug',
  },
  'portraits/npcs/district_cop': {
    skyBg: '#0a1222',
    leftGlow: '#38bdf8',
    rightGlow: '#ef4444',
    skin: '#d9a47a',
    skinShade: '#b07b55',
    hair: '#333b4d',
    coat: '#172554',
    coatShade: '#0f172a',
    shirt: '#60a5fa',
    accessory: 'cop_cap',
    smirk: 'stern',
  },
  'portraits/npcs/underground_boss': {
    skyBg: '#160918',
    leftGlow: '#ff3e8a',
    rightGlow: '#0891b2',
    skin: '#cfa07a',
    skinShade: '#9e704c',
    hair: '#11131a',
    coat: '#18181b',
    coatShade: '#09090b',
    shirt: '#27272a',
    accessory: 'scar',
    smirk: 'stern',
  },
  'portraits/npcs/angel_investor': {
    skyBg: '#0a1324',
    leftGlow: '#38bdf8',
    rightGlow: '#f59e0b',
    skin: '#ebc19d',
    skinShade: '#c49670',
    hair: '#1c202b',
    coat: '#1e3a5f',
    coatShade: '#10233d',
    shirt: '#e2e8f0',
    accessory: 'glasses',
    smirk: 'smile',
  },
  'portraits/npcs/old_thief': {
    skyBg: '#0d1118',
    leftGlow: '#2ae8dc',
    rightGlow: '#f97316',
    skin: '#cfa27e',
    skinShade: '#9e7452',
    hair: '#64748b',
    coat: '#292524',
    coatShade: '#1c1917',
    shirt: '#44403c',
    accessory: 'flat_cap',
    smirk: 'smug',
  },
  'portraits/npcs/mystery_patron': {
    skyBg: '#090f18',
    leftGlow: '#2ae8dc',
    rightGlow: '#d97706',
    skin: '#dec0a4',
    skinShade: '#a68265',
    hair: '#94a3b8',
    coat: '#1e293b',
    coatShade: '#0f172a',
    shirt: '#334155',
    accessory: 'teacup',
    smirk: 'smile',
  },
  'portraits/npcs/customer': {
    skyBg: '#121320',
    leftGlow: '#2ae8dc',
    rightGlow: '#ffb703',
    skin: '#e7ba95',
    skinShade: '#c2906a',
    hair: '#1b1d28',
    coat: '#2563eb',
    coatShade: '#1d4ed8',
    shirt: '#f8fafc',
    accessory: 'milktea',
    smirk: 'smile',
  },
  'portraits/npcs/staff': {
    skyBg: '#0e141f',
    leftGlow: '#2ae8dc',
    rightGlow: '#f59e0b',
    skin: '#e0b38d',
    skinShade: '#b88862',
    hair: '#171923',
    coat: '#334155',
    coatShade: '#1e293b',
    shirt: '#475569',
    accessory: 'apron',
    smirk: 'stern',
  },
};

function buildCharacterPixelSvg(
  assetKey: string,
  label: string,
  accent: string,
  bg: string,
): string {
  const s: CharSpriteSpec = CHAR_SPECS[assetKey] ?? {
    skyBg: '#0d111c',
    leftGlow: accent,
    rightGlow: '#ff3e8a',
    skin: '#e2b28a',
    skinShade: '#b88862',
    hair: '#181c28',
    coat: '#26334d',
    coatShade: '#182133',
    shirt: bg,
    smirk: 'smile',
  };

  const extraHead: string[] = [];
  const extraBody: string[] = [];

  if (s.accessory === 'cop_cap') {
    extraHead.push(
      '<rect x="17" y="10" width="30" height="7" fill="#172554"/>',
      '<rect x="19" y="17" width="26" height="3" fill="#090d16"/>',
      '<rect x="29" y="11" width="6" height="4" fill="#fbbf24"/>',
    );
    extraBody.push(
      '<rect x="15" y="42" width="5" height="3" fill="#38bdf8"/>',
      '<rect x="44" y="42" width="5" height="3" fill="#38bdf8"/>',
      '<rect x="30" y="42" width="4" height="24" fill="#0f172a"/>',
    );
  } else if (s.accessory === 'flat_cap') {
    extraHead.push(
      '<rect x="18" y="11" width="28" height="7" fill="#3f3f46"/>',
      '<rect x="20" y="17" width="26" height="3" fill="#18181b"/>',
      '<rect x="24" y="34" width="16" height="2" fill="#94a3b8" opacity="0.6"/>',
    );
    extraBody.push(
      '<rect x="44" y="54" width="8" height="11" fill="#f8fafc"/>',
      '<rect x="46" y="57" width="4" height="5" fill="#ef4444"/>',
    );
  } else if (s.accessory === 'helmet') {
    extraHead.push(
      '<rect x="18" y="9" width="28" height="8" fill="#facc15"/>',
      '<rect x="16" y="15" width="32" height="3" fill="#eab308"/>',
    );
    extraBody.push(
      '<rect x="19" y="42" width="4" height="30" fill="#fef08a"/>',
      '<rect x="41" y="42" width="4" height="30" fill="#fef08a"/>',
      '<rect x="18" y="56" width="28" height="3" fill="#fef08a"/>',
    );
  } else if (s.accessory === 'glasses') {
    extraHead.push(
      '<rect x="22" y="24" width="8" height="5" fill="none" stroke="#94a3b8" stroke-width="1"/>',
      '<rect x="34" y="24" width="8" height="5" fill="none" stroke="#94a3b8" stroke-width="1"/>',
      '<rect x="30" y="26" width="4" height="1" fill="#94a3b8"/>',
    );
    extraBody.push(
      '<rect x="29" y="42" width="6" height="22" fill="#1d4ed8"/>',
      '<rect x="39" y="49" width="2" height="7" fill="#e2e8f0"/>',
    );
  } else if (s.accessory === 'scar') {
    extraHead.push(
      '<rect x="21" y="23" width="2" height="6" fill="#be123c"/>',
      '<rect x="23" y="29" width="2" height="3" fill="#be123c"/>',
    );
    extraBody.push(
      '<rect x="27" y="44" width="10" height="4" fill="#09090b"/>',
      '<rect x="29" y="45" width="3" height="2" fill="#2ae8dc" opacity="0.6"/>',
    );
  } else if (s.accessory === 'gold_chain') {
    extraBody.push(
      '<rect x="24" y="41" width="16" height="3" fill="#fbbf24"/>',
      '<rect x="26" y="44" width="12" height="2" fill="#f59e0b"/>',
      '<rect x="18" y="29" width="2" height="2" fill="#e2e8f0"/>',
    );
  } else if (s.accessory === 'pen' || s.accessory === 'trench') {
    extraBody.push(
      '<rect x="29" y="42" width="6" height="24" fill="#991b1b"/>',
      '<rect x="39" y="49" width="4" height="2" fill="#fbbf24"/>',
    );
  } else if (s.accessory === 'apron') {
    extraBody.push(
      '<rect x="20" y="46" width="24" height="28" fill="#15803d"/>',
      '<rect x="22" y="42" width="3" height="5" fill="#15803d"/>',
      '<rect x="39" y="42" width="3" height="5" fill="#15803d"/>',
      '<rect x="28" y="54" width="8" height="4" fill="#fef08a"/>',
    );
  } else if (s.accessory === 'teacup') {
    extraBody.push(
      '<rect x="38" y="56" width="10" height="8" fill="#67e8f9"/>',
      '<rect x="40" y="52" width="2" height="3" fill="#e2e8f0" opacity="0.6"/>',
      '<rect x="44" y="51" width="2" height="4" fill="#e2e8f0" opacity="0.5"/>',
    );
  } else if (s.accessory === 'milktea') {
    extraBody.push(
      '<rect x="42" y="52" width="8" height="12" fill="#fde68a"/>',
      '<rect x="42" y="50" width="8" height="2" fill="#f43f5e"/>',
      '<rect x="45" y="44" width="2" height="6" fill="#2ae8dc"/>',
    );
  }

  const mouthSvg =
    s.smirk === 'stern'
      ? '<rect x="28" y="34" width="8" height="2" fill="#7c4a33"/>'
      : s.smirk === 'smug'
        ? '<rect x="28" y="34" width="7" height="1" fill="#7c4a33"/><rect x="34" y="33" width="3" height="1" fill="#7c4a33"/>'
        : '<rect x="28" y="34" width="8" height="1" fill="#7c4a33"/><rect x="29" y="35" width="6" height="1" fill="#f8fafc" opacity="0.5"/>';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 80" shape-rendering="crispEdges">
    <rect width="64" height="80" fill="${s.skyBg}"/>
    <rect x="0" y="10" width="18" height="70" fill="#141a2b"/>
    <rect x="46" y="14" width="18" height="66" fill="#141a2b"/>
    <rect x="4" y="18" width="10" height="5" fill="${s.leftGlow}" opacity="0.65"/>
    <rect x="3" y="32" width="12" height="4" fill="${s.leftGlow}" opacity="0.35"/>
    <rect x="49" y="22" width="11" height="6" fill="${s.rightGlow}" opacity="0.65"/>
    <rect x="50" y="36" width="9" height="4" fill="${s.rightGlow}" opacity="0.4"/>
    <rect x="0" y="8" width="64" height="1" fill="#334155" opacity="0.5"/>
    <rect x="27" y="37" width="10" height="7" fill="${s.skinShade}"/>
    <rect x="13" y="42" width="38" height="38" fill="${s.coat}"/>
    <rect x="13" y="42" width="2" height="38" fill="${s.leftGlow}" opacity="0.7"/>
    <rect x="49" y="42" width="2" height="38" fill="${s.rightGlow}" opacity="0.6"/>
    <rect x="25" y="42" width="14" height="38" fill="${s.shirt}"/>
    <rect x="13" y="54" width="8" height="26" fill="${s.coatShade}" opacity="0.55"/>
    <rect x="43" y="54" width="8" height="26" fill="${s.coatShade}" opacity="0.55"/>
    ${extraBody.join('')}
    <rect x="20" y="16" width="24" height="22" fill="${s.skin}"/>
    <rect x="38" y="18" width="6" height="19" fill="${s.skinShade}" opacity="0.45"/>
    <rect x="19" y="24" width="2" height="5" fill="${s.skinShade}"/>
    <rect x="43" y="24" width="2" height="5" fill="${s.skinShade}"/>
    <rect x="19" y="12" width="26" height="9" fill="${s.hair}"/>
    <rect x="19" y="17" width="3" height="8" fill="${s.hair}"/>
    <rect x="42" y="17" width="3" height="8" fill="${s.hair}"/>
    <rect x="20" y="12" width="2" height="7" fill="${s.leftGlow}" opacity="0.45"/>
    <rect x="23" y="22" width="6" height="2" fill="#11131a"/>
    <rect x="35" y="22" width="6" height="2" fill="#11131a"/>
    <rect x="24" y="25" width="4" height="3" fill="#ffffff"/>
    <rect x="25" y="25" width="3" height="3" fill="#111520"/>
    <rect x="36" y="25" width="4" height="3" fill="#ffffff"/>
    <rect x="36" y="25" width="3" height="3" fill="#111520"/>
    <rect x="31" y="27" width="2" height="4" fill="${s.skinShade}"/>
    ${mouthSvg}
    ${extraHead.join('')}
    <title>${label}</title>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const PixelArtBox: React.FC<PixelArtBoxProps> = ({
  assetKey,
  label,
  badge,
  compact = false,
  eventHero = false,
  tone = 'cyan',
  moodClass,
  moodBadge,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [assetKey]);

  const [accent, bg] = TONE_PALETTE[tone];
  const src = imgFailed
    ? buildCharacterPixelSvg(assetKey, label, accent, bg)
    : `./assets/${assetKey}.png`;

  return (
    <div
      className={`portrait-frame ${compact ? 'compact' : ''} ${eventHero ? 'event-hero' : ''} ${moodClass ?? ''}`}
    >
      <img
        key={assetKey}
        src={src}
        alt={label}
        onError={() => {
          if (!imgFailed) setImgFailed(true);
        }}
      />
      <div className="portrait-mood-fx" />
      <div className="portrait-corner tl" />
      <div className="portrait-corner tr" />
      {moodBadge && <span className="portrait-mood-pill">{moodBadge}</span>}
      <div className="portrait-tag">
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {label}
        </span>
        {badge && <span style={{ color: accent, flexShrink: 0 }}>{badge}</span>}
      </div>
    </div>
  );
};
