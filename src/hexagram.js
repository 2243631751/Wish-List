/**
 * 六十四卦 · 仅供娱乐的「天意」模块
 *
 * 设计原则：
 * 1. 纯函数、可复现：同一 seed 永远得到同一卦，不靠 Math.random()。
 * 2. 天意最多只加减 0.3 分：只在理性分难分伯仲时推一把，不喧宾夺主。
 * 3. 卦名与卦象遵循《周易》通行本六十四卦顺序。
 */

export const TRIGRAMS = {
  qian: { name: '乾', symbol: '☰', bits: [1, 1, 1], nature: '天' },
  dui: { name: '兑', symbol: '☱', bits: [1, 1, 0], nature: '泽' },
  li: { name: '离', symbol: '☲', bits: [1, 0, 1], nature: '火' },
  zhen: { name: '震', symbol: '☳', bits: [1, 0, 0], nature: '雷' },
  xun: { name: '巽', symbol: '☴', bits: [0, 1, 1], nature: '风' },
  kan: { name: '坎', symbol: '☵', bits: [0, 1, 0], nature: '水' },
  gen: { name: '艮', symbol: '☶', bits: [0, 0, 1], nature: '山' },
  kun: { name: '坤', symbol: '☷', bits: [0, 0, 0], nature: '地' },
};

export const TIER_META = {
  3: { label: '上上签', mark: '大吉' },
  2: { label: '上签', mark: '吉' },
  1: { label: '中吉', mark: '小吉' },
  0: { label: '平签', mark: '平' },
  [-1]: { label: '小慎', mark: '慎' },
  [-2]: { label: '需谨慎', mark: '慎' },
  [-3]: { label: '宜三思', mark: '三思' },
};

export const TIER_META_EN = {
  3: { label: 'Supreme', mark: 'Great fortune' },
  2: { label: 'Great', mark: 'Auspicious' },
  1: { label: 'Good', mark: 'Mild luck' },
  0: { label: 'Neutral', mark: 'Even' },
  [-1]: { label: 'Slight caution', mark: 'Care' },
  [-2]: { label: 'Caution', mark: 'Tread carefully' },
  [-3]: { label: 'Pause & rethink', mark: 'Think twice' },
};

/** 六十四卦：u = 上卦，l = 下卦，tier = -3 ~ +3（乘 0.1 即天意分） */
const TABLE = [
  ['乾为天', 'qian', 'qian', '天行健，君子以自强不息', 3],
  ['坤为地', 'kun', 'kun', '厚德载物，先迷后得主', 2],
  ['水雷屯', 'kan', 'zhen', '万事开头难，先难后易', 0],
  ['山水蒙', 'gen', 'kan', '启蒙未明，先问清楚再走', 0],
  ['水天需', 'kan', 'qian', '等待时机，好饭不怕晚', 1],
  ['天水讼', 'qian', 'kan', '慎争少辩，退一步海阔天空', -2],
  ['地水师', 'kun', 'kan', '谋定而后动，众志成城', 1],
  ['水地比', 'kan', 'kun', '择善而亲，众望所归', 2],
  ['风天小畜', 'xun', 'qian', '小有积蓄，蓄势待发', 1],
  ['天泽履', 'qian', 'dui', '如履薄冰，小心则安', 0],
  ['地天泰', 'kun', 'qian', '天地交泰，顺遂通达', 3],
  ['天地否', 'qian', 'kun', '闭塞不通，宜守不宜攻', -3],
  ['天火同人', 'qian', 'li', '志同道合，与人同行', 2],
  ['火天大有', 'li', 'qian', '大有所获，丰收在望', 3],
  ['地山谦', 'kun', 'gen', '谦谦君子，退一步反得', 2],
  ['雷地豫', 'zhen', 'kun', '顺势而乐，乐极防生悲', 1],
  ['泽雷随', 'dui', 'zhen', '随遇而安，顺势而为', 1],
  ['山风蛊', 'gen', 'xun', '积弊待整，先理旧账', -2],
  ['地泽临', 'kun', 'dui', '渐入佳境，好事将近', 2],
  ['风地观', 'xun', 'kun', '先观后动，看清再选', 1],
  ['火雷噬嗑', 'li', 'zhen', '咬碎阻碍，果断破局', 1],
  ['山火贲', 'gen', 'li', '小处装点，本色最美', 0],
  ['山地剥', 'gen', 'kun', '剥落之象，宜守元气', -2],
  ['地雷复', 'kun', 'zhen', '一阳来复，失而复得', 2],
  ['天雷无妄', 'qian', 'zhen', '顺其自然，不存妄念', 1],
  ['山天大畜', 'gen', 'qian', '厚积薄发，大有所蓄', 2],
  ['山雷颐', 'gen', 'zhen', '自养自足，细水长流', 1],
  ['泽风大过', 'dui', 'xun', '非常之时，量力而行', -2],
  ['坎为水', 'kan', 'kan', '重险在前，稳住别慌', -3],
  ['离为火', 'li', 'li', '火光明丽，依附中正', 1],
  ['泽山咸', 'dui', 'gen', '山泽通气，感而遂通', 3],
  ['雷风恒', 'zhen', 'xun', '恒久之道，贵在坚持', 2],
  ['天山遁', 'qian', 'gen', '退避三舍，以退为进', 0],
  ['雷天大壮', 'zhen', 'qian', '声势正壮，戒骄戒躁', 1],
  ['火地晋', 'li', 'kun', '旭日东升，步步高升', 2],
  ['地火明夷', 'kun', 'li', '光明入地，藏锋守拙', -2],
  ['风火家人', 'xun', 'li', '家和万事兴，先安内', 2],
  ['火泽睽', 'li', 'dui', '各执一端，求同存异', -2],
  ['水山蹇', 'kan', 'gen', '前路有阻，绕道而行', -3],
  ['雷水解', 'zhen', 'kan', '冰雪消融，柳暗花明', 2],
  ['山泽损', 'gen', 'dui', '损下益上，有舍有得', 0],
  ['风雷益', 'xun', 'zhen', '损上益下，越给越多', 3],
  ['泽天夬', 'dui', 'qian', '当断则断，快刀斩麻', 1],
  ['天风姤', 'qian', 'xun', '不期而遇，慎防来者', 0],
  ['泽地萃', 'dui', 'kun', '精英荟萃，聚沙成塔', 2],
  ['地风升', 'kun', 'xun', '积小成高，稳步上升', 2],
  ['泽水困', 'dui', 'kan', '困而不失，先守再变', -3],
  ['水风井', 'kan', 'xun', '井养不穷，源远流长', 1],
  ['泽火革', 'dui', 'li', '革故鼎新，换个活法', 2],
  ['火风鼎', 'li', 'xun', '鼎新立业，焕然一新', 2],
  ['震为雷', 'zhen', 'zhen', '震惊百里，临变不乱', 0],
  ['艮为山', 'gen', 'gen', '适可而止，静如山岳', 0],
  ['风山渐', 'xun', 'gen', '循序渐进，水到渠成', 2],
  ['雷泽归妹', 'zhen', 'dui', '喜忧参半，三思而行', -2],
  ['雷火丰', 'zhen', 'li', '丰盛至极，盛极防衰', 2],
  ['火山旅', 'li', 'gen', '人在旅途，先求安稳', 0],
  ['巽为风', 'xun', 'xun', '随风潜入，柔能克刚', 1],
  ['兑为泽', 'dui', 'dui', '和悦待人，喜上眉梢', 2],
  ['风水涣', 'xun', 'kan', '风行水上，涣散重聚', 0],
  ['水泽节', 'kan', 'dui', '节制有度，量入为出', 1],
  ['风泽中孚', 'xun', 'dui', '诚信立心，心诚则灵', 2],
  ['雷山小过', 'zhen', 'gen', '小事可过，大事缓行', 0],
  ['水火既济', 'kan', 'li', '功成圆满，守成不易', 3],
  ['火水未济', 'li', 'kan', '未竟之事，尚有可为', 1],
];

/** 通行本卦名与卦辞的英文释义（King Wen 顺序，一卦一组） */
const TABLE_EN = [
  ['The Creative', 'Heaven moves with strength; keep striving without rest.'],
  ['The Receptive', 'Earth bears all things; steady devotion brings reward.'],
  ['Difficulty at the Beginning', 'Beginnings are hard; what starts rough can still flourish.'],
  ['Youthful Folly', 'Feeling your way; ask first, then move.'],
  ['Waiting', 'Do not rush; good things need their season.'],
  ['Conflict', 'Avoid needless disputes; a step back widens the road.'],
  ['The Army', 'Plan before you act; many hands make a strong force.'],
  ['Holding Together', 'Choose your people well; shared ground draws support.'],
  ['The Taming Power of the Small', 'Small savings build; gather strength in quiet.'],
  ['Treading', 'Walk as if on thin ice; caution keeps you whole.'],
  ['Peace', 'Heaven and earth meet; things flow easily.'],
  ['Standstill', 'The gate is shut; hold your ground rather than push.'],
  ['Fellowship with Men', 'Shared purpose finds company; walk alongside others.'],
  ['Possession in Great Measure', 'A full harvest; great gains are within reach.'],
  ['Modesty', 'The modest gain more by yielding a step.'],
  ['Enthusiasm', 'Ride the moment with joy; guard against excess.'],
  ['Following', 'Follow the flow; adapt and move with the times.'],
  ['Work on What Has Been Spoiled', 'Old troubles need tending; settle the ledger first.'],
  ['Approach', 'Good things draw near; the view is brightening.'],
  ['Contemplation', 'Look before you leap; observe, then choose.'],
  ['Biting Through', 'Bite through the obstacle; decisive action clears the way.'],
  ['Grace', 'A little polish is fine; true substance matters more.'],
  ['Splitting Apart', 'Things are peeling away; conserve your core.'],
  ['Return', 'A light returns; what was lost may come back.'],
  ['Innocence', 'Act without scheming; let things take their natural course.'],
  ['The Taming Power of the Great', 'Store up strength; great accumulation precedes great action.'],
  ['The Corners of the Mouth', 'Feed yourself well; steady care sustains the long run.'],
  ['Preponderance of the Great', 'Extraordinary times; act only within your strength.'],
  ['The Abysmal', 'Peril upon peril; stay steady and do not panic.'],
  ['The Clinging', 'Fire shines bright; hold to what is right and clear.'],
  ['Influence', 'Mountain and lake connect; genuine feeling gets through.'],
  ['Duration', 'What lasts endures by steady habit.'],
  ['Retreat', 'A timely retreat is the smarter advance.'],
  ['The Power of the Great', 'Momentum is strong; guard against arrogance.'],
  ['Progress', 'The sun rises over the earth; steady progress upward.'],
  ['The Darkening of the Light', 'Light hides underground; keep your spark out of sight.'],
  ['The Family', 'A settled home is the root of outside success.'],
  ['Opposition', 'Each holds one end of the rope; seek common ground.'],
  ['Obstruction', 'The road ahead is blocked; take the longer way round.'],
  ['Deliverance', 'Ice thaws; the knot loosens after the storm.'],
  ['Decrease', 'Loss above, gain below; give something up to gain something.'],
  ['Increase', 'Give upward, gain outward; generosity compounds.'],
  ['Break-through', 'When the time comes, cut cleanly and decide.'],
  ['Coming to Meet', 'An unexpected encounter; welcome it, but stay alert.'],
  ['Gathering Together', 'Gather the right people; small pieces make a heap.'],
  ['Pushing Upward', 'Step by step, small gains rise into height.'],
  ['Oppression', 'Pressed but not broken; hold firm, then change.'],
  ['The Well', 'A well feeds all who come; steady value outlasts fashion.'],
  ['Revolution', 'Remove the stale, make room for the new.'],
  ['The Cauldron', 'A new vessel for a new season; transform and build.'],
  ['The Arousing', 'Thunder startles the hundred miles; stay calm in the shake-up.'],
  ['Keeping Still', 'Stop where it is right to stop; be still as a mountain.'],
  ['Development', 'Advance by degrees; slow steps carry you all the way.'],
  ['The Marrying Maiden', 'Mixed fortune; think twice before rushing in.'],
  ['Abundance', 'The peak is full; guard against decline from the top.'],
  ['The Wanderer', 'A traveller far from home; settle down first.'],
  ['The Gentle', 'Wind seeps in quietly; softness outlasts force.'],
  ['The Joyous', 'Kindly words open doors; joy shows on your face.'],
  ['Dispersion', 'Wind on water scatters and gathers again.'],
  ['Limitation', 'Set limits; spend within your means.'],
  ['Inner Truth', 'Sincerity at heart; what is honest finds a way.'],
  ['Preponderance of the Small', 'Small steps are fine; postpone the grand gesture.'],
  ['After Completion', 'The task is done; keeping it done is the harder part.'],
  ['Before Completion', 'Unfinished business still has room to succeed.'],
];

export const HEXAGRAMS = TABLE.map(([name, upper, lower, phrase, tier], i) => ({
  index: i + 1,
  name,
  upper,
  lower,
  phrase,
  tier,
  tierLabel: TIER_META[tier].label,
  tierMark: TIER_META[tier].mark,
  nameEn: TABLE_EN[i][0],
  phraseEn: TABLE_EN[i][1],
  tierLabelEn: TIER_META_EN[tier].label,
  tierMarkEn: TIER_META_EN[tier].mark,
  symbol: `${TRIGRAMS[upper].symbol}${TRIGRAMS[lower].symbol}`,
  nature: `${TRIGRAMS[upper].nature}${TRIGRAMS[lower].nature}`,
}));

/** FNV-1a 32-bit：稳定、零依赖、跨平台一致的字符串哈希 */
export function hashString(input) {
  let hash = 2166136261 >>> 0;
  const text = String(input);
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * 掷一卦：由 seed 决定，同一 seed 永远返回同一卦。
 * @param {string} seed
 * @returns {{index:number,name:string,upper:string,lower:string,phrase:string,tier:number,tierLabel:string,tierMark:string,symbol:string,nature:string,fortune:number,lines:boolean[]}}
 */
export function drawHexagram(seed = '', lang = 'zh') {
  const idx = hashString(seed) % HEXAGRAMS.length;
  const hex = HEXAGRAMS[idx];
  const lowerBits = TRIGRAMS[hex.lower].bits;
  const upperBits = TRIGRAMS[hex.upper].bits;
  // lines: 自下而上（初爻 → 上爻），true 为阳爻（实线）
  const lines = [...lowerBits, ...upperBits].map((b) => Boolean(b));
  const localized =
    lang === 'en'
      ? {
          ...hex,
          name: hex.nameEn,
          phrase: hex.phraseEn,
          tierLabel: hex.tierLabelEn,
          tierMark: hex.tierMarkEn,
        }
      : hex;
  return {
    ...localized,
    fortune: hex.tier / 10,
    lines,
  };
}

/** 返回自上而下（上爻 → 初爻）的爻，便于 UI 渲染 */
export function linesTopDown(lines) {
  return [...lines].reverse();
}