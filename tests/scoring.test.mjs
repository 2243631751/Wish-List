import test from 'node:test';
import assert from 'node:assert/strict';

import {
  scoreAll,
  scoreWish,
  computeWeights,
  buildSummaryText,
  PRIORITIES,
  OPPORTUNITIES,
} from '../src/scoring.js';
import { HEXAGRAMS, drawHexagram, hashString } from '../src/hexagram.js';
import { sampleWishes, defaultScenario } from '../src/sample-data.js';

const baseWish = {
  id: 'test-wish',
  title: '测试愿望',
  category: 'experience',
  price: 1000,
  joy: 8,
  lasting: 8,
  ease: 8,
  alignment: 8,
  expiring: 'open',
  createdAt: '2026-12-01T00:00:00.000Z',
};

test('示例数据：摄影进阶课排第一，分数与分差合理', () => {
  const analysis = scoreAll(sampleWishes, defaultScenario);
  assert.equal(analysis.results.length, 5);
  assert.equal(analysis.results[0].wish.id, 'sample-photography');
  assert.ok(analysis.results[0].score >= 8.5 && analysis.results[0].score <= 10);
  assert.ok(analysis.verdict.gap >= 0.5);
  for (let i = 0; i < analysis.results.length; i += 1) {
    assert.ok(analysis.results[i].rank === i + 1);
    assert.ok(analysis.results[i].score >= 0 && analysis.results[i].score <= 10);
    if (i > 0) assert.ok(analysis.results[i - 1].score >= analysis.results[i].score);
  }
  const aurora = analysis.results.find((r) => r.wish.id === 'sample-aurora');
  assert.equal(aurora.overBudget, true);
  assert.equal(aurora.rank, 5);
  assert.ok(aurora.caveats.some((c) => c.includes('超出预算')));
});

test('超预算的愿望会被扣分并标记，预算内更优', () => {
  const scenario = { ...defaultScenario, budget: 5000, priority: 'joy' };
  const cheap = scoreWish({ ...baseWish, price: 1000 }, scenario);
  const pricey = scoreWish({ ...baseWish, price: 10000 }, scenario);
  assert.equal(cheap.overBudget, false);
  assert.equal(pricey.overBudget, true);
  assert.ok(cheap.score > pricey.score);
  assert.ok(cheap.score - pricey.score >= 2);
  assert.equal(pricey.priceShare, 2);
});

test('预算为 0 时，任何收费愿望都算超预算；免费愿望不受损', () => {
  const scenario = { ...defaultScenario, budget: 0 };
  const free = scoreWish({ ...baseWish, price: 0 }, scenario);
  const paid = scoreWish({ ...baseWish, price: 1 }, scenario);
  assert.equal(free.overBudget, false);
  assert.equal(paid.overBudget, true);
  assert.ok(free.score > paid.score);
  assert.equal(free.priceShare, 0);
});

test('当前优先级会重新分配权重并归一化', () => {
  const growth = computeWeights('growth');
  const joy = computeWeights('joy');
  assert.ok(growth.align > joy.align);
  assert.ok(growth.joy < joy.joy);
  assert.ok(growth.dur > joy.dur);
  for (const key of Object.keys(PRIORITIES)) {
    const w = computeWeights(key);
    const sum = w.joy + w.dur + w.align + w.ease;
    assert.ok(Math.abs(sum - 1) < 1e-9);
    assert.ok(Object.values(w).every((v) => v > 0));
  }
});

test('精力缺口会扣分：省心度低的愿望在低精力时更吃亏', () => {
  const hardWish = { ...baseWish, ease: 3 };
  const lowEnergy = scoreWish(hardWish, { ...defaultScenario, energy: 2 });
  const highEnergy = scoreWish(hardWish, { ...defaultScenario, energy: 10 });
  assert.ok(lowEnergy.energyGap > 0);
  assert.equal(highEnergy.energyGap, 0);
  assert.ok(highEnergy.score > lowEnergy.score);
  const lowAnalysis = scoreAll([hardWish], { ...defaultScenario, energy: 2 });
  assert.ok(lowAnalysis.results[0].caveats.some((c) => c.includes('精力')));
});

test('一次性机会给「错过不再」的愿望更高时效加成', () => {
  const once = scoreWish({ ...baseWish, expiring: 'once' }, { ...defaultScenario, opportunity: 'once' });
  const open = scoreWish({ ...baseWish, expiring: 'open' }, { ...defaultScenario, opportunity: 'once' });
  assert.ok(once.urgencyBonus > open.urgencyBonus);
  assert.ok(once.score > open.score);
  for (const key of Object.keys(OPPORTUNITIES)) {
    const opp = OPPORTUNITIES[key];
    assert.ok(opp.urgency.once >= opp.urgency.dated);
    assert.ok(opp.urgency.dated >= opp.urgency.open);
  }
});

test('玄学天意：可复现、幅度不超过 ±0.3、真实影响分数', () => {
  const scenario = { ...defaultScenario, mystic: true, mysticNonce: 7 };
  const a = scoreAll(sampleWishes, scenario);
  const b = scoreAll(sampleWishes, scenario);
  assert.deepEqual(
    a.results.map((r) => r.score),
    b.results.map((r) => r.score),
  );
  for (const r of a.results) {
    assert.ok(r.hexagram);
    assert.ok(r.fortune >= -0.3 && r.fortune <= 0.3);
    const plain = scoreWish(r.wish, { ...scenario, mystic: false });
    const rawDelta = r.score - plain.score;
    assert.ok(Math.abs(rawDelta) <= 0.35, `delta ${rawDelta} 超出容差`);
  }
});

test('天意不会推翻分差大于 0.6 的理性结论', () => {
  const plain = scoreAll(sampleWishes, defaultScenario);
  assert.ok(plain.verdict.gap > 0.6);
  for (let nonce = 0; nonce < 30; nonce += 1) {
    const analysis = scoreAll(sampleWishes, { ...defaultScenario, mystic: true, mysticNonce: nonce });
    assert.equal(analysis.results[0].wish.id, 'sample-photography', `nonce ${nonce} 翻转了冠军`);
  }
});

test('六十四卦：名称唯一、爻数正确、抽卦稳定', () => {
  assert.equal(HEXAGRAMS.length, 64);
  assert.equal(new Set(HEXAGRAMS.map((h) => h.name)).size, 64);
  for (let i = 0; i < 64; i += 1) {
    const hex = drawHexagram(`seed-${i}`);
    assert.equal(hex.lines.length, 6);
    assert.ok(hex.lines.every((line) => typeof line === 'boolean'));
    assert.equal(hex.fortune, hex.tier / 10);
    assert.ok(hex.fortune >= -0.3 && hex.fortune <= 0.3);
    assert.equal(drawHexagram(`seed-${i}`).index, hex.index);
  }
  assert.equal(hashString('Wish List'), hashString('Wish List'));
  assert.notEqual(hashString('Wish List'), hashString('Wish List!'));
});

test('裁决语气覆盖：超预算、观望、唯一候选、胶着', () => {
  const allOver = scoreAll(sampleWishes, { ...defaultScenario, budget: 0 });
  assert.equal(allOver.verdict.tone, 'warn');
  assert.equal(allOver.verdict.allOverBudget, true);

  const poor = scoreAll(
    [{ ...baseWish, price: 0, joy: 1, lasting: 1, ease: 1, alignment: 1 }],
    { ...defaultScenario, budget: 1000, energy: 10, priority: 'save' },
  );
  assert.ok(poor.results[0].score < 5);
  assert.equal(poor.verdict.tone, 'cool');

  const single = scoreAll([{ ...baseWish, price: 500 }], { ...defaultScenario, budget: 2000 });
  assert.equal(single.verdict.tone, 'calm');

  const twinA = { ...baseWish, id: 'a', title: '愿望 A', price: 500 };
  const twinB = { ...baseWish, id: 'b', title: '愿望 B', price: 500, createdAt: '2026-12-02T00:00:00.000Z' };
  const close = scoreAll([twinA, twinB], { ...defaultScenario, budget: 8000 });
  assert.equal(close.verdict.gap, 0);
  assert.equal(close.verdict.tone, 'close');
});

test('解释文案与复制文本包含关键结论', () => {
  const analysis = scoreAll(sampleWishes, { ...defaultScenario, mystic: true, mysticNonce: 2 });
  const top = analysis.results[0];
  assert.ok(top.reasons.length === 3);
  assert.ok(Array.isArray(top.caveats));
  assert.ok(analysis.results.some((r) => r.caveats.length > 0));
  assert.ok(analysis.results[1].compare.text.includes('第一名'));
  const summary = buildSummaryText(analysis);
  assert.ok(summary.includes(top.wish.title));
  assert.ok(summary.includes(top.score.toFixed(1)));
  assert.ok(summary.includes('愿望裁决书'));
  assert.ok(summary.includes('今日天意'));

  const empty = scoreAll([], defaultScenario);
  assert.equal(empty.verdict, null);
  assert.equal(buildSummaryText(empty), '');
});

test('异常输入会被安全归一化', () => {
  const r = scoreWish(
    { title: '   ', category: 'unknown', price: -100, joy: 99, lasting: -3, ease: 'abc', alignment: null },
    { budget: -50, energy: 99, priority: 'nope', opportunity: 'nope', mystic: false },
  );
  assert.equal(r.wish.title, '未命名愿望');
  assert.equal(r.wish.category, 'experience');
  assert.equal(r.wish.price, 0);
  assert.equal(r.wish.joy, 10);
  assert.equal(r.wish.lasting, 1);
  assert.ok(r.score >= 0 && r.score <= 10);
});
