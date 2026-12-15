import { useCallback, useEffect, useState } from 'react';
import type { CareerId, GameConfigBundle, GameState, MapId, SkillKey } from './types/game';
import { loadGameConfig, validateConfigIntegrity } from './engine/dataLoader';
import {
  advanceToEventPhase,
  createNewGame,
  getRngFromState,
  moveToLocation,
  proceedToActionPhase,
  startNextQuarter,
  switchActiveMap,
} from './engine/gameLoop';
import {
  acquireCompetitor,
  dismissBusinessStaff,
  hireBusinessStaff,
  liquidateBusiness,
  openBusinessBranch,
  startBusinessRoute,
  upgradeBusinessRoute,
} from './engine/businessEngine';
import { performQuarterlyAction, type QuarterlyActionType } from './engine/actionEngine';
import { performPartTimeJob } from './engine/parttimeEngine';
import {
  collectStreetTrash,
  executeDeliveryWork,
  executeSecurityPatrol,
  executeThiefAction,
  switchActiveCareer,
  unlockCareer,
} from './engine/careerEngine';
import {
  bankDeposit,
  bankRepayDebt,
  bankTakeLoan,
  bankWithdraw,
  buyShopItem,
  sellInventoryCategories,
  useInventoryItem,
} from './engine/inventoryEngine';
import { resolveEventChoice } from './engine/eventEngine';
import {
  buildUmbrellaProtection,
  launderFundsToLegalBusiness,
  recruitScapegoat,
  triggerRunAwayOverseas,
} from './engine/specialEngine';
import { executeNpcInteraction } from './engine/npcEngine';
import { getAgeAndQuarter } from './engine/formatters';
import {
  loadSettings,
  saveSettings,
  type DifficultyLevel,
  type GameSettings,
} from './engine/settings';
import {
  clearAllSavesAsync,
  importWebLocalStorageToDesktop,
  isDesktopRuntime,
  listAllSaveMetas,
  loadGameAsync,
  saveGameAsync,
  type SaveSlot,
  type SaveSlotMeta,
} from './engine/storage';
import { TitleScreen } from './components/TitleScreen';
import { SettingsModal } from './components/SettingsModal';
import { NewGameWizard } from './components/NewGameWizard';
import { LeftStatusPanel } from './components/LeftStatusPanel';
import { CityMap } from './components/CityMap';
import { RightEventPanel } from './components/RightEventPanel';
import { InventoryModal } from './components/InventoryModal';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { EndingScreen } from './components/EndingScreen';

type ScreenView = 'title' | 'character_create' | 'playing';

export function App() {
  const [config, setConfig] = useState<GameConfigBundle | null>(null);
  const [configErrors, setConfigErrors] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [screen, setScreen] = useState<ScreenView>('title');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [showSettings, setShowSettings] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [saveModalMode, setSaveModalMode] = useState<'save' | 'load' | null>(null);
  const [savesDirPath, setSavesDirPath] = useState<string | null>(null);
  const [slotMetas, setSlotMetas] = useState<Record<SaveSlot, SaveSlotMeta | null>>({
    auto: null,
    slot1: null,
    slot2: null,
    slot3: null,
  });
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const refreshSaveMetas = useCallback(async () => {
    const metas = await listAllSaveMetas();
    setSlotMetas(metas);
  }, []);

  useEffect(() => {
    loadGameConfig()
      .then((bundle) => {
        const errs = validateConfigIntegrity(bundle);
        setConfigErrors(errs);
        setConfig(bundle);
      })
      .catch((err: unknown) => {
        setLoadError(err instanceof Error ? err.message : '加载配置失败');
      });

    void refreshSaveMetas();
    if (isDesktopRuntime()) {
      void window.desktopApi!.getSavesDir().then(setSavesDirPath).catch(() => {});
    }
  }, [refreshSaveMetas]);

  // 快捷键 B / I 打开随身背包
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'playing' || !gameState) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === 'b' || e.key === 'B' || e.key === 'i' || e.key === 'I') {
        setShowInventory((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, gameState]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const updateState = (next: GameState, toastMsg?: string) => {
    setGameState(next);
    const { label } = getAgeAndQuarter(next.turn, next.maxTurns);
    void saveGameAsync(next, 'auto', label).then(() => refreshSaveMetas());
    if (toastMsg) showToast(toastMsg);
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  if (loadError) {
    return (
      <div className="app-shell" style={{ padding: 32 }}>
        <div className="pixel-panel">
          <h2 style={{ color: 'var(--neon-red)' }}>配置加载失败</h2>
          <p>{loadError}</p>
        </div>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="app-shell" style={{ padding: 32 }}>
        <div className="pixel-panel">正在读取 JSON 配置与双区城市地图...</div>
      </div>
    );
  }

  const hasAnySave = Object.values(slotMetas).some(Boolean);

  const handleStartGame = (
    originId: string,
    talentIds: string[],
    chosenDifficulty: DifficultyLevel,
  ) => {
    if (chosenDifficulty !== settings.difficulty) {
      handleUpdateSettings({ ...settings, difficulty: chosenDifficulty });
    }
    const fresh = createNewGame(config, originId, talentIds, chosenDifficulty);
    updateState(fresh, '新人生已开启，已自动存档');
    setScreen('playing');
  };

  const handleContinueSlot = async (slot: SaveSlot) => {
    const loaded = await loadGameAsync(slot, config);
    if (loaded) {
      setGameState(loaded);
      setSaveModalMode(null);
      setScreen('playing');
      showToast('已读取本地存档');
    }
  };

  const handleSaveToSlot = async (slot: SaveSlot) => {
    if (!gameState) return;
    const { label } = getAgeAndQuarter(gameState.turn, gameState.maxTurns);
    const ok = await saveGameAsync(gameState, slot, label);
    await refreshSaveMetas();
    setSaveModalMode(null);
    showToast(ok ? `已保存至 ${slot}（${label}）` : '存档写入失败');
  };

  const handleReturnToTitle = async () => {
    if (gameState) {
      const { label } = getAgeAndQuarter(gameState.turn, gameState.maxTurns);
      await saveGameAsync(gameState, 'auto', label);
      await refreshSaveMetas();
    }
    setShowInventory(false);
    setScreen('title');
  };

  return (
    <div className="app-shell">
      {screen === 'playing' && gameState && (
        <header className="topbar">
          <div className="topbar-brand">
            <button className="pixel-btn" onClick={() => void handleReturnToTitle()}>
              ← 返回标题
            </button>
            <span className="brand-title">搞钱人生</span>
            <span className="brand-badge">
              {isDesktopRuntime() ? 'Windows 单机版' : '桌面开发版'}
            </span>
            {configErrors.length > 0 && (
              <span className="tag illegal">配置警告 {configErrors.length}</span>
            )}
          </div>

          <div className="topbar-actions">
            {toast && (
              <span style={{ color: 'var(--neon-cyan)', fontSize: 12, marginRight: 8 }}>
                ▶ {toast}
              </span>
            )}
            <button className="pixel-btn primary" onClick={() => setShowInventory(true)}>
              🎒 背包 (B)
            </button>
            <button className="pixel-btn" onClick={() => setSaveModalMode('save')}>
              💾 存档
            </button>
            <button className="pixel-btn" onClick={() => setSaveModalMode('load')}>
              📂 读档
            </button>
            <button className="pixel-btn" onClick={() => setShowSettings(true)}>
              ⚙ 设置
            </button>
            <button className="pixel-btn danger" onClick={() => setScreen('character_create')}>
              重新开局
            </button>
          </div>
        </header>
      )}

      {screen === 'title' && (
        <TitleScreen
          settings={settings}
          slotMetas={slotMetas}
          onNewGame={() => setScreen('character_create')}
          onContinueGame={(slot) => void handleContinueSlot(slot)}
          onOpenLoadModal={() => setSaveModalMode('load')}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {screen === 'character_create' && (
        <NewGameWizard
          config={config}
          initialDifficulty={settings.difficulty}
          onStartGame={handleStartGame}
          onBackToTitle={() => setScreen('title')}
        />
      )}

      {screen === 'playing' && gameState && (
        <>
          <div className="main-grid">
            <LeftStatusPanel
              state={gameState}
              config={config}
              onOpenInventory={() => setShowInventory(true)}
            />

            <CityMap
              state={gameState}
              config={config}
              animationSpeed={settings.animationSpeed}
              onSwitchMap={(mapId: MapId) => {
                setGameState(switchActiveMap(gameState, mapId));
              }}
              onMoveToLocation={(locationId: string, mapId: MapId) => {
                setGameState(moveToLocation(gameState, locationId, mapId));
              }}
              onStartRoute={(routeId) => {
                const res = startBusinessRoute(gameState, config, routeId);
                updateState(res.state, res.message);
              }}
              onUpgradeRoute={(instanceId, targetId) => {
                const res = upgradeBusinessRoute(gameState, config, instanceId, targetId);
                updateState(res.state, res.message);
              }}
              onOpenBranch={(instanceId) => {
                const res = openBusinessBranch(gameState, config, instanceId);
                updateState(res.state, res.message);
              }}
              onAcquireCompetitor={(instanceId) => {
                const res = acquireCompetitor(gameState, config, instanceId);
                updateState(res.state, res.message);
              }}
              onHireStaff={(instanceId, kind) => {
                const res = hireBusinessStaff(
                  gameState,
                  config,
                  instanceId,
                  kind,
                  getRngFromState(gameState),
                );
                updateState(res.state, res.message);
              }}
              onDismissStaff={(instanceId) => {
                const res = dismissBusinessStaff(gameState, instanceId);
                updateState(res.state, res.message);
              }}
              onLiquidate={(instanceId) => {
                const res = liquidateBusiness(gameState, instanceId);
                updateState(res.state, res.message);
              }}
              onLaunder={(instanceId, amount) => {
                const res = launderFundsToLegalBusiness(gameState, config, instanceId, amount);
                updateState(res.state, res.message);
              }}
              onRecruitScapegoat={() => {
                const res = recruitScapegoat(gameState);
                updateState(res.state, res.message);
              }}
              onBuildUmbrella={() => {
                const res = buildUmbrellaProtection(gameState);
                updateState(res.state, res.message);
              }}
              onRunAway={() => {
                const res = triggerRunAwayOverseas(gameState);
                updateState(res.state, res.message);
              }}
              onProceedToAction={() => {
                const next = proceedToActionPhase(
                  gameState,
                  config,
                  getRngFromState(gameState),
                );
                updateState(next);
              }}
              onPerformAction={(
                action: QuarterlyActionType,
                opts?: { skillId?: SkillKey; withProtection?: boolean },
              ) => {
                const prepared =
                  gameState.phase === 'business'
                    ? proceedToActionPhase(gameState, config, getRngFromState(gameState))
                    : gameState;
                if (prepared.stats.energy <= 0) {
                  updateState(prepared, '精神过劳卧床，本季跳过行动！');
                  return;
                }
                const res = performQuarterlyAction(
                  prepared,
                  config,
                  action,
                  getRngFromState(prepared),
                  opts,
                );
                updateState(res.state, res.message);
              }}
              onPerformPartTime={(jobId: string) => {
                const res = performPartTimeJob(
                  gameState,
                  config,
                  jobId,
                  getRngFromState(gameState),
                );
                updateState(res.state, res.message);
              }}
              onFinishQuarterActions={() => {
                const next = advanceToEventPhase(
                  gameState,
                  config,
                  getRngFromState(gameState),
                  { autoAdvance: false },
                );
                updateState(next);
              }}
              onAutoAdvance={() => {
                const next = advanceToEventPhase(
                  gameState,
                  config,
                  getRngFromState(gameState),
                  { autoAdvance: true },
                );
                updateState(next, '已自动推进至本季事件');
              }}
              onNpcInteract={(npcId, optionId) => {
                const res = executeNpcInteraction(
                  gameState,
                  config,
                  npcId,
                  optionId,
                  getRngFromState(gameState),
                );
                updateState(res.state, res.message);
              }}
              onUnlockCareer={(careerId: CareerId, locationId: string) => {
                const res = unlockCareer(gameState, config, careerId, locationId);
                updateState(res.state, res.message);
              }}
              onSwitchCareer={(careerId: CareerId) => {
                const res = switchActiveCareer(gameState, config, careerId);
                updateState(res.state, res.message);
              }}
              onThiefWork={(locationId: string) => {
                const res = executeThiefAction(
                  gameState,
                  config,
                  locationId,
                  getRngFromState(gameState),
                );
                updateState(res.state, res.message);
              }}
              onSecurityWork={(locationId: string) => {
                const res = executeSecurityPatrol(
                  gameState,
                  config,
                  locationId,
                  getRngFromState(gameState),
                );
                updateState(res.state, res.message);
              }}
              onDeliveryWork={(targetZone) => {
                const res = executeDeliveryWork(
                  gameState,
                  config,
                  targetZone,
                  getRngFromState(gameState),
                );
                updateState(res.state, res.message);
              }}
              onSellCategories={(mode) => {
                const res = sellInventoryCategories(
                  gameState,
                  config,
                  mode === 'fence' ? ['loot', 'valuable'] : ['trash', 'valuable'],
                  mode,
                );
                updateState(res.state, res.message);
              }}
              onBuyItem={(itemId) => {
                const res = buyShopItem(gameState, config, itemId);
                updateState(res.state, res.message);
              }}
              onCollectTrash={(nodeId) => {
                const res = collectStreetTrash(gameState, config, nodeId);
                updateState(res.state, res.message);
              }}
            />

            <RightEventPanel
              state={gameState}
              config={config}
              defaultAutoAdvance={settings.autoAdvanceMode}
              onSelectChoice={(choiceId) => {
                const res = resolveEventChoice(
                  gameState,
                  config,
                  choiceId,
                  getRngFromState(gameState),
                );
                updateState(res.state, res.ok ? undefined : res.message);
              }}
              onNextQuarter={(autoAdvanceNext) => {
                const next = startNextQuarter(
                  gameState,
                  config,
                  getRngFromState(gameState),
                  autoAdvanceNext,
                );
                updateState(next);
              }}
            />
          </div>

          {showInventory && (
            <InventoryModal
              state={gameState}
              config={config}
              onUseItem={(itemId) => {
                const res = useInventoryItem(gameState, config, itemId);
                updateState(res.state, res.message);
              }}
              onBankDeposit={(amt) => {
                const res = bankDeposit(gameState, amt);
                updateState(res.state, res.message);
              }}
              onBankWithdraw={(amt) => {
                const res = bankWithdraw(gameState, amt);
                updateState(res.state, res.message);
              }}
              onBankTakeLoan={(amt) => {
                const res = bankTakeLoan(gameState, amt);
                updateState(res.state, res.message);
              }}
              onBankRepayDebt={(amt) => {
                const res = bankRepayDebt(gameState, amt);
                updateState(res.state, res.message);
              }}
              onClose={() => setShowInventory(false)}
            />
          )}

          {gameState.phase === 'ended' && (
            <EndingScreen
              state={gameState}
              config={config}
              onRestart={() => setScreen('character_create')}
              onBackToTitle={() => void handleReturnToTitle()}
            />
          )}
        </>
      )}

      {saveModalMode && (
        <SaveSlotsModal
          mode={saveModalMode}
          slotMetas={slotMetas}
          savesDirPath={savesDirPath}
          onSelectSlot={(slot) => {
            if (saveModalMode === 'save') void handleSaveToSlot(slot);
            else void handleContinueSlot(slot);
          }}
          onImportLegacy={() => {
            void importWebLocalStorageToDesktop().then(async (count) => {
              await refreshSaveMetas();
              showToast(count > 0 ? `成功导入 ${count} 个旧网页版存档` : '未发现可导入的网页版存档');
            });
          }}
          onClose={() => setSaveModalMode(null)}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          hasSave={hasAnySave}
          onUpdateSettings={handleUpdateSettings}
          onClearSaves={() => {
            void clearAllSavesAsync().then(async () => {
              setGameState(null);
              await refreshSaveMetas();
              showToast('已清空所有本地存档');
            });
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

export default App;
