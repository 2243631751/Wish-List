/**
 * Domain copy (zh / en) for scoring, verdicts, poster and summaries.
 * Kept as functions rather than templates so both languages read naturally,
 * not word-for-word translated.
 */

export function normalizeLang(lang) {
  return lang === 'en' ? 'en' : 'zh';
}

const ZH = {
  categories: {
    experience: { label: '体验', trait: '体验型消费 · 回忆更耐放' },
    item: { label: '物品', trait: '实物消费 · 快乐会折旧' },
    growth: { label: '成长', trait: '自我投资 · 越用越值钱' },
    relation: { label: '关系', trait: '关系投资 · 归属感' },
    career: { label: '事业', trait: '工具价值 · 回报可延后' },
    rest: { label: '放松', trait: '即时恢复 · 回血快也挥发快' },
  },
  priorities: {
    save: { label: '省钱', sub: '每一分都花在刀刃上', fitLine: '它足够省，不伤预算' },
    joy: { label: '快乐', sub: '此刻开心最重要', fitLine: '它买到的是实打实的快乐' },
    growth: { label: '成长', sub: '投资未来的自己', fitLine: '它投资的是未来的自己' },
    rest: { label: '休息', sub: '恢复电量，拒绝内耗', fitLine: '它让你真正回血' },
    relation: { label: '关系', sub: '和人有关的记忆', fitLine: '它留下的是和人有关的记忆' },
    career: { label: '事业', sub: '为工作添一把柴', fitLine: '它给事业添了一把柴' },
  },
  opportunities: {
    once: { label: '一次性机会', sub: '错过这次就没了' },
    limited: { label: '有期限', sub: '这几天内要做决定' },
    open: { label: '随时可做', sub: '以后也能安排' },
  },
  expiring: {
    once: { label: '错过不再', short: '错过不再' },
    dated: { label: '有期限', short: '有期限' },
    open: { label: '随时可做', short: '随时可做' },
  },
  weights: {
    joy: '当下快乐',
    dur: '持久度',
    align: '长期契合',
    ease: '省心度',
  },
  verdict: {
    clarity: {
      clear: '清晰',
      solid: '明确',
      constrained: '受限',
      hold: '观望',
      only: '唯一',
      close: '胶着',
    },
    overAllHeadline: '预算装不下任何一个愿望',
    overAllSubline: (title) => `所有候选都超预算。先把预算调高，或换一个更轻的愿望——『${title}』只是眼下最不坏的那个。`,
    overOneHeadline: '第一名也超出了预算',
    overOneSubline: (title, price, budget) => `『${title}』分数最高，但 ¥${price} 高过你的预算 ¥${budget}。别硬撑，调预算或换选项。`,
    holdHeadline: '这次，也许可以先不选',
    holdSubline: '最高分还不到 5 分。留白也是选择，等一个更让你心动的愿望出现。',
    onlyHeadline: '只有一个候选，不用纠结',
    onlySubline: '没有比较就没有内耗。如果它已经让你满意，就把机会留给它。',
    clearHeadline: '答案很清晰，就是它',
    clearSubline: (gap) => `领先第二名 ${gap} 分，几乎没有悬念。`,
    solidHeadline: '它值得这次机会',
    solidSubline: (gap) => `领先第二名 ${gap} 分，优势看得见，也不妨瞄一眼备选。`,
    closeHeadline: '两强相争，差的是最后半票',
    closeSubline: (gap) => `前两名只差 ${gap} 分，理性分几乎打平。看哪个更让你舍不得，或者把半票交给天意。`,
  },
  reasons: {
    joy: (joy) => `当下快乐 ${joy}/10，想到它就心动，情绪回报很直接`,
    durability: (dur, trait) => `三个月后仍值 ${dur}/10 —— ${trait}`,
    alignment: (alignment) => `长期契合 ${alignment}/10，和你真正想要的生活同向`,
    budgetSmall: (pct, price) => (price === 0 ? '零花费，白捡的快乐' : `只动用预算的 ${pct}%，选完还有余量`),
    ease: (ease) => `省心度 ${ease}/10，不靠硬撑也能实现`,
    urgency: '时效窗口就在眼前，错过这次，下一次不知道是什么时候',
    priority: (label, fitLine) => `正中你此刻「${label}优先」的取向：${fitLine}`,
    fortune: (name, phrase) => `天意站它这边：${name} · ${phrase}`,
    topUp: (price) => `如果预算能补到 ¥${price}，它会立刻回到牌桌中央`,
    zeroCost: '不花一分钱，负担为零',
    inReach: (price, pct) => `花费 ¥${price}，占预算 ${pct === null ? '—' : `${pct}%`}，仍在可承受范围内`,
    noWeakness: (joy, dur, ease) => `快乐 ${joy}/10 · 持久 ${dur}/10 · 省心 ${ease}/10，整体没有明显短板`,
    rank: (rank, total) => `在 ${total} 个候选中综合排第 ${rank} 位`,
  },
  caveats: {
    over: (price) => `价格 ¥${price} 超出预算，硬选会挤压其他安排`,
    share: (pct) => `会花掉预算的 ${pct}%，机会成本不低`,
    energy: (need, energy) => `需要 ${need} 分精力，你眼下只留得出 ${energy} 分，容易半途吃灰`,
    durability: (dur) => `享乐适应来得快：三个月后可能就无感了（耐久 ${dur}/10）`,
    alignment: '和长期目标关系不大，更像一时上头',
    fortune: (name, phrase) => `今日卦象「${name}」偏保守：${phrase}`,
  },
  compare: {
    budgetLabel: '预算压力',
    budgetWin: '预算更从容',
    deficits: (gap, labels) => `比第一名低 ${gap} 分：主要输在${labels.slice(0, 2).join('与')}`,
    close: (gap) => `和第一名只差 ${gap} 分，几乎打成平手`,
    tie: '和第一名同分，只是排序规则把它放在了后面',
    wins: (labels) => `；但它的${labels.slice(0, 2).join('、')}更有优势`,
    topNote: '目前排在第 1 位。改动左侧情境，排序会立刻重算。',
  },
  summary: {
    title: '【Wish List · 愿望裁决书】',
    context: (budget, energy, prio, opp) => `情境：预算 ¥${budget} ｜ 精力 ${energy}/10 ｜ ${prio}优先 ｜ ${opp}`,
    pick: (title, score) => `唯一推荐：${title}（${score} / 10）`,
    verdict: (headline, subline) => `评语：${headline}。${subline}`,
    reasons: '理由：',
    caveats: '也要看清：',
    others: '其他候选：',
    hex: (name, tier, phrase, fortune) => `今日天意：${name}（${tier}）· ${phrase}（${fortune}）`,
    footer: '—— 来自 Wish List · 愿望裁决所',
  },
  poster: {
    brand: 'WISH LIST · 愿望裁决所',
    title: '愿望裁决书',
    subtitle: 'CERTIFICATE OF THE CHOSEN ONE',
    intro: '经理性评分与一点天意，本次机会归于——',
    free: '免费',
    overBudget: (pct) => `超预算 ${pct}`,
    budgetShare: (pct) => `占预算 ${pct}`,
    overall: '综合评分',
    clarity: (label) => `选择清晰度 · ${label}`,
    horizons: ['10 分钟后', '10 个月后', '10 年后'],
    fate: (fortune, name, phrase) => `天意 ${fortune} · ${name} · ${phrase}`,
    why: 'WHY THIS ONE · 为什么是它',
    quote: '愿你得偿所愿，也不为错过遗憾。',
    issued: (date) => `${date} · 由 Wish List 愿望裁决所见证书`,
    mini: 'PSYCHOLOGY × ECONOMICS × A PINCH OF FATE',
  },
};

const EN = {
  categories: {
    experience: { label: 'Experience', trait: 'Experiential · memories age better' },
    item: { label: 'Thing', trait: 'Physical goods · joy depreciates' },
    growth: { label: 'Growth', trait: 'Self-investment · compounds over time' },
    relation: { label: 'People', trait: 'Relational · belonging lasts' },
    career: { label: 'Career', trait: 'Instrumental · payoff can wait' },
    rest: { label: 'Rest', trait: 'Quick recovery · fades fast' },
  },
  priorities: {
    save: { label: 'Save', sub: 'Make every yuan count', fitLine: 'it is light on the budget' },
    joy: { label: 'Joy', sub: 'Happiness now comes first', fitLine: 'it buys real, immediate joy' },
    growth: { label: 'Growth', sub: 'Invest in your future self', fitLine: 'it invests in your future self' },
    rest: { label: 'Rest', sub: 'Recharge, skip the burnout', fitLine: 'it genuinely recharges you' },
    relation: { label: 'People', sub: 'Memories made with others', fitLine: 'it makes a memory with people you care about' },
    career: { label: 'Career', sub: 'Fuel for your work', fitLine: 'it adds fuel to your work' },
  },
  opportunities: {
    once: { label: 'One-off chance', sub: 'Miss it and it is gone' },
    limited: { label: 'Time-limited', sub: 'Decide within days' },
    open: { label: 'Anytime', sub: 'Can be arranged later' },
  },
  expiring: {
    once: { label: 'Use it or lose it', short: 'One-off' },
    dated: { label: 'Has a deadline', short: 'Deadline' },
    open: { label: 'Can do anytime', short: 'Anytime' },
  },
  weights: {
    joy: 'Present joy',
    dur: 'Durability',
    align: 'Long-term fit',
    ease: 'Ease',
  },
  verdict: {
    clarity: {
      clear: 'Clear',
      solid: 'Solid',
      constrained: 'Budget-bound',
      hold: 'Hold off',
      only: 'Only option',
      close: 'Too close',
    },
    overAllHeadline: "Your budget can't cover any of them",
    overAllSubline: (title) => `Every option is over budget. Raise the budget or pick a lighter wish — “${title}” is only the least-bad option right now.`,
    overOneHeadline: 'Even the top pick is over budget',
    overOneSubline: (title, price, budget) => `“${title}” scores highest, but ¥${price} is above your ¥${budget} budget. Don't force it — adjust the budget or choose another option.`,
    holdHeadline: 'Maybe sit this one out',
    holdSubline: 'The best score is below 5. Leaving the slot empty is also a choice — wait for a wish that actually excites you.',
    onlyHeadline: 'Only one option — no need to agonise',
    onlySubline: 'No comparison, no second-guessing. If it already feels right, give it the chance.',
    clearHeadline: 'A clear answer: this one',
    clearSubline: (gap) => `It leads second place by ${gap} points — barely any contest.`,
    solidHeadline: 'This one deserves the chance',
    solidSubline: (gap) => `It leads second place by ${gap} points. A visible edge — still worth a glance at the runner-up.`,
    closeHeadline: 'Too close to call',
    closeSubline: (gap) => `The top two are only ${gap} points apart — practically tied on reason alone. Pick the one you would miss more, or let fate cast the deciding half-vote.`,
  },
  reasons: {
    joy: (joy) => `Present joy ${joy}/10 — just thinking about it lifts you; the emotional payoff is immediate`,
    durability: (dur, trait) => `Still worth ${dur}/10 three months on — ${trait}`,
    alignment: (alignment) => `Long-term fit ${alignment}/10 — it points toward the life you actually want`,
    budgetSmall: (pct, price) => (price === 0 ? 'Zero cost — free joy' : `Uses only ${pct}% of your budget, leaving plenty of room`),
    ease: (ease) => `Ease ${ease}/10 — doable without white-knuckling it`,
    urgency: "The window is closing — miss this and you don't know when it comes round again",
    priority: (label, fitLine) => `Right on your current “${label} first” priority: ${fitLine}`,
    fortune: (name, phrase) => `Fate leans its way: ${name} · ${phrase}`,
    topUp: (price) => `Raise the budget to ¥${price} and it jumps straight back into contention`,
    zeroCost: 'Costs nothing — zero burden',
    inReach: (price, pct) => `Costs ¥${price} — ${pct === null ? '—' : `${pct}%`} of your budget, still within reach`,
    noWeakness: (joy, dur, ease) => `Joy ${joy}/10 · Durability ${dur}/10 · Ease ${ease}/10 — no obvious weak spot`,
    rank: (rank, total) => `Ranks ${rank}${ordinalSuffix(rank)} overall among ${total} candidates`,
  },
  caveats: {
    over: (price) => `At ¥${price} it is over budget; forcing it will crowd out other plans`,
    share: (pct) => `Would use ${pct}% of your budget — a steep opportunity cost`,
    energy: (need, energy) => `Needs ${need}/10 effort but you only have ${energy}/10 energy to spare — likely to gather dust`,
    durability: (dur) => `Hedonic adaptation bites fast: you may hardly care in three months (durability ${dur}/10)`,
    alignment: 'Little to do with your long-term goals — more of a passing impulse',
    fortune: (name, phrase) => `Today's hexagram “${name}” is cautious: ${phrase}`,
  },
  compare: {
    budgetLabel: 'Budget pressure',
    budgetWin: 'a lighter budget load',
    deficits: (gap, labels) => `${gap} points behind No. 1 — mainly losing on ${joinAnd(labels.slice(0, 2))}`,
    close: (gap) => `Only ${gap} points behind No. 1 — almost a tie`,
    tie: 'Tied with No. 1 on score; only the tie-breaker puts it behind',
    wins: (labels) => `; but it has the edge in ${joinAnd(labels.slice(0, 2))}`,
    topNote: 'Currently ranked No. 1. Change the situation on the left and the order recalculates instantly.',
  },
  summary: {
    title: '【Wish List · Verdict】',
    context: (budget, energy, prio, opp) => `Situation: budget ¥${budget} | energy ${energy}/10 | priority: ${prio} | chance: ${opp}`,
    pick: (title, score) => `The one: ${title} (${score} / 10)`,
    verdict: (headline, subline) => `Verdict: ${headline}. ${subline}`,
    reasons: 'Why:',
    caveats: 'Worth noting:',
    others: 'Other options:',
    hex: (name, tier, phrase, fortune) => `Today's hexagram: ${name} (${tier}) · ${phrase} (${fortune})`,
    footer: '— Wish List · The Wish Tribunal',
  },
  poster: {
    brand: 'WISH LIST · 愿望裁决所',
    title: 'Certificate of Decision',
    subtitle: 'CERTIFICATE OF THE CHOSEN ONE',
    intro: 'By reason, a little fate, and one clear score, this chance goes to —',
    free: 'Free',
    overBudget: (pct) => `Over budget ${pct}`,
    budgetShare: (pct) => `${pct} of budget`,
    overall: 'Overall score',
    clarity: (label) => `Clarity · ${label}`,
    horizons: ['In 10 minutes', 'In 10 months', 'In 10 years'],
    fate: (fortune, name, phrase) => `Fate ${fortune} · ${name} · ${phrase}`,
    why: 'WHY THIS ONE',
    quote: 'May you get what you wish for — and not regret what you passed by.',
    issued: (date) => `${date} · Issued by Wish List`,
    mini: 'PSYCHOLOGY × ECONOMICS × A PINCH OF FATE',
  },
};

function ordinalSuffix(n) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return 'th';
  return { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th';
}

function joinAnd(items) {
  if (items.length <= 1) return items[0] || '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function getCopy(lang) {
  return normalizeLang(lang) === 'en' ? EN : ZH;
}