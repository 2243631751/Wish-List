import test from 'node:test';
import assert from 'node:assert/strict';

import {
  analyzePool,
  comparePair,
  toggleCompare,
  coinFlip,
  buildDecisionRecordText,
  normalizeResources,
  normalizeWish,
  totalCosts,
  exceedsOf,
  fitsWithin,
  subtractCost,
  LIMITS,
} from '../src/ledger.js';
import { defaultResources, sampleWishes, createInitialState, displayWishTitle } from '../src/sample-data.js';
import { loadState, saveState, resetSampleState } from '../src/storage.js';

const CJK = /[\u4e00-\u9fff]/;

test('示例账本：总需求超过资源，缺口逐项算清', () => {
  const analysis = analyzePool(sampleWishes, defaultResources, 'zh');
  assert.equal(analysis.items.length, 5);
  assert.deepEqual(analysis.resources, { budget: 8000, hours: 40, energy: 10 });
  assert.deepEqual(analysis.totals, { money: 25598, hours: 89, energy: 12 });
  assert.deepEqual(analysis.overage, { money: 17598, hours: 49, energy: 2 });
  assert.equal(analysis.fitAll, false);
  assert.equal(analysis.anyFit, true);
});

test('单项余量、每小时成本与机会成本（剩余资源还装得下谁）', () => {
  const analysis = analyzePool(sampleWishes, defaultResources);
  const photo = analysis.byId['sample-photography'];
  assert.equal(photo.fits, true);
  assert.deepEqual(photo.remaining, { money: 5800, hours: 16, energy: 7 });
  assert.ok(Math.abs(photo.shares.money - 2200 / 8000) < 1e-9);
  assert.ok(Math.abs(photo.perHour - 2200 / 24) < 1e-9);
  assert.deepEqual(photo.fitsAlong, ['sample-chair']);

  const camping = analysis.byId['sample-camping'];
  assert.deepEqual(camping.fitsAlong, ['sample-chair']);

  const chair = analysis.byId['sample-chair'];
  assert.deepEqual(chair.fitsAlong, ['sample-photography', 'sample-camping']);

  const laptop = analysis.byId['sample-laptop'];
  assert.equal(laptop.fits, true);
  assert.deepEqual(laptop.remaining, { money: 1001, hours: 34, energy: 8 });
  assert.deepEqual(laptop.fitsAlong, []);

  const aurora = analysis.byId['sample-aurora'];
  assert.equal(aurora.fits, false);
  assert.deepEqual(aurora.exceeds, ['money']);
  assert.deepEqual(aurora.remaining, { money: -4000, hours: 0, energy: 6 });
  assert.deepEqual(aurora.fitsAlong, []);
  assert.equal(aurora.perHour, 300);
});

test('零余量 / 免费 / 零时间边界的除零处理', () => {
  const analysis = analyzePool(
    [
      { id: 'free', title: '免费散步', category: 'rest', money: 0, hours: 0, energy: 1 },
      { id: 'zero-hour', title: '零时间愿望', category: 'rest', money: 100, hours: 0, energy: 1 },
    ],
    { budget: 0, hours: 0, energy: 1 },
  );
  const free = analysis.byId.free;
  assert.equal(free.fits, true);
  assert.equal(free.perHour, null);
  assert.deepEqual(free.shares, { money: 0, hours: 0, energy: 1 });
  const zeroHour = analysis.byId['zero-hour'];
  assert.equal(zeroHour.fits, false);
  assert.deepEqual(zeroHour.exceeds, ['money']);
  assert.equal(zeroHour.shares.money, null);
  assert.equal(zeroHour.perHour, null);
});

test('两两对照：A−B 差额、每小时差、是否同类需要、能否都要', () => {
  const analysis = analyzePool(sampleWishes, defaultResources);
  const pair = comparePair(analysis, 'sample-photography', 'sample-camping');
  assert.ok(pair);
  assert.deepEqual(pair.delta, { money: 400, hours: 6, energy: 1 });
  assert.equal(pair.sameCategory, false);
  assert.equal(pair.togetherFits, false);
  assert.deepEqual(pair.togetherRemaining, { money: 4000, hours: -2, energy: 5 });
  assert.deepEqual(pair.togetherExceeds, ['hours']);
  assert.ok(Math.abs(pair.perHour.diff - (2200 / 24 - 1800 / 18)) < 1e-9);

  const same = comparePair(analysis, 'sample-chair', 'sample-laptop');
  assert.equal(same.sameCategory, true);
  assert.equal(same.togetherFits, false);
  assert.deepEqual(same.togetherExceeds, ['money']);
  assert.deepEqual(same.togetherRemaining, { money: -1598, hours: 33, energy: 7 });

  assert.equal(comparePair(analysis, 'sample-chair', 'sample-chair'), null);
  assert.equal(comparePair(analysis, 'missing', 'sample-chair'), null);
});

test('对比槽位最多两个，再点第三项替换最早的一项', () => {
  assert.deepEqual(toggleCompare([], 'a'), ['a']);
  assert.deepEqual(toggleCompare(['a'], 'b'), ['a', 'b']);
  assert.deepEqual(toggleCompare(['a', 'b'], 'a'), ['b']);
  assert.deepEqual(toggleCompare(['a', 'b'], 'c'), ['b', 'c']);
  assert.deepEqual(toggleCompare(['a', 'b'], 'b'), ['a']);
  assert.deepEqual(toggleCompare('bad', 'a'), ['a']);
});

test('抛硬币只做二元打平，结果可复现', () => {
  assert.equal(coinFlip(() => 0), 'a');
  assert.equal(coinFlip(() => 0.4999), 'a');
  assert.equal(coinFlip(() => 0.5), 'b');
  assert.equal(coinFlip(() => 1), 'b');
});

test('取舍记录文本：中英双语完整，英文示例愿望不泄漏中文', () => {
  const analysis = analyzePool(sampleWishes, defaultResources, 'zh');
  const zh = buildDecisionRecordText(analysis, { wishId: 'sample-photography', reason: '想认真学摄影', lockedAt: '2026-12-28T00:00:00.000Z' });
  assert.match(zh, /Wish List · 取舍记录/);
  assert.match(zh, /我选择：报一门摄影进阶课（成长）/);
  assert.match(zh, /它回应的需要：把随手拍变成拿得出手的作品/);
  assert.match(zh, /为它付出：¥2,200 · 24 小时 · 3 格精力/);
  assert.match(zh, /选它之后还剩：¥5,800 · 16 小时 · 7 格精力/);
  assert.match(zh, /我清楚放弃的是：和好友来一次周末露营、换一把人体工学椅/);
  assert.match(zh, /当下的理由：想认真学摄影/);

  const enAnalysis = analyzePool(sampleWishes, defaultResources, 'en');
  const en = buildDecisionRecordText(enAnalysis, { wishId: 'sample-photography', reason: 'Learn it properly', lockedAt: '2026-12-28T00:00:00.000Z' }, 'en');
  assert.match(en, /Wish List · Trade-off Record/);
  assert.match(en, /I chose: Take an advanced photography course \(Growth\)/);
  assert.match(en, /The need behind it: Turn snapshots into photos I am proud to show/);
  assert.match(en, /What it costs: ¥2,200 · 24 h · 3 energy pts/);
  assert.match(en, /What remains after choosing it: ¥5,800 · 16 h · 7 energy pts/);
  assert.match(en, /A weekend camping trip with friends/);
  assert.equal(CJK.test(en), false, `English record leaked CJK: ${en}`);
  assert.equal(buildDecisionRecordText(analysis, null), '');
  assert.equal(buildDecisionRecordText(analysis, { wishId: 'missing' }), '');
});

test('输入归一化与上限保护', () => {
  assert.deepEqual(normalizeResources({ budget: -50, hours: 9999, energy: 0 }), {
    budget: 0,
    hours: LIMITS.hoursMax,
    energy: 1,
  });
  assert.deepEqual(normalizeResources({ money: 3000, time: 12 }), { budget: 3000, hours: 12, energy: 10 });

  const wish = normalizeWish({
    title: '   ',
    category: 'unknown',
    price: -100,
    hours: 9999,
    energy: 99,
    need: 'x'.repeat(150),
  });
  assert.equal(wish.title, '未命名愿望');
  assert.equal(wish.category, 'experience');
  assert.equal(wish.money, 0);
  assert.equal(wish.hours, LIMITS.wishHoursMax);
  assert.equal(wish.energy, LIMITS.wishEnergyMax);
  assert.equal(wish.need.length, 100);
  assert.equal(wish.sample, false);
  assert.ok(wish.id.length > 5);
  assert.equal(wish.createdAt.length > 10, true);

  assert.deepEqual(totalCosts([{ money: 1, hours: 2, energy: 3 }]), { money: 1, hours: 2, energy: 3 });
  assert.deepEqual(exceedsOf({ money: 5, hours: 1, energy: 2 }, { money: 4, hours: 1, energy: 3 }), ['money']);
  assert.equal(fitsWithin({ money: 4, hours: 1, energy: 3 }, { money: 4, hours: 1, energy: 3 }), true);
  assert.deepEqual(subtractCost({ money: 4, hours: 1, energy: 3 }, { money: 5, hours: 2, energy: 0 }), { money: -1, hours: -1, energy: 3 });
});

test('英文示例标题与中文原始数据并存，示例状态默认前后两项对比', () => {
  assert.equal(displayWishTitle(sampleWishes[0], 'zh'), '报一门摄影进阶课');
  assert.equal(displayWishTitle(sampleWishes[0], 'en'), 'Take an advanced photography course');
  const initial = createInitialState('en');
  assert.equal(initial.lang, 'en');
  assert.deepEqual(initial.compare, ['sample-photography', 'sample-camping']);
  assert.equal(initial.wishes.length, 5);
  assert.equal(initial.wishes.every((w) => w.sample), true);
});

test('本地持久化 v2 保存 / 读取 / 回退默认值，v1 旧数据迁移', () => {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
  try {
    const state = resetSampleState('zh');
    state.resources = { budget: 5000, hours: 20, energy: 6 };
    state.wishes.push(
      normalizeWish({
        id: 'custom-1',
        title: '买一台相机',
        category: 'item',
        money: 4800,
        hours: 2,
        energy: 1,
        need: '记录生活',
        createdAt: '2026-12-20T00:00:00.000Z',
      }),
    );
    state.compare = ['custom-1', 'sample-chair'];
    state.decision = { wishId: 'custom-1', reason: '旧相机坏了', lockedAt: '2026-12-28T10:00:00.000Z' };
    state.lang = 'en';
    assert.equal(saveState(state), true);

    const loaded = loadState();
    assert.equal(loaded.lang, 'en');
    assert.deepEqual(loaded.resources, { budget: 5000, hours: 20, energy: 6 });
    assert.deepEqual(loaded.compare, ['custom-1', 'sample-chair']);
    assert.equal(loaded.decision.wishId, 'custom-1');
    assert.equal(loaded.decision.reason, '旧相机坏了');
    assert.equal(loaded.wishes.length, 6);
    assert.equal(loaded.wishes[5].title, '买一台相机');
    assert.equal(loaded.persisted, true);

    // 对比或决定引用了已删除的愿望时自动清理
    map.set(
      'wish-list:v2',
      JSON.stringify({
        version: 2,
        resources: { budget: 1000, hours: 5, energy: 2 },
        wishes: [{ id: 'only', title: '只留一个', category: 'rest', money: 100, hours: 1, energy: 1 }],
        compare: ['only', 'gone'],
        decision: { wishId: 'gone', reason: 'x' },
        lang: 'en',
      }),
    );
    const cleaned = loadState();
    assert.deepEqual(cleaned.compare, ['only']);
    assert.equal(cleaned.decision, null);

    // v1 迁移：price → money，budget → resources.budget
    map.clear();
    map.set(
      'wish-list:v1',
      JSON.stringify({
        version: 1,
        lang: 'zh',
        scenario: { budget: 6000 },
        wishes: [
          { id: 'old-a', title: '旧愿望甲', category: 'growth', price: 1200, createdAt: '2026-01-01T00:00:00.000Z' },
          { id: 'old-b', title: '旧愿望乙', category: 'item', price: 800, createdAt: '2026-01-02T00:00:00.000Z' },
        ],
      }),
    );
    const migrated = loadState();
    assert.equal(migrated.resources.budget, 6000);
    assert.equal(migrated.resources.hours, 40);
    assert.equal(migrated.resources.energy, 10);
    assert.equal(migrated.wishes[0].money, 1200);
    assert.equal(migrated.wishes[0].hours, 4);
    assert.equal(migrated.wishes[0].energy, 3);
    assert.deepEqual(migrated.compare, ['old-a', 'old-b']);

    // 损坏 JSON 不抛出，回退默认
    map.set('wish-list:v2', '{broken');
    const broken = loadState();
    assert.equal(broken.wishes.length, 5);
    assert.equal(broken.persisted, false);
  } finally {
    delete globalThis.localStorage;
  }
});