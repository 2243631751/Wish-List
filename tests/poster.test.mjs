import test from 'node:test';
import assert from 'node:assert/strict';

import { buildContractText, contractFileName, renderContractPoster } from '../src/poster.js';
import { createDecision, normalizeResources, normalizeWish } from '../src/decision.js';

const resources = normalizeResources({ budget: 8000, reserve: 0, hours: 40, energy: 10 });
const chair = normalizeWish({
  id: 'sample-chair',
  title: '换一把人体工学椅',
  category: 'item',
  money: 1600,
  hours: 1,
  energy: 1,
  door: 'easy',
  sample: true,
});
const laptop = normalizeWish({
  id: 'sample-laptop',
  title: '换一台新笔记本',
  category: 'career',
  money: 6500,
  hours: 6,
  energy: 2,
  door: 'trial',
  sample: true,
});

function makeDecision(overrides = {}) {
  return createDecision({
    wish: chair,
    resources,
    reason: '每天坐 8 小时，腰疼',
    killSignal: '30 天内没下单就删掉',
    probe: '',
    mode: 'commit',
    reviewDate: '2027-01-27',
    committedAt: '2026-12-28T08:00:00.000Z',
    bracketHistory: [
      { round: 1, championId: 'sample-laptop', challengerId: 'sample-chair', winnerId: 'sample-chair', loserId: 'sample-laptop' },
    ],
    givenUp: [laptop],
    today: '2026-12-28',
    ...overrides,
  });
}

test('合约纯文本：中文版包含选择、成本、余量、放弃项、擂台路径、复盘日与理由', () => {
  const text = buildContractText(makeDecision(), 'zh');
  assert.match(text, /WISH LIST/);
  assert.match(text, /已执行/);
  assert.match(text, /我选择: 换一把人体工学椅（物品）/);
  assert.match(text, /为它付出: ¥1,600 · 1 小时 · 1 格/);
  assert.match(text, /选后余量: ¥6,400 · 39 小时 · 4 格/);
  assert.match(text, /你清楚放弃的: 换一台新笔记本/);
  assert.match(text, /对决路径：1 场二元选择/);
  assert.match(text, /止损信号：30 天内没下单就删掉/);
  assert.match(text, /复盘日期: 2027年1月27日/);
  assert.match(text, /理由：每天坐 8 小时，腰疼/);
  assert.match(text, /签署于 2026年12月28日/);
  assert.equal(text.includes('undefined'), false);
  assert.equal(text.includes('null'), false);
});

test('合约纯文本：英文版不残留中文，内置示例愿望的冻结标题按英文展示', () => {
  const enWish = { ...chair, title: 'Ergonomic chair', probe: 'Sit in one for 30 minutes' };
  const text = buildContractText(
    makeDecision({
      wish: enWish,
      givenUp: [{ ...laptop, title: 'New laptop' }],
      reason: 'Back pain from 8h sitting',
      killSignal: 'Cancel if no order in 30 days',
    }),
    'en',
  );
  assert.match(text, /WISH LIST/);
  assert.match(text, /Executing/);
  assert.match(text, /I choose: Upgrade to an ergonomic chair \(Things\)/);
  assert.match(text, /Price: ¥1,600 · 1 h · 1 bars/);
  assert.match(text, /What you knowingly give up: Replace an aging laptop/);
  assert.match(text, /Duel path: 1 binary choices/);
  assert.match(text, /Kill signal: Cancel if no order in 30 days/);
  assert.match(text, /Reason: Back pain from 8h sitting/);
  assert.match(text, /Signed December 28, 2026/);
  assert.equal(/[\u4e00-\u9fff]/.test(text), false, 'English contract leaks CJK');
  assert.equal(text.includes('undefined'), false);
});

test('合约纯文本：试跑模式写出最小试跑；没有放弃项和理由时使用占位文案', () => {
  const probeDecision = makeDecision({
    mode: 'probe',
    probe: '先去店里坐 30 分钟',
    reason: '',
    killSignal: '',
    givenUp: [],
    bracketHistory: [],
  });
  const zh = buildContractText(probeDecision, 'zh');
  assert.match(zh, /试跑中/);
  assert.match(zh, /最小试跑：先去店里坐 30 分钟/);
  assert.match(zh, /没有其他候选/);
  assert.match(zh, /对决路径：0 场二元选择/);
  assert.equal(zh.includes('止损信号'), false, 'empty kill signal is omitted');

  const en = buildContractText({ ...probeDecision, wishId: 'x', title: 'Trial', probe: 'Take a trial class' }, 'en');
  assert.match(en, /Smallest probe: Take a trial class/);
  assert.match(en, /No other candidates/);
  assert.equal(en.includes('No kill signal'), false, 'empty kill signal is omitted');
  assert.equal(buildContractText(null, 'zh'), '');
});

test('合约海报文件名：去除文件系统非法字符、带上复盘日并限制长度', () => {
  const messy = contractFileName({ title: '换/一"把:椅*?<>|\\ 子', reviewDate: '2027-01-27' });
  assert.equal(messy, 'wish-list-contract-2027-01-27-换-一-把-椅-子.png');
  assert.equal(/[\\/:*?"<>|]/.test(messy), false);
  assert.ok(messy.length <= 90);
  const zh = contractFileName({ title: '换一把人体工学椅', reviewDate: '2027-01-27' });
  assert.equal(zh, 'wish-list-contract-2027-01-27-换一把人体工学椅.png');
  const fallback = contractFileName({ title: '   ', reviewDate: '' });
  assert.equal(fallback, 'wish-list-contract-undated-wish.png');
});

test('假 Canvas 渲染：海报按 1080×1440 绘制且不依赖真实 DOM 测量', () => {
  // The renderer only needs a 2D context; a minimal recording proxy verifies dimensions and drawing calls.
  const calls = { fillRect: 0, fillText: 0 };
  const fakeCtx = new Proxy(
    {},
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        if (prop === 'measureText') return (text) => ({ width: String(text).length * 12 });
        if (prop === 'fillText') return () => { calls.fillText += 1; };
        if (prop === 'fillRect') return () => { calls.fillRect += 1; };
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
          return () => ({ addColorStop() {} });
        }
        return () => {};
      },
      set(target, prop, value) {
        target[prop] = value;
        return true;
      },
    },
  );
  const fakeCanvas = { width: 0, height: 0, getContext: () => fakeCtx };
  const out = renderContractPoster(makeDecision(), 'zh', fakeCanvas);
  assert.equal(out, fakeCanvas);
  assert.equal(fakeCanvas.width, 1080);
  assert.equal(fakeCanvas.height, 1440);
  assert.ok(calls.fillRect >= 2, 'poster draws background and top bar');
  assert.ok(calls.fillText > 10, 'poster draws text');
});