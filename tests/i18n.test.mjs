import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { V3_ZH, V3_EN, V3_LOCALES, translateV3, applyV3I18n } from '../src/v3-i18n.js';
import { t, translationKeys } from '../src/i18n.js';
import { getCopy, normalizeLang, categoryList, categoryCopy, SAMPLE_TITLES_EN, SAMPLE_NEEDS_EN, displayWishTitle, displayWishProbe } from '../src/copy.js';
import { sampleWishes } from '../src/sample-data.js';
import { fmtDate, fmtMoney, fmtSignedMoney, fmtPct } from '../src/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const CJK = /[\u4e00-\u9fff]/;

const vars = (value) => [...String(value).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const EN_CJK_ALLOWED = new Set([
  'brand.sub',
  'lang.aria',
  'toast.langZh',
  'method.firstTitle',
  'method.secondTitle',
  'method.resilienceTitle',
]);
const SAME_ALLOWED = new Set([
  'hero.eyebrow',
  'hero.metricNone',
  'hero.badge1',
  'hero.badge2',
  'hero.badge3',
  'pool.kicker',
  'duel.kicker',
  'duel.vs',
  'duel.noScoresBadge',
  'stack.kicker',
  'contract.kicker',
  'toast.langZh',
  'toast.langEn',
  'cert.kicker',
  'method.kicker',
]);

test('v3 中英字典 key 完全对齐，文案非空且插值变量一致', () => {
  const zhKeys = Object.keys(V3_ZH);
  const enKeys = Object.keys(V3_EN);
  assert.deepEqual([...zhKeys].sort(), [...enKeys].sort());
  assert.ok(zhKeys.length >= 280, `expected a complete v3 dictionary, got ${zhKeys.length}`);
  assert.equal(V3_LOCALES.zh, V3_ZH);
  assert.equal(V3_LOCALES.en, V3_EN);

  for (const key of zhKeys) {
    const zh = V3_ZH[key];
    const en = V3_EN[key];
    assert.equal(typeof zh, 'string', `zh ${key} is not a string`);
    assert.equal(typeof en, 'string', `en ${key} is not a string`);
    assert.ok(zh.length > 0, `empty zh key: ${key}`);
    assert.ok(en.length > 0, `empty en key: ${key}`);
    assert.deepEqual(vars(zh), vars(en), `placeholder mismatch at ${key}`);
    if (!SAME_ALLOWED.has(key)) assert.notEqual(zh, en, `zh and en identical for ${key}`);
    if (!EN_CJK_ALLOWED.has(key)) {
      assert.equal(CJK.test(en), false, `English copy leaked CJK at ${key}: ${en}`);
    }
  }
});

test('translateV3：变量插值、缺参保留占位、未知 key 回退与非法语言回退', () => {
  assert.equal(translateV3('zh', 'duel.progress', { round: 1, total: 3 }), '第 1 场 / 共 3 场');
  assert.equal(translateV3('en', 'duel.progress', { round: 1, total: 3 }), 'Bout 1 of 3');
  assert.equal(translateV3('zh', 'contract.bracketPath', { n: 3 }), '对决路径：3 场二元选择');
  assert.equal(translateV3('en', 'contract.bracketPath', { n: 3 }), 'Duel path: 3 binary choices');
  assert.match(translateV3('zh', 'pool.gap', { money: '¥100', hours: '2 小时', energy: '1 格' }), /¥100/);
  assert.match(translateV3('en', 'pool.gap', { money: '¥100', hours: '2 h', energy: '1 bar' }), /2 h/);
  assert.match(translateV3('en', 'duel.championTitle', { title: 'A camera' }), /A camera/);
  assert.match(translateV3('en', 'duel.championTitle', { title: 'A camera' }), /champion/i);
  assert.equal(translateV3('xx', 'nav.console'), V3_ZH['nav.console']);
  assert.equal(translateV3('en', 'unknown.key'), 'unknown.key');
  const partial = translateV3('en', 'pool.gap', { money: '¥100' });
  assert.equal(partial, 'Over by ¥100 ·  · ', 'missing variables collapse to empty strings rather than leaking braces');
});

test('静态 index.html：所有 v3 键与旧问卦键都存在，旧新命名空间不冲突', () => {
  const zhV3 = new Set(Object.keys(V3_ZH));
  const enV3 = new Set(Object.keys(V3_EN));
  const legacyZh = new Set(translationKeys('zh'));
  const legacyEn = new Set(translationKeys('en'));

  const html = readFileSync(path.join(root, 'index.html'), 'utf8');
  const staticV3 = new Set();
  for (const m of html.matchAll(/data-t(?:-html)?="([^"]+)"/g)) staticV3.add(m[1]);
  for (const m of html.matchAll(/data-placeholder-t="([^"]+)"/g)) staticV3.add(m[1]);
  for (const m of html.matchAll(/data-t-attr="([^"]+)"/g)) {
    for (const pair of m[1].split(';')) {
      const idx = pair.indexOf(':');
      if (idx >= 0) staticV3.add(pair.slice(idx + 1).trim());
    }
  }
  assert.ok(staticV3.size > 100, `expected >100 static v3 strings, got ${staticV3.size}`);
  for (const key of staticV3) {
    assert.ok(zhV3.has(key), `missing zh v3 key used in HTML: ${key}`);
    assert.ok(enV3.has(key), `missing en v3 key used in HTML: ${key}`);
  }

  const legacyStatic = new Set();
  for (const m of html.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)) legacyStatic.add(m[1]);
  for (const m of html.matchAll(/data-i18n-attr="([^"]+)"/g)) {
    for (const pair of m[1].split(',')) {
      const idx = pair.indexOf(':');
      if (idx >= 0) legacyStatic.add(pair.slice(idx + 1).trim());
    }
  }
  assert.ok(legacyStatic.size >= 30, `expected legacy oracle static strings, got ${legacyStatic.size}`);
  for (const key of legacyStatic) {
    assert.ok(legacyZh.has(key), `missing zh legacy key used in HTML: ${key}`);
    assert.ok(legacyEn.has(key), `missing en legacy key used in HTML: ${key}`);
  }

  assert.match(html, /<html lang="zh-CN">/);
  assert.match(html, /id="oracleMount"/);
  assert.match(html, /id="divinationTermsDialog"/);
  assert.match(html, /id="divinationBirthDialog"/);
  assert.match(html, /id="wishDialog"/);
  assert.match(html, /id="contractDialog"/);
});

test('app.js 中所有直接引用的 v3 与 legacy key 均存在', () => {
  const zhV3 = new Set(Object.keys(V3_ZH));
  const enV3 = new Set(Object.keys(V3_EN));
  const legacyAll = new Set([...translationKeys('zh'), ...translationKeys('en')]);
  const app = readFileSync(path.join(root, 'src/app.js'), 'utf8');

  const v3Refs = new Set();
  for (const m of app.matchAll(/\btr\('([^']+)'/g)) v3Refs.add(m[1]);
  for (const m of app.matchAll(/\b(?:setWishError|setContractError)\('([^']+)'/g)) v3Refs.add(m[1]);
  assert.ok(v3Refs.size > 100, `expected many app v3 keys, got ${v3Refs.size}`);
  for (const key of v3Refs) {
    assert.ok(zhV3.has(key), `missing zh key used in app.js: ${key}`);
    assert.ok(enV3.has(key), `missing en key used in app.js: ${key}`);
  }

  // Keys chosen through variables / template literals.
  const dynamic = [
    'stage.done', 'stage.active', 'stage.pending',
    'duel.king', 'duel.challenger',
    'duel.door.easy', 'duel.door.trial', 'duel.door.locked',
    'wish.doorEasy', 'wish.doorTrial', 'wish.doorLocked',
    'contract.doorProtocol.easy', 'contract.doorProtocol.trial', 'contract.doorProtocol.locked',
    'pool.energyLow', 'pool.energyMid', 'pool.energyHigh',
    'coin.resultA', 'coin.resultB', 'coin.takeA', 'coin.takeB',
    'toast.langZh', 'toast.langEn',
  ];
  for (const key of dynamic) {
    assert.ok(zhV3.has(key), `missing zh dynamic key: ${key}`);
    assert.ok(enV3.has(key), `missing en dynamic key: ${key}`);
  }

  const legacyRefs = new Set();
  for (const m of app.matchAll(/\blegacy\('([^']+)'/g)) legacyRefs.add(m[1]);
  assert.ok(legacyRefs.size >= 20, `expected legacy oracle keys in app.js, got ${legacyRefs.size}`);
  for (const key of legacyRefs) {
    assert.ok(legacyAll.has(key), `missing legacy key used in app.js: ${key}`);
  }
  for (const key of ['div.el.metal', 'div.el.wood', 'div.rel.same', 'div.rel.selfControlsUse', 'div.relDesc.same', 'div.relDesc.useControlsSelf']) {
    assert.ok(legacyAll.has(key), `missing dynamic legacy key: ${key}`);
  }
});

test('旧版 i18n 继续服务问卦弹窗：核心键与回退保持可用', () => {
  assert.equal(normalizeLang('fr'), 'zh');
  assert.equal(normalizeLang('en'), 'en');
  assert.equal(normalizeLang(undefined), 'zh');
  assert.equal(t('en', 'unknown.key'), 'unknown.key');
  assert.equal(t('xx', 'brand.sub'), '取舍账簿');
  for (const key of ['div.lockedTitle', 'div.termsAgree', 'div.birthTitle', 'div.enabledTitle', 'confirm.divOff.title', 'toast.divEnabled']) {
    assert.notEqual(t('zh', key), key, `legacy zh missing ${key}`);
    assert.notEqual(t('en', key), key, `legacy en missing ${key}`);
  }
});

test('类别与示例文案（copy.js）：中英齐全，英文示例不残留中文', () => {
  for (const lang of ['zh', 'en']) {
    const copy = getCopy(lang);
    const list = categoryList(lang);
    assert.equal(list.length, 6);
    assert.deepEqual(list.map((c) => c.key), ['experience', 'item', 'growth', 'relation', 'career', 'rest']);
    for (const { key, label, hint } of list) {
      assert.ok(label && hint, `empty category copy ${lang}.${key}`);
      assert.equal(categoryCopy(lang, key).label, copy.categories[key].label);
    }
    assert.equal(categoryCopy(lang, 'nope').label, copy.categories.experience.label);
  }
  assert.equal(CJK.test(JSON.stringify(getCopy('en').categories)), false);

  assert.equal(Object.keys(SAMPLE_TITLES_EN).length, sampleWishes.length);
  assert.equal(Object.keys(SAMPLE_NEEDS_EN).length, sampleWishes.length);
  for (const wish of sampleWishes) {
    assert.ok(SAMPLE_TITLES_EN[wish.id], `missing EN title for ${wish.id}`);
    assert.ok(SAMPLE_NEEDS_EN[wish.id], `missing EN probe for ${wish.id}`);
    assert.equal(CJK.test(SAMPLE_TITLES_EN[wish.id]), false, `CJK in EN title ${wish.id}`);
    assert.equal(CJK.test(SAMPLE_NEEDS_EN[wish.id]), false, `CJK in EN probe ${wish.id}`);
    assert.equal(displayWishTitle(wish, 'zh'), wish.title);
    assert.equal(displayWishTitle(wish, 'en'), SAMPLE_TITLES_EN[wish.id]);
    assert.equal(displayWishProbe(wish, 'zh'), wish.probe);
    assert.equal(displayWishProbe(wish, 'en'), SAMPLE_NEEDS_EN[wish.id]);
  }
  // User-authored wishes must never be auto-translated.
  const custom = { id: 'custom-1', title: '自己写的愿望', probe: '自己写的试跑', sample: false };
  assert.equal(displayWishTitle(custom, 'en'), '自己写的愿望');
  assert.equal(displayWishProbe(custom, 'en'), '自己写的试跑');
});

test('金额、日期本地化：沿用 v2 基线', () => {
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
  assert.equal(typeof applyV3I18n, 'function');
});