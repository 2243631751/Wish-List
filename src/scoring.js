import { drawHexagram } from './hexagram.js';
import { fmtMoney } from './format.js';
import { getCopy, normalizeLang } from './copy.js';

/**
 * Wish List 评分引擎
 * ------------------------------------------------------------
 * 分数 = 核心价值（快乐 × 持久 × 契合 × 省心）
 *       − 预算压力（心理账户 / 损失厌恶）
 *       − 精力缺口
 *       + 时效加成（遗憾最小化）
 *       + 当前优先级契合
 *       ± 天意（玄学娱乐项，最多 ±0.3）
 *
 * 每一项权重都可在 scoreWish 的返回值里查到，透明可审计。
 * 文案支持 zh / en；默认 zh，保持既有 API 与测试兼容。
 */

export const CATEGORIES = {
  experience: {
    label: '体验',
    retention: 1.0,
    trait: '体验型消费 · 回忆更耐放',
    summary: '体验带来的记忆比实物更耐放，享乐适应来得更慢。',
  },
  item: {
    label: '物品',
    retention: 0.84,
    trait: '实物消费 · 快乐会折旧',
    summary: '实物会迅速变成日常，快乐的「折旧率」更高。',
  },
  growth: {
    label: '成长',
    retention: 0.98,
    trait: '自我投资 · 越用越值钱',
    summary: '投资在能力上的花费，会在未来持续产生复利。',
  },
  relation: {
    label: '关系',
    retention: 0.96,
    trait: '关系投资 · 归属感',
    summary: '和人共同经历的时光，满足的是归属感这一长期需求。',
  },
  career: {
    label: '事业',
    retention: 0.94,
    trait: '工具价值 · 回报可延后',
    summary: '它更像一笔工具性投资，回报可能晚一点才兑现。',
  },
  rest: {
    label: '放松',
    retention: 0.82,
    trait: '即时恢复 · 回血快也挥发快',
    summary: '放松很必要，但一次性放松的续航通常比较短。',
  },
};

export const CATEGORY_ORDER = ['experience', 'item', 'growth', 'relation', 'career', 'rest'];

export const PRIORITIES = {
  save: {
    label: '省钱',
    sub: '每一分都花在刀刃上',
    fitLine: '它足够省，不伤预算',
    mods: { joy: 0.85, dur: 0.95, align: 0.85, ease: 1.05 },
    costMult: 1.4,
  },
  joy: {
    label: '快乐',
    sub: '此刻开心最重要',
    fitLine: '它买到的是实打实的快乐',
    mods: { joy: 1.45, dur: 0.9, align: 0.85, ease: 0.95 },
    costMult: 1.0,
  },
  growth: {
    label: '成长',
    sub: '投资未来的自己',
    fitLine: '它投资的是未来的自己',
    mods: { joy: 0.85, dur: 1.15, align: 1.5, ease: 1.0 },
    costMult: 1.0,
  },
  rest: {
    label: '休息',
    sub: '恢复电量，拒绝内耗',
    fitLine: '它让你真正回血',
    mods: { joy: 0.95, dur: 0.85, align: 1.05, ease: 1.65 },
    costMult: 1.0,
  },
  relation: {
    label: '关系',
    sub: '和人有关的记忆',
    fitLine: '它留下的是和人有关的记忆',
    mods: { joy: 1.05, dur: 1.1, align: 1.3, ease: 0.95 },
    costMult: 1.0,
  },
  career: {
    label: '事业',
    sub: '为工作添一把柴',
    fitLine: '它给事业添了一把柴',
    mods: { joy: 0.85, dur: 1.05, align: 1.45, ease: 0.9 },
    costMult: 1.0,
  },
};

export const PRIORITY_ORDER = ['save', 'joy', 'growth', 'rest', 'relation', 'career'];

export const OPPORTUNITIES = {
  once: {
    label: '一次性机会',
    sub: '错过这次就没了',
    urgency: { once: 0.45, dated: 0.2, open: 0.05 },
  },
  limited: {
    label: '有期限',
    sub: '这几天内要做决定',
    urgency: { once: 0.28, dated: 0.14, open: 0.03 },
  },
  open: {
    label: '随时可做',
    sub: '以后也能安排',
    urgency: { once: 0.12, dated: 0.05, open: 0 },
  },
};

export const OPPORTUNITY_ORDER = ['once', 'limited', 'open'];

export const EXPIRING = {
  once: { label: '错过不再', sub: '过了这村没这店' },
  dated: { label: '有期限', sub: '有个截止日期' },
  open: { label: '随时可做', sub: '不急，以后也行' },
};

export const EXPIRING_ORDER = ['once', 'dated', 'open'];

export const BASE_WEIGHTS = { joy: 0.4, dur: 0.28, align: 0.2, ease: 0.12 };

export const WEIGHT_LABELS = {
  joy: '当下快乐',
  dur: '持久度',
  align: '长期契合',
  ease: '省心度',
};

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const round1 = (value) => Math.round((value + Number.EPSILON) * 10) / 10;

function asNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function normalizeScenario(input = {}) {
  return {
    budget: Math.max(0, asNumber(input.budget, 8000)),
    energy: clamp(Math.round(asNumber(input.energy, 6)), 1, 10),
    priority: PRIORITIES[input.priority] ? input.priority : 'growth',
    opportunity: OPPORTUNITIES[input.opportunity] ? input.opportunity : 'once',
    mystic: Boolean(input.mystic),
    mysticNonce: Math.max(0, Math.floor(asNumber(input.mysticNonce, 0))),
  };
}

export function normalizeWish(input = {}) {
  return {
    id: String(input.id || 'wish-unknown'),
    title: String(input.title || '未命名愿望').trim().slice(0, 40) || '未命名愿望',
    category: CATEGORIES[input.category] ? input.category : 'experience',
    price: Math.max(0, Math.round(asNumber(input.price, 0))),
    joy: clamp(Math.round(asNumber(input.joy, 7)), 1, 10),
    lasting: clamp(Math.round(asNumber(input.lasting, 7)), 1, 10),
    ease: clamp(Math.round(asNumber(input.ease, 7)), 1, 10),
    alignment: clamp(Math.round(asNumber(input.alignment, 7)), 1, 10),
    expiring: EXPIRING[input.expiring] ? input.expiring : 'open',
    createdAt: input.createdAt || new Date(0).toISOString(),
    sample: Boolean(input.sample),
  };
}

/** 按当前「最在意」重新分配四项核心权重，归一化到 1 */
export function computeWeights(priority) {
  const config = PRIORITIES[priority] || PRIORITIES.growth;
  const raw = {
    joy: BASE_WEIGHTS.joy * config.mods.joy,
    dur: BASE_WEIGHTS.dur * config.mods.dur,
    align: BASE_WEIGHTS.align * config.mods.align,
    ease: BASE_WEIGHTS.ease * config.mods.ease,
  };
  const sum = raw.joy + raw.dur + raw.align + raw.ease;
  return {
    joy: raw.joy / sum,
    dur: raw.dur / sum,
    align: raw.align / sum,
    ease: raw.ease / sum,
  };
}

function priorityFitBonus(wish, scenario, priceShare) {
  switch (scenario.priority) {
    case 'save':
      return wish.price === 0 || (Number.isFinite(priceShare) && priceShare <= 0.15) ? 0.25 : 0;
    case 'joy':
      return ['experience', 'rest'].includes(wish.category) ? 0.25 : 0;
    case 'growth':
      return wish.category === 'growth' ? 0.25 : 0;
    case 'rest':
      return wish.category === 'rest' ? 0.25 : 0;
    case 'relation':
      return wish.category === 'relation' ? 0.25 : 0;
    case 'career':
      return ['career', 'growth'].includes(wish.category) ? 0.25 : 0;
    default:
      return 0;
  }
}

/**
 * 给单个愿望打分。返回完整中间量，便于解释「为什么是这个分」。
 */
export function scoreWish(rawWish, rawScenario = {}, lang = 'zh') {
  const locale = normalizeLang(lang);
  const wish = normalizeWish(rawWish);
  const scenario = normalizeScenario(rawScenario);
  const cat = CATEGORIES[wish.category];
  const priority = PRIORITIES[scenario.priority];
  const opportunity = OPPORTUNITIES[scenario.opportunity];

  const weights = computeWeights(scenario.priority);
  const durability = Math.min(10, wish.lasting * cat.retention);

  // 1) 核心价值：四项加权（0–10）
  const core =
    weights.joy * wish.joy +
    weights.dur * durability +
    weights.align * wish.alignment +
    weights.ease * wish.ease;

  // 2) 预算压力（心理账户 / 损失厌恶）
  const budget = scenario.budget;
  const price = wish.price;
  const rawShare = budget > 0 ? price / budget : price > 0 ? Infinity : 0;
  const priceShare = Number.isFinite(rawShare) ? rawShare : null;
  const overBudget = price > budget;

  let costPenalty;
  if (!overBudget) {
    const excess = Math.max(0, (rawShare - 0.25) / 0.75);
    costPenalty = Math.pow(excess, 1.4) * 1.8 * priority.costMult;
  } else {
    const rawOver = Math.min(2.2, (Number.isFinite(rawShare) ? rawShare - 1 : 2.2) * 2.5);
    costPenalty = (3.2 + rawOver) * (priority.costMult > 1 ? 1.15 : 1);
  }

  // 3) 精力缺口：实现它需要 (10 - ease) 的精力，超出当下可支配精力就扣分
  const need = 10 - wish.ease;
  const energyGap = Math.max(0, need - scenario.energy);
  const effortPenalty = energyGap * 0.13;

  // 4) 时效加成（遗憾最小化）
  const urgencyBonus = opportunity.urgency[wish.expiring] ?? 0;

  // 5) 当前优先级契合
  const priorityFit = priorityFitBonus(wish, scenario, rawShare);

  const baseScore = clamp(core - costPenalty - effortPenalty + urgencyBonus + priorityFit, 0, 10);

  // 6) 天意（可选，娱乐项）
  let hexagram = null;
  let fortune = 0;
  if (scenario.mystic) {
    hexagram = drawHexagram(`${wish.id}|${wish.title}|${scenario.mysticNonce}`, locale);
    fortune = hexagram.fortune;
  }

  const score = round1(clamp(baseScore + fortune, 0, 10));

  // 三段时距（10 / 10 / 10 法则）
  const subs = {
    now: round1(clamp(0.72 * wish.joy + 0.28 * wish.ease - costPenalty * 1.15 - effortPenalty * 1.2, 0, 10)),
    mid: round1(clamp(0.58 * durability + 0.42 * wish.alignment - Math.max(0, costPenalty - 1.2) * 0.35, 0, 10)),
    long: round1(
      clamp(
        0.55 * wish.alignment +
          0.35 * durability +
          (['experience', 'relation', 'growth'].includes(wish.category) ? 0.5 : 0) -
          Math.max(0, costPenalty - 1.5) * 0.2,
        0,
        10,
      ),
    ),
  };

  return {
    wish,
    score,
    baseScore: round1(baseScore),
    fortune: round1(fortune),
    hexagram,
    overBudget,
    priceShare,
    weights,
    durability: round1(durability),
    core: round1(core),
    costPenalty: round1(costPenalty),
    effortPenalty: round1(effortPenalty),
    energyGap,
    energy: scenario.energy,
    urgencyBonus: Math.round(urgencyBonus * 100) / 100,
    priorityFit,
    subs,
  };
}

function buildReasons(result, scenario, total, copy, locale) {
  const { wish, weights, durability, priceShare, overBudget, urgencyBonus, priorityFit, fortune, hexagram } = result;
  const cat = copy.categories[wish.category];
  const prio = copy.priorities[scenario.priority];
  const pct = Number.isFinite(priceShare) ? Math.round(priceShare * 100) : null;
  const items = [];

  if (wish.joy >= 8) {
    items.push({ weight: wish.joy * weights.joy, kind: 'joy', text: copy.reasons.joy(wish.joy) });
  }
  if (durability >= 7.5) {
    items.push({
      weight: durability * weights.dur,
      kind: 'durability',
      text: copy.reasons.durability(durability.toFixed(1), cat.trait),
    });
  }
  if (wish.alignment >= 7.5) {
    items.push({
      weight: wish.alignment * weights.align,
      kind: 'alignment',
      text: copy.reasons.alignment(wish.alignment),
    });
  }
  if (!overBudget && Number.isFinite(priceShare) && priceShare <= 0.3) {
    items.push({
      weight: 6.6 + (0.3 - Math.min(priceShare, 0.3)) * 8,
      kind: 'budget',
      text: copy.reasons.budgetSmall(Math.max(1, pct), wish.price),
    });
  }
  if (wish.ease >= 7.5) {
    items.push({
      weight: wish.ease * weights.ease * 1.5,
      kind: 'ease',
      text: copy.reasons.ease(wish.ease),
    });
  }
  if (urgencyBonus >= 0.35) {
    items.push({ weight: 6.9, kind: 'urgency', text: copy.reasons.urgency });
  }
  if (priorityFit > 0) {
    items.push({
      weight: 7.3,
      kind: 'priority',
      text: copy.reasons.priority(prio.label, prio.fitLine),
    });
  }
  if (fortune > 0.05 && hexagram) {
    items.push({
      weight: 5.2,
      kind: 'fortune',
      text: copy.reasons.fortune(hexagram.name, hexagram.phrase),
    });
  }

  items.sort((a, b) => b.weight - a.weight);
  const picked = items.slice(0, 3);

  if (picked.length < 3) {
    const fallbacks = [];
    const hasBudget = picked.some((item) => item.kind === 'budget');
    if (overBudget) {
      fallbacks.push({ kind: 'budget', text: copy.reasons.topUp(fmtMoney(wish.price, locale)) });
    } else if (!hasBudget) {
      fallbacks.push({
        kind: 'budget',
        text:
          wish.price === 0
            ? copy.reasons.zeroCost
            : copy.reasons.inReach(fmtMoney(wish.price, locale), pct),
      });
    }
    fallbacks.push({
      kind: 'summary',
      text: copy.reasons.noWeakness(wish.joy, durability.toFixed(1), wish.ease),
    });
    fallbacks.push({ kind: 'rank', text: copy.reasons.rank(result.rank, total) });
    for (const fallback of fallbacks) {
      if (picked.length >= 3) break;
      if (!picked.some((item) => item.text === fallback.text)) picked.push(fallback);
    }
  }

  return picked.slice(0, 3).map((item) => item.text);
}

function buildCaveats(result, copy, locale) {
  const { wish, overBudget, priceShare, energyGap, energy, durability, fortune, hexagram } = result;
  const out = [];
  const pct = Number.isFinite(priceShare) ? Math.round(priceShare * 100) : null;

  if (overBudget) {
    out.push(copy.caveats.over(fmtMoney(wish.price, locale)));
  } else if (Number.isFinite(priceShare) && priceShare > 0.55) {
    out.push(copy.caveats.share(pct));
  }
  if (energyGap > 0) {
    out.push(copy.caveats.energy(10 - wish.ease, energy));
  }
  if (durability < 5.5) {
    out.push(copy.caveats.durability(durability.toFixed(1)));
  }
  if (wish.alignment < 5) {
    out.push(copy.caveats.alignment);
  }
  if (fortune < -0.05 && hexagram) {
    out.push(copy.caveats.fortune(hexagram.name, hexagram.phrase));
  }
  return out;
}

function compareToTop(result, top, copy) {
  const gap = round1(top.score - result.score);
  const w = copy.weights;
  const dims = [
    { key: 'joy', label: w.joy, diff: top.weights.joy * top.wish.joy - result.weights.joy * result.wish.joy },
    { key: 'dur', label: w.dur, diff: top.weights.dur * top.durability - result.weights.dur * result.durability },
    {
      key: 'align',
      label: w.align,
      diff: top.weights.align * top.wish.alignment - result.weights.align * result.wish.alignment,
    },
    { key: 'ease', label: w.ease, diff: top.weights.ease * top.wish.ease - result.weights.ease * result.wish.ease },
    { key: 'budget', label: copy.compare.budgetLabel, diff: result.costPenalty - top.costPenalty },
  ];

  const deficits = dims
    .filter((d) => d.diff > 0.12)
    .sort((a, b) => b.diff - a.diff)
    .map((d) => d.label);

  const wins = [];
  if (result.wish.joy > top.wish.joy + 0.5) wins.push(w.joy);
  if (result.durability > top.durability + 0.5) wins.push(w.dur);
  if (result.wish.alignment > top.wish.alignment + 0.5) wins.push(w.align);
  if (result.wish.ease > top.wish.ease + 0.5) wins.push(w.ease);
  if (result.costPenalty < top.costPenalty - 0.2) wins.push(copy.compare.budgetWin);

  let text;
  if (deficits.length) {
    text = copy.compare.deficits(gap.toFixed(1), deficits);
  } else if (gap > 0) {
    text = copy.compare.close(gap.toFixed(1));
  } else {
    text = copy.compare.tie;
  }
  if (wins.length) text += copy.compare.wins(wins);

  return { text, deficits, wins };
}

function buildVerdict(results, scenario, copy, locale) {
  if (!results.length) return null;
  const top = results[0];
  const runner = results[1] || null;
  const gap = runner ? round1(top.score - runner.score) : null;
  const allOverBudget = results.every((r) => r.overBudget);
  const v = copy.verdict;
  const price = fmtMoney(top.wish.price, locale);
  const budget = fmtMoney(scenario.budget, locale);

  let tone = 'clear';
  let clarity = v.clarity.clear;
  let headline = '';
  let subline = '';

  if (top.overBudget) {
    tone = 'warn';
    clarity = v.clarity.constrained;
    if (allOverBudget) {
      headline = v.overAllHeadline;
      subline = v.overAllSubline(top.wish.title);
    } else {
      headline = v.overOneHeadline;
      subline = v.overOneSubline(top.wish.title, price, budget);
    }
  } else if (top.score < 5) {
    tone = 'cool';
    clarity = v.clarity.hold;
    headline = v.holdHeadline;
    subline = v.holdSubline;
  } else if (!runner) {
    tone = 'calm';
    clarity = v.clarity.only;
    headline = v.onlyHeadline;
    subline = v.onlySubline;
  } else if (gap >= 1.2) {
    tone = 'clear';
    clarity = v.clarity.clear;
    headline = v.clearHeadline;
    subline = v.clearSubline(gap.toFixed(1));
  } else if (gap >= 0.5) {
    tone = 'clear';
    clarity = v.clarity.solid;
    headline = v.solidHeadline;
    subline = v.solidSubline(gap.toFixed(1));
  } else {
    tone = 'close';
    clarity = v.clarity.close;
    headline = v.closeHeadline;
    subline = v.closeSubline(gap.toFixed(1));
  }

  return { tone, clarity, headline, subline, gap, top, runner, allOverBudget };
}

/**
 * 给全部愿望打分、排序并生成解释。
 * @param {Array} rawWishes
 * @param {object} rawScenario
 * @param {'zh'|'en'} lang
 * @returns {{scenario: object, results: Array, verdict: object|null, lang: string}}
 */
export function scoreAll(rawWishes = [], rawScenario = {}, lang = 'zh') {
  const locale = normalizeLang(lang);
  const copy = getCopy(locale);
  const scenario = normalizeScenario(rawScenario);
  const results = (Array.isArray(rawWishes) ? rawWishes : []).map((wish) => scoreWish(wish, scenario, locale));

  results.sort(
    (a, b) =>
      b.score - a.score ||
      b.baseScore - a.baseScore ||
      String(a.wish.createdAt).localeCompare(String(b.wish.createdAt)) ||
      a.wish.id.localeCompare(b.wish.id),
  );

  results.forEach((r, i) => {
    r.rank = i + 1;
  });

  const top = results[0] || null;
  results.forEach((r) => {
    r.reasons = buildReasons(r, scenario, results.length, copy, locale);
    r.caveats = buildCaveats(r, copy, locale);
    r.compare = top && r !== top ? compareToTop(r, top, copy) : { text: copy.compare.topNote, deficits: [], wins: [] };
  });

  return { scenario, results, verdict: buildVerdict(results, scenario, copy, locale), lang: locale };
}

/** 生成可复制的纯文本裁决书（按分析结果语言输出，也可显式指定） */
export function buildSummaryText(analysis, lang = analysis?.lang || 'zh') {
  const locale = normalizeLang(lang);
  const copy = getCopy(locale);
  const { scenario, results, verdict } = analysis;
  if (!results.length) return '';
  const top = results[0];
  const prio = copy.priorities[scenario.priority];
  const opp = copy.opportunities[scenario.opportunity];
  const lines = [
    copy.summary.title,
    copy.summary.context(fmtMoney(scenario.budget, locale), scenario.energy, prio.label, opp.label),
    '',
    copy.summary.pick(top.wish.title, top.score.toFixed(1)),
    copy.summary.verdict(verdict.headline, verdict.subline),
    copy.summary.reasons,
    ...top.reasons.map((r) => `· ${r}`),
  ];
  if (top.caveats.length) {
    lines.push(copy.summary.caveats, ...top.caveats.map((c) => `· ${c}`));
  }
  if (results.length > 1) {
    lines.push('', copy.summary.others);
    results.slice(1).forEach((r) => {
      const scoreText = locale === 'en' ? `${r.score.toFixed(1)} / 10` : `${r.score.toFixed(1)} 分`;
      lines.push(`${r.rank}. ${r.wish.title} — ${scoreText} (${r.compare ? r.compare.text : ''})`);
    });
  }
  if (scenario.mystic && top.hexagram) {
    lines.push(
      '',
      copy.summary.hex(
        top.hexagram.name,
        top.hexagram.tierLabel,
        top.hexagram.phrase,
        `${top.fortune >= 0 ? '+' : ''}${top.fortune.toFixed(1)}`,
      ),
    );
  }
  lines.push('', copy.summary.footer);
  return lines.join('\n');
}