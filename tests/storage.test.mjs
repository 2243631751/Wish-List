import test from 'node:test';
import assert from 'node:assert/strict';

import { loadState, saveState, emptyDivination } from '../src/storage.js';
import { createInitialState } from '../src/sample-data.js';
import { DIVINATION_TERMS_VERSION } from '../src/divination.js';

const KEY = 'wish-list:v2';

function withStorage(initial, fn) {
  const store = new Map(Object.entries(initial || {}));
  const previous = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
  try {
    return fn(store);
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
}

function v2State(overrides = {}) {
  return {
    version: 2,
    resources: { budget: 8000, hours: 40, energy: 10 },
    wishes: [],
    compare: [],
    decision: null,
    lang: 'zh',
    ...overrides,
  };
}

test('初始状态默认关闭问卦，且不包含生辰信息', () => {
  const initial = createInitialState('zh');
  assert.deepEqual(initial.divination, emptyDivination());
  assert.equal(initial.divination.enabled, false);
  assert.equal(initial.divination.birth, null);

  withStorage({}, () => {
    const state = loadState();
    assert.equal(state.divination.enabled, false);
    assert.equal(state.divination.birth, null);
    assert.equal(state.divination.consentVersion, null);
  });
});

test('旧 v2 存档没有 divination 字段时回退为默认关闭', () => {
  withStorage({ [KEY]: JSON.stringify(v2State()) }, () => {
    const state = loadState();
    assert.deepEqual(state.divination, emptyDivination());
  });
});

test('开启但缺失/错误同意版本、或未同意时被篡改的存档必须回退为关闭并清除生辰', () => {
  const cases = [
    { enabled: true, birth: { date: '2000-01-01', time: '12:00' } },
    { enabled: true, consentVersion: '0.9', consentAt: '2026-12-28T08:00:00.000Z', birth: { date: '2000-01-01', time: '12:00' }, castAt: '2026-12-28T08:00:00.000Z' },
    { enabled: 'true', consentVersion: DIVINATION_TERMS_VERSION, birth: { date: '2000-01-01', time: '12:00' } },
    { enabled: false, consentVersion: DIVINATION_TERMS_VERSION, birth: { date: '2000-01-01', time: '12:00' } },
  ];
  for (const divination of cases) {
    withStorage({ [KEY]: JSON.stringify(v2State({ divination })) }, () => {
      const state = loadState();
      assert.deepEqual(state.divination, emptyDivination(), JSON.stringify(divination));
    });
  }
});

test('有效同意与合法生辰在读取和保存时均被保留', () => {
  const divination = {
    enabled: true,
    consentVersion: DIVINATION_TERMS_VERSION,
    consentAt: '2026-12-28T08:00:00.000Z',
    birth: { date: '2000-01-01', time: '12:00' },
    castAt: '2026-12-28T08:05:00.000Z',
  };
  withStorage({ [KEY]: JSON.stringify(v2State({ divination })) }, (store) => {
    const loaded = loadState();
    assert.deepEqual(loaded.divination, divination);

    const saved = saveState({ ...loaded, lang: 'zh' });
    assert.equal(saved, true);
    const raw = JSON.parse(store.get(KEY));
    assert.deepEqual(raw.divination, divination);
  });
});

test('有效同意但生辰非法时只保留同意状态，不保留非法生辰', () => {
  const badBirths = [
    { date: '1899-12-31', time: '12:00' },
    { date: '2000-02-30', time: '12:00' },
    { date: '2000-01-01', time: '25:00' },
    { date: '', time: '' },
  ];
  for (const birth of badBirths) {
    const divination = {
      enabled: true,
      consentVersion: DIVINATION_TERMS_VERSION,
      consentAt: '2026-12-28T08:00:00.000Z',
      birth,
      castAt: '2026-12-28T08:05:00.000Z',
    };
    withStorage({ [KEY]: JSON.stringify(v2State({ divination })) }, () => {
      const loaded = loadState();
      assert.equal(loaded.divination.enabled, true);
      assert.equal(loaded.divination.consentVersion, DIVINATION_TERMS_VERSION);
      assert.equal(loaded.divination.birth, null);
      assert.equal(loaded.divination.castAt, null);
    });
  }
});

test('保存时关闭问卦会丢弃残留生辰；时辰不详且无起卦时间时补当前时间', () => {
  const base = createInitialState('zh');
  const state = {
    ...base,
    divination: {
      enabled: false,
      consentVersion: DIVINATION_TERMS_VERSION,
      consentAt: '2026-12-28T08:00:00.000Z',
      birth: { date: '2000-01-01', time: '12:00' },
      castAt: '2026-12-28T08:05:00.000Z',
    },
  };
  withStorage({}, (store) => {
    saveState(state);
    const raw = JSON.parse(store.get(KEY));
    assert.deepEqual(raw.divination, emptyDivination());
  });

  const unknown = {
    ...base,
    divination: {
      enabled: true,
      consentVersion: DIVINATION_TERMS_VERSION,
      consentAt: '2026-12-28T08:00:00.000Z',
      birth: { date: '2000-01-01', time: '' },
      castAt: null,
    },
  };
  withStorage({}, (store) => {
    saveState(unknown);
    const raw = JSON.parse(store.get(KEY));
    assert.equal(raw.divination.enabled, true);
    assert.deepEqual(raw.divination.birth, { date: '2000-01-01', time: '' });
    assert.ok(Number.isFinite(new Date(raw.divination.castAt).getTime()));
  });
});

test('保存时补齐缺失的 consentAt/castAt，且错误 consentVersion 仍被归一化为关闭', () => {
  const base = createInitialState('zh');
  withStorage({}, (store) => {
    saveState({
      ...base,
      divination: {
        enabled: true,
        consentVersion: DIVINATION_TERMS_VERSION,
        consentAt: null,
        birth: { date: '2000-01-01', time: '12:00' },
        castAt: null,
      },
    });
    const raw = JSON.parse(store.get(KEY));
    assert.equal(raw.divination.enabled, true);
    assert.ok(Number.isFinite(new Date(raw.divination.consentAt).getTime()));
    assert.deepEqual(raw.divination.birth, { date: '2000-01-01', time: '12:00' });
    assert.equal(raw.divination.castAt, null);
  });

  withStorage({}, (store) => {
    saveState({
      ...base,
      divination: {
        enabled: true,
        consentVersion: '0.1',
        consentAt: '2026-12-28T08:00:00.000Z',
        birth: { date: '2000-01-01', time: '12:00' },
        castAt: '2026-12-28T08:05:00.000Z',
      },
    });
    const raw = JSON.parse(store.get(KEY));
    assert.deepEqual(raw.divination, emptyDivination());
  });
});

test('v1 旧存档迁移后问卦默认关闭', () => {
  const legacy = {
    version: 1,
    wishes: [{ id: 'w1', title: '旧愿望', price: 100, category: 'item', scores: { joy: 3 } }],
    lang: 'en',
  };
  withStorage({ 'wish-list:v1': JSON.stringify(legacy) }, (store) => {
    const state = loadState();
    assert.equal(state.lang, 'en');
    assert.equal(state.wishes.length, 1);
    assert.deepEqual(state.divination, emptyDivination());
    saveState(state);
    const raw = JSON.parse(store.get(KEY));
    assert.deepEqual(raw.divination, emptyDivination());
  });
});