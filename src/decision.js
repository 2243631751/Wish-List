/**
 * Wish List v3 decision engine.
 *
 * Pure functions only: constraints, feasibility, opportunity sets, binary
 * king-of-the-hill bracket, and contract/review bookkeeping. No scores, no
 * weights, no prediction. Every output is computable from money, hours,
 * energy, reversibility (door) and the bracket history.
 */

export const DOOR_KINDS = ['easy', 'trial', 'locked'];
const CATEGORY_IDS = ['experience', 'item', 'growth', 'relation', 'career', 'rest'];
const DAY_MS = 24 * 60 * 60 * 1000;

function num(value, fallback = 0) {
  const n = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(n) ? n : fallback;
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function cleanText(value, max = 240) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

export function normalizeResources(input = {}) {
  const budget = Math.max(0, round2(num(input.budget, 0)));
  const reserve = clamp(round2(num(input.reserve, 0)), 0, budget);
  const hours = Math.max(0, round2(num(input.hours, 0)));
  const energy = clamp(Math.round(num(input.energy, 3)), 1, 5);
  return { budget, reserve, hours, energy };
}

export function spendable(resources) {
  const r = normalizeResources(resources);
  return {
    money: Math.max(0, round2(r.budget - r.reserve)),
    hours: r.hours,
    energy: r.energy,
  };
}

export function normalizeWish(raw = {}, index = 0) {
  const title = cleanText(raw.title, 80);
  const category = CATEGORY_IDS.includes(raw.category) ? raw.category : 'experience';
  const door = DOOR_KINDS.includes(raw.door) ? raw.door : 'easy';
  const id = cleanText(raw.id, 64) || `wish-${index + 1}`;
  return {
    id,
    title,
    category,
    money: Math.max(0, round2(num(raw.money, 0))),
    hours: Math.max(0, round2(num(raw.hours, 0))),
    energy: clamp(Math.round(num(raw.energy, 1)), 1, 5),
    door,
    probe: cleanText(raw.probe, 120),
    deferred: raw.deferred === true,
    sample: raw.sample === true,
  };
}

export function wishFits(wish, resources) {
  const pool = spendable(resources);
  return wish.money <= pool.money && wish.hours <= pool.hours && wish.energy <= pool.energy;
}

/** How far a wish exceeds the spendable pool, per resource. Zero means it fits. */
export function overDetail(wish, resources) {
  const pool = spendable(resources);
  return {
    money: Math.max(0, round2(wish.money - pool.money)),
    hours: Math.max(0, round2(wish.hours - pool.hours)),
    energy: Math.max(0, Math.round(wish.energy - pool.energy)),
  };
}

export function remainingAfter(wish, resources) {
  const pool = spendable(resources);
  return {
    money: round2(pool.money - wish.money),
    hours: round2(pool.hours - wish.hours),
    energy: Math.round(pool.energy - wish.energy),
  };
}

export function wishCostPerHour(wish) {
  if (!wish || !(wish.hours > 0)) return null;
  return round2(wish.money / wish.hours);
}

/**
 * Pool-level constraint analysis. Deferred wishes stay out of totals and duels.
 */
export function analyzePool(wishes, resources) {
  const pool = spendable(resources);
  const active = (wishes || []).filter((w) => !w.deferred);
  const totals = { money: 0, hours: 0, energy: 0 };
  for (const w of active) {
    totals.money = round2(totals.money + num(w.money));
    totals.hours = round2(totals.hours + num(w.hours));
    totals.energy += Math.round(num(w.energy));
  }
  const gaps = {
    money: Math.max(0, round2(totals.money - pool.money)),
    hours: Math.max(0, round2(totals.hours - pool.hours)),
    energy: Math.max(0, totals.energy - pool.energy),
  };
  const feasible = active.filter((w) => wishFits(w, resources));
  const infeasible = active.filter((w) => !wishFits(w, resources));
  return {
    pool,
    totals,
    gaps,
    fitsAll: gaps.money === 0 && gaps.hours === 0 && gaps.energy === 0,
    activeCount: active.length,
    parkedCount: (wishes || []).length - active.length,
    feasibleIds: feasible.map((w) => w.id),
    infeasibleIds: infeasible.map((w) => w.id),
    feasible,
    infeasible,
  };
}

/** Same-category wishes that cost no more than `wish` on every resource and less on at least one. */
export function dominatedBy(wish, wishes) {
  return (wishes || []).filter((other) => {
    if (!other || other.id === wish.id || other.deferred) return false;
    if (other.category !== wish.category) return false;
    const noMore =
      other.money <= wish.money && other.hours <= wish.hours && other.energy <= wish.energy;
    const strictlyLess =
      other.money < wish.money || other.hours < wish.hours || other.energy < wish.energy;
    return noMore && strictlyLess;
  });
}

export function savingsBetween(saving, target) {
  return {
    money: round2(saving.money - target.money),
    hours: round2(saving.hours - target.hours),
    energy: Math.round(saving.energy - target.energy),
  };
}

/**
 * Wishes that still fit individually after buying `wish` (excluding itself).
 * This is the concrete opportunity cost: what remains affordable, not a score.
 */
export function fitsAlong(wish, wishes, resources) {
  if (!wishFits(wish, resources)) return [];
  const left = remainingAfter(wish, resources);
  return (wishes || []).filter((other) => {
    if (!other || other.id === wish.id || other.deferred) return false;
    return other.money <= left.money && other.hours <= left.hours && other.energy <= left.energy;
  });
}

export function pairInsight(a, b, wishes, resources) {
  const pool = spendable(resources);
  const combined = {
    money: round2(a.money + b.money),
    hours: round2(a.hours + b.hours),
    energy: a.energy + b.energy,
  };
  const remainingAfterBoth = {
    money: round2(pool.money - combined.money),
    hours: round2(pool.hours - combined.hours),
    energy: pool.energy - combined.energy,
  };
  const bothFitTogether =
    remainingAfterBoth.money >= 0 && remainingAfterBoth.hours >= 0 && remainingAfterBoth.energy >= 0;
  const rateA = wishCostPerHour(a);
  const rateB = wishCostPerHour(b);
  return {
    delta: {
      money: round2(a.money - b.money),
      hours: round2(a.hours - b.hours),
      energy: a.energy - b.energy,
    },
    rateA,
    rateB,
    rateDelta: rateA != null && rateB != null ? round2(rateA - rateB) : null,
    sameCategory: a.category === b.category,
    combined,
    bothFitTogether,
    remainingAfterBoth,
    fitsAlongA: fitsAlong(a, wishes, resources).filter((w) => w.id !== b.id),
    fitsAlongB: fitsAlong(b, wishes, resources).filter((w) => w.id !== a.id),
  };
}

function uniqueIds(ids) {
  const seen = new Set();
  const out = [];
  for (const id of ids || []) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

export function feasibleIdsFor(wishes, resources) {
  return (wishes || [])
    .filter((w) => !w.deferred && wishFits(w, resources))
    .map((w) => w.id);
}

/**
 * King-of-the-hill bracket: order[0] is the first champion, order[1..] are
 * challengers. Every choice advances the cursor by one; n candidates need
 * exactly n−1 binary choices.
 */
export function createDuel(feasibleIds) {
  const order = uniqueIds(feasibleIds);
  if (order.length === 0) {
    return { order: [], cursor: 0, champion: null, history: [], roundsTotal: 0 };
  }
  return {
    order,
    cursor: 1,
    champion: order[0],
    history: [],
    roundsTotal: Math.max(0, order.length - 1),
  };
}

/** Keep an in-progress bracket if feasible candidates only grew or shrank after the cursor. */
export function resolveDuel(existing, feasibleIds) {
  const fresh = uniqueIds(feasibleIds);
  if (fresh.length <= 1) return createDuel(fresh);
  if (!existing || !Array.isArray(existing.order) || !existing.order.length) {
    return createDuel(fresh);
  }
  const freshSet = new Set(fresh);
  const order = existing.order.filter((id) => freshSet.has(id));
  for (const id of fresh) if (!order.includes(id)) order.push(id);
  const cursor = clamp(Math.round(num(existing.cursor, 1)), 1, order.length);
  const prefix = existing.order.slice(0, cursor);
  const prefixStillValid = prefix.every((id, i) => order[i] === id);
  const championValid = existing.champion && order.includes(existing.champion);
  if (!prefixStillValid || !championValid) return createDuel(order);
  return {
    order,
    cursor,
    champion: existing.champion,
    history: Array.isArray(existing.history) ? existing.history.slice() : [],
    roundsTotal: Math.max(0, order.length - 1),
  };
}

export function syncDuel(duel, wishes, resources) {
  return resolveDuel(duel, feasibleIdsFor(wishes, resources));
}

export function duelProgress(duel) {
  const order = duel?.order || [];
  const total = Math.max(0, order.length - 1);
  const cursor = clamp(Math.round(num(duel?.cursor, 0)), 0, order.length);
  if (order.length === 0) {
    return { complete: true, champion: null, round: 0, total: 0 };
  }
  if (order.length === 1) {
    return { complete: true, champion: order[0], round: 0, total: 0 };
  }
  const complete = cursor >= order.length;
  return {
    complete,
    champion: complete ? duel.champion : null,
    round: complete ? total : Math.min(cursor, total),
    total,
  };
}

export function duelNext(duel) {
  const progress = duelProgress(duel);
  if (progress.complete) {
    return {
      complete: true,
      championId: progress.champion,
      challengerId: null,
      round: progress.round,
      total: progress.total,
    };
  }
  return {
    complete: false,
    championId: duel.champion,
    challengerId: duel.order[duel.cursor],
    round: duel.cursor,
    total: progress.total,
  };
}

export function applyDuelChoice(duel, winnerId, at = null) {
  const next = duelNext(duel);
  if (next.complete) return duel;
  if (winnerId !== next.championId && winnerId !== next.challengerId) return duel;
  const loserId = winnerId === next.championId ? next.challengerId : next.championId;
  const entry = {
    round: next.round,
    championId: next.championId,
    challengerId: next.challengerId,
    winnerId,
    loserId,
    at,
  };
  return {
    ...duel,
    cursor: duel.cursor + 1,
    champion: winnerId,
    history: [...(duel.history || []), entry],
    roundsTotal: duel.roundsTotal,
  };
}

/* -------------------------------------------------------------------------- */
/* Date + contract helpers                                                     */
/* -------------------------------------------------------------------------- */

export function dateToIso(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayIso() {
  return dateToIso(new Date());
}

export function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function addDaysIso(iso, days) {
  if (!isIsoDate(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d) + Math.round(days) * DAY_MS);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(
    date.getUTCDate(),
  ).padStart(2, '0')}`;
}

export function daysBetweenIso(fromIso, toIso) {
  if (!isIsoDate(fromIso) || !isIsoDate(toIso)) return null;
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = toIso.split('-').map(Number);
  const a = Date.UTC(y1, m1 - 1, d1);
  const b = Date.UTC(y2, m2 - 1, d2);
  return Math.round((b - a) / DAY_MS);
}

export function defaultReviewDate(today = todayIso(), days = 30) {
  return addDaysIso(today, days);
}

export function reviewStatus(decision, today = todayIso()) {
  const daysLeft = decision && isIsoDate(decision.reviewDate) ? daysBetweenIso(today, decision.reviewDate) : null;
  if (daysLeft == null) return { daysLeft: null, due: false, overdueDays: 0 };
  return { daysLeft, due: daysLeft <= 0, overdueDays: daysLeft < 0 ? -daysLeft : 0 };
}

export function validateContractInput(input = {}, today = todayIso()) {
  const mode = input.mode === 'probe' ? 'probe' : 'commit';
  const reason = cleanText(input.reason, 240);
  const killSignal = cleanText(input.killSignal, 200);
  const probe = cleanText(input.probe, 120);
  const reviewDate = cleanText(input.reviewDate, 10);
  if (mode === 'probe' && !probe) return { ok: false, error: 'probe' };
  if (!isIsoDate(reviewDate)) return { ok: false, error: 'review' };
  if (daysBetweenIso(today, reviewDate) < 0) return { ok: false, error: 'review' };
  return { ok: true, value: { mode, reason, killSignal, probe, reviewDate } };
}

export function createDecision({
  wish,
  resources,
  reason = '',
  killSignal = '',
  probe = '',
  mode = 'commit',
  reviewDate,
  committedAt = new Date().toISOString(),
  bracketHistory = [],
  givenUp = [],
  today = todayIso(),
}) {
  const review = reviewDate || defaultReviewDate(today);
  return {
    wishId: wish.id,
    title: wish.title,
    category: wish.category,
    money: wish.money,
    hours: wish.hours,
    energy: wish.energy,
    door: DOOR_KINDS.includes(wish.door) ? wish.door : 'easy',
    remaining: remainingAfter(wish, resources),
    reason: cleanText(reason, 240),
    killSignal: cleanText(killSignal, 200),
    probe: cleanText(probe, 120),
    mode: mode === 'probe' ? 'probe' : 'commit',
    reviewDate: review,
    committedAt,
    givenUp: (givenUp || [])
      .filter((w) => w && w.id !== wish.id)
      .map((w) => ({
        id: w.id,
        title: w.title,
        money: w.money,
        hours: w.hours,
        energy: w.energy,
      })),
    bracketHistory: (bracketHistory || []).map((h) => ({
      round: h.round,
      championId: h.championId,
      challengerId: h.challengerId,
      winnerId: h.winnerId,
      loserId: h.loserId,
    })),
    bracketPath: Array.isArray(bracketHistory) ? bracketHistory.length : 0,
  };
}

export function archiveDecision(decision, status = 'reviewed', archivedAt = new Date().toISOString()) {
  if (!decision) return null;
  return {
    ...decision,
    archiveStatus: status === 'changed' ? 'changed' : 'reviewed',
    archivedAt,
  };
}