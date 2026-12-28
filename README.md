<div align="center">

# Wish List · 愿望裁决所

**人不能什么都要。把这次机会，留给最值得的那个。**  
*You can't have it all. Give this one chance to the one worth it.*

把心理学、行为经济学，还有一点点天意，放在同一张桌上。  
给每个愿望打出 0–10 分，排好次序，再把理由说清楚。

[![Live Demo](https://img.shields.io/badge/Live%20Demo-online-cf3b22?style=flat-square)](https://2243631751.github.io/Wish-List/)
[![Tests](https://img.shields.io/badge/tests-21%20passing-2d5447?style=flat-square)](#testing)
[![Dependencies](https://img.shields.io/badge/dependencies-0-2d5447?style=flat-square)](#quick-start)
[![Bilingual](https://img.shields.io/badge/UI-ZH%20%7C%20EN-b3862d?style=flat-square)](#bilingual)
[![License](https://img.shields.io/badge/license-MIT-191714?style=flat-square)](LICENSE)

[**▶ 在线体验 Live Demo**](https://2243631751.github.io/Wish-List/) · [快速开始](#quick-start) · [中英双语](#bilingual) · [评分模型](docs/scoring.md) · [效果图](#showcase) · [提交 Issue](https://github.com/2243631751/Wish-List/issues)

</div>

![Wish List Zine motion cover](docs/zine-motion.svg)

> 一张会动起来的编辑海报：剪贴画风格的愿望卡片依次落位，马克笔划出重点，最后盖下朱砂印。文字、数字与版式全程锁定——动态只负责把视线带到「THE ONE」。静态版见 [`docs/zine-poster.svg`](docs/zine-poster.svg)。

---

## 这是什么

你有没有很多想做的事，却只能先选一个？预算不够、精力有限、机会只有一次，越想越难下定决心——**Wish List 是给选择困难症的愿望裁决所**。

它不是又一个待办清单，也不替你做决定。它把模糊的「我想要」翻译成可以比较、可以追问、可以复核的东西：

- 每个愿望拿一个 **0–10 分**，给出排在前三位的理由与必须看清的风险；
- 分数来自可审计的评分公式：**当下快乐 × 持久度 × 长期契合 × 省心度 − 预算压力 − 精力缺口 + 时效加成 + 当前优先级契合**；
- 用 **10 / 10 / 10** 三段时距，直观看穿享乐适应：10 分钟后、10 个月后、10 年后它还值不值；
- 可选打开 **「天意加持」**：从《周易》六十四卦里摇一卦，最多只加减 0.3 分——在理性难分伯仲时推一把，不喧宾夺主；
- 最后把结论收进一张 **1080 × 1440 的裁决书海报**，下载 PNG 或复制纯文本给那个还在纠结的自己。

### English in one paragraph

**Wish List** is a zero-dependency, local-first decision journal for people who want too many things at once. It scores each wish from 0 to 10 using a transparent formula grounded in psychology and behavioural economics, ranks them against your real budget, energy, priority and opportunity window, shows the **10 / 10 / 10** time-horizon breakdown, explains the trade-offs in plain language, and turns the final call into a printable 1080 × 1440 certificate. It runs entirely in your browser (localStorage only), speaks **Chinese and English**, and needs no account, backend, build step or `npm install`.

## 效果图 · Showcase <a id="showcase"></a>

### 中英双语界面

<table>
  <tr>
    <td width="33%" align="center"><img src="docs/showcase/zh-home.svg" alt="Wish List 中文首页"><br><sub><b>中文首页</b> · 报章纸本 + 朱砂印章</sub></td>
    <td width="33%" align="center"><img src="docs/showcase/zh-detail.svg" alt="Wish List 中文详情页"><br><sub><b>详情页</b> · 10/10/10、理由、权重与对比</sub></td>
    <td width="33%" align="center"><img src="docs/showcase/zh-certificate.svg" alt="Wish List 中文裁决书"><br><sub><b>裁决书海报</b> · 1080 × 1440 PNG</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/showcase/en-home.svg" alt="Wish List English home"><br><sub><b>English home</b> · editorial paper & cinnabar seal</sub></td>
    <td align="center"><img src="docs/showcase/en-detail.svg" alt="Wish List English detail"><br><sub><b>English detail</b> · 10/10/10, reasons & weights</sub></td>
    <td align="center"><img src="docs/showcase/en-certificate.svg" alt="Wish List English certificate"><br><sub><b>English certificate</b> · 1080 × 1440 PNG</sub></td>
  </tr>
</table>

### 移动端 · Mobile (390 px)

<p align="center">
  <img src="docs/showcase/zh-mobile-home.svg" width="230" alt="Wish List 中文移动端首页">
  &nbsp;&nbsp;
  <img src="docs/showcase/en-mobile-home.svg" width="230" alt="Wish List English mobile home">
  &nbsp;&nbsp;
  <img src="docs/showcase/en-mobile-detail.svg" width="230" alt="Wish List English mobile detail">
</p>

> 效果图按 1440 px 桌面视口与 390 px 移动视口实拍，并封装为 SVG 以便在 GitHub README 中稳定缩放；仓库展示素材在 `docs/showcase/`，本地原始 PNG 另存于 `docs/screenshots/`（不随仓库提交）。

## 功能一览

| 模块 | 能做什么 |
| --- | --- |
| 情境设定 | 可用预算（输入框 + 滑块，最高 ¥30,000）、可支配精力 1–10、此刻最在意（省钱 / 快乐 / 成长 / 休息 / 关系 / 事业）、机会类型（一次性 / 有期限 / 随时可做） |
| 愿望管理 | 增、删、改；6 个类别、价格、时效，以及 4 个 1–10 的自评维度；弹窗内实时预估分数与名次 |
| 榜首裁决卡 | 综合分环形仪表、清晰度（清晰 / 明确 / 胶着 / 唯一 / 观望 / 受限）、领先分差条、「就选它了」锁定 |
| 10 / 10 / 10 | 同一愿望在「10 分钟后 / 10 个月后 / 10 年后」三段时距下的分数，直观看穿享乐适应 |
| 清单 / 矩阵 | 清单可展开得失理由与当前权重；矩阵把全部候选横过来对比 |
| 对比解释 | 每个非第一名都会说明：比第一名低多少、主要输在哪、哪一项更有优势 |
| 天意彩蛋 | 可开关的六十四卦；同一愿望同一卦，可点「再摇一卦」换签；负分签会进入「也要看清」 |
| 中英双语 | 一键切换 中 / EN：界面、评分理由、提醒、裁决语气、复制文本、六十四卦、裁决书海报与日期/金额格式全部同步；语言随存档持久化 |
| 裁决书 | Canvas 生成 1080 × 1440 海报 PNG 下载；或复制纯文本裁决书（剪贴板不可用时自动弹出手动复制窗） |
| 本地存储 | 所有数据只写进当前浏览器的 `localStorage`，刷新不丢；无账号、无后端、无网络请求 |
| 响应式 | 桌面双栏（左侧情境、右侧裁决）与移动端单栏；已适配 1440 px 与 390 px 视口 |

### 界面速览

- **首屏**：主标题「人不能什么都要。把这次机会，留给最值得的那个。」（EN: *You can't have it all. Give this one chance to the one worth it.*）；右侧是带缓慢轨迹动画的「THE ONE」轨道图与朱砂印章；下方三格实时统计（候选愿望数、可用预算、当前首选）。
- **裁决工作台**：左侧情境卡 + 右侧榜首卡。榜首卡含类别标签、超预算警示、三条核心理由、环形评分、朱砂印章、锁定按钮与复制按钮；下方用细线对比第一名与第二名的分数差距。
- **愿望清单**：每一行显示名次、类别、价格、预算占比、时效与三段时距的迷你条；展开后是 10 分钟后 / 10 个月后 / 10 年后的三张时距卡、理由与风险、当前权重条、天意卦象、与第一名的差距说明以及编辑 / 移出按钮。
- **裁决书海报**：报章头版风格——编号、标题、愿望名、巨大朱砂分数、三段时距条、天意、理由、2×2 朱砂「愿望裁决」印章与落款日期，可直接下载 PNG 或复制纯文本。
- **移动端**：自动收窄为单栏，情境卡置顶，弹窗全屏化，触控目标不小于 44 px；390 px 宽度下中英文页头均不换行、无横向溢出。

## 中英双语（ZH / EN） <a id="bilingual"></a>

页头右上角的 **`中 / EN`** 是真正的双语切换，不是只翻译按钮：

| 范围 | 中文 | English | 实现位置 |
| --- | --- | --- | --- |
| 静态界面、导航、表单、弹窗、toast | ✓ | ✓ | `src/i18n.js`（`data-i18n*` 属性驱动） |
| 评分理由、提醒、对比、裁决语气 | ✓ | ✓ | `src/copy.js` + `src/scoring.js` |
| 10 / 10 / 10、权重名、类别、机会、优先级 | ✓ | ✓ | `src/copy.js` |
| 64 卦卦名与卦辞（全英文独立译名） | ✓ | ✓ | `src/hexagram.js`（`nameEn` / `phraseEn`） |
| 复制文本、下载文件名、日期 / 金额格式 | ✓ | ✓ | `src/scoring.js`、`src/format.js` |
| 1080 × 1440 裁决书海报（含英文断词换行） | ✓ | ✓ | `src/poster.js` |
| 示例愿望标题 | 中文示例 | 英文示例 | `src/sample-data.js` |

- **评分结果完全一致**：切换语言只改变「怎么解释」，不改变分数、排序与权重（测试已覆盖）。
- **用户写的愿望永不翻译**：只有内置示例愿望提供英文标题；你自己输入的愿望保持原文。
- **持久化与回退**：语言存进 `wish-list:v1.lang`；新用户按 `navigator.language` 在 `zh` / `en` 间选择，非法值安全回退 `zh`。
- **切换不断操作**：新增弹窗打开时切换语言，弹窗标题、提交按钮与实时预估即时更新；裁决书打开时切换语言，海报自动重绘为对应语言，关闭后保持所选语言。

## 评分模型速览

完整公式、权重表、边界条件与示例演算见 [docs/scoring.md](docs/scoring.md)。

```text
综合分 = clamp(核心价值 − 预算压力 − 精力缺口 + 时效加成 + 优先级契合, 0, 10)
核心价值 = w₁·当下快乐 + w₂·min(10, 三个月后还值 × 类别留存) + w₃·长期契合 + w₄·省心度
综合分 = clamp(四舍五入一位小数(综合分 + 天意), 0, 10)      // 天意 ∈ [-0.3, +0.3]
```

- **基础权重**：当下快乐 40%、持久度 28%、长期契合 20%、省心度 12%；选「此刻最在意」后按倍率微调并归一化（例如成长优先会放大长期契合，休息优先会放大省心度）。
- **类别留存**：体验 1.00、成长 0.98、关系 0.96、事业 0.94、物品 0.84、放松 0.82——把「体验比实物更耐放」写进公式。
- **预算压力**：前 25% 预算内不扣分，越往上按幂函数递增；超预算直接重罚，并触发「受限」警告。
- **精力缺口**：实现愿望所需精力 `10 − 省心度` 超过可支配精力时，每差 1 分扣 0.13。
- **时效加成**：遗憾最小化——「一次性机会 × 错过不再」加 0.45，越不急加成越低。
- **10 / 10 / 10**：三段时距分别用不同组合回看同一愿望（当下快乐与钱包痛感 / 耐久与长期契合 / 更长远的价值）。
- **天意**：由 `FNV-1a` 哈希从六十四卦抽取，确定性、可复现，最多加减 0.3 分。

默认情境（预算 ¥8,000、精力 6、成长优先、一次性机会）下的示例结果：

| 排名 | 愿望 | 类别 | 价格 | 综合分 |
| --- | --- | --- | ---: | ---: |
| 1 | 报一门摄影进阶课 | 成长 | ¥2,200 | **9.1** |
| 2 | 和好友来一次周末露营 | 关系 | ¥1,800 | 8.3 |
| 3 | 换一把人体工学椅 | 物品 | ¥2,599 | 7.4 |
| 4 | 换一台新笔记本 | 物品 | ¥6,999 | 6.3 |
| 5 | 去冰岛看一次极光 | 体验 | ¥12,000 | 4.9（超预算） |

## 快速开始 <a id="quick-start"></a>

**不想本地装环境？** 直接打开在线版：<https://2243631751.github.io/Wish-List/>

本地运行要求：**Node.js 18+**（本项目在 Node 22 上开发与验证），无需 `npm install`，零运行时依赖。

```bash
git clone https://github.com/2243631751/Wish-List.git
cd Wish-List

npm start      # 启动静态服务器：http://127.0.0.1:4173
npm test       # 运行全部单元测试（node --test，21 项）
npm run check  # 对全部脚本做 node --check 语法检查
```

- 换端口：`PORT=4174 npm start`（PowerShell 用 `$env:PORT=4174; npm start`）。
- 也可以直接用任意静态文件服务器托管项目根目录；由于使用原生 ES Modules，请通过 `http://` 访问，不要直接双击 `index.html`（`file://` 会被浏览器拦）。
- 首次打开自带 5 个示例愿望，可以直接点「清空，写我自己的」开始。
- 部署到 GitHub Pages、Vercel、Netlify 或任意静态托管：发布整个仓库根目录即可，无需构建命令。

## 测试与质量 <a id="testing"></a>

```text
npm run check   # 10 个 JS / server 入口语法检查
npm test        # 21 / 21 通过：12 项评分引擎 + 9 项双语 / 格式 / 覆盖率测试
```

- **评分引擎测试**（`tests/scoring.test.mjs`）：示例排序、超预算、零预算、优先级权重、精力缺口、时效、天意幅度与稳定性、64 卦、裁决语气覆盖、文案与异常输入。
- **双语测试**（`tests/i18n.test.mjs`）：中英分数与排序不变、英文无 CJK 残留、复制文本、64 卦英文唯一且完整、字典 key 双向对齐、HTML 静态文案 100% 覆盖、格式本地化、序数词、海报预算占比语序。
- **浏览器实测**：Windows Edge headless 走查中英文桌面（1440 px）与移动端（390 px），核心流程、弹窗、复制兜底、海报切换语言均无控制台错误与失败请求。

## 理论依据

Wish List 是一个**透明的启发式模型**，不是心理学实验软件。每个权重都对应一条被反复验证过的决策研究，并把它们翻译成可解释的加减法：

| 机制 | 对应理论 | 文献 |
| --- | --- | --- |
| 预算压力、心理账户 | 前景理论、心理账户 | Kahneman & Tversky, 1979；Thaler, 1985；Bernoulli, 1738 |
| 类别留存、持久度 | 享乐适应、体验型消费 | Brickman et al., 1978；Gilovich et al., 2015 |
| 长期契合 | 自我决定论（自主、胜任、归属） | Deci & Ryan, 1985 |
| 时效加成 | 遗憾理论 / 遗憾最小化 | Loomes & Sugden, 1982 |
| 足够好就停 | 满意化原则（satisficing） | Simon, 1956 |
| 10 / 10 / 10 三时距 | 三时距决策法 | Welch, 2009 |
| 天意彩蛋 | 《周易》六十四卦（仅作娱乐） | — |

## 数据流

```mermaid
flowchart LR
  A["情境：预算 / 精力 / 此刻最在意 / 机会类型"] --> C["scoreWish 评分引擎"]
  B["愿望：类别 / 价格 / 四维自评 / 时效"] --> C
  L["语言：zh / en"] --> C
  C --> D["排序 · 理由 · 风险 · 对比"]
  D --> E["榜首裁决卡"]
  D --> F["清单 / 矩阵 / 10·10·10"]
  D --> G["锁定 → 裁决书海报 / 文本"]
  E --> H[("localStorage · wish-list:v1")]
  F --> H
  G --> H
```

## 项目结构

```text
Wish-List/
├── index.html                 # 页面结构、弹窗、理论说明、语言切换器、内联 SVG 图标
├── styles/main.css            # 设计令牌、纸本 + 朱砂视觉、组件样式、英文排版、响应式
├── src/
│   ├── app.js                 # 状态、事件、渲染、弹窗、语言切换、海报下载、剪贴板兜底
│   ├── scoring.js             # 评分引擎：权重、预算/精力/时效、解释、裁决与对比
│   ├── copy.js                # 双语领域文案：类别、理由、提醒、裁决、海报、复制文本
│   ├── i18n.js                # 界面双语字典、DOM 翻译器与 key 覆盖工具
│   ├── hexagram.js            # 六十四卦中英文数据、FNV-1a 抽卦、卦象爻序
│   ├── poster.js              # 1080×1440 裁决书 Canvas 海报与 PNG 导出
│   ├── sample-data.js         # 默认情境、5 条示例愿望、初始状态
│   ├── storage.js             # localStorage 读写、语言检测与容错（key: wish-list:v1）
│   └── format.js              # 金额、百分比、日期、截断的本地化格式化
├── tests/
│   ├── scoring.test.mjs       # 12 项评分引擎单元测试
│   └── i18n.test.mjs          # 9 项双语、格式与覆盖率测试
├── server.mjs                 # Node 内置静态服务器（127.0.0.1:4173，防目录穿越）
├── docs/
│   ├── scoring.md             # 评分模型细节、权重表、边界条件
│   ├── zine-motion.svg        # Zine 风格动效主视觉（纯 SVG + CSS，约 2 秒入场后静止）
│   ├── zine-poster.svg        # 同款静态海报（社交预览 / 动效降级）
│   ├── showcase/              # README 用中英文界面效果图（内嵌 JPEG 的 SVG 封装）
│   └── screenshots/           # 本地原始 PNG 截图（不随仓库提交）
├── assets/favicon.svg
├── package.json               # type: module；start / test / check 三个脚本
├── LICENSE                    # MIT
└── .gitignore
```

## Zine 动效设计

动效遵循「纸片动，版式不动」的克制原则（默认约 2.2 秒入场，随后静止；支持 `prefers-reduced-motion`）：

1. 黄色标签胶带滑入，大标题逐行从下方 22 px 落位；文字、数字与网格全程锁定，不做漂浮或镜头推拉。
2. 三张愿望卡片从右上方向内聚拢、逐一展开，像亲手把剪贴卡片按在纸面上。
3. 朱砂马克笔划出「THE ONE」下划线；四角星弹出；「愿望裁决」印章从 1.46 倍按入并轻微回弹，伴随一圈虚线印痕。
4. 底部黑色刊物条与红色 `★ STAR THE REPO` 贴纸最后到位；此后画面完全静止。

直接查看：[`docs/zine-motion.svg`](docs/zine-motion.svg)（动效） · [`docs/zine-poster.svg`](docs/zine-poster.svg)（静态）。

## 已知边界

- 评分是对偏好与情境的**透明建模**，不是客观真理；自评维度（快乐、持久、省心、契合）本来就是主观输入。想改权重，改 `src/scoring.js` 里的 `BASE_WEIGHTS`、`PRIORITIES` 即可，`tests/scoring.test.mjs` 会帮你兜底。
- 「天意加持」纯属娱乐彩蛋：它最多影响 ±0.3 分，不会推翻分差大于 0.6 的理性结论；请不要用它做真实财务决策。
- 本项目不构成财务、心理或医疗建议。当榜首也超出预算时，请先调预算或换一个更轻的愿望，而不是硬撑。
- 单机本地存储，没有云同步与多端协作；清理浏览器数据会丢失记录。
- 英文文案覆盖所有内置与生成内容；**用户自己输入的愿望标题保持原文**，不做机器翻译。

## 参与贡献 · Contributing

- 发现 Bug 或有新想法：直接开 [Issue](https://github.com/2243631751/Wish-List/issues)，带上你的情境与预期行为。
- 想改代码：Fork → 新建分支 → 保持零运行时依赖与零构建 → `npm run check && npm test` 全绿后提 PR。
- 欢迎贡献：更多语言（`src/i18n.js` / `src/copy.js` 按 key 对齐即可）、货币切换、JSON 导入导出、可分享的只读结果链接。
- 如果 Wish List 帮你少纠结了一次，点个 ⭐ **Star** 就是最好的投票，也能让更多正在纠结的人看到它。

## 参考文献

1. Kahneman, D., & Tversky, A. (1979). Prospect theory: An analysis of decision under risk. *Econometrica*, 47(2), 263–291.
2. Thaler, R. (1985). Mental accounting and consumer choice. *Marketing Science*, 4(3), 199–214.
3. Brickman, P., Coates, D., & Janoff-Bulman, R. (1978). Lottery winners and accident victims: Is happiness relative? *Journal of Personality and Social Psychology*, 36(8), 917–927.
4. Gilovich, T., Kumar, A., & Jampol, L. (2015). A wonderful life: Experiential consumption and the pursuit of happiness. *Journal of Consumer Psychology*, 25(1), 152–165.
5. Deci, E. L., & Ryan, R. M. (1985). *Intrinsic Motivation and Self-Determination in Human Behavior*. Plenum Press.
6. Loomes, G., & Sugden, R. (1982). Regret theory: An alternative theory of rational choice under uncertainty. *The Economic Journal*, 92(368), 805–824.
7. Simon, H. A. (1956). Rational choice and the structure of the environment. *Psychological Review*, 63(2), 129–138.
8. Welch, S. (2009). *10-10-10: A Life-Transforming Idea*. Scribner.

## License

[MIT](LICENSE) © 2026 Ezreveal