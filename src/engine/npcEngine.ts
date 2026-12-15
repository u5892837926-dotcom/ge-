import type { GameConfigBundle, GameState, NpcDef } from '../types/game';
import { clamp, formatMoney, getAgeAndQuarter, getHeatTier, getReputationTier } from './formatters';
import { getCareerState, unlockCareer } from './careerEngine';
import { hasInventoryItem, removeItemFromInventory } from './inventoryEngine';
import { applyStressDelta } from './stressEngine';
import type { Rng } from './rng';

export interface NpcInteractionOption {
  id: string;
  label: string;
  hint: string;
  costCash?: number;
  costEnergy?: number;
  disabledReason?: string;
}

export interface NpcDialogueState {
  npc: NpcDef;
  favorability: number;
  favorLabel: string;
  greeting: string;
  options: NpcInteractionOption[];
}

export function getNpcFavorability(state: GameState, npcId: string): number {
  return clamp(state.npcFavorability?.[npcId] ?? 20, 0, 100);
}

export function getNpcFavorabilityTier(fav: number): { label: string; color: string } {
  if (fav >= 75) return { label: '生死莫逆', color: '#fbbf24' };
  if (fav >= 50) return { label: '老铁熟人', color: '#4ade80' };
  if (fav >= 25) return { label: '点头之交', color: '#2ae8dc' };
  return { label: '初来乍到', color: '#94a3b8' };
}

function appendLog(
  state: GameState,
  kind: 'info' | 'income' | 'risk' | 'event' | 'ending',
  text: string,
): GameState {
  const { label } = getAgeAndQuarter(state.turn, state.maxTurns);
  return {
    ...state,
    logs: [
      {
        id: `log_${state.turn}_${state.logs.length}_${Math.random().toString(36).slice(2, 6)}`,
        turn: state.turn,
        ageLabel: label,
        phase: state.phase,
        kind,
        text,
      },
      ...state.logs,
    ].slice(0, 120),
  };
}

export function getNpcDialogueState(
  state: GameState,
  config: GameConfigBundle,
  npcId: string,
): NpcDialogueState | null {
  const npc = config.npcs.find((n) => n.id === npcId);
  if (!npc) return null;

  const heatTier = getHeatTier(state.stats.heat);
  const repTier = getReputationTier(state.stats.reputation);
  const visitedThisTurn = (state.npcVisitedTurns?.[npcId] ?? -1) === state.turn;
  const favorability = getNpcFavorability(state, npcId);
  const favorLabel = getNpcFavorabilityTier(favorability).label;
  const friendlyDiscount = favorability >= 60 ? 0.85 : 1;
  const activeTrend = state.activeTrends[0]
    ? config.trends.find((t) => t.id === state.activeTrends[0].trendId)
    : undefined;

  let greeting = npc.description;
  const options: NpcInteractionOption[] = [];

  switch (npcId) {
    case 'landlord': {
      greeting =
        favorability >= 60
          ? `陈姐熟稔地拍拍你肩膀：“自家孩子客气啥！锅里炖着排骨汤呢，累了尽管来歇脚。”`
          : state.cash < 5000
            ? `“手头又紧了？行了，先来陈姐屋里喝碗汤歇歇脚，别把身子熬垮了。”`
            : `“听说城里最近正刮【${activeTrend?.name ?? '新行情'}】，你小子脑子活，抓紧踩风口！”`;
      options.push({
        id: 'landlord_soup',
        label: `蹭碗热汤歇脚（免费回体力 +${favorability >= 60 ? 16 : 12}，每季限 1 次）`,
        hint: '城中村邻里照应',
        disabledReason: visitedThisTurn ? '本季已探望过陈姐' : undefined,
      });
      break;
    }

    case 'district_cop': {
      const rectifyFee = Math.round(12000 * friendlyDiscount);
      greeting =
        state.stats.heat >= 60
          ? `老周压低声音敲了敲桌面：“${heatTier.label}了啊！我劝你赶紧把账梳理干净，主动整改还能少受点罪。”`
          : `老周端着茶缸：“目前街面还算${heatTier.label}，安分守己做生意，别走歪门邪道。”`;
      options.push({
        id: 'cop_rectify',
        label: `主动配合自查整改（-${formatMoney(rectifyFee)}，大幅降热度，需 1 AP）`,
        hint: '合规止损',
        costCash: rectifyFee,
        costEnergy: 1,
        disabledReason:
          state.stats.energy < 1
            ? '精力不足'
            : state.cash < rectifyFee
              ? `需 ${formatMoney(rectifyFee)}`
              : undefined,
      });
      break;
    }

    case 'underground_boss': {
      const payout = favorability >= 60 ? 22000 : 18000;
      greeting =
        state.businesses.some((b) => b.category === 'illegal' || b.category === 'gray')
          ? `刀疤强弹了弹烟灰：“路子野才来钱快。缺顶罪的马仔，还是缺一笔急用黑金？”`
          : `刀疤强眯眼打量你：“现在看着挺老实嘛。哪天嫌正经生意太慢，巷口找我。”`;
      options.push({
        id: 'boss_quick_job',
        label: `接一单地下过桥急活（赚 ${formatMoney(payout)}，大幅涨热度，需 1 AP）`,
        hint: '高收益高风险',
        costEnergy: 1,
        disabledReason:
          visitedThisTurn
            ? '本季已接过暗活'
            : state.stats.energy < 1
              ? '精力不足'
              : undefined,
      });
      break;
    }

    case 'angel_investor': {
      const pitchAmt = favorability >= 60 ? 42000 : 35000;
      greeting =
        state.stats.reputation >= 20
          ? `林总合上笔记本：“你现在已是${repTier.label}，只要合法现金流扎实，路演拉赞我随时给你站台。”`
          : `林总扶了扶眼镜：“先把社会声望做起来再谈投资吧，我只投体面且能放大的生意。”`;
      options.push({
        id: 'investor_pitch',
        label: `递交商业计划书路演（需声望达小有名气，拉赞 +${formatMoney(pitchAmt)}，每季 1 次）`,
        hint: '正统资本路线',
        costEnergy: 1,
        disabledReason:
          visitedThisTurn
            ? '本季已路演'
            : state.stats.reputation < 20
              ? '声望需达「小有名气」'
              : state.stats.energy < 1
                ? '精力不足'
                : undefined,
      });
      break;
    }

    case 'mystery_patron': {
      const fee = Math.round(6000 * friendlyDiscount);
      greeting = `陆先生轻轻拨开茶沫：“这城市水深得很。记住，声望和伞，总要提前备好其中一把。”`;
      options.push({
        id: 'patron_insight',
        label: `请教行业风口与商道（智力 +2，财务/管理随机 +1，-${formatMoney(fee)}，需 1 AP）`,
        hint: '贵人指点',
        costCash: fee,
        costEnergy: 1,
        disabledReason:
          visitedThisTurn
            ? '本季已请教'
            : state.cash < fee
              ? `需 ${formatMoney(fee)} 茶礼`
              : state.stats.energy < 1
                ? '精力不足'
                : undefined,
      });
      break;
    }

    case 'partner': {
      const fee = Math.round(3000 * friendlyDiscount);
      greeting = `阿凯拿着算盘核对报表：“只要利润透明，我随时帮你把各店老员工凝聚力拉满！”`;
      options.push({
        id: 'partner_rally',
        label: `请团队聚餐稳军心（-${formatMoney(fee)}，全部产业忠诚度 +10，需 1 AP）`,
        hint: '防内鬼稳团队',
        costCash: fee,
        costEnergy: 1,
        disabledReason:
          state.businesses.length === 0
            ? '尚无名下产业'
            : state.cash < fee
              ? `需 ${formatMoney(fee)}`
              : state.stats.energy < 1
                ? '精力不足'
                : undefined,
      });
      break;
    }

    case 'tabloid_reporter': {
      const fee = Math.round(5000 * friendlyDiscount);
      greeting = `小敏举着微单笑道：“老板，最近城市广场流量大，要不要买篇深度创业专访刷刷口碑？”`;
      options.push({
        id: 'reporter_pr',
        label: `投放正面专访软文（-${formatMoney(fee)}，声望显着上涨，需 1 AP）`,
        hint: '公关造势',
        costCash: fee,
        costEnergy: 1,
        disabledReason:
          visitedThisTurn
            ? '本季已发过通稿'
            : state.cash < fee
              ? `需 ${formatMoney(fee)}`
              : state.stats.energy < 1
                ? '精力不足'
                : undefined,
      });
      break;
    }

    case 'old_classmate': {
      greeting = `大宇晃着车钥匙：“最近圈子里消息满天飞，要不要一起打听打听${activeTrend?.name ?? '新风口'}的门道？”`;
      options.push({
        id: 'classmate_gossip',
        label: '喝茶交换消息（-¥500，魅力 +1，声望微涨，每季 1 次）',
        hint: '低成本攒局',
        costCash: 500,
        disabledReason: visitedThisTurn
          ? '本季已叙过旧'
          : state.cash < 500
            ? '需 ¥500'
            : undefined,
      });
      break;
    }

    case 'rival': {
      const fee = Math.round(2000 * friendlyDiscount);
      greeting = `赵公子冷笑一声：“别以为多开了两家店就稳了，这片市场谁笑到最后还不一定呢。”`;
      options.push({
        id: 'rival_probe',
        label: `带礼试探虚实（-${formatMoney(fee)}，谈判 +1，需 1 AP）`,
        hint: '以战养谈',
        costCash: fee,
        costEnergy: 1,
        disabledReason:
          visitedThisTurn
            ? '本季已交锋'
            : state.cash < fee
              ? `需 ${formatMoney(fee)}`
              : state.stats.energy < 1
                ? '精力不足'
                : undefined,
      });
      break;
    }

    case 'old_thief': {
      const unlocked = getCareerState(state).careers.thief.unlocked;
      greeting = unlocked
        ? `老贼头眯眼笑道：“小徒弟手脚越发麻利了，记住莫贪心，顺来的东西去黑市或老城区当铺脱手。”`
        : `老贼头手里转着两枚核桃：“想学门偏门手艺？先交 ¥1,500 拜师茶钱，我教你这套‘潜行摸金’绝活。”`;
      if (!unlocked) {
        options.push({
          id: 'apprentice_thief',
          label: '向老贼头拜师习得隐藏职业「神偷门徒」（-¥1,500）',
          hint: '解锁隐藏职业（纯抽象数值潜行玩法）',
          costCash: 1500,
          disabledReason: state.cash < 1500 ? '拜师费需 ¥1,500' : undefined,
        });
      }
      break;
    }

    case 'street_customer': {
      greeting = `常客拎着夜宵盒饭冲你乐：“这片儿哪家实惠、哪条街最近人流旺，我门儿清！”`;
      break;
    }

    default:
      break;
  }

  if (hasInventoryItem(state, 'maotai')) {
    options.push({
      id: 'npc_gift_maotai',
      label: '🍶 送一瓶「飞天茅台」走关系（消耗 1 瓶，好感 +18、声望 +4）',
      hint: '高端送礼拉近关系，对官方/关键人物额外稳妥',
    });
  }
  if (hasInventoryItem(state, 'tea_gift_box')) {
    options.push({
      id: 'npc_gift_tea',
      label: '🍵 递一盒「茶叶礼盒」叙旧（消耗 1 盒，好感 +8、声望 +2）',
      hint: '体面伴手礼',
    });
  }
  options.push({
    id: 'npc_casual_chat',
    label: '💬 闲聊打探近况（免费 · 不耗 AP · 好感 +5）',
    hint: '积累人情好感度，好感 ≥ 60 解锁熟人折扣与加码',
    disabledReason: visitedThisTurn ? '本季已寒暄过' : undefined,
  });

  return { npc, favorability, favorLabel, greeting, options };
}

export function executeNpcInteraction(
  state: GameState,
  config: GameConfigBundle,
  npcId: string,
  optionId: string,
  rng: Rng,
): { ok: boolean; message: string; state: GameState } {
  if (state.phase !== 'business' && state.phase !== 'action') {
    return { ok: false, message: '仅可在经营或行动阶段拜访 NPC', state };
  }
  const dlg = getNpcDialogueState(state, config, npcId);
  const opt = dlg?.options.find((o) => o.id === optionId);
  if (!dlg || !opt) return { ok: false, message: '无效交互选项', state };
  if (opt.disabledReason) return { ok: false, message: opt.disabledReason, state };

  const curFav = getNpcFavorability(state, npcId);
  const bumpFav = (s: GameState, delta: number): GameState => ({
    ...s,
    npcFavorability: {
      ...(s.npcFavorability ?? {}),
      [npcId]: clamp(curFav + delta, 0, 100),
    },
  });

  let next: GameState = bumpFav(
    {
      ...state,
      phase: opt.costEnergy ? 'action' : state.phase,
      npcVisitedTurns: { ...(state.npcVisitedTurns ?? {}), [npcId]: state.turn },
      stats: {
        ...state.stats,
        energy: opt.costEnergy ? state.stats.energy - opt.costEnergy : state.stats.energy,
      },
    },
    4,
  );

  const fee = opt.costCash ?? 0;

  switch (optionId) {
    case 'landlord_soup': {
      const stamGain = curFav >= 60 ? 16 : 12;
      next = {
        ...next,
        stats: {
          ...next.stats,
          stamina: clamp(next.stats.stamina + stamGain, 0, next.stats.staminaMax),
        },
      };
      next = appendLog(next, 'info', `在城中村陈姐屋里喝了热汤聊了街面行情，体力 +${stamGain}。`);
      return { ok: true, message: `体力恢复 +${stamGain}`, state: next };
    }
    case 'cop_rectify': {
      next = {
        ...next,
        cash: next.cash - fee,
        stats: {
          ...next.stats,
          heat: clamp(next.stats.heat - 25, 0, 100),
          reputation: clamp(next.stats.reputation + 2, -100, 100),
        },
      };
      next = appendLog(next, 'info', `找片警老周主动合规自查并缴清整改费用（-${formatMoney(fee)}），热度显着回落。`);
      return { ok: true, message: '主动整改完成，热度大幅下降', state: next };
    }
    case 'boss_quick_job': {
      const payout = curFav >= 60 ? 22000 : 18000;
      next = {
        ...next,
        cash: next.cash + payout,
        stats: {
          ...next.stats,
          heat: clamp(next.stats.heat + 14, 0, 100),
          reputation: clamp(next.stats.reputation - 5, -100, 100),
        },
      };
      next = appendLog(next, 'risk', `替刀疤强跑了一趟地下过桥急活，进账 ${formatMoney(payout)}，风声陡然紧了些。`);
      return { ok: true, message: `暗活进账 ${formatMoney(payout)}（热度上升）`, state: next };
    }
    case 'investor_pitch': {
      const pitchAmt = curFav >= 60 ? 42000 : 35000;
      next = {
        ...next,
        cash: next.cash + pitchAmt,
        stats: {
          ...next.stats,
          reputation: clamp(next.stats.reputation + 6, -100, 100),
        },
      };
      next = appendLog(next, 'income', `向天使投资人林总路演拿下一笔业务激励拨款 ${formatMoney(pitchAmt)}！`);
      return { ok: true, message: `路演获批 ${formatMoney(pitchAmt)}！`, state: next };
    }
    case 'patron_insight': {
      const bonusSkill = rng.next() < 0.5 ? 'finance' : 'management';
      next = {
        ...next,
        cash: next.cash - fee,
        stats: {
          ...next.stats,
          intelligence: clamp(next.stats.intelligence + 2, 0, 100),
        },
        skills: {
          ...next.skills,
          [bonusSkill]: clamp((next.skills[bonusSkill] ?? 0) + 1, 0, 10),
        },
      };
      next = appendLog(next, 'info', `在茶室听陆先生点拨商道（-${formatMoney(fee)}），智力与核心经营技能上涨。`);
      return { ok: true, message: '获贵人指点，智力 +2 且技能提升', state: next };
    }
    case 'partner_rally': {
      next = {
        ...next,
        cash: next.cash - fee,
        businesses: next.businesses.map((b) => ({
          ...b,
          loyalty: clamp(b.loyalty + 10, 0, 100),
          moleRisk: clamp(b.moleRisk - 5, 0, 100),
        })),
      };
      next = appendLog(next, 'info', `和阿凯带全部核心团队吃顿大餐（-${formatMoney(fee)}），全产业忠诚度 +10。`);
      return { ok: true, message: '团队忠诚度 +10', state: next };
    }
    case 'reporter_pr': {
      next = {
        ...next,
        cash: next.cash - fee,
        stats: {
          ...next.stats,
          reputation: clamp(next.stats.reputation + 10, -100, 100),
          heat: clamp(next.stats.heat - 3, 0, 100),
        },
      };
      next = appendLog(next, 'info', `请小敏在城市广场策划了一篇草根励志专访（-${formatMoney(fee)}），声望大幅提升。`);
      return { ok: true, message: '媒体专访上线，声望明显上涨', state: next };
    }
    case 'classmate_gossip': {
      next = {
        ...next,
        cash: next.cash - 500,
        stats: {
          ...next.stats,
          charm: clamp(next.stats.charm + 1, 0, 100),
          reputation: clamp(next.stats.reputation + 2, -100, 100),
        },
      };
      next = appendLog(next, 'info', '请老同学大宇喝茶换取业界情报（-¥500），魅力与声望微涨。');
      return { ok: true, message: '情报交流完成', state: next };
    }
    case 'rival_probe': {
      next = {
        ...next,
        cash: next.cash - fee,
        skills: {
          ...next.skills,
          negotiation: clamp((next.skills.negotiation ?? 0) + 1, 0, 10),
        },
      };
      next = appendLog(next, 'info', `和死对头赵公子同桌博弈一轮（-${formatMoney(fee)}），谈判能力提升 +1。`);
      return { ok: true, message: '谈判技能 +1', state: next };
    }
    case 'apprentice_thief': {
      return unlockCareer(bumpFav(state, 10), config, 'thief', 'urban_village');
    }
    case 'npc_gift_maotai': {
      next = removeItemFromInventory(next, 'maotai', 1);
      next = bumpFav(next, 18);
      next = {
        ...next,
        stats: {
          ...next.stats,
          reputation: clamp(next.stats.reputation + 4, -100, 100),
          heat:
            npcId === 'district_cop' || npcId === 'mystery_patron'
              ? clamp(next.stats.heat - 6, 0, 100)
              : next.stats.heat,
        },
      };
      next = applyStressDelta(next, config, -5);
      next = appendLog(next, 'info', `给「${dlg.npc.name}」送上一瓶飞天茅台并小酌几杯，好感飙升 +18、声望 +4、压力 -5！`);
      return { ok: true, message: `${dlg.npc.name} 好感度飙升 (+18)`, state: next };
    }
    case 'npc_gift_tea': {
      next = removeItemFromInventory(next, 'tea_gift_box', 1);
      next = bumpFav(next, 8);
      next = {
        ...next,
        stats: {
          ...next.stats,
          reputation: clamp(next.stats.reputation + 2, -100, 100),
          heat:
            npcId === 'district_cop'
              ? clamp(next.stats.heat - 3, 0, 100)
              : next.stats.heat,
        },
      };
      next = appendLog(next, 'info', `向「${dlg.npc.name}」呈上精品茶叶礼盒叙旧，好感度 +8、声望 +2。`);
      return { ok: true, message: `${dlg.npc.name} 好感度 +8`, state: next };
    }
    case 'npc_casual_chat': {
      next = bumpFav(next, 5);
      next = appendLog(next, 'info', `与「${dlg.npc.name}」街头闲聊了几句近况，彼此更熟络了（好感 +5）。`);
      return { ok: true, message: `与 ${dlg.npc.name} 闲聊愉快（好感 +5）`, state: next };
    }
    default:
      return { ok: false, message: '未知交互', state };
  }
}
