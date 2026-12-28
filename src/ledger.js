import { getCopy, normalizeLang, displayWishTitle, displayWishNeed } from './copy.js';
import { fmtSignedMoney } from './format.js';

/**
 * Wish List · 取舍账簿 (Trade-off Ledger)
 * ------------------------------------------------------------
 * 不算分，不排名，不预测「三个月后会不会快乐」。
 * 只做四件可核对的事：
 *   1. 把候选愿望的金钱 / 时间 / 精力成本加总，和手头资源对照；
 *   2. 算清选了一个之后，还剩多少资源、还装得下哪些其他愿望；
 *   3. 把任意两个愿望并排，摊开差额与是否回应同一种需要；
 *   4. 把最终选择和理由记成一份可导出的取舍记录。
 */

export const RESOURCE_KEYS = ['money', 'hours', 'energy'];

export const CATEGORY_ORDER = ['experience', 'item', 'growth', 'relation', 'career', 'rest'];

export const LIMITS = {
  budgetMax: 200000,
  hoursMax: 300,
  energyMax: 40,
  wishMoneyMax: 200000,
  wishHoursMax: 300,
  wishEnergyMin: 1,
  wishEnergyMax: 5,
};
export const DEFAULT_RESOURCES = { budget: 8000, hours: 40, energy: 10 };

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const round1 = (value) => Math.round((value + Number.EPSILON) * 10) / 10;

function asNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asInt(value, fallback) {
  return Math.round(asNumber(value, fallback));
}

export function normalizeResources(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const budgetFallback = asNumber(src.budget, asNumber(src.money, DEFAULT_RESOURCES.budget));
  const hoursFallback = asNumber(src.hours, asNumber(src.time, DEFAULT_RESOURCES.hours));
  const energyFallback = asNumber(src.energy, DEFAULT_RESOURCES.energy);
  return {
    budget: clamp(asInt(budgetFallback, DEFAULT_RESOURCES.budget), 0, LIMITS.budgetMax),
    hours: clamp(asInt(hoursFallback, DEFAULT_RESOURCES.hours), 0, LIMITS.hoursMax),
    energy: clamp(asInt(energyFallback, DEFAULT_RESOURCES.energy), 1, LIMITS.energyMax),
  };
}

export function normalizeWish(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const title = String(src.title ?? '').trim().slice(0, 40) || '未命名愿望';
  const category = CATEGORY_ORDER.includes(src.category) ? src.category : 'experience';
  const rawMoney = src.money ?? src.price ?? 0;
  const rawHours = src.hours ?? src.timeHours ?? 4;
  const rawEnergy = src.energy ?? 3;
  return {
    id: String(src.id || `wish-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`),
    title,
    category,
    money: clamp(asInt(rawMoney, 0), 0, LIMITS.wishMoneyMax),
    hours: clamp(asInt(rawHours, 4), 0, LIMITS.wishHoursMax),
    energy: clamp(asInt(rawEnergy, 3), LIMITS.wishEnergyMin, LIMITS.wishEnergyMax),
    need: String(src.need ?? '').trim().slice(0, 100),
    createdAt: src.createdAt || new Date().toISOString(),
    sample: Boolean(src.sample),
  };
}

export function costOf(wish) {
  const w = normalizeWish(wish);
  return { money: w.money, hours: w.hours, energy: w.energy };
}

export function totalCosts(wishes = []) {
  return (Array.isArray(wishes) ? wishes : [])
    .map(costOf)
    .reduce(
      (sum, cost) => ({
        money: sum.money + cost.money,
        hours: sum.hours + cost.hours,
        energy: sum.energy + cost.energy,
      }),
      { money: 0, hours: 0, energy: 0 },
    );
}

/** 把 wish cost 与一组可用资源逐项比较，返回还差哪些资源 */
export function exceedsOf(cost, available) {
  const out = [];
  if (cost.money > available.money) out.push('money');
  if (cost.hours > available.hours) out.push('hours');
  if (cost.energy > available.energy) out.push('energy');
  return out;
}

export function fitsWithin(cost, available) {
  return exceedsOf(cost, available).length === 0;
}

export function subtractCost(available, cost) {
  return {
    money: available.money - cost.money,
    hours: available.hours - cost.hours,
    energy: available.energy - cost.energy,
  };
}

function availableFromResources(resources) {
  return { money: resources.budget, hours: resources.hours, energy: resources.energy };
}

function shareOf(value, total) {
  if (total <= 0) return value > 0 ? null : 0;
  return value / total;
}

function perHourCost(cost) {
  if (cost.hours <= 0) return null;
  return cost.money / cost.hours;
}

/**
 * 计算整本账：总量、缺口、每个愿望的资源占比、选它之后的余量，
 * 以及剩下资源「单独还装得下」哪些其他愿望。
 */
export function analyzePool(rawWishes = [], rawResources = {}, lang = 'zh') {
  const resources = normalizeResources(rawResources);
  const available = availableFromResources(resources);
  const wishes = (Array.isArray(rawWishes) ? rawWishes : []).map((w) => normalizeWish(w));
  wishes.sort(
    (a, b) =>
      String(a.createdAt).localeCompare(String(b.createdAt)) ||
      a.id.localeCompare(b.id),
  );

  const totals = totalCosts(wishes);
  const overage = {
    money: Math.max(0, totals.money - available.money),
    hours: Math.max(0, totals.hours - available.hours),
    energy: Math.max(0, totals.energy - available.energy),
  };

  const items = wishes.map((wish) => {
    const cost = costOf(wish);
    const remaining = subtractCost(available, cost);
    const exceeds = exceedsOf(cost, available);
    const fits = exceeds.length === 0;

    // 机会成本：如果选了它，剩余资源单独还能容纳哪些别的愿望
    const fitsAlong = fits
      ? wishes
          .filter((other) => other.id !== wish.id)
          .filter((other) => fitsWithin(costOf(other), remaining))
          .map((other) => other.id)
      : [];

    return {
      wish,
      cost,
      remaining,
      exceeds,
      fits,
      fitsAlong,
      shares: {
        money: shareOf(cost.money, resources.budget),
        hours: shareOf(cost.hours, resources.hours),
        energy: shareOf(cost.energy, resources.energy),
      },
      perHour: perHourCost(cost),
    };
  });

  return {
    resources,
    wishes,
    totals,
    overage,
    fitAll: wishes.length > 0 && exceedsOf(totals, available).length === 0,
    anyFit: items.some((item) => item.fits),
    items,
    byId: Object.fromEntries(items.map((item) => [item.wish.id, item])),
    lang: lang === 'en' ? 'en' : 'zh',
  };
}

/**
 * 两两对照：差额以 A − B 计算。
 * 同时给出「两个都选」是否装得下、以及是否回应同一类需要。
 */
export function comparePair(analysis, idA, idB) {
  if (!analysis || !Array.isArray(analysis.items)) return null;
  const a = analysis.byId?.[idA];
  const b = analysis.byId?.[idB];
  if (!a || !b || a.wish.id === b.wish.id) return null;

  const sum = {
    money: a.cost.money + b.cost.money,
    hours: a.cost.hours + b.cost.hours,
    energy: a.cost.energy + b.cost.energy,
  };
  const available = availableFromResources(analysis.resources);
  const togetherRemaining = subtractCost(available, sum);
  const togetherExceeds = exceedsOf(sum, available);
  const aPerHour = perHourCost(a.cost);
  const bPerHour = perHourCost(b.cost);

  return {
    a,
    b,
    sum,
    togetherRemaining,
    togetherExceeds,
    togetherFits: togetherExceeds.length === 0,
    delta: {
      money: a.cost.money - b.cost.money,
      hours: a.cost.hours - b.cost.hours,
      energy: a.cost.energy - b.cost.energy,
    },
    perHour: {
      a: aPerHour,
      b: bPerHour,
      diff: aPerHour !== null && bPerHour !== null ? aPerHour - bPerHour : null,
    },
    sameCategory: a.wish.category === b.wish.category,
  };
}

/** 维护最多两个对比槽位；再次点选同一项则取消 */
export function toggleCompare(pair = [], id) {
  const list = (Array.isArray(pair) ? pair : []).filter(Boolean).slice(0, 2);
  if (list.includes(id)) return list.filter((x) => x !== id);
  if (list.length >= 2) return [list[1], id];
  return [...list, id];
}

/** 硬币只用来听一听自己更怕失去哪一个，不负责替你决定 */
export function coinFlip(rng = Math.random) {
  return rng() < 0.5 ? 'a' : 'b';
}

export function buildDecisionRecordText(analysis, decision, lang = analysis?.lang || 'zh') {
  const copy = getCopy(lang);
  if (!analysis || !decision || !analysis.byId?.[decision.wishId]) return '';
  const item = analysis.byId[decision.wishId];
  const locale = normalizeLang(analysis.lang);
  const money = fmtSignedMoney(item.cost.money, locale);
  const remainingMoney = fmtSignedMoney(item.remaining.money, locale);
  const lines = [
    copy.record.copyTitle,
    copy.record.copyChosen(displayWishTitle(item.wish, locale), copy.categories[item.wish.category].label),
  ];
  const need = displayWishNeed(item.wish, locale);
  if (need) lines.push(copy.record.copyNeed(need));
  lines.push(copy.record.copyCost(money, item.cost.hours, item.cost.energy));
  lines.push(copy.record.copyRemaining(remainingMoney, item.remaining.hours, item.remaining.energy));
  const givenUp = analysis.items
    .filter((x) => x.wish.id !== item.wish.id)
    .map((x) => displayWishTitle(x.wish, locale));
  lines.push(givenUp.length ? copy.record.copyGivenUp(givenUp.join(copy.record.listSep)) : copy.record.copyNoOthers);
  if (decision.reason) lines.push(copy.record.copyReason(decision.reason));
  lines.push('', copy.record.copyFooter);
  return lines.join('\n');
}

