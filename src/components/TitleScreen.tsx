import React from 'react';
import { GAME_VERSION, type GameSettings } from '../engine/settings';
import { SAVE_SLOTS, type SaveSlot, type SaveSlotMeta } from '../engine/storage';
import { formatMoney } from '../engine/formatters';

interface TitleScreenProps {
  settings: GameSettings;
  slotMetas: Record<SaveSlot, SaveSlotMeta | null>;
  onNewGame: () => void;
  onContinueGame: (slot: SaveSlot) => void;
  onOpenLoadModal: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  settings,
  slotMetas,
  onNewGame,
  onContinueGame,
  onOpenLoadModal,
  onOpenSettings,
}) => {
  const availableMetas = SAVE_SLOTS.map((s) => slotMetas[s]).filter(
    (m): m is SaveSlotMeta => Boolean(m),
  );
  availableMetas.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  const latestSave = availableMetas[0] ?? null;
  const hasSave = Boolean(latestSave);

  const diffLabel =
    settings.difficulty === 'easy'
      ? '简单'
      : settings.difficulty === 'hard'
        ? '地狱'
        : '普通';

  return (
    <div className="title-screen">
      <div
        className="title-bg-layer"
        style={{ backgroundImage: 'url("./assets/map/city_map.png")' }}
      />
      <div className="title-vignette" />

      <div className="title-card chinese-parent-style">
        <div className="title-hero-column">
          <div className="title-portrait-frame">
            <img
              src="./assets/portraits/protagonist/urban_village_youth.png"
              alt="城中村少年"
            />
          </div>
          <span className="tag legal" style={{ alignSelf: 'center' }}>
            {GAME_VERSION}
          </span>
        </div>

        <div className="title-menu-column">
          <div className="title-logo-kicker">URBAN HUSTLE SIMULATOR · 单机桌面版</div>
          <h1 className="title-logo-main">搞钱人生</h1>
          <p className="title-tagline">
            从城中村巷口到生活区霓虹街市——168 个季度的城市生存博弈。
            双地图闯荡、职业切换、背包理财与风险抉择，书写你自己的都市发家史。
          </p>

          <div className="title-btn-group">
            <button type="button" className="pixel-btn primary title-main-btn" onClick={onNewGame}>
              ▶ 新游戏（选难度 · 人物 · 天赋）
            </button>

            <button
              type="button"
              className="pixel-btn auto title-main-btn"
              disabled={!hasSave}
              onClick={() => latestSave && onContinueGame(latestSave.slot)}
              title={hasSave ? '读取最近本地进度继续' : '暂无本地存档'}
            >
              {hasSave
                ? `⏯ 继续游戏（${latestSave!.ageLabel} · ${formatMoney(latestSave!.cash)}）`
                : '⏯ 继续游戏（暂无存档）'}
            </button>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="pixel-btn title-main-btn"
                style={{ flex: 1 }}
                disabled={!hasSave}
                onClick={onOpenLoadModal}
              >
                📂 选择存档槽 ({availableMetas.length})
              </button>
              <button
                type="button"
                className="pixel-btn title-main-btn"
                style={{ flex: 1 }}
                onClick={onOpenSettings}
              >
                ⚙ 游戏设置（{diffLabel}）
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
