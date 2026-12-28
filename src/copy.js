/**
 * Domain copy for the Trade-off Ledger (中文 / English).
 * Static UI copy lives in i18n.js; categories, record text and poster copy live here.
 */

export function normalizeLang(lang) {
  return lang === 'en' ? 'en' : 'zh';
}

/** English titles for the built-in demo wishes (user-written wishes are never translated) */
export const SAMPLE_TITLES_EN = {
  'sample-photography': 'Take an advanced photography course',
  'sample-camping': 'A weekend camping trip with close friends',
  'sample-chair': 'Upgrade to an ergonomic chair',
  'sample-laptop': 'Replace an aging laptop',
  'sample-aurora': 'See the northern lights in Iceland',
};

/** English probes for the built-in demo wishes */
export const SAMPLE_NEEDS_EN = {
  'sample-photography': 'Take one ¥99 trial class first and ask about make-up classes',
  'sample-camping': 'Propose a weekend in the group chat and confirm three friends can come',
  'sample-chair': 'Sit in one for 30 minutes at a store, or borrow a friend’s for a week',
  'sample-laptop': 'Check the old battery replacement price, or borrow a spare for a week',
  'sample-aurora': 'Check visa and refund rules first, and price a route under ¥20,000',
};

export function displayWishTitle(wish, lang = 'zh') {
  if (lang === 'en' && wish && wish.sample && SAMPLE_TITLES_EN[wish.id]) {
    return SAMPLE_TITLES_EN[wish.id];
  }
  return wish?.title || '';
}

/** Translate a frozen decision snapshot title for the built-in demo wishes; user-written titles stay as typed. */
export function displayFrozenTitle(wishId, title, lang = 'zh') {
  if (lang === 'en' && SAMPLE_TITLES_EN[wishId]) return SAMPLE_TITLES_EN[wishId];
  return title || '';
}

export function displayWishProbe(wish, lang = 'zh') {
  if (lang === 'en' && wish && wish.sample && SAMPLE_NEEDS_EN[wish.id]) {
    return SAMPLE_NEEDS_EN[wish.id];
  }
  return wish?.probe || '';
}

export function displayWishNeed(wish, lang = 'zh') {
  if (lang === 'en' && wish && wish.sample && SAMPLE_NEEDS_EN[wish.id]) {
    return SAMPLE_NEEDS_EN[wish.id];
  }
  return wish?.need || '';
}

const zh = {
  categories: {
    experience: { label: '体验', hint: '旅行、演出、一次经历' },
    item: { label: '物品', hint: '会留在身边的东西' },
    growth: { label: '成长', hint: '学能力、投资自己' },
    relation: { label: '关系', hint: '和人共度、维系或表达' },
    career: { label: '事业', hint: '工作、工具、职业发展' },
    rest: { label: '放松', hint: '恢复精力、喘口气' },
  },
  record: {
    copyTitle: 'Wish List · 取舍记录',
    copyChosen: (title, category) => `我选择：${title}（${category}）`,
    copyNeed: (need) => `它回应的需要：${need}`,
    copyCost: (moneyText, hours, energy) => `为它付出：${moneyText} · ${hours} 小时 · ${energy} 格精力`,
    copyRemaining: (moneyText, hours, energy) => `选它之后还剩：${moneyText} · ${hours} 小时 · ${energy} 格精力`,
    copyGivenUp: (list) => `我清楚放弃的是：${list}`,
    copyNoOthers: '我清楚放弃的是：这次没有把其他愿望一起列入',
    copyReason: (reason) => `当下的理由：${reason}`,
    copyFooter: '不是所有值得都要拥有；看清代价之后，仍然愿意，就算数。',
    listSep: '、',
  },
  poster: {
    brand: 'WISH LIST · 取舍账簿',
    title: '取舍记录',
    subtitle: '钱 · 时间 · 精力 · 以及你愿意放弃的',
    chosenLabel: '我选择',
    needLabel: '它回应的是',
    noNeed: '把名额留给它本身。',
    costLabel: '为它付出',
    remainingLabel: '选它之后还剩',
    givenUpLabel: '我清楚放弃的是',
    noOthers: '这次只想选它。',
    reasonLabel: '当下的理由',
    noReason: '先记下选择。理由可以以后再补。',
    footer: '不是所有值得都要拥有；\n看清代价之后，仍然愿意，就算数。',
    sealTop: '取舍',
    sealBottom: '记录',
    hours: (n) => `${n} 小时`,
    energy: (n) => `${n} 格精力`,
    remainingShort: (moneyText, hoursText, energyText) => `余量 ${moneyText} · ${hoursText} · ${energyText}`,
    givenUpSep: '、',
  },
};

const en = {
  categories: {
    experience: { label: 'Experience', hint: 'Trips, shows, a story to keep' },
    item: { label: 'Things', hint: 'Something that stays with you' },
    growth: { label: 'Growth', hint: 'Skills, learning, investing in yourself' },
    relation: { label: 'People', hint: 'Time, care, or memories with others' },
    career: { label: 'Work', hint: 'Tools, work, career moves' },
    rest: { label: 'Rest', hint: 'Recharge and breathe' },
  },
  record: {
    copyTitle: 'Wish List · Trade-off Record',
    copyChosen: (title, category) => `I chose: ${title} (${category})`,
    copyNeed: (need) => `The need behind it: ${need}`,
    copyCost: (moneyText, hours, energy) => `What it costs: ${moneyText} · ${hours} h · ${energy} energy pts`,
    copyRemaining: (moneyText, hours, energy) =>
      `What remains after choosing it: ${moneyText} · ${hours} h · ${energy} energy pts`,
    copyGivenUp: (list) => `What I'm consciously giving up: ${list}`,
    copyNoOthers: "What I'm consciously giving up: nothing else is on the table this time",
    copyReason: (reason) => `Why, for now: ${reason}`,
    copyFooter:
      'Not everything worth wanting has to be owned. If it still feels worth it after seeing the cost, that counts.',
    listSep: ', ',
  },
  poster: {
    brand: 'WISH LIST · TRADE-OFF LEDGER',
    title: 'TRADE-OFF RECORD',
    subtitle: 'MONEY · TIME · ENERGY · WHAT YOU GIVE UP',
    chosenLabel: 'I CHOOSE',
    needLabel: 'THE NEED BEHIND IT',
    noNeed: 'The wish speaks for itself.',
    costLabel: 'WHAT IT COSTS',
    remainingLabel: 'WHAT REMAINS',
    givenUpLabel: "WHAT I'M GIVING UP",
    noOthers: 'Just this one, this time.',
    reasonLabel: 'WHY, FOR NOW',
    noReason: 'The choice is recorded. The reason can wait.',
    footer: 'Not everything worth wanting has to be owned.\nIf it still feels worth it after seeing the cost, that counts.',
    sealTop: 'CHOICE',
    sealBottom: 'RECORD',
    hours: (n) => `${n} h`,
    energy: (n) => `${n} energy pts`,
    remainingShort: (moneyText, hoursText, energyText) => `left ${moneyText} · ${hoursText} · ${energyText}`,
    givenUpSep: ', ',
  },
};

const TABLES = { zh, en };

export function getCopy(lang) {
  return TABLES[normalizeLang(lang)];
}

export function categoryCopy(lang, key) {
  const table = getCopy(lang).categories;
  return table[key] || table.experience;
}

export function categoryList(lang) {
  const table = getCopy(lang).categories;
  return ['experience', 'item', 'growth', 'relation', 'career', 'rest'].map((key) => ({
    key,
    ...table[key],
  }));
}