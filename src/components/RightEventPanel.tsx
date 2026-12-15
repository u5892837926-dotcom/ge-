import React from 'react';
import type { GameConfigBundle, GameState } from '../types/game';
import { checkChoiceRequirement, getChoiceSuccessRate } from '../engine/eventEngine';
import { PixelArtBox } from './PixelArtBox';

interface RightEventPanelProps {
  state: GameState;
  config: GameConfigBundle;
  defaultAutoAdvance: boolean;
  onSelectChoice: (choiceId: string) => void;
  onNextQuarter: (autoAdvanceNext: boolean) => void;
}

export const RightEventPanel: React.FC<RightEventPanelProps> = ({
  state,
  config,
  defaultAutoAdvance,
  onSelectChoice,
  onNextQuarter,
}) => {
  const currentEvent = state.currentEventId
    ? config.events.find((e) => e.id === state.currentEventId)
    : null;
  const npc = currentEvent?.npcId
    ? config.npcs.find((n) => n.id === currentEvent.npcId)
    : undefined;

  return (
    <aside className="pixel-panel">
      <div className="panel-heading">
        <span>都市事件与账本</span>
        <span>{state.phase === 'event' ? '待抉择' : '动态'}</span>
      </div>

      {state.phase === 'event' && currentEvent && (
        <div className="pixel-card" style={{ borderColor: 'var(--neon-cyan)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <PixelArtBox
              assetKey={npc?.portraitKey ?? 'portraits/npcs/customer'}
              label={npc?.name ?? '街头来客'}
              badge={npc?.role}
              compact
              tone={currentEvent.category === 'police' || currentEvent.category === 'chain' || currentEvent.category === 'health' ? 'magenta' : 'amber'}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--neon-amber)' }}>
                {currentEvent.title}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                {currentEvent.description}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {currentEvent.choices.map((ch) => {
              const req = checkChoiceRequirement(state, ch);
              const prob = getChoiceSuccessRate(state, ch, config);
              return (
                <button
                  key={ch.id}
                  className="pixel-btn"
                  style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', gap: 8 }}
                  disabled={!req.ok}
                  onClick={() => onSelectChoice(ch.id)}
                >
                  <span>
                    {ch.label}
                    {!req.ok && (
                      <span style={{ color: 'var(--neon-red)', marginLeft: 6 }}>
                        [{req.reason}]
                      </span>
                    )}
                  </span>
                  {prob !== null && (
                    <span style={{ color: 'var(--neon-cyan)', flexShrink: 0 }}>
                      {Math.round(prob * 100)}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {state.phase === 'summary' && state.lastResolvedEvent && (
        <div className="pixel-card" style={{ borderColor: 'var(--neon-green)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontWeight: 700, color: 'var(--neon-green)' }}>
            事件结果 · {state.lastResolvedEvent.title}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-primary)' }}>
            {state.lastResolvedEvent.summary}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className={`pixel-btn ${defaultAutoAdvance ? '' : 'primary'}`}
              onClick={() => onNextQuarter(false)}
            >
              下一季（手动经营）
            </button>
            <button
              className={`pixel-btn ${defaultAutoAdvance ? 'primary' : 'auto'}`}
              onClick={() => onNextQuarter(true)}
            >
              ⚡ 下一季（自动推进至事件）
            </button>
          </div>
        </div>
      )}

      {state.phase !== 'event' && state.phase !== 'summary' && (
        <div className="pixel-card" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          请先点击城市地图前往各地点办理经营、兼职、减压或进修，也可点「⚡ 自动推进」直接抽取事件卡。
        </div>
      )}

      <div className="panel-heading" style={{ marginTop: 4 }}>
        <span>流水与见闻日志</span>
        <span>{state.logs.length} 条</span>
      </div>
      <div className="log-list">
        {state.logs.map((entry) => (
          <div key={entry.id} className={`log-item ${entry.kind}`}>
            <span style={{ color: 'var(--text-muted)', marginRight: 6 }}>[{entry.ageLabel}]</span>
            <span>{entry.text}</span>
          </div>
        ))}
      </div>
    </aside>
  );
};
