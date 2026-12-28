import test from 'node:test';
import assert from 'node:assert/strict';

import { HEXAGRAMS } from '../src/iching-data.js';
import {
  solarToLunar,
  normalizeBirth,
  computeBazi,
  computeReading,
  todayBeijingIso,
} from '../src/divination.js';

const CJK = /[\u4e00-\u9fff]/;

test('农历换算：春节、闰月、当前日期与边界', () => {
  assert.deepEqual(
    (({ lunarYear, lunarMonth, lunarDay, isLeap, monthNameZh, dayNameZh }) => ({
      lunarYear,
      lunarMonth,
      lunarDay,
      isLeap,
      monthNameZh,
      dayNameZh,
    }))(solarToLunar(1900, 1, 31)),
    { lunarYear: 1900, lunarMonth: 1, lunarDay: 1, isLeap: false, monthNameZh: '正月', dayNameZh: '初一' },
  );

  const cny2024 = solarToLunar(2024, 2, 10);
  assert.equal(cny2024.lunarYear, 2024);
  assert.equal(cny2024.lunarMonth, 1);
  assert.equal(cny2024.lunarDay, 1);
  assert.equal(cny2024.isLeap, false);
  assert.equal(cny2024.yearStem, 0);
  assert.equal(cny2024.yearBranch, 4);

  assert.equal(solarToLunar(2025, 1, 29).lunarDay, 1);
  assert.equal(solarToLunar(2025, 1, 29).lunarMonth, 1);

  const leap2023 = solarToLunar(2023, 3, 22);
  assert.equal(leap2023.lunarYear, 2023);
  assert.equal(leap2023.lunarMonth, 2);
  assert.equal(leap2023.isLeap, true);
  assert.equal(leap2023.lunarDay, 1);
  assert.equal(leap2023.monthNameZh, '闰二月');

  const leap2020 = solarToLunar(2020, 5, 23);
  assert.equal(leap2020.isLeap, true);
  assert.equal(leap2020.lunarMonth, 4);

  const today = solarToLunar(2026, 12, 28);
  assert.equal(today.lunarYear, 2026);
  assert.equal(today.lunarMonth, 11);
  assert.equal(today.lunarDay, 20);
  assert.equal(today.monthNameZh, '冬月');
  assert.equal(today.dayNameZh, '二十');

  assert.throws(() => solarToLunar(1900, 1, 30), RangeError);
});

test('出生信息校验：日期必填、范围、未来时间、可选时间', () => {
  assert.deepEqual(normalizeBirth({ date: '', time: '' }, { maxDate: '2026-12-28' }), { ok: false, error: 'required' });
  assert.equal(normalizeBirth({ date: '2026-02-30' }, { maxDate: '2026-12-28' }).error, 'invalid');
  assert.equal(normalizeBirth({ date: '1900-01-01' }, { maxDate: '2026-12-28' }).error, 'range');
  assert.equal(normalizeBirth({ date: '2026-12-29' }, { maxDate: '2026-12-28' }).error, 'future');
  assert.equal(normalizeBirth({ date: '2000-01-01', time: '25:00' }, { maxDate: '2026-12-28' }).error, 'time');
  assert.deepEqual(normalizeBirth({ date: '2000-01-01', time: '' }, { maxDate: '2026-12-28' }), {
    ok: true,
    value: { date: '2000-01-01', time: '' },
  });
  assert.deepEqual(normalizeBirth({ date: '2000-01-01', time: '09:05' }, { maxDate: '2026-12-28' }), {
    ok: true,
    value: { date: '2000-01-01', time: '09:05' },
  });
  assert.match(todayBeijingIso(new Date('2026-12-28T15:59:00Z')), /^2026-12-2[89]$/);
  assert.equal(todayBeijingIso(new Date('2026-12-28T15:59:00Z')), '2026-12-28');
  assert.equal(todayBeijingIso(new Date('2026-12-28T16:01:00Z')), '2026-12-29');
});

test('八字四柱：已知案例与子初换日、立春交接', () => {
  const p = (date, time) => {
    const res = computeBazi({ date, time }, { maxDate: '2026-12-28' });
    assert.equal(res.ok, true, JSON.stringify(res));
    const b = res.value;
    return {
      year: b.pillars.year.ganZhiZh,
      month: b.pillars.month.ganZhiZh,
      day: b.pillars.day.ganZhiZh,
      hour: b.pillars.hour.ganZhiZh,
      dayMaster: b.dayMaster.stemZh,
      naYinYear: b.pillars.year.naYinZh,
      chars: b.characterCount,
    };
  };

  // Cross-checked: 2000-01-01 is 己卯年 丙子月 戊午日; 午时 = 戊午.
  assert.deepEqual(p('2000-01-01', '12:00'), {
    year: '己卯',
    month: '丙子',
    day: '戊午',
    hour: '戊午',
    dayMaster: '戊',
    naYinYear: '城头土',
    chars: 8,
  });

  // Cross-checked: 2024-02-10 is 甲辰年 丙寅月 甲辰日; 午时 = 庚午.
  assert.deepEqual(p('2024-02-10', '12:00'), {
    year: '甲辰',
    month: '丙寅',
    day: '甲辰',
    hour: '庚午',
    dayMaster: '甲',
    naYinYear: '覆灯火',
    chars: 8,
  });

  // 立春 2024-02-04 16:26 CST: before = 癸卯年 乙丑月, after = 甲辰年 丙寅月.
  assert.equal(p('2024-02-04', '15:00').year, '癸卯');
  assert.equal(p('2024-02-04', '15:00').month, '乙丑');
  assert.equal(p('2024-02-04', '18:00').year, '甲辰');
  assert.equal(p('2024-02-04', '18:00').month, '丙寅');

  // 子初换日: 2026-12-28 22:00 still 丙子日 (亥时 = 己亥); 23:30 becomes 丁丑日 (庚子时).
  assert.equal(p('2026-12-28', '22:00').day, '丙子');
  assert.equal(p('2026-12-28', '22:00').hour, '己亥');
  assert.equal(p('2026-12-28', '23:30').day, '丁丑');
  assert.equal(p('2026-12-28', '23:30').hour, '庚子');

  // Verified against current almanac: 2026-12-28 = 丙午年 庚子月 丙子日.
  const today = computeBazi({ date: '2026-12-28', time: '12:00' }, { maxDate: '2026-12-28' }).value;
  assert.equal(today.pillars.year.ganZhiZh, '丙午');
  assert.equal(today.pillars.month.ganZhiZh, '庚子');
  assert.equal(today.pillars.day.ganZhiZh, '丙子');
  assert.equal(today.pillars.hour.ganZhiZh, '甲午');
  assert.deepEqual(today.fiveElements, { wood: 1, fire: 4, earth: 0, metal: 1, water: 2 });
});

test('时辰不详：只排三柱并标记节气交界日', () => {
  const unknown = computeBazi({ date: '2026-12-28', time: '' }, { maxDate: '2026-12-28' }).value;
  assert.equal(unknown.hourKnown, false);
  assert.equal(unknown.pillars.hour.known, false);
  assert.equal(unknown.characterCount, 6);
  assert.equal(unknown.timeAssumption, 'noon-for-boundaries');
  assert.equal(unknown.pillars.day.ganZhiZh, '丙子');
  assert.equal(unknown.termBoundaryDay, false);
  assert.equal(
    Object.values(unknown.fiveElements).reduce((a, b) => a + b, 0),
    6,
  );

  // 2024-02-04 is 立春 day: without a birth time, year/month boundary is uncertain.
  const boundary = computeBazi({ date: '2024-02-04', time: '' }, { maxDate: '2026-12-28' }).value;
  assert.equal(boundary.termBoundaryDay, true);
  assert.equal(boundary.timeAssumption, 'noon-for-boundaries');

  const notBoundary = computeBazi({ date: '2024-02-10', time: '' }, { maxDate: '2026-12-28' }).value;
  assert.equal(notBoundary.termBoundaryDay, false);
});

test('梅花易数：2026-12-28 午时得水风井，互火泽睽，变坎为水', () => {
  const res = computeReading(
    { date: '2026-12-28', time: '12:00' },
    new Date('2026-12-28T04:00:00Z'),
    { maxDate: '2026-12-28' },
  );
  assert.equal(res.ok, true, JSON.stringify(res));
  const { hexagram } = res.value;
  assert.deepEqual(hexagram.numbers, {
    yearBranch: 7,
    month: 11,
    day: 20,
    hourBranch: 7,
    upperSum: 38,
    lowerSum: 45,
    upperNum: 6,
    lowerNum: 5,
    movingLine: 3,
  });
  assert.equal(hexagram.original.number, 48);
  assert.equal(hexagram.original.nameZh, '井');
  assert.equal(hexagram.mutual.number, 38);
  assert.equal(hexagram.mutual.nameZh, '睽');
  assert.equal(hexagram.changed.number, 29);
  assert.equal(hexagram.changed.nameZh, '坎');
  assert.equal(hexagram.movingLine.position, 3);
  assert.equal(hexagram.movingLine.labelZh, '九三');
  assert.match(hexagram.movingLine.textZh, /井渫不食/);
  assert.equal(hexagram.trigrams.ti.nameZh, '坎');
  assert.equal(hexagram.trigrams.ti.element, 'water');
  assert.equal(hexagram.trigrams.yong.nameZh, '巽');
  assert.equal(hexagram.trigrams.yong.element, 'wood');
  assert.equal(hexagram.relations.original, 'selfGeneratesUse');
  assert.equal(hexagram.relations.changed, 'same');
  assert.equal(hexagram.hourFallback, false);
});

test('时辰不详：按问卦时支补足起卦并可重问；已填时辰则结果固定', () => {
  const birth = { date: '2026-12-28', time: '' };
  const noonCast = computeReading(birth, new Date('2026-12-28T04:00:00Z'), { maxDate: '2026-12-28' });
  assert.equal(noonCast.ok, true);
  assert.equal(noonCast.value.hexagram.hourFallback, true);
  assert.equal(noonCast.value.hexagram.castHourBranch, 6); // 午
  assert.equal(noonCast.value.hexagram.numbers.hourBranch, 7);
  assert.equal(noonCast.value.hexagram.original.number, 48);
  assert.equal(noonCast.value.bazi.hourKnown, false);

  // 00:30 Beijing → 子时 (branch index 0), a different cast pillar.
  const ziCast = computeReading(birth, new Date('2026-12-27T16:30:00Z'), { maxDate: '2026-12-28' });
  assert.equal(ziCast.value.hexagram.hourFallback, true);
  assert.equal(ziCast.value.hexagram.castHourBranch, 0);
  assert.equal(ziCast.value.hexagram.numbers.hourBranch, 1);
  assert.equal(ziCast.value.hexagram.original.number, 39); // 水山蹇
  assert.equal(ziCast.value.hexagram.changed.number, 8); // 水地比
  assert.equal(ziCast.value.hexagram.mutual.number, 64); // 火水未济

  // With a known birth time, changing the cast instant must not change the hexagram.
  const knownA = computeReading({ date: '2026-12-28', time: '12:00' }, new Date('2026-12-28T04:00:00Z'), { maxDate: '2026-12-28' });
  const knownB = computeReading({ date: '2026-12-28', time: '12:00' }, new Date('2027-01-05T03:00:00Z'), { maxDate: '2026-12-28' });
  assert.equal(knownA.value.hexagram.hourFallback, false);
  assert.equal(knownA.value.hexagram.original.number, knownB.value.hexagram.original.number);
  assert.equal(knownA.value.hexagram.movingLine.position, knownB.value.hexagram.movingLine.position);
  assert.equal(knownA.value.hexagram.changed.number, knownB.value.hexagram.changed.number);
  assert.notEqual(knownA.value.castAt, knownB.value.castAt);
});

test('六十四卦数据完整：King Wen 排序、唯一二进制、六爻与中英文齐全', () => {
  assert.equal(HEXAGRAMS.length, 64);
  assert.deepEqual(
    HEXAGRAMS.map((h) => h.number),
    Array.from({ length: 64 }, (_, i) => i + 1),
  );
  assert.equal(new Set(HEXAGRAMS.map((h) => h.binary)).size, 64);
  assert.equal(new Set(HEXAGRAMS.map((h) => h.symbol)).size, 64);
  for (const h of HEXAGRAMS) {
    assert.equal(h.binary.length, 6);
    assert.match(h.binary, /^[01]{6}$/);
    assert.ok(h.nameZh && h.nameEn && h.judgmentZh && h.judgmentEn);
    assert.equal(CJK.test(h.nameEn), false, `CJK in nameEn #${h.number}`);
    assert.equal(CJK.test(h.judgmentEn), false, `CJK in judgmentEn #${h.number}`);
    assert.equal(h.lines.length, 6);
    h.lines.forEach((line, idx) => {
      assert.equal(line.yang, h.binary[idx] === '1');
      assert.ok(line.labelZh && line.labelEn && line.textZh && line.textEn);
      assert.equal(CJK.test(line.labelEn), false, `CJK in labelEn #${h.number}.${idx + 1}`);
      assert.equal(CJK.test(line.textEn), false, `CJK in textEn #${h.number}.${idx + 1}`);
    });
  }
  assert.equal(HEXAGRAMS[0].nameZh, '乾');
  assert.equal(HEXAGRAMS[1].nameZh, '坤');
  assert.equal(HEXAGRAMS[63].nameZh, '未济');
});

test('中文/英文参考字段无缺失，错误输入返回错误而非抛异常', () => {
  const bad = computeReading({ date: '', time: '' }, new Date());
  assert.deepEqual(bad, { ok: false, error: 'required' });
  assert.deepEqual(computeBazi({ date: 'not-a-date' }), { ok: false, error: 'invalid' });
  assert.equal(computeReading({ date: '2000-01-01' }, new Date('bad-date')).error, 'castAt');
});