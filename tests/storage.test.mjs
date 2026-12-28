import test from 'node:test';
import assert from 'node:assert/strict';
import { beforeEach } from 'node:test';

import {
  STORAGE_KEY,
  LEGACY_V2_KEY,
  LEGACY_V1_KEY,
  emptyDivination,
  loadState,
  saveState,
  resetSampleState,
} from '../src/storage.js';
import { createDecision, createDuel, applyDuelChoice, todayIso, defaultReviewDate } from '../src/decision.js';
import { DIVINATION_TERMS_VERSION } from '../src/divination.js';

function installStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  globalThis.localStorage = {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    removeItem: (key) => {
      map.delete(key);
    },
    clear: () => {
      map.clear();
    },
    key: (index) => [...map.keys()][index] ?? null,
    get length() {
      return map.size;
    },
  };
  return map;
}

beforeEach(() => {
  // Pin the simulated browser language so `loadState()` is deterministic on CI (Node exposes navigator.language).
  Object.defineProperty(globalThis, 'navigator', { value: { language: 'zh-CN' }, configurable: true });
  installStorage();
});

test('空存储：首次进入加载 v3 示例并标记为已持久化', () => {
  const state = loadState();
  assert.equal(state.persisted, true);
  assert.equal(state.wishes.length, 5);
  assert.deepEqual(state.resources, { budget: 8000, reserve: 0, hours: 40, energy: 5 });
  assert.equal(state.duel.order.length, 4);
  assert.equal(state.duel.cursor, 1);
  assert.equal(state.decision, null);
  assert.deepEqual(state.decisionHistory, []);
  assert.deepEqual(state.divination, emptyDivination());
  assert.equal(state.lang, 'zh');
});

test('保存再读取：资源、愿望、擂台进度、合约、历史与语言都完整往返', () => {
  const state = resetSampleState('en');
  state.resources = { budget: 9000, reserve: 1000, hours: 36, energy: 4 };
  state.wishes[0].money = 3000;
  state.wishes[0].probe = '先试听一节';
  state.duel = createDuel(state.duel.order);
  state.duel = applyDuelChoice(state.duel, 'sample-camping', '2026-12-28T00:00:00.000Z');
  const chair = state.wishes.find((w) => w.id === 'sample-chair');
  state.decision = createDecision({
    wish: chair,
    resources: state.resources,
    reason: '久坐腰疼',
    killSignal: '两周没下单就取消',
    probe: '',
    mode: 'commit',
    reviewDate: '2027-01-27',
    committedAt: '2026-12-28T03:00:00.000Z',
    bracketHistory: state.duel.history,
    givenUp: state.wishes.filter((w) => w.id !== chair.id),
  });
  state.decisionHistory = [
    {
      ...state.decision,
      title: '旧的决定',
      archiveStatus: 'reviewed',
      archivedAt: '2026-12-20T00:00:00.000Z',
    },
  ];

  assert.equal(saveState(state), true);
  const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
  assert.equal(raw.version, 3);
  assert.equal(raw.lang, 'en');
  assert.equal(raw.wishes.length, 5);
  assert.equal(raw.decision.title, '换一把人体工学椅');
  assert.equal(raw.decisionHistory.length, 1);

  const loaded = loadState();
  assert.equal(loaded.persisted, true);
  assert.equal(loaded.lang, 'en');
  assert.deepEqual(loaded.resources, state.resources);
  assert.equal(loaded.wishes[0].money, 3000);
  assert.equal(loaded.wishes[0].probe, '先试听一节');
  assert.equal(loaded.duel.champion, 'sample-camping');
  assert.equal(loaded.duel.cursor, 2);
  assert.equal(loaded.duel.history.length, 1);
  assert.equal(loaded.decision.title, '换一把人体工学椅');
  assert.equal(loaded.decision.reason, '久坐腰疼');
  assert.equal(loaded.decision.killSignal, '两周没下单就取消');
  assert.deepEqual(loaded.decision.remaining, { money: 6400, hours: 35, energy: 3 });
  assert.equal(loaded.decision.givenUp.length, 4);
  assert.equal(loaded.decisionHistory[0].title, '旧的决定');
  assert.equal(loaded.decisionHistory[0].archiveStatus, 'reviewed');
  assert.equal(loaded.decisionHistory[0].archivedAt, '2026-12-20T00:00:00.000Z');
});

test('v3 损坏数据或版本不匹配：回退到安全示例而非崩溃', () => {
  installStorage({ [STORAGE_KEY]: '{not json' });
  const broken = loadState();
  assert.equal(broken.persisted, false);
  assert.equal(broken.wishes.length, 5);

  installStorage({ [STORAGE_KEY]: JSON.stringify({ version: 2, wishes: [] }) });
  const wrongVersion = loadState();
  assert.equal(wrongVersion.persisted, true);
  assert.equal(wrongVersion.wishes.length, 5);
});

test('v3 数据归一化：负值、超界精力、非法复盘日与未知字段被修正', () => {
  installStorage({
    [STORAGE_KEY]: JSON.stringify({
      version: 3,
      resources: { budget: 5000, reserve: 9000, hours: -3, energy: 99 },
      wishes: [
        { id: 'x', title: ' 测试愿望 ', category: 'bad', money: -10, hours: '2.5', energy: 8, door: 'bad', deferred: 'yes' },
      ],
      decision: {
        wishId: 'x',
        title: '测试愿望',
        money: 100,
        hours: 1,
        energy: 1,
        reviewDate: 'not-a-date',
        committedAt: 'bad-date',
        mode: 'probe',
        probe: '',
        archiveStatus: 'weird',
      },
      decisionHistory: [{ wishId: '', title: '' }, { wishId: 'y', title: '旧决定', money: 100, hours: 2, energy: 3 }],
      lang: 'jp',
    }),
  });

  const state = loadState();
  assert.deepEqual(state.resources, { budget: 5000, reserve: 5000, hours: 0, energy: 5 });
  assert.equal(state.wishes[0].title, '测试愿望');
  assert.equal(state.wishes[0].category, 'experience');
  assert.equal(state.wishes[0].money, 0);
  assert.equal(state.wishes[0].energy, 5);
  assert.equal(state.wishes[0].door, 'easy');
  assert.equal(state.wishes[0].deferred, false);
  assert.equal(state.lang, 'zh');
  assert.equal(state.decision.mode, 'probe');
  assert.equal(state.decision.reviewDate, defaultReviewDate(todayIso()), 'invalid review dates are replaced by default +30d');
  assert.ok(!Number.isNaN(new Date(state.decision.committedAt).getTime()));
  assert.equal(state.decision.archiveStatus, undefined);
  assert.equal(state.decision.category, 'experience');
  assert.equal(state.decisionHistory.length, 1);
  assert.equal(state.decisionHistory[0].title, '旧决定');
});

test('v2 迁移：资源精力 /2、愿望补门与试跑、旧取舍记录转成合约快照，保留问卦授权', () => {
  const v2 = {
    version: 2,
    resources: { budget: 8000, hours: 40, energy: 10 },
    wishes: [
      { id: 'w1', title: '旧愿望一', category: 'growth', money: 1000, hours: 10, energy: 4, need: '想成长', sample: false },
      { id: 'w2', title: '旧愿望二', category: 'item', money: 9000, hours: 2, energy: 2 },
    ],
    decision: { wishId: 'w1', reason: '想试试', lockedAt: '2026-12-20T10:00:00.000Z' },
    divination: {
      enabled: true,
      consentVersion: DIVINATION_TERMS_VERSION,
      consentAt: '2026-12-21T00:00:00.000Z',
      birth: { date: '1998-05-20', time: '08:30', gender: 'male' },
      castAt: '2026-12-22T00:00:00.000Z',
    },
    lang: 'en',
  };
  installStorage({ [LEGACY_V2_KEY]: JSON.stringify(v2) });

  const state = loadState();
  assert.equal(state.persisted, true);
  assert.deepEqual(state.resources, { budget: 8000, reserve: 0, hours: 40, energy: 5 });
  assert.equal(state.lang, 'en');
  assert.equal(state.wishes[0].door, 'easy');
  assert.equal(state.wishes[0].probe, '');
  assert.equal(state.decision.title, '旧愿望一');
  assert.equal(state.decision.reason, '想试试');
  assert.equal(state.decision.committedAt, '2026-12-20T10:00:00.000Z');
  assert.equal(state.decision.mode, 'commit');
  assert.equal(state.decision.reviewDate, defaultReviewDate(todayIso()));
  assert.equal(state.decision.givenUp.length, 1);
  assert.equal(state.decision.givenUp[0].title, '旧愿望二');
  assert.deepEqual(state.duel.order, ['w1']);
  assert.equal(state.divination.enabled, true);
  assert.equal(state.divination.consentVersion, DIVINATION_TERMS_VERSION);
  assert.equal(state.divination.birth.date, '1998-05-20');
  assert.equal(state.divination.birth.time, '08:30');
  assert.equal(state.divination.castAt, '2026-12-22T00:00:00.000Z');
});

test('v1 迁移：price 映射为 money，补齐 id 与默认值', () => {
  const v1 = {
    version: 1,
    scenario: { budget: 6000 },
    wishes: [
      { title: '旧相机', category: 'experience', price: 4500, need: '记录生活' },
      { id: 'legacy-2', title: '旧耳机', category: 'item', price: 900 },
    ],
    decision: { wishId: 'legacy-2', reason: '通勤用', lockedAt: '2026-11-01T00:00:00.000Z' },
    lang: 'zh',
  };
  installStorage({ [LEGACY_V1_KEY]: JSON.stringify(v1) });

  const state = loadState();
  assert.equal(state.persisted, true);
  assert.deepEqual(state.resources, { budget: 6000, reserve: 0, hours: 40, energy: 5 });
  assert.equal(state.wishes.length, 2);
  assert.equal(state.wishes[0].id, 'wish-1');
  assert.equal(state.wishes[0].money, 4500);
  assert.equal(state.wishes[0].title, '旧相机');
  assert.equal(state.wishes[0].hours, 4);
  assert.equal(state.wishes[0].energy, 3);
  assert.equal(state.decision.title, '旧耳机');
  assert.equal(state.decision.reason, '通勤用');
});

test('v3 优先于旧 key：存在 v3 数据时不再读取 v1/v2', () => {
  const v3 = resetSampleState('zh');
  v3.wishes[0].title = 'v3 标题';
  installStorage({
    [LEGACY_V2_KEY]: JSON.stringify({ version: 2, wishes: [{ id: 'old', title: '旧', money: 1, hours: 1, energy: 1 }] }),
    [STORAGE_KEY]: JSON.stringify({ ...v3, version: 3 }),
  });
  assert.equal(loadState().wishes[0].title, 'v3 标题');
});

test('问卦隐私闸门：默认关闭；授权版本不符或缺失一律关闭；合法授权与出生信息才保留', () => {
  installStorage({
    [STORAGE_KEY]: JSON.stringify({
      version: 3,
      wishes: [],
      divination: { enabled: true, consentVersion: '0.1', consentAt: '2026-12-28T00:00:00.000Z', birth: { date: '1998-05-20', time: '08:30' } },
    }),
  });
  assert.equal(loadState().divination.enabled, false, 'wrong terms version closes the oracle');

  installStorage({
    [STORAGE_KEY]: JSON.stringify({
      version: 3,
      wishes: [],
      divination: { enabled: true, consentVersion: DIVINATION_TERMS_VERSION, consentAt: '2026-12-28T00:00:00.000Z', birth: { date: 'bad', time: '' } },
    }),
  });
  const badBirth = loadState().divination;
  assert.equal(badBirth.enabled, true, 'consent still valid');
  assert.equal(badBirth.birth, null, 'invalid birth info is discarded');
  assert.equal(badBirth.castAt, null);

  installStorage({
    [STORAGE_KEY]: JSON.stringify({
      version: 3,
      wishes: [],
      divination: {
        enabled: true,
        consentVersion: DIVINATION_TERMS_VERSION,
        consentAt: '2026-12-28T00:00:00.000Z',
        birth: { date: '1998-05-20', time: '08:30' },
        castAt: 'not-a-date',
      },
    }),
  });
  const ok = loadState().divination;
  assert.equal(ok.enabled, true);
  assert.equal(ok.birth.date, '1998-05-20');
  assert.equal(ok.birth.time, '08:30');
  assert.ok(!Number.isNaN(new Date(ok.castAt).getTime()), 'castAt is repaired when birth has time');

  installStorage({
    [STORAGE_KEY]: JSON.stringify({
      version: 3,
      wishes: [],
      divination: { enabled: false, consentVersion: DIVINATION_TERMS_VERSION, birth: { date: '1998-05-20', time: '08:30' } },
    }),
  });
  assert.deepEqual(loadState().divination, emptyDivination());
});

test('resetSampleState 返回独立副本，不影响原始示例', () => {
  const a = resetSampleState('zh');
  const b = resetSampleState('zh');
  a.wishes[0].title = '改掉';
  assert.equal(b.wishes[0].title, '报一门摄影进阶课');
  assert.equal(resetSampleState('en').lang, 'en');
});