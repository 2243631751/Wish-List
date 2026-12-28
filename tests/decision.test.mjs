import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeResources,
  spendable,
  normalizeWish,
  wishFits,
  overDetail,
  remainingAfter,
  wishCostPerHour,
  analyzePool,
  dominatedBy,
  savingsBetween,
  fitsAlong,
  pairInsight,
  feasibleIdsFor,
  createDuel,
  resolveDuel,
  syncDuel,
  duelProgress,
  duelNext,
  applyDuelChoice,
  isIsoDate,
  addDaysIso,
  daysBetweenIso,
  defaultReviewDate,
  reviewStatus,
  validateContractInput,
  createDecision,
  archiveDecision,
} from '../src/decision.js';
import { createInitialState, sampleWishes } from '../src/sample-data.js';

test('资源归一化：安全垫不超过总预算，精力限制在 1–5', () => {
  assert.deepEqual(normalizeResources({ budget: 8000, reserve: 12000, hours: 40, energy: 99 }), {
    budget: 8000,
    reserve: 8000,
    hours: 40,
    energy: 5,
  });
  assert.deepEqual(normalizeResources({ budget: -5, reserve: 100, hours: -2, energy: 0 }), {
    budget: 0,
    reserve: 0,
    hours: 0,
    energy: 1,
  });
  assert.deepEqual(normalizeResources({ budget: '8000', reserve: '3000', hours: '40', energy: '3' }), {
    budget: 8000,
    reserve: 3000,
    hours: 40,
    energy: 3,
  });
  assert.deepEqual(spendable({ budget: 8000, reserve: 3000, hours: 40, energy: 4 }), {
    money: 5000,
    hours: 40,
    energy: 4,
  });
});

test('愿望归一化：非法字段回退到安全默认值，并保留试跑与搁置', () => {
  const wish = normalizeWish(
    { title: '  学潜水  ', category: 'nope', money: '-100', hours: '12.345', energy: 9, door: 'nope', probe: '  体验课  ', deferred: true },
    2,
  );
  assert.equal(wish.id, 'wish-3');
  assert.equal(wish.title, '学潜水');
  assert.equal(wish.category, 'experience');
  assert.equal(wish.money, 0);
  assert.equal(wish.hours, 12.35);
  assert.equal(wish.energy, 5);
  assert.equal(wish.door, 'easy');
  assert.equal(wish.probe, '体验课');
  assert.equal(wish.deferred, true);

  const valid = normalizeWish({ id: 'a', title: 'A', category: 'growth', money: 10, hours: 2, energy: 2, door: 'locked' });
  assert.equal(valid.door, 'locked');
  assert.equal(valid.deferred, false);
  assert.equal(valid.sample, false);
});

test('可行性只看可支配池：预算减安全垫后判定，超出的资源逐项给出', () => {
  const resources = normalizeResources({ budget: 8000, reserve: 3000, hours: 10, energy: 3 });
  const shoe = normalizeWish({ title: '球鞋', money: 5000, hours: 2, energy: 1 });
  const gpu = normalizeWish({ title: '显卡', money: 5100, hours: 12, energy: 4 });

  assert.equal(wishFits(shoe, resources), true);
  assert.deepEqual(overDetail(shoe, resources), { money: 0, hours: 0, energy: 0 });
  assert.deepEqual(remainingAfter(shoe, resources), { money: 0, hours: 8, energy: 2 });

  assert.equal(wishFits(gpu, resources), false);
  assert.deepEqual(overDetail(gpu, resources), { money: 100, hours: 2, energy: 1 });
  assert.deepEqual(remainingAfter(gpu, resources), { money: -100, hours: -2, energy: -1 });

  assert.equal(wishFits(shoe, { budget: 8000, reserve: 3500, hours: 2, energy: 1 }), false, 'reserve protects budget');
});

test('每小时付出：小时为 0 时返回 null，避免除零与虚假性价比', () => {
  assert.equal(wishCostPerHour({ money: 3200, hours: 24 }), 133.33);
  assert.equal(wishCostPerHour({ money: 800, hours: 0 }), null);
  assert.equal(wishCostPerHour({ money: 0, hours: 2 }), 0);
  assert.equal(wishCostPerHour(null), null);
});

test('示例数据：5 个愿望中 4 个装得下，极光因预算出局，需 3 场对决', () => {
  const state = createInitialState('zh');
  const pool = analyzePool(state.wishes, state.resources);

  assert.deepEqual(pool.pool, { money: 8000, hours: 40, energy: 5 });
  assert.deepEqual(pool.totals, { money: 38100, hours: 89, energy: 12 });
  assert.deepEqual(pool.gaps, { money: 30100, hours: 49, energy: 7 });
  assert.equal(pool.fitsAll, false);
  assert.equal(pool.activeCount, 5);
  assert.equal(pool.parkedCount, 0);
  assert.deepEqual(pool.feasibleIds, ['sample-photography', 'sample-camping', 'sample-chair', 'sample-laptop']);
  assert.deepEqual(pool.infeasibleIds, ['sample-aurora']);
  assert.equal(state.duel.order.length, 4);
  assert.equal(state.duel.roundsTotal, 3);
  assert.equal(state.duel.cursor, 1);
  assert.equal(state.duel.champion, state.duel.order[0]);
});

test('池分析：安全垫、搁置的愿望不计入总需求与可行集合', () => {
  const wishes = [
    normalizeWish({ id: 'a', title: 'A', category: 'item', money: 3000, hours: 5, energy: 2 }),
    normalizeWish({ id: 'b', title: 'B', category: 'item', money: 2000, hours: 5, energy: 2, deferred: true }),
    normalizeWish({ id: 'c', title: 'C', category: 'growth', money: 6000, hours: 5, energy: 2 }),
  ];
  const resources = normalizeResources({ budget: 8000, reserve: 4000, hours: 8, energy: 5 });
  const pool = analyzePool(wishes, resources);

  assert.deepEqual(pool.pool, { money: 4000, hours: 8, energy: 5 });
  assert.deepEqual(pool.totals, { money: 9000, hours: 10, energy: 4 });
  assert.deepEqual(pool.gaps, { money: 5000, hours: 2, energy: 0 });
  assert.equal(pool.parkedCount, 1);
  assert.equal(pool.activeCount, 2);
  assert.deepEqual(pool.feasibleIds, ['a']);
  assert.deepEqual(pool.infeasibleIds, ['c']);
  assert.deepEqual(feasibleIdsFor(wishes, resources), ['a']);
});

test('被支配提醒：仅同类别、全项不贵且至少一项更省才提示；不替用户淘汰', () => {
  const basic = normalizeWish({ id: 'basic', title: '基础椅', category: 'item', money: 800, hours: 1, energy: 1 });
  const pro = normalizeWish({ id: 'pro', title: '旗舰椅', category: 'item', money: 1600, hours: 2, energy: 2 });
  const trip = normalizeWish({ id: 'trip', title: '露营', category: 'relation', money: 100, hours: 1, energy: 1 });
  const parked = normalizeWish({ id: 'old', title: '旧椅', category: 'item', money: 300, hours: 1, energy: 1, deferred: true });
  const twin = normalizeWish({ id: 'twin', title: '同款椅', category: 'item', money: 1600, hours: 2, energy: 2 });

  assert.deepEqual(dominatedBy(pro, [basic, trip, parked, twin]).map((w) => w.id), ['basic']);
  assert.deepEqual(dominatedBy(basic, [pro, trip, parked, twin]), []);
  assert.deepEqual(savingsBetween(pro, basic), { money: 800, hours: 1, energy: 1 });
});

test('机会成本：选完它之后还装得下谁；买不起的愿望无余量可言', () => {
  const resources = normalizeResources({ budget: 8000, reserve: 0, hours: 40, energy: 5 });
  const wishes = sampleWishes.map((w, i) => normalizeWish(w, i));
  const chair = wishes.find((w) => w.id === 'sample-chair');
  const laptop = wishes.find((w) => w.id === 'sample-laptop');
  const aurora = wishes.find((w) => w.id === 'sample-aurora');

  const alongChair = fitsAlong(chair, wishes, resources).map((w) => w.id);
  assert.deepEqual(alongChair, ['sample-photography', 'sample-camping'], 'laptop needs ¥6,500 but only ¥6,400 remains');

  const alongLaptop = fitsAlong(laptop, wishes, resources).map((w) => w.id);
  assert.deepEqual(alongLaptop, ['sample-camping']);

  assert.deepEqual(fitsAlong(aurora, wishes, resources), []);
});

test('二元对照洞察：差额、每小時差、同组提醒、一起装得下、选后机会成本', () => {
  const resources = normalizeResources({ budget: 8000, reserve: 0, hours: 40, energy: 5 });
  const wishes = sampleWishes.map((w, i) => normalizeWish(w, i));
  const chair = wishes.find((w) => w.id === 'sample-chair');
  const laptop = wishes.find((w) => w.id === 'sample-laptop');
  const photo = wishes.find((w) => w.id === 'sample-photography');

  const insight = pairInsight(laptop, chair, wishes, resources);
  assert.deepEqual(insight.delta, { money: 4900, hours: 5, energy: 1 });
  assert.equal(insight.rateA, 1083.33);
  assert.equal(insight.rateB, 1600);
  assert.equal(insight.rateDelta, -516.67);
  assert.equal(insight.sameCategory, false);
  assert.equal(insight.bothFitTogether, false, '6500 + 1600 exceeds 8000');
  assert.deepEqual(insight.remainingAfterBoth, { money: -100, hours: 33, energy: 2 });
  assert.deepEqual(insight.fitsAlongA.map((w) => w.id), ['sample-camping']);
  assert.deepEqual(insight.fitsAlongB.map((w) => w.id), ['sample-photography', 'sample-camping']);

  const same = pairInsight(chair, normalizeWish({ ...chair, id: 'chair-2' }), wishes, resources);
  assert.equal(same.sameCategory, true);
  assert.equal(same.rateDelta, 0);
  assert.equal(same.bothFitTogether, true);

  const photoVsCamp = pairInsight(photo, wishes.find((w) => w.id === 'sample-camping'), wishes, resources);
  assert.deepEqual(photoVsCamp.remainingAfterBoth, { money: 4000, hours: -2, energy: 0 });
  assert.equal(photoVsCamp.bothFitTogether, false, '24h + 18h exceeds 40h');
});

test('擂台：n 个候选恰好 n−1 场二元对决，胜者成为新冠军', () => {
  let duel = createDuel(['a', 'b', 'c', 'd']);
  assert.deepEqual(duel, { order: ['a', 'b', 'c', 'd'], cursor: 1, champion: 'a', history: [], roundsTotal: 3 });
  assert.deepEqual(duelProgress(duel), { complete: false, champion: null, round: 1, total: 3 });
  assert.deepEqual(duelNext(duel), { complete: false, championId: 'a', challengerId: 'b', round: 1, total: 3 });

  duel = applyDuelChoice(duel, 'b', '2026-12-28T00:00:00.000Z');
  assert.equal(duel.champion, 'b');
  assert.equal(duel.cursor, 2);
  assert.equal(duel.history.length, 1);
  assert.deepEqual(duel.history[0], {
    round: 1,
    championId: 'a',
    challengerId: 'b',
    winnerId: 'b',
    loserId: 'a',
    at: '2026-12-28T00:00:00.000Z',
  });

  assert.deepEqual(duelNext(duel), { complete: false, championId: 'b', challengerId: 'c', round: 2, total: 3 });
  duel = applyDuelChoice(duel, 'b');
  assert.equal(duel.champion, 'b');
  assert.equal(duel.cursor, 3);

  assert.deepEqual(duelNext(duel), { complete: false, championId: 'b', challengerId: 'd', round: 3, total: 3 });
  duel = applyDuelChoice(duel, 'd');
  assert.deepEqual(duelProgress(duel), { complete: true, champion: 'd', round: 3, total: 3 });
  assert.deepEqual(duelNext(duel), { complete: true, championId: 'd', challengerId: null, round: 3, total: 3 });
  assert.equal(duel.history.length, 3);

  const same = applyDuelChoice(duel, 'a');
  assert.equal(same, duel, 'closed bracket ignores further choices');
});

test('擂台边界：0/1 个候选直接完成，非法胜者被忽略，重复与空 id 被清理', () => {
  const empty = createDuel([]);
  assert.deepEqual(duelProgress(empty), { complete: true, champion: null, round: 0, total: 0 });
  assert.deepEqual(duelNext(empty), { complete: true, championId: null, challengerId: null, round: 0, total: 0 });

  const single = createDuel(['only']);
  assert.deepEqual(single, { order: ['only'], cursor: 1, champion: 'only', history: [], roundsTotal: 0 });
  assert.deepEqual(duelProgress(single), { complete: true, champion: 'only', round: 0, total: 0 });

  const duel = createDuel(['a', 'b', 'a', '', 'c']);
  assert.deepEqual(duel.order, ['a', 'b', 'c']);
  assert.equal(applyDuelChoice(duel, 'zzz'), duel);
});

test('持续同步：约束变化时保留已打擂台，仅在前缀失效时重开', () => {
  const base = createDuel(['a', 'b', 'c', 'd']);
  const afterTwo = applyDuelChoice(applyDuelChoice(base, 'a'), 'c');

  // Adding a new feasible wish appends a challenger and keeps progress.
  const grew = resolveDuel(afterTwo, ['a', 'b', 'c', 'd', 'e']);
  assert.equal(grew.cursor, 3);
  assert.equal(grew.champion, 'c');
  assert.deepEqual(grew.order, ['a', 'b', 'c', 'd', 'e']);
  assert.equal(grew.roundsTotal, 4);
  assert.equal(grew.history.length, 2);

  // Removing a not-yet-encountered challenger keeps progress.
  const lostFuture = resolveDuel(afterTwo, ['a', 'b', 'c']);
  assert.equal(lostFuture.cursor, 3);
  assert.equal(lostFuture.champion, 'c');
  assert.deepEqual(lostFuture.order, ['a', 'b', 'c']);
  assert.deepEqual(duelProgress(lostFuture), { complete: true, champion: 'c', round: 2, total: 2 });

  // Removing a wish already in the decided prefix resets the bracket.
  const reset = resolveDuel(afterTwo, ['b', 'c', 'd']);
  assert.deepEqual(reset.order, ['b', 'c', 'd']);
  assert.equal(reset.cursor, 1);
  assert.equal(reset.champion, 'b');
  assert.equal(reset.history.length, 0);

  // Dropping to one candidate completes immediately.
  const one = resolveDuel(afterTwo, ['c']);
  assert.equal(one.champion, 'c');
  assert.equal(one.roundsTotal, 0);

  // Completed bracket + new feasible wish = one fresh duel.
  const completed = resolveDuel(afterTwo, ['a', 'b', 'c']);
  const resumed = resolveDuel(completed, ['a', 'b', 'c', 'e']);
  assert.equal(resumed.cursor, 3);
  assert.equal(resumed.champion, 'c');
  assert.equal(resumed.order[3], 'e');

  const synced = syncDuel(afterTwo, sampleWishes.map((w, i) => normalizeWish(w, i)), {
    budget: 8000,
    reserve: 0,
    hours: 40,
    energy: 5,
  });
  assert.deepEqual(synced.order, ['sample-photography', 'sample-camping', 'sample-chair', 'sample-laptop']);
  assert.equal(synced.cursor, 1, 'unrelated candidates reset the bracket to the first feasible wish');
  assert.equal(synced.champion, 'sample-photography');
  assert.equal(synced.history.length, 0);
});

test('日期工具：ISO 校验、跨月跨年加减与日差', () => {
  assert.equal(isIsoDate('2026-12-28'), true);
  assert.equal(isIsoDate('2026-02-30'), false);
  assert.equal(isIsoDate('2026-2-3'), false);
  assert.equal(isIsoDate('not-a-date'), false);
  assert.equal(addDaysIso('2026-12-28', 7), '2027-01-04');
  assert.equal(addDaysIso('2027-01-31', 1), '2027-02-01');
  assert.equal(addDaysIso('2028-02-28', 1), '2028-02-29');
  assert.equal(addDaysIso('bad', 3), 'bad');
  assert.equal(daysBetweenIso('2026-12-28', '2027-01-27'), 30);
  assert.equal(daysBetweenIso('2027-01-27', '2026-12-28'), -30);
  assert.equal(daysBetweenIso('bad', '2026-12-28'), null);
  assert.equal(defaultReviewDate('2026-12-28'), '2027-01-27');
});

test('复盘状态：今天之前不催、复盘日当天到期、逾期显示天数', () => {
  assert.deepEqual(reviewStatus({ reviewDate: '2027-01-27' }, '2026-12-28'), { daysLeft: 30, due: false, overdueDays: 0 });
  assert.deepEqual(reviewStatus({ reviewDate: '2027-01-27' }, '2027-01-27'), { daysLeft: 0, due: true, overdueDays: 0 });
  assert.deepEqual(reviewStatus({ reviewDate: '2027-01-27' }, '2027-01-30'), { daysLeft: -3, due: true, overdueDays: 3 });
  assert.deepEqual(reviewStatus({ reviewDate: 'bad' }, '2027-01-30'), { daysLeft: null, due: false, overdueDays: 0 });
});

test('合约校验：试跑必须有试跑动作，复盘日不能在过去', () => {
  const today = '2026-12-28';
  assert.deepEqual(validateContractInput({ mode: 'commit', reason: '  想学 ', killSignal: ' 3 周没打开 ', reviewDate: '2027-01-27' }, today), {
    ok: true,
    value: { mode: 'commit', reason: '想学', killSignal: '3 周没打开', probe: '', reviewDate: '2027-01-27' },
  });
  assert.deepEqual(validateContractInput({ mode: 'probe', probe: '', reviewDate: '2027-01-27' }, today), { ok: false, error: 'probe' });
  assert.deepEqual(validateContractInput({ mode: 'probe', probe: '先试一节', reviewDate: '2027-01-27' }, today).ok, true);
  assert.deepEqual(validateContractInput({ mode: 'commit', reviewDate: '2026-12-27' }, today), { ok: false, error: 'review' });
  assert.deepEqual(validateContractInput({ mode: 'commit', reviewDate: 'not-date' }, today), { ok: false, error: 'review' });
  assert.deepEqual(validateContractInput({ mode: 'commit', reviewDate: '2026-12-28' }, today).ok, true, 'today is allowed');
});

test('生成合约：冻结选择瞬间的余量、放弃项与擂台路径，便于复盘', () => {
  const resources = normalizeResources({ budget: 8000, reserve: 0, hours: 40, energy: 5 });
  const wishes = sampleWishes.map((w, i) => normalizeWish(w, i));
  const chair = wishes.find((w) => w.id === 'sample-chair');
  const givenUp = wishes.filter((w) => w.id !== chair.id);
  const bracketHistory = [
    { round: 1, championId: 'sample-photography', challengerId: 'sample-camping', winnerId: 'sample-camping', loserId: 'sample-photography' },
    { round: 2, championId: 'sample-camping', challengerId: 'sample-chair', winnerId: 'sample-chair', loserId: 'sample-camping' },
    { round: 3, championId: 'sample-chair', challengerId: 'sample-laptop', winnerId: 'sample-chair', loserId: 'sample-laptop' },
  ];
  const decision = createDecision({
    wish: chair,
    resources,
    reason: '每天坐 8 小时',
    killSignal: '30 天内没下单就删掉',
    probe: '',
    mode: 'commit',
    reviewDate: '2027-01-27',
    committedAt: '2026-12-28T08:00:00.000Z',
    bracketHistory,
    givenUp,
    today: '2026-12-28',
  });

  assert.equal(decision.wishId, 'sample-chair');
  assert.equal(decision.title, '换一把人体工学椅');
  assert.equal(decision.mode, 'commit');
  assert.deepEqual(decision.remaining, { money: 6400, hours: 39, energy: 4 });
  assert.equal(decision.bracketPath, 3);
  assert.equal(decision.bracketHistory.length, 3);
  assert.equal(decision.givenUp.length, 4);
  assert.equal(decision.givenUp.some((g) => g.id === chair.id), false);
  assert.equal(decision.archiveStatus, undefined);

  const archived = archiveDecision(decision, 'changed', '2027-01-28T02:00:00.000Z');
  assert.equal(archived.archiveStatus, 'changed');
  assert.equal(archived.archivedAt, '2027-01-28T02:00:00.000Z');
  assert.equal(archived.title, decision.title, 'archive copies, does not mutate');
  assert.equal(archiveDecision(decision, 'weird').archiveStatus, 'reviewed');
  assert.equal(archiveDecision(null), null);
});