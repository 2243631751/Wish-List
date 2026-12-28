import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { t, translationKeys } from '../src/i18n.js';
import { getCopy, normalizeLang, categoryList, categoryCopy } from '../src/copy.js';
import { fmtDate, fmtMoney, fmtSignedMoney, fmtPct } from '../src/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const CJK = /[\u4e00-\u9fff]/;

test('中英字典 key 完全对齐，所有文案非空且已翻译', () => {
  const zhKeys = translationKeys('zh');
  const enKeys = translationKeys('en');
  assert.deepEqual([...zhKeys].sort(), [...enKeys].sort());
  assert.ok(zhKeys.length > 150, `expected a complete dictionary, got ${zhKeys.length}`);

  for (const key of zhKeys) {
    const zh = t('zh', key);
    const en = t('en', key);
    assert.ok(zh.length > 0, `empty zh key: ${key}`);
    assert.ok(en.length > 0, `empty en key: ${key}`);
    assert.notEqual(zh, key, `zh missing: ${key}`);
    assert.notEqual(en, key, `en missing: ${key}`);
    // 少数专有名词/公式式短句允许一致；其余必须真正翻译
    const allowSame = new Set([
      'formula.total',
      'formula.costEm',
      'formula.totalEm',
      'formula.dropTitle',
      'unit.hoursShort',
      'ledger.summaryKicker',
      'ledger.compareKicker',
      'decision.bannerKicker',
      'compare.a',
      'compare.b',
      'toast.langZh',
      'toast.langEn',
    ]);
    if (!allowSame.has(key)) {
      assert.notEqual(zh, en, `zh and en identical for ${key}`);
    }
    if (key.startsWith('toast.lang')) continue;
    if (key === 'lang.aria') continue;
    assert.equal(CJK.test(en), false, `English copy leaked CJK at ${key}: ${en}`);
  }
});

test('静态 HTML 与 app.js 中引用的所有 i18n key 均存在', () => {
  const zhKeys = new Set(translationKeys('zh'));
  const enKeys = new Set(translationKeys('en'));

  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  const staticKeys = new Set();
  for (const m of html.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)) staticKeys.add(m[1]);
  for (const m of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
    for (const pair of m[1].split(',')) {
      const idx = pair.indexOf(':');
      if (idx >= 0) staticKeys.add(pair.slice(idx + 1).trim());
    }
  }
  assert.ok(staticKeys.size > 100, `expected many static strings, got ${staticKeys.size}`);
  for (const key of staticKeys) {
    assert.ok(zhKeys.has(key), `missing zh key used in HTML: ${key}`);
    assert.ok(enKeys.has(key), `missing en key used in HTML: ${key}`);
  }

  const app = readFileSync(path.join(root, 'src/app.js'), 'utf8');
  const appKeys = new Set();
  for (const m of app.matchAll(/['"]((?:ledger|compare|decision|wish|confirm|toast|copy|unit|pulse|div)\.[a-zA-Z0-9.]+)['"]/g)) {
    appKeys.add(m[1]);
  }
  for (const kind of ['Money', 'Hours', 'Energy', 'PerHour']) appKeys.add(`compare.more${kind}`);
  assert.ok(appKeys.size > 50, `expected many app keys, got ${appKeys.size}`);
  for (const key of appKeys) {
    assert.ok(zhKeys.has(key), `missing zh key used in app.js: ${key}`);
    assert.ok(enKeys.has(key), `missing en key used in app.js: ${key}`);
  }
});

test('变量插值与非法语言回退', () => {
  assert.equal(normalizeLang('fr'), 'zh');
  assert.equal(normalizeLang('en'), 'en');
  assert.equal(normalizeLang(undefined), 'zh');
  assert.match(t('zh', 'ledger.summaryFitTitle', { count: 3 }), /3/);
  assert.match(t('en', 'ledger.summaryFitTitle', { count: 3 }), /3/);
  assert.match(t('zh', 'pulse.total', { count: 5 }), /5/);
  assert.match(t('en', 'decision.bannerTitle', { title: 'A camera' }), /A camera/);
  assert.equal(t('en', 'unknown.key'), 'unknown.key');
  assert.equal(t('xx', 'brand.sub'), '取舍账簿');
});

test('领域文案（copy.js）：类别、记录、海报 中英齐全', () => {
  for (const lang of ['zh', 'en']) {
    const copy = getCopy(lang);
    const list = categoryList(lang);
    assert.equal(list.length, 6);
    const keys = list.map((c) => c.key);
    assert.deepEqual(keys, ['experience', 'item', 'growth', 'relation', 'career', 'rest']);
    for (const key of keys) {
      assert.ok(copy.categories[key]?.label);
      assert.ok(copy.categories[key]?.hint);
      assert.equal(categoryCopy(lang, key).label, copy.categories[key].label);
    }
    assert.equal(categoryCopy(lang, 'nope').label, copy.categories.experience.label);
    for (const [section, value] of Object.entries(copy.poster)) {
      if (typeof value === 'string') {
        assert.ok(value.length > 0, `empty poster.${section} in ${lang}`);
        assert.equal(value.includes('undefined'), false, `undefined in poster.${section} (${lang})`);
      }
    }
    for (const [name, fn] of Object.entries(copy.record)) {
      if (typeof fn === 'function') {
        const out = name === 'copyGivenUp' ? fn('A, B') : fn('X', 'Y', 3);
        assert.ok(typeof out === 'string' && out.length > 0, `record.${name} failed in ${lang}`);
      }
    }
  }
  assert.equal(getCopy('en').poster.hours(24), '24 h');
  assert.equal(getCopy('zh').poster.hours(24), '24 小时');
  assert.equal(getCopy('en').record.listSep, ', ');
  assert.equal(getCopy('zh').record.listSep, '、');
  assert.equal(CJK.test(JSON.stringify(getCopy('en').poster)), false);
  assert.equal(CJK.test(JSON.stringify(getCopy('en').categories)), false);
});

test('金额、带符号金额、日期本地化', () => {
  assert.equal(fmtMoney(12000, 'en'), '12,000');
  assert.equal(fmtMoney(12000, 'zh'), '12,000');
  assert.equal(fmtSignedMoney(2200, 'zh'), '¥2,200');
  assert.equal(fmtSignedMoney(-1800, 'zh'), '-¥1,800');
  assert.equal(fmtSignedMoney(-1800, 'en'), '-¥1,800');
  assert.equal(fmtSignedMoney(0, 'en'), '¥0');
  assert.equal(fmtPct(null, 'en'), 'Over budget');
  assert.equal(fmtPct(null, 'zh'), '超预算');
  assert.equal(fmtPct(0.25, 'en'), '25%');
  const enDate = fmtDate('2026-12-28T12:00:00+08:00', 'long', 'en');
  const zhDate = fmtDate('2026-12-28T12:00:00+08:00', 'long', 'zh');
  assert.match(enDate, /2026/);
  assert.match(enDate, /December/);
  assert.match(zhDate, /2026/);
  assert.match(zhDate, /12月/);
  assert.equal(fmtDate('2026-12-28T12:00:00+08:00', 'dots', 'zh'), '2026.12.28');
  assert.equal(fmtDate('not-a-date', 'long', 'zh'), '');
});