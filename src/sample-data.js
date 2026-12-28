import { normalizeResources, normalizeWish } from './ledger.js';
import {
  SAMPLE_TITLES_EN,
  SAMPLE_NEEDS_EN,
  displayWishTitle,
  displayWishNeed,
} from './copy.js';

export { SAMPLE_TITLES_EN, SAMPLE_NEEDS_EN, displayWishTitle, displayWishNeed };

export const defaultResources = {
  budget: 8000,
  hours: 40,
  energy: 10,
};

export const sampleWishes = [
  {
    id: 'sample-photography',
    title: '报一门摄影进阶课',
    category: 'growth',
    money: 2200,
    hours: 24,
    energy: 3,
    need: '把随手拍变成拿得出手的作品',
    createdAt: '2026-12-01T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-camping',
    title: '和好友来一次周末露营',
    category: 'relation',
    money: 1800,
    hours: 18,
    energy: 2,
    need: '和好友有一段不赶时间的共同回忆',
    createdAt: '2026-12-02T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-chair',
    title: '换一把人体工学椅',
    category: 'item',
    money: 2599,
    hours: 1,
    energy: 1,
    need: '每天久坐，腰背能舒服一点',
    createdAt: '2026-12-03T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-laptop',
    title: '换一台新笔记本',
    category: 'item',
    money: 6999,
    hours: 6,
    energy: 2,
    need: '旧电脑的卡顿和续航已经影响工作',
    createdAt: '2026-12-04T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-aurora',
    title: '去冰岛看一次极光',
    category: 'experience',
    money: 12000,
    hours: 40,
    energy: 4,
    need: '一次真正远离日常的长途体验',
    createdAt: '2026-12-05T09:00:00.000Z',
    sample: true,
  },
];

export function createInitialState(lang = 'zh') {
  const wishes = sampleWishes.map((w) => normalizeWish({ ...w }));
  return {
    resources: normalizeResources(defaultResources),
    wishes,
    compare: wishes.slice(0, 2).map((w) => w.id),
    decision: null,
    divination: {
      enabled: false,
      consentVersion: null,
      consentAt: null,
      birth: null,
      castAt: null,
    },
    lang: lang === 'en' ? 'en' : 'zh',
  };
}

export function createDefaultWishDraft() {
  return {
    title: '',
    category: 'experience',
    money: 500,
    hours: 4,
    energy: 3,
    need: '',
  };
}