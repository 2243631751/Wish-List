import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { scoreAll, scoreWish, buildSummaryText } from '../src/scoring.js';
import { getCopy, normalizeLang } from '../src/copy.js';
import { HEXAGRAMS, drawHexagram, TIER_META_EN } from '../src/hexagram.js';
import { t, translationKeys } from '../src/i18n.js';
import { defaultScenario, sampleWishes } from '../src/sample-data.js';
import { fmtDate, fmtMoney, fmtPct } from '../src/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const EN_WISHES = [
  {
    id: 'w-photo',
    title: 'Advanced photography course',
    category: 'growth',
    price: 2200,
    joy: 8,
    lasting: 9,
    ease: 7,
    alignment: 10,
    expiring: 'dated',
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'w-aurora',
    title: 'Northern lights in Iceland',
    category: 'experience',
    price: 12000,
    joy: 10,
    lasting: 10,
    ease: 5,
    alignment: 8,
    expiring: 'once',
    createdAt: '2026-12-02T09:00:00.000Z',
  },
];

const CJK = /[\u4e00-\u9fff]/;

test('中英切换不改变分数、排序与权重', () => {
  const zh = scoreAll(sampleWishes, defaultScenario, 'zh');
  const en = scoreAll(sampleWishes, defaultScenario, 'en');
  assert.deepEqual(
    en.results.map((r) => [r.wish.id, r.score, r.rank]),
    zh.results.map((r) => [r.wish.id, r.score, r.rank]),
  );
  assert.equal(en.verdict.tone, zh.verdict.tone);
  assert.equal(en.verdict.gap, zh.verdict.gap);
  assert.notEqual(en.verdict.headline, zh.verdict.headline);
  assert.equal(en.lang, 'en');
  assert.equal(zh.lang, 'zh');
});

test('英文模式下理由、提醒与裁决全部为英文且无中文残留', () => {
  const scenario = { ...defaultScenario, mystic: true };
  const analysis = scoreAll(EN_WISHES, scenario, 'en');
  const top = analysis.results[0];
  assert.equal(top.wish.id, 'w-photo');
  assert.ok(top.reasons.length >= 1);
  for (const line of top.reasons) {
    assert.match(line, /[A-Za-z]/);
    assert.equal(CJK.test(line), false, `reason leaked CJK: ${line}`);
  }
  for (const line of top.caveats) {
    assert.equal(CJK.test(line), false, `caveat leaked CJK: ${line}`);
  }
  assert.equal(CJK.test(analysis.verdict.headline), false);
  assert.equal(CJK.test(analysis.verdict.subline), false);
  assert.match(analysis.verdict.headline, /[A-Za-z]/);
  assert.match(analysis.results[1].compare.text, /No\. 1|points/);
});

test('英文裁决书复制文本为英文，中文默认输出保持不变', () => {
  const analysis = scoreAll(EN_WISHES, { ...defaultScenario, mystic: true }, 'en');
  const text = buildSummaryText(analysis);
  assert.match(text, /Wish List · Verdict/);
  assert.match(text, /The one: Advanced photography course/);
  assert.match(text, /Why:/);
  assert.equal(CJK.test(text), false, `summary leaked CJK: ${text}`);

  const zhAnalysis = scoreAll(sampleWishes, defaultScenario);
  const zhText = buildSummaryText(zhAnalysis);
  assert.match(zhText, /愿望裁决书/);
  assert.match(zhText, /唯一推荐/);
});

test('英文模式覆盖所有裁决语气且保留建议', () => {
  const over = scoreAll(EN_WISHES, { ...defaultScenario, budget: 100 }, 'en');
  assert.equal(over.verdict.tone, 'warn');
  assert.match(over.verdict.headline, /budget/i);
  const hold = scoreAll(
    [{ id: 'low', title: 'Meh', category: 'item', price: 100, joy: 2, lasting: 2, ease: 9, alignment: 1 }],
    { ...defaultScenario, budget: 5000 },
    'en',
  );
  assert.equal(hold.verdict.tone, 'cool');
  const single = scoreAll(
    [{ id: 'one', title: 'One', category: 'growth', price: 100, joy: 9, lasting: 9, ease: 9, alignment: 9 }],
    { ...defaultScenario, budget: 5000 },
    'en',
  );
  assert.equal(single.verdict.tone, 'calm');
  assert.match(single.verdict.headline, /Only one/i);
});

test('六十四卦英文卦名与卦辞完整且唯一', () => {
  assert.equal(HEXAGRAMS.length, 64);
  const namesEn = HEXAGRAMS.map((h) => h.nameEn);
  assert.equal(new Set(namesEn).size, 64);
  for (const hex of HEXAGRAMS) {
    assert.ok(hex.nameEn && hex.nameEn.length >= 3, `missing EN name for ${hex.name}`);
    assert.ok(hex.phraseEn && hex.phraseEn.length >= 8, `missing EN phrase for ${hex.name}`);
    assert.equal(CJK.test(hex.nameEn + hex.phraseEn), false, `CJK in EN hexagram: ${hex.nameEn}`);
    assert.ok(TIER_META_EN[hex.tier]);
  }
  const en = drawHexagram('seed-1', 'en');
  const zh = drawHexagram('seed-1', 'zh');
  assert.equal(en.index, zh.index);
  assert.equal(en.name, zh.nameEn);
  assert.equal(en.phrase, zh.phraseEn);
  assert.equal(en.tier, zh.tier);
  assert.equal(CJK.test(en.tierLabel), false);
  assert.equal(drawHexagram('seed-1').name, zh.name);
});

test('中英字典 key 完全对齐，静态 HTML 文案全部可翻译', () => {
  const zhKeys = new Set(translationKeys('zh'));
  const enKeys = new Set(translationKeys('en'));
  assert.deepEqual([...zhKeys].sort(), [...enKeys].sort());

  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  const keys = new Set();
  for (const m of html.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)) keys.add(m[1]);
  for (const m of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
    for (const pair of m[1].split(',')) {
      const idx = pair.indexOf(':');
      if (idx >= 0) keys.add(pair.slice(idx + 1).trim());
    }
  }
  assert.ok(keys.size > 80, `expected many static strings, got ${keys.size}`);
  for (const key of keys) {
    for (const lang of ['zh', 'en']) {
      assert.ok(zhKeys.has(key), `missing ${lang} key: ${key}`);
      const value = t(lang, key);
      assert.notEqual(value, key, `untranslated key: ${key}`);
      assert.ok(value.length > 0);
    }
    if (key !== 'formula.total') {
      assert.notEqual(t('zh', key), t('en', key), `zh and en identical for ${key}`);
    }
  }
});

test('语言辅助：非法语言回退中文，日期/金额/百分比本地化', () => {
  assert.equal(normalizeLang('fr'), 'zh');
  assert.equal(normalizeLang('en'), 'en');
  assert.equal(normalizeLang(undefined), 'zh');
  assert.equal(fmtMoney(12000, 'en'), '12,000');
  assert.equal(fmtMoney(12000, 'zh'), '12,000');
  assert.equal(fmtPct(null, 'en'), 'Over budget');
  assert.equal(fmtPct(null, 'zh'), '超预算');
  const enDate = fmtDate('2026-12-28T12:00:00+08:00', 'long', 'en');
  const zhDate = fmtDate('2026-12-28T12:00:00+08:00', 'long', 'zh');
  assert.match(enDate, /2026/);
  assert.match(enDate, /December/);
  assert.match(zhDate, /2026/);
  assert.match(zhDate, /12月/);
});

test('英文单候选复制文本使用 1st 序数词', () => {
  const copy = getCopy('en');
  assert.match(copy.reasons.rank(1, 1), /1st/);
  assert.match(copy.reasons.rank(2, 5), /2nd/);
  assert.match(copy.reasons.rank(3, 5), /3rd/);
  assert.match(copy.reasons.rank(4, 5), /4th/);
  const en = scoreWish(EN_WISHES[0], defaultScenario, 'en');
  assert.ok(en.score > 0);
});

test('英文海报预算占比语序自然且中英文案均无残留标记', () => {
  assert.equal(getCopy('en').poster.budgetShare('28%'), '28% of budget');
  assert.equal(getCopy('zh').poster.budgetShare('28%'), '占预算 28%');
  for (const lang of ['zh', 'en']) {
    const copy = getCopy(lang);
    for (const [section, value] of Object.entries(copy.poster)) {
      if (typeof value === 'string') {
        assert.ok(value.length > 0, `empty poster.${section} in ${lang}`);
        assert.equal(value.includes('undefined'), false, `undefined in poster.${section} (${lang})`);
      }
    }
  }
});