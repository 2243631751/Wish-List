/**
 * 生辰八字 + 梅花易数（年月日时起卦）
 * Pure, local, dependency-free calculations for the optional oracle feature.
 *
 * References / conventions:
 * - Lunar calendar table 1900–2100: common calendar.js lunarInfo data (HKO-derived).
 * - Four Pillars (八字):
 *     year changes at 立春; month changes at the 12 节 (节令);
 *     day changes at 子初 (23:00); hour uses 五鼠遁; year/month stems use 五虎遁.
 * - Solar terms approximated by the Sun's apparent ecliptic longitude (Meeus/NOAA low-precision formula),
 *   evaluated in Beijing time (UTC+8, no historical DST correction). Near a term boundary,
 *   consult a professional almanac.
 * - Divination: 梅花易数 年月日时起卦 — 年支数 + 农历月 + 农历日 取上卦; 再加时支数 取下卦; 总数取动爻.
 *   Derive 本卦 / 互卦 / 变卦, 体用 from moving-line trigram, and five-element 生克.
 */
import { HEXAGRAMS } from './iching-data.js';

export const DIVINATION_TERMS_VERSION = '1.0';

/* --------------------------------------------------------------------------
   Basic stems / branches / elements / trigrams
   -------------------------------------------------------------------------- */

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const STEMS_EN = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export const BRANCHES_EN = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'];
export const ANIMALS_ZH = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
export const ANIMALS_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

/** Five elements in generating-cycle order. */
export const ELEMENT_KEYS = ['wood', 'fire', 'earth', 'metal', 'water'];
export const ELEMENTS_ZH = ['木', '火', '土', '金', '水'];
export const ELEMENTS_EN = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];

export const STEM_ELEMENT = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
export const BRANCH_ELEMENT = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

/** 先天八卦数 1–8. Binary is bottom → top. */
export const TRIGRAMS = {
  1: { number: 1, nameZh: '乾', nameEn: 'Qian', symbol: '☰', binary: '111', element: 'metal', natureZh: '天', natureEn: 'Heaven' },
  2: { number: 2, nameZh: '兑', nameEn: 'Dui', symbol: '☱', binary: '110', element: 'metal', natureZh: '泽', natureEn: 'Lake' },
  3: { number: 3, nameZh: '离', nameEn: 'Li', symbol: '☲', binary: '101', element: 'fire', natureZh: '火', natureEn: 'Fire' },
  4: { number: 4, nameZh: '震', nameEn: 'Zhen', symbol: '☳', binary: '100', element: 'wood', natureZh: '雷', natureEn: 'Thunder' },
  5: { number: 5, nameZh: '巽', nameEn: 'Xun', symbol: '☴', binary: '011', element: 'wood', natureZh: '风', natureEn: 'Wind' },
  6: { number: 6, nameZh: '坎', nameEn: 'Kan', symbol: '☵', binary: '010', element: 'water', natureZh: '水', natureEn: 'Water' },
  7: { number: 7, nameZh: '艮', nameEn: 'Gen', symbol: '☶', binary: '001', element: 'earth', natureZh: '山', natureEn: 'Mountain' },
  8: { number: 8, nameZh: '坤', nameEn: 'Kun', symbol: '☷', binary: '000', element: 'earth', natureZh: '地', natureEn: 'Earth' },
};

const TRIGRAM_BY_BINARY = Object.fromEntries(Object.values(TRIGRAMS).map((t) => [t.binary, t]));

const HEXAGRAM_BY_BINARY = new Map(HEXAGRAMS.map((h) => [h.binary, h]));
const HEXAGRAM_BY_NUMBER = new Map(HEXAGRAMS.map((h) => [h.number, h]));

/** 纳音五行: 30 pairs, indexed by floor(sexagenaryIndex / 2). */
const NAYIN_ZH = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金',
  '山头火', '涧下水', '城头土', '白蜡金', '杨柳木',
  '泉中水', '屋上土', '霹雳火', '松柏木', '长流水',
  '沙中金', '山下火', '平地木', '壁上土', '金箔金',
  '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木',
  '大溪水', '沙中土', '天上火', '石榴木', '大海水',
];
const NAYIN_EN = [
  'Gold in the Sea', 'Fire in the Furnace', 'Great Forest Wood', 'Roadside Earth', 'Sword-Edge Metal',
  'Hilltop Fire', 'Stream Water', 'City Wall Earth', 'White Wax Metal', 'Willow Wood',
  'Spring Water', 'Roof Earth', 'Thundering Fire', 'Pine and Cypress Wood', 'Long Flowing Water',
  'Sand Metal', 'Fire Beneath the Mountain', 'Flatland Wood', 'Wall Earth', 'Gold Foil Metal',
  'Lamp Fire', 'Heavenly River Water', 'Post-Station Earth', 'Hairpin Metal', 'Mulberry Wood',
  'Great Stream Water', 'Sand Earth', 'Heavenly Fire', 'Pomegranate Wood', 'Great Sea Water',
];

/* --------------------------------------------------------------------------
   Lunar calendar table (1900–2100), 201 entries
   Encoding: low 4 bits = leap month (0 none); bit 16 = leap month length (1=30);
   bits 15..4 = 12 lunar month lengths (1=30, 0=29).
   -------------------------------------------------------------------------- */

const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0,
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
  0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
  0x0d520,
];

const LUNAR_BASE_UTC = Date.UTC(1900, 0, 31);
const MIN_BIRTH_DATE = '1900-01-31';
const MAX_LUNAR_YEAR = 2100;

function leapMonth(year) {
  return LUNAR_INFO[year - 1900] & 0xf;
}

function leapDays(year) {
  if (!leapMonth(year)) return 0;
  return LUNAR_INFO[year - 1900] & 0x10000 ? 30 : 29;
}

function monthDays(year, month) {
  return LUNAR_INFO[year - 1900] & (0x10000 >> month) ? 30 : 29;
}

function lunarYearDays(year) {
  let sum = 348;
  for (let bit = 0x8000; bit > 0x8; bit >>= 1) {
    if (LUNAR_INFO[year - 1900] & bit) sum += 1;
  }
  return sum + leapDays(year);
}

const MONTH_NAMES_ZH = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
const DAY_NAMES_ZH = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

/**
 * Gregorian → Chinese lunar date for 1900-01-31 through 2100-12-31.
 * @returns {{lunarYear:number, lunarMonth:number, lunarDay:number, isLeap:boolean,
 *   yearStem:number, yearBranch:number, monthNameZh:string, dayNameZh:string}}
 */
export function solarToLunar(year, month, day) {
  const target = Date.UTC(year, month - 1, day);
  let offset = Math.round((target - LUNAR_BASE_UTC) / 86400000);
  if (offset < 0) throw new RangeError('Date is before the supported lunar table (1900-01-31).');

  let lunarYear = 1900;
  for (; lunarYear <= MAX_LUNAR_YEAR; lunarYear += 1) {
    const days = lunarYearDays(lunarYear);
    if (offset < days) break;
    offset -= days;
  }
  if (lunarYear > MAX_LUNAR_YEAR) throw new RangeError('Date is after the supported lunar table (2100).');

  const leap = leapMonth(lunarYear);
  let isLeap = false;
  let i = 1;
  let temp = 0;
  for (; i < 13 && offset > 0; i += 1) {
    if (leap > 0 && i === leap + 1 && !isLeap) {
      i -= 1;
      isLeap = true;
      temp = leapDays(lunarYear);
    } else {
      temp = monthDays(lunarYear, i);
    }
    if (isLeap && i === leap + 1) isLeap = false;
    offset -= temp;
  }
  if (offset === 0 && leap > 0 && i === leap + 1) {
    if (isLeap) {
      isLeap = false;
    } else {
      isLeap = true;
      i -= 1;
    }
  }
  if (offset < 0) {
    offset += temp;
    i -= 1;
  }
  const lunarMonth = i;
  const lunarDay = offset + 1;
  const yearCycle = mod(lunarYear - 4, 60);
  return {
    lunarYear,
    lunarMonth,
    lunarDay,
    isLeap,
    yearStem: yearCycle % 10,
    yearBranch: yearCycle % 12,
    monthNameZh: `${isLeap ? '闰' : ''}${MONTH_NAMES_ZH[lunarMonth - 1]}`,
    dayNameZh: DAY_NAMES_ZH[lunarDay - 1],
  };
}

/* --------------------------------------------------------------------------
   Small math helpers
   -------------------------------------------------------------------------- */

function mod(n, m) {
  return ((n % m) + m) % m;
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function norm360(deg) {
  return mod(deg, 360);
}

function norm180(deg) {
  return mod(deg + 180, 360) - 180;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

/** Return Beijing (UTC+8) civil parts for an instant. */
export function beijingParts(instant = new Date()) {
  const date = instant instanceof Date ? instant : new Date(instant);
  const ms = date.getTime();
  if (!Number.isFinite(ms)) throw new RangeError('Invalid instant');
  const shifted = new Date(ms + 8 * 3600000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

export function todayBeijingIso(instant = new Date()) {
  const p = beijingParts(instant);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

function parseDateString(date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ''));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function parseTimeString(time) {
  if (time === '' || time === null || time === undefined) return null;
  const match = /^(\d{2}):(\d{2})$/.exec(String(time));
  if (!match) return undefined;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return undefined;
  return { hour, minute };
}

/**
 * Normalize and validate birth input.
 * @param {{date?: string, time?: string}} raw  date YYYY-MM-DD; time HH:MM or empty.
 * @param {{maxDate?: string}} [options]
 */
export function normalizeBirth(raw, options = {}) {
  const dateText = String(raw?.date || '').trim();
  const date = parseDateString(dateText);
  if (!dateText) return { ok: false, error: 'required' };
  if (!date) return { ok: false, error: 'invalid' };
  if (dateText < MIN_BIRTH_DATE) return { ok: false, error: 'range' };
  const maxDate = options.maxDate || todayBeijingIso();
  if (dateText > maxDate) return { ok: false, error: 'future' };

  const rawTime = raw?.time;
  const timeText = rawTime === undefined || rawTime === null ? '' : String(rawTime).trim();
  const time = parseTimeString(timeText);
  if (time === undefined) return { ok: false, error: 'time' };

  return {
    ok: true,
    value: {
      date: dateText,
      time: time ? `${pad2(time.hour)}:${pad2(time.minute)}` : '',
    },
  };
}

/* --------------------------------------------------------------------------
   Solar longitude and the 12 节 boundaries
   -------------------------------------------------------------------------- */

/** Apparent ecliptic longitude of the Sun, degrees [0, 360). */
export function apparentSolarLongitude(ms) {
  const days = (ms - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const T = days / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(toRad(M)) +
    (0.019993 - 0.000101 * T) * Math.sin(toRad(2 * M)) +
    0.000289 * Math.sin(toRad(3 * M));
  const trueLong = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  return norm360(trueLong - 0.00569 - 0.00478 * Math.sin(toRad(omega)));
}

/** The 12 节 (month boundaries), with month/day used only as a search seed. */
export const TERM_DEFS = [
  { key: 'lichun', nameZh: '立春', longitude: 315, month: 2, day: 4 },
  { key: 'jingzhe', nameZh: '惊蛰', longitude: 345, month: 3, day: 6 },
  { key: 'qingming', nameZh: '清明', longitude: 15, month: 4, day: 5 },
  { key: 'lixia', nameZh: '立夏', longitude: 45, month: 5, day: 6 },
  { key: 'mangzhong', nameZh: '芒种', longitude: 75, month: 6, day: 6 },
  { key: 'xiaoshu', nameZh: '小暑', longitude: 105, month: 7, day: 7 },
  { key: 'liqiu', nameZh: '立秋', longitude: 135, month: 8, day: 8 },
  { key: 'bailu', nameZh: '白露', longitude: 165, month: 9, day: 8 },
  { key: 'hanlu', nameZh: '寒露', longitude: 195, month: 10, day: 8 },
  { key: 'lidong', nameZh: '立冬', longitude: 225, month: 11, day: 7 },
  { key: 'daxue', nameZh: '大雪', longitude: 255, month: 12, day: 7 },
  { key: 'xiaohan', nameZh: '小寒', longitude: 285, month: 1, day: 6 },
];

const TERM_BRANCH = {
  lichun: 2,
  jingzhe: 3,
  qingming: 4,
  lixia: 5,
  mangzhong: 6,
  xiaoshu: 7,
  liqiu: 8,
  bailu: 9,
  hanlu: 10,
  lidong: 11,
  daxue: 0,
  xiaohan: 1,
};

const TERM_INSTANT_CACHE = new Map();

/** Find the instant (epoch ms) when the Sun reaches `longitude` near the given civil year's seed date. */
export function solarTermInstant(civilYear, termDef) {
  const cacheKey = `${civilYear}:${termDef.key}`;
  if (TERM_INSTANT_CACHE.has(cacheKey)) return TERM_INSTANT_CACHE.get(cacheKey);
  const seed = Date.UTC(civilYear, termDef.month - 1, termDef.day, 4, 0, 0);
  let low = seed - 4 * 86400000;
  let high = seed + 4 * 86400000;
  for (let i = 0; i < 42; i += 1) {
    const mid = (low + high) / 2;
    const diff = norm180(apparentSolarLongitude(mid) - termDef.longitude);
    if (diff < 0) low = mid;
    else high = mid;
  }
  const result = (low + high) / 2;
  TERM_INSTANT_CACHE.set(cacheKey, result);
  return result;
}

const TERM_DEF_BY_KEY = Object.fromEntries(TERM_DEFS.map((t) => [t.key, t]));

function findLatestTerm(instantMs) {
  const parts = beijingParts(new Date(instantMs));
  const candidates = [];
  for (const civilYear of [parts.year - 1, parts.year, parts.year + 1]) {
    for (const def of TERM_DEFS) {
      candidates.push({
        key: def.key,
        ms: solarTermInstant(civilYear, def),
        civilYear,
      });
    }
  }
  candidates.sort((a, b) => a.ms - b.ms);
  let latest = candidates[0];
  for (const item of candidates) {
    if (item.ms <= instantMs) latest = item;
    else break;
  }
  return latest;
}

/* --------------------------------------------------------------------------
   Four Pillars (八字)
   -------------------------------------------------------------------------- */

function julianDayNumber(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

function sexagenaryIndex(stem, branch) {
  for (let i = 0; i < 60; i += 1) {
    if (i % 10 === stem && i % 12 === branch) return i;
  }
  throw new Error('Invalid stem/branch pair');
}

function makePillar(stem, branch, known = true) {
  if (!known) {
    return {
      known: false,
      stem: null,
      branch: null,
      stemZh: '',
      branchZh: '',
      stemEn: '',
      branchEn: '',
      ganZhiZh: '时辰不详',
      ganZhiEn: 'Hour unknown',
      naYinZh: '',
      naYinEn: '',
      stemElement: null,
      branchElement: null,
    };
  }
  const cycle = sexagenaryIndex(stem, branch);
  return {
    known: true,
    stem,
    branch,
    stemZh: STEMS[stem],
    branchZh: BRANCHES[branch],
    stemEn: STEMS_EN[stem],
    branchEn: BRANCHES_EN[branch],
    ganZhiZh: STEMS[stem] + BRANCHES[branch],
    ganZhiEn: `${STEMS_EN[stem]}-${BRANCHES_EN[branch]}`,
    naYinZh: NAYIN_ZH[Math.floor(cycle / 2)],
    naYinEn: NAYIN_EN[Math.floor(cycle / 2)],
    stemElement: STEM_ELEMENT[stem],
    branchElement: BRANCH_ELEMENT[branch],
  };
}

/** Five-element counts from the visible stem/branch characters (明字). */
export function elementCounts(pillars) {
  const counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const pillar of Object.values(pillars)) {
    if (!pillar || !pillar.known) continue;
    counts[ELEMENT_KEYS[pillar.stemElement]] += 1;
    counts[ELEMENT_KEYS[pillar.branchElement]] += 1;
  }
  return counts;
}

/**
 * Compute lunar date, Four Pillars, day master, five-element counts and NaYin.
 * Input should be the normalized birth value.
 */
export function computeBazi(birth, options = {}) {
  const normalized = normalizeBirth(birth, options);
  if (!normalized.ok) return normalized;
  const { date, time } = normalized.value;
  const { year, month, day } = parseDateString(date);
  const clock = parseTimeString(time); // null or { hour, minute }
  const hourKnown = Boolean(clock);
  const instantMs = hourKnown
    ? Date.UTC(year, month - 1, day, clock.hour, clock.minute) - 8 * 3600000
    : Date.UTC(year, month - 1, day, 12, 0, 0) - 8 * 3600000; // unknown time: noon Beijing for year/month boundaries

  // Year pillar: 立春 boundary.
  const lichun = TERM_DEF_BY_KEY.lichun;
  const lichunThisYear = solarTermInstant(year, lichun);
  const baziYear = instantMs < lichunThisYear ? year - 1 : year;
  const yearCycle = mod(baziYear - 4, 60);
  const yearStem = yearCycle % 10;
  const yearBranch = yearCycle % 12;

  // Month pillar: latest of the 12 节; stem via 五虎遁.
  const term = findLatestTerm(instantMs);
  const monthBranch = TERM_BRANCH[term.key];
  const monthOrder = mod(monthBranch - 2, 12); // 寅=0 ... 丑=11
  const yinMonthStem = ((yearStem % 5) * 2 + 2) % 10;
  const monthStem = (yinMonthStem + monthOrder) % 10;

  // Day pillar: 子初换日 (23:00 onward counts as next day); formula offset 49 validated against 2000-01-01 戊午.
  let dayYear = year;
  let dayMonth = month;
  let dayDay = day;
  if (clock && clock.hour >= 23) {
    const next = new Date(Date.UTC(year, month - 1, day + 1));
    dayYear = next.getUTCFullYear();
    dayMonth = next.getUTCMonth() + 1;
    dayDay = next.getUTCDate();
  }
  const jdn = julianDayNumber(dayYear, dayMonth, dayDay);
  const dayCycle = mod(jdn + 49, 60);
  const dayStem = dayCycle % 10;
  const dayBranch = dayCycle % 12;

  // Hour pillar: 五鼠遁.
  let hourStem = null;
  let hourBranch = null;
  if (clock) {
    hourBranch = Math.floor(((clock.hour + 1) % 24) / 2);
    const ziHourStem = (dayStem % 5) * 2;
    hourStem = (ziHourStem + hourBranch) % 10;
  }

  const lunar = solarToLunar(year, month, day);
  const pillars = {
    year: makePillar(yearStem, yearBranch, true),
    month: makePillar(monthStem, monthBranch, true),
    day: makePillar(dayStem, dayBranch, true),
    hour: makePillar(hourStem, hourBranch, hourKnown),
  };
  const fiveElements = elementCounts(pillars);

  // If the time is unknown and the birth date sits on any 节 boundary day (Beijing), flag it.
  let termBoundaryDay = false;
  if (!hourKnown) {
    const dayStart = Date.UTC(year, month - 1, day, 0, 0) - 8 * 3600000;
    const dayEnd = dayStart + 86400000;
    termBoundaryDay = TERM_DEFS.some((def) => {
      const ms = solarTermInstant(year, def);
      return ms >= dayStart && ms < dayEnd;
    });
  }

  return {
    ok: true,
    value: {
      input: normalized.value,
      hourKnown,
      timeAssumption: hourKnown ? 'exact' : 'noon-for-boundaries',
      termBoundaryDay,
      termKey: term.key,
      lunar,
      pillars,
      baziYear,
      dayMaster: {
        stem: dayStem,
        stemZh: STEMS[dayStem],
        stemEn: STEMS_EN[dayStem],
        elementKey: ELEMENT_KEYS[STEM_ELEMENT[dayStem]],
        elementZh: ELEMENTS_ZH[STEM_ELEMENT[dayStem]],
        elementEn: ELEMENTS_EN[STEM_ELEMENT[dayStem]],
        yang: dayStem % 2 === 0,
      },
      fiveElements,
      characterCount: hourKnown ? 8 : 6,
    },
  };
}

/* --------------------------------------------------------------------------
   Mei Hua Yi Shu — 年月日时起卦
   -------------------------------------------------------------------------- */

export const RELATION_KEYS = [
  'useGeneratesSelf',
  'selfGeneratesUse',
  'selfControlsUse',
  'useControlsSelf',
  'same',
];

function generates(from, to) {
  return (
    (from === 'wood' && to === 'fire') ||
    (from === 'fire' && to === 'earth') ||
    (from === 'earth' && to === 'metal') ||
    (from === 'metal' && to === 'water') ||
    (from === 'water' && to === 'wood')
  );
}

function controls(from, to) {
  return (
    (from === 'wood' && to === 'earth') ||
    (from === 'earth' && to === 'water') ||
    (from === 'water' && to === 'fire') ||
    (from === 'fire' && to === 'metal') ||
    (from === 'metal' && to === 'wood')
  );
}

function relationBetween(selfElement, otherElement) {
  if (selfElement === otherElement) return 'same';
  if (generates(otherElement, selfElement)) return 'useGeneratesSelf'; // 用生体
  if (generates(selfElement, otherElement)) return 'selfGeneratesUse'; // 体生用
  if (controls(selfElement, otherElement)) return 'selfControlsUse'; // 体克用
  return 'useControlsSelf'; // 用克体
}

function trigramOf(bits) {
  const trigram = TRIGRAM_BY_BINARY[bits];
  if (!trigram) throw new Error(`Unknown trigram bits: ${bits}`);
  return trigram;
}

function hexagramOf(binary) {
  const hex = HEXAGRAM_BY_BINARY.get(binary);
  if (!hex) throw new Error(`Unknown hexagram binary: ${binary}`);
  return hex;
}

function summarizeHexagram(hex) {
  const upper = trigramOf(hex.binary.slice(3, 6));
  const lower = trigramOf(hex.binary.slice(0, 3));
  const fullNameZh =
    upper.nameZh === lower.nameZh
      ? `${hex.nameZh}为${upper.natureZh}`
      : `${upper.natureZh}${lower.natureZh}${hex.nameZh}`;
  return {
    number: hex.number,
    symbol: hex.symbol,
    nameZh: hex.nameZh,
    fullNameZh,
    nameEn: hex.nameEn,
    pinyin: hex.pinyin,
    binary: hex.binary,
    lowerZh: hex.lowerZh,
    upperZh: hex.upperZh,
    judgmentZh: hex.judgmentZh,
    judgmentEn: hex.judgmentEn,
  };
}

function publicTrigram(t) {
  return {
    number: t.number,
    nameZh: t.nameZh,
    nameEn: t.nameEn,
    symbol: t.symbol,
    binary: t.binary,
    element: t.element,
    elementZh: ELEMENTS_ZH[ELEMENT_KEYS.indexOf(t.element)],
    elementEn: ELEMENTS_EN[ELEMENT_KEYS.indexOf(t.element)],
    natureZh: t.natureZh,
    natureEn: t.natureEn,
  };
}

/**
 * Compute the hexagram reading for a birth date plus a cast timestamp.
 * If birth time is missing, the hour branch of `castAt` (Beijing time) supplements the cast,
 * and `hourFallback` is true.
 */
export function computeReading(birth, castAt = new Date(), options = {}) {
  const baziResult = computeBazi(birth, options);
  if (!baziResult.ok) return baziResult;
  const bazi = baziResult.value;
  const castDate = castAt instanceof Date ? castAt : new Date(castAt);
  if (!Number.isFinite(castDate.getTime())) return { ok: false, error: 'castAt' };

  let castHourBranch;
  let hourFallback = false;
  if (bazi.hourKnown) {
    castHourBranch = bazi.pillars.hour.branch;
  } else {
    const castParts = beijingParts(castDate);
    castHourBranch = Math.floor(((castParts.hour + 1) % 24) / 2);
    hourFallback = true;
  }

  const yearBranchNumber = bazi.lunar.yearBranch + 1; // 子=1 ... 亥=12
  const monthNumber = bazi.lunar.lunarMonth;
  const dayNumber = bazi.lunar.lunarDay;
  const hourNumber = castHourBranch + 1;
  const upperSum = yearBranchNumber + monthNumber + dayNumber;
  const lowerSum = upperSum + hourNumber;
  const upperNum = (upperSum % 8) || 8;
  const lowerNum = (lowerSum % 8) || 8;
  const movingLine = (lowerSum % 6) || 6;

  const upperTrigram = TRIGRAMS[upperNum];
  const lowerTrigram = TRIGRAMS[lowerNum];
  const originalBinary = lowerTrigram.binary + upperTrigram.binary; // bottom → top
  const original = hexagramOf(originalBinary);

  const bits = originalBinary.split('');
  const changedBits = bits.slice();
  changedBits[movingLine - 1] = changedBits[movingLine - 1] === '1' ? '0' : '1';
  const changedBinary = changedBits.join('');
  const changed = hexagramOf(changedBinary);

  // 互卦: 2,3,4 lines = lower mutual; 3,4,5 lines = upper mutual.
  const mutualLower = trigramOf(bits[1] + bits[2] + bits[3]);
  const mutualUpper = trigramOf(bits[2] + bits[3] + bits[4]);
  const mutual = hexagramOf(mutualLower.binary + mutualUpper.binary);

  const movingInLower = movingLine <= 3;
  const tiTrigram = movingInLower ? upperTrigram : lowerTrigram;
  const yongTrigram = movingInLower ? lowerTrigram : upperTrigram;
  const changedTiTrigram = trigramOf(movingInLower ? changedBinary.slice(3, 6) : changedBinary.slice(0, 3));
  const changedYongTrigram = trigramOf(movingInLower ? changedBinary.slice(0, 3) : changedBinary.slice(3, 6));

  const relationOriginal = relationBetween(tiTrigram.element, yongTrigram.element);
  const relationChanged = relationBetween(tiTrigram.element, changedYongTrigram.element);
  const moving = original.lines[movingLine - 1];

  return {
    ok: true,
    value: {
      birth: bazi.input,
      castAt: castDate.toISOString(),
      bazi,
      hexagram: {
        method: 'meihua',
        hourFallback,
        castHourBranch,
        numbers: {
          yearBranch: yearBranchNumber,
          month: monthNumber,
          day: dayNumber,
          hourBranch: hourNumber,
          upperSum,
          lowerSum,
          upperNum,
          lowerNum,
          movingLine,
        },
        original: summarizeHexagram(original),
        mutual: summarizeHexagram(mutual),
        changed: summarizeHexagram(changed),
        movingLine: {
          position: movingLine,
          yang: moving.yang,
          labelZh: moving.labelZh,
          labelEn: moving.labelEn,
          textZh: moving.textZh,
          textEn: moving.textEn,
        },
        trigrams: {
          upper: publicTrigram(upperTrigram),
          lower: publicTrigram(lowerTrigram),
          ti: publicTrigram(tiTrigram),
          yong: publicTrigram(yongTrigram),
          changedTi: publicTrigram(changedTiTrigram),
          changedYong: publicTrigram(changedYongTrigram),
        },
        relations: {
          original: relationOriginal,
          changed: relationChanged,
        },
        hexagramByNumber: Object.fromEntries(
          [original.number, mutual.number, changed.number].map((n) => [n, summarizeHexagram(HEXAGRAM_BY_NUMBER.get(n))]),
        ),
      },
    },
  };
}

export default {
  DIVINATION_TERMS_VERSION,
  ELEMENT_KEYS,
  normalizeBirth,
  todayBeijingIso,
  beijingParts,
  solarToLunar,
  computeBazi,
  computeReading,
};