import { normalizeWish } from './scoring.js';

/** English titles for the built-in demo wishes (user-written wishes are never translated) */
export const SAMPLE_TITLES_EN = {
  'sample-photography': 'Take an advanced photography course',
  'sample-camping': 'A weekend camping trip with friends',
  'sample-chair': 'Upgrade to an ergonomic chair',
  'sample-laptop': 'Get a new laptop',
  'sample-aurora': 'See the northern lights in Iceland',
};

export function displayWishTitle(wish, lang = 'zh') {
  if (lang === 'en' && wish && wish.sample && SAMPLE_TITLES_EN[wish.id]) {
    return SAMPLE_TITLES_EN[wish.id];
  }
  return wish?.title || '';
}

export const defaultScenario = {
  budget: 8000,
  energy: 6,
  priority: 'growth',
  opportunity: 'once',
  mystic: false,
  mysticNonce: 0,
};

export const sampleWishes = [
  {
    id: 'sample-photography',
    title: '报一门摄影进阶课',
    category: 'growth',
    price: 2200,
    joy: 8,
    lasting: 9,
    ease: 7,
    alignment: 10,
    expiring: 'dated',
    createdAt: '2026-12-01T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-camping',
    title: '和好友来一次周末露营',
    category: 'relation',
    price: 1800,
    joy: 9,
    lasting: 9,
    ease: 6,
    alignment: 8,
    expiring: 'open',
    createdAt: '2026-12-02T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-chair',
    title: '换一把人体工学椅',
    category: 'item',
    price: 2599,
    joy: 7,
    lasting: 8,
    ease: 9,
    alignment: 8,
    expiring: 'open',
    createdAt: '2026-12-03T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-laptop',
    title: '换一台新笔记本',
    category: 'item',
    price: 6999,
    joy: 8,
    lasting: 7,
    ease: 9,
    alignment: 8,
    expiring: 'dated',
    createdAt: '2026-12-04T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-aurora',
    title: '去冰岛看一次极光',
    category: 'experience',
    price: 12000,
    joy: 10,
    lasting: 10,
    ease: 5,
    alignment: 8,
    expiring: 'once',
    createdAt: '2026-12-05T09:00:00.000Z',
    sample: true,
  },
];

export function createInitialState(lang = 'zh') {
  return {
    scenario: { ...defaultScenario },
    wishes: sampleWishes.map((w) => normalizeWish({ ...w })),
    decision: null,
    lang: lang === 'en' ? 'en' : 'zh',
  };
}

export function createDefaultWishDraft() {
  return {
    title: '',
    category: 'experience',
    price: 500,
    joy: 8,
    lasting: 7,
    ease: 7,
    alignment: 7,
    expiring: 'open',
  };
}