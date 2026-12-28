import { normalizeResources, normalizeWish, createDuel, feasibleIdsFor } from './decision.js';
import { SAMPLE_TITLES_EN, displayWishTitle } from './copy.js';

export { SAMPLE_TITLES_EN, displayWishTitle };

export const defaultResources = {
  budget: 8000,
  reserve: 0,
  hours: 40,
  energy: 5,
};

export const sampleWishes = [
  {
    id: 'sample-photography',
    title: '报一门摄影进阶课',
    category: 'growth',
    money: 3200,
    hours: 24,
    energy: 3,
    door: 'trial',
    probe: '先上一节 99 元体验课，问清缺课能否补',
    createdAt: '2026-12-01T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-camping',
    title: '和好友来一次周末露营',
    category: 'relation',
    money: 800,
    hours: 18,
    energy: 2,
    door: 'easy',
    probe: '先在群里发起周末露营，确认 3 位朋友能到',
    createdAt: '2026-12-02T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-chair',
    title: '换一把人体工学椅',
    category: 'item',
    money: 1600,
    hours: 1,
    energy: 1,
    door: 'easy',
    probe: '先去店里坐 30 分钟，或借朋友的椅子用一周',
    createdAt: '2026-12-03T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-laptop',
    title: '换一台新笔记本',
    category: 'career',
    money: 6500,
    hours: 6,
    energy: 2,
    door: 'trial',
    probe: '先查旧机电池更换价格，或借备用机用一周',
    createdAt: '2026-12-04T09:00:00.000Z',
    sample: true,
  },
  {
    id: 'sample-aurora',
    title: '去冰岛看一次极光',
    category: 'experience',
    money: 26000,
    hours: 40,
    energy: 4,
    door: 'locked',
    probe: '先查签证与机票退改政策，做一个 2 万元以内的平替路线',
    createdAt: '2026-12-05T09:00:00.000Z',
    sample: true,
  },
];

export function createInitialState(lang = 'zh') {
  const resources = normalizeResources(defaultResources);
  const wishes = sampleWishes.map((w, i) => normalizeWish({ ...w }, i));
  return {
    resources,
    wishes,
    duel: createDuel(feasibleIdsFor(wishes, resources)),
    decision: null,
    decisionHistory: [],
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
    door: 'easy',
    probe: '',
  };
}