<div align="center">

# Wish List · 愿望取舍账簿

**不是选最好的。是看清，为它放弃什么。**  
*Not the best. Just see what it costs you.*

不算分，不排名，不预测三个月后的感受。  
把每个愿望要花的钱、时间、精力摊在桌上，看看选它之后还剩什么、还装得下谁、又放下了谁。

[![Live Demo](https://img.shields.io/badge/Live%20Demo-online-cf3b22?style=flat-square)](https://2243631751.github.io/Wish-List/)
[![Version](https://img.shields.io/badge/version-2.0.0-cf3b22?style=flat-square)](#why)
[![Tests](https://img.shields.io/badge/tests-15%20passing-2d5447?style=flat-square)](#testing)
[![Dependencies](https://img.shields.io/badge/dependencies-0-2d5447?style=flat-square)](#quick-start)
[![Bilingual](https://img.shields.io/badge/UI-ZH%20%7C%20EN-b3862d?style=flat-square)](#bilingual)
[![License](https://img.shields.io/badge/license-MIT-191714?style=flat-square)](LICENSE)

[**▶ 在线体验 Live Demo**](https://2243631751.github.io/Wish-List/) · [为什么放弃打分](#why) · [效果图](#showcase) · [功能一览](#features) · [取舍模型](docs/ledger.md) · [快速开始](#quick-start) · [中英双语](#bilingual) · [提交 Issue](https://github.com/2243631751/Wish-List/issues)

</div>

![Wish List Zine motion cover — You can't have it all, see what it costs](docs/zine-motion.svg)

> 一张会动起来的编辑海报：三张成本卡片依次落位，朱砂马克笔划出重点，最后盖下「取舍记录」印章。文字、数字与版式全程锁定——动态只负责把视线带到「为它付出什么、选完还剩什么」。静态版见 [`docs/zine-poster.svg`](docs/zine-poster.svg)。

---

## 这是什么

你有没有很多想做的事，却只能先选一个？预算不够、时间不够、精力也不够，越想越难下定决心——**Wish List 是给选择困难症的一本取舍账簿**。

它不替你做决定，也不再假装能把「当下快乐、三个月后是否还值、省心、目标契合」量化成一个精确的 0–10 分。它只做四件你能自己核对的事：

- **盘点资源池**：这段时间能用的钱、能拿出来的时间、能承受的精力——同一份资源只能花一次；
- **摊开真实成本**：每个愿望要花多少钱、多少小时、几格精力；全选装不装得下，差多少；
- **算清选后余量**：选了它之后还剩多少钱、时间、精力，以及剩余资源**单独还装得下哪些别的愿望**——这就是你为它放弃的机会成本；
- **两两对照 + 抛硬币打平**：把任意两个愿望并排，看差额、看它们是不是在回应同一种需要、看两个都要是否装得下；实在打平，抛一次硬币，只听自己更怕失去哪一个；
- **记下这次选择**：写下愿意承担这个代价的理由，收进一张 **1080 × 1440 的取舍记录海报**，下载 PNG 或复制纯文本。

### English in one paragraph

**Wish List** is a zero-dependency, local-first trade-off ledger for people who want too many things at once. Instead of forcing subjective factors (instant joy, three-month regret, ease, goal alignment) into a fake-precise 0–10 score, it lays out what each wish really costs in **money, hours, and energy**, shows the total gap against your pool, what remains after choosing one option, which other wishes still fit alone with what's left, and a side-by-side comparison of any two options. A coin flip is offered only as a binary tie-breaker, and the final call is sealed into an exportable 1080 × 1440 **trade-off record**. It runs entirely in your browser (localStorage only), speaks **Chinese and English**, and needs no account, backend, build step or `npm install`.

## 为什么放弃打分 <a id="why"></a>

选择难，往往不是选项本身不好，而是**每个选项都在回应不同的需要**——成长、关系、物品、体验、事业、放松。只要资源有限，选一个就意味着放下另一个。旧版试过给「当下快乐 / 三个月后还值 / 省心 / 目标契合」打 1–10 分再加权排名，但这条路有几个绕不开的问题：

1. **不同的需要不可通约**：快乐、长期价值、省心、契合是不同性质的东西，硬压进同一个分数，只是在制造精确的错觉。
2. **主观预测不可靠**：「三个月后还值不值」是让现在的你猜三个月后的你，既不诚实，也不该由工具暗示能算准。
3. **二元取舍不需要基数分数**：真正让人停在原地的通常不是「五个里谁排第一」，而是「A 和 B 只能要一个」；把差额和代价摆出来就够了。
4. **问题的核心是相对付出**：不是「这个愿望值几分」，而是**我当前为它付出的时间、金钱、精力，相对于其他选择，值不值得**。

| 旧版 v1 · 愿望裁决所 | v2 · 愿望取舍账簿 |
| --- | --- |
| 四维主观自评 1–10 分、权重、综合分、实时预估分、排名 | 删除；只算可核对的三笔实账 |
| 10 / 10 / 10 与「三个月后还值」预测 | 删除；不预测未来感受 |
| 六十四卦「天意加持」 | 删除；二元打平只留一枚硬币 |
| 预算 + 精力 + 优先级 + 机会类型 | 资源池：钱、时间、精力 |
| 清单 / 矩阵 / 对比解释 | 成本账本 + 选后余量 + 机会成本 + 两两对照 |
| 「裁决书」按综合分盖章 | 「取舍记录」记下选择、理由与清楚放弃的选项 |

完整定义、公式与边界条件见 [`docs/ledger.md`](docs/ledger.md)。

## 效果图 · Showcase <a id="showcase"></a>

### 中英双语界面

<table>
  <tr>
    <td width="33%" align="center"><img src="docs/showcase/zh-home.svg" alt="Wish List 中文首页"><br><sub><b>中文首页</b> · 报章纸本 + 取舍账簿</sub></td>
    <td width="33%" align="center"><img src="docs/showcase/zh-ledger.svg" alt="Wish List 中文取舍账簿"><br><sub><b>资源盘与成本账本</b> · 总缺口、单项余量、机会成本</sub></td>
    <td width="33%" align="center"><img src="docs/showcase/zh-compare.svg" alt="Wish List 中文两两对照"><br><sub><b>两两对照</b> · 差额、不同需要、抛硬币打平</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/showcase/en-home.svg" alt="Wish List English home"><br><sub><b>English home</b> · editorial paper &amp; trade-off ledger</sub></td>
    <td align="center"><img src="docs/showcase/en-ledger.svg" alt="Wish List English trade-off ledger"><br><sub><b>Pool &amp; cost ledger</b> · total gap, what remains, what fits along</sub></td>
    <td align="center"><img src="docs/showcase/en-compare.svg" alt="Wish List English side-by-side comparison"><br><sub><b>Side by side</b> · deltas, different needs, coin tie-breaker</sub></td>
  </tr>
</table>

### 取舍记录海报 · Trade-off Records

<p align="center">
  <img src="docs/showcase/zh-certificate.svg" width="360" alt="Wish List 中文取舍记录海报">
  &nbsp;&nbsp;&nbsp;
  <img src="docs/showcase/en-certificate.svg" width="360" alt="Wish List English trade-off record poster">
</p>

> 由 Canvas 现场生成，1080 × 1440：为它付出的钱 / 时间 / 精力、选后余量、清楚放弃的其他愿望、当下的理由，以及一枚「取舍记录」印章。

### 移动端 · Mobile (390 px)

<p align="center">
  <img src="docs/showcase/zh-mobile-home.svg" width="230" alt="Wish List 中文移动端首页">
  &nbsp;&nbsp;
  <img src="docs/showcase/zh-mobile-wish-dialog.svg" width="230" alt="Wish List 中文移动端录入愿望">
  &nbsp;&nbsp;
  <img src="docs/showcase/en-mobile-home.svg" width="230" alt="Wish List English mobile home">
</p>

> 效果图按 1440 px 桌面视口与 390 px 移动视口实拍，并封装为内嵌 JPEG 的 SVG 以便在 GitHub README 中稳定展示；仓库展示素材在 `docs/showcase/`，原始 PNG 截图保存在本地 `docs/screenshots/`（不入库，避免仓库体积膨胀）。

## 功能一览 <a id="features"></a>

| 模块 | 能做什么 |
| --- | --- |
| 资源池 | 这段时间能用的钱（输入框 + 滑块，最高 ¥30,000）、能拿出来的时间（0–120 小时）、能承受的精力（1–20 格）；实时显示全选的总需求与缺口 |
| 愿望成本账本 | 增、删、改；6 类需要（体验 / 物品 / 成长 / 关系 / 事业 / 放松）、要花多少钱、要占多少小时、有多耗精力（1–5 格）以及可选的「它在回应什么需要」；不算分、不排名 |
| 选后余量 & 机会成本 | 每个愿望显示成本、占资源比例、折合每小时成本、选它之后还剩什么，并列出**剩余资源单独还装得下哪些别的愿望**；超支愿望明确标出缺哪项、缺多少 |
| 两两对照 | 最多选两个愿望并排：逐项成本、A−B 差额、每小时成本差、是否回应同一类需要、两个都要是否装得下；不同类需要会提醒你「它们在满足不同的东西，不必硬比出唯一赢家」 |
| 抛硬币打平 | 仅作为二元选择的 tie-breaker：硬币不替你决定，只帮你听见自己更怕失去哪一个；可以再抛一次 |
| 做出选择 | 「就选它」记下决定，可写一句愿意承担这个代价的理由（≤160 字）；超支愿望会在记录弹窗里先给出警告，但不阻止你选择 |
| 取舍记录 | 生成 1080 × 1440 海报记录：选择、类别、需要、为它付出、选后余量、清楚放弃的其他愿望、理由与日期；支持复制纯文本、保存 PNG、改主意 |
| 中英双语 | 一键切换 中 / EN：界面、示例愿望、提醒、对比、记录文本、海报、金额与日期格式全部同步；语言随存档持久化 |
| 本地存储 | 所有数据只写进当前浏览器的 `localStorage`（key `wish-list:v2`）；自动迁移 v1 旧存档；损坏存档安全回退示例；无账号、无后端、无网络请求 |
| 响应式 | 桌面双栏与移动端单栏；适配 1440 px 与 390 px 视口；对比区、弹窗、海报在手机上不横向溢出 |

### 界面速览

- **首屏**：主标题「不是选最好的。是看清，为它放弃什么。」（EN: *Not the best. Just see what it costs you.*）；右侧是带缓慢轨迹动画的「THE LEDGER」轨道图与「取舍账簿」印章；下方三格实时统计（候选愿望数、可用预算、可用时间）。
- **资源盘**：左侧填写钱、时间、精力；实时显示「全部 N 个愿望共需」以及超出多少；提供「恢复示例」「清空重写」。
- **取舍摘要**：如果全选装不下，直接说明至少要做取舍；如果装得下，说明每个都留得住，但多选仍要占用机会成本。
- **愿望清单**：每行显示类别、是否单独可行、它在回应的需要、钱 / 时间 / 精力、折合每小时、选后余量，以及「剩下资源单独还装得下谁」；配有「对比 A/B」「编辑」「删除」「就选它」。
- **两两对照**：同一张桌上并排 A / B 的完整成本、差额胶囊、折合每小时差、`同类需要 / 不同需要` 说明、两个都要是否装得下，以及抛硬币区域。
- **取舍记录**：报章头版风格的 1080 × 1440 海报——标题「取舍记录 / TRADE-OFF RECORD」、选择、类别、需要、三栏成本、剩余资源、放弃清单、理由、朱砂印章与落款日期；可下载 PNG 或复制纯文本。
- **为什么这样想**：六张理论卡片（双趋冲突、机会成本、有限理性、选择过载、心理账户、偏好建构）与「我们拿掉了什么」说明，不输出综合分、排名和三个月后的预测。

## 中英双语（ZH / EN） <a id="bilingual"></a>

页头右上角的 **`中 / EN`** 是真正的双语切换，不是只翻译按钮：

| 范围 | 中文 | English | 实现位置 |
| --- | --- | --- | --- |
| 静态界面、导航、表单、弹窗、toast | ✓ | ✓ | `src/i18n.js`（`data-i18n*` 属性驱动） |
| 账本摘要、愿望行、对比、抛硬币、选择提示 | ✓ | ✓ | `src/app.js` + `src/i18n.js` |
| 类别、示例愿望标题与需要、记录文案 | ✓ | ✓ | `src/copy.js` |
| 取舍记录纯文本、下载文件名、日期 / 金额格式 | ✓ | ✓ | `src/ledger.js`、`src/format.js`、`src/copy.js` |
| 1080 × 1440 取舍记录海报（含英文断词换行） | ✓ | ✓ | `src/poster.js` + `src/copy.js` |

- **切换语言不改数字**：所有成本、余量、差额、对比槽位与最终选择都不变，只改变解释语言。
- **用户写的愿望永不翻译**：只有内置示例愿望提供英文标题与英文需要；你自己输入的愿望与理由保持原文。
- **无中文残留**：英文模式下界面、记录文本与海报均经过自动化测试与浏览器实测检查（装饰印章 `.brand-seal` 的「愿」为品牌符号）。
- **持久化与回退**：语言随 `wish-list:v2` 存档保存；新用户按 `navigator.language` 在 `zh` / `en` 间选择，非法值安全回退 `zh`。
- **切换不断操作**：弹窗打开、对比进行中或记录海报打开时切换语言，内容与海报即时更新，不丢失当前输入。

## 取舍模型速览

完整定义、边界条件与示例演算见 [`docs/ledger.md`](docs/ledger.md)。

```text
资源池 R = { 钱 B, 时间 H, 精力 E }
愿望成本 cᵢ = { 钱 mᵢ, 时间 hᵢ, 精力 eᵢ }

总需求 T = Σ cᵢ                         缺口 = max(0, T − R)
选后余量 = R − cᵢ                       折合每小时 = mᵢ ÷ hᵢ（hᵢ = 0 时为空）
机会成本 fitsAlong(i) = { j ≠ i | cⱼ 单独装得下 R − cᵢ }
两两对照：Δ = c_A − c_B；两个都要是否装得下由 c_A + c_B 与 R 判定
```

- **不输出**：综合分、排名、权重、三个月后的预测、天意卦象。
- **占比与除零**：资源为 0 时占比记为 `Over budget` / `超预算` 或 0，不产生 `NaN`；零时间愿望不硬算每小时成本。
- **超支**：仍然保留在清单里并如实显示缺多少；点「就选它」时会在记录弹窗里先显示超支警告，但不会阻止你记下选择。
- **硬币**：只是一个二元打平；结果不参与任何计算。

默认资源（`¥8,000 · 40 h · 10 格精力`）下的示例账本：

| 愿望 | 类别 | 钱 | 时间 | 精力 | 选中后剩余 | 剩余资源单独还装得下 |
| --- | --- | ---: | ---: | ---: | --- | --- |
| 报一门摄影进阶课 | 成长 | ¥2,200 | 24 h | 3 | ¥5,800 · 16 h · 7 格 | 换一把人体工学椅 |
| 和好友来一次周末露营 | 关系 | ¥1,800 | 18 h | 2 | ¥6,200 · 22 h · 8 格 | 换一把人体工学椅 |
| 换一把人体工学椅 | 物品 | ¥2,599 | 1 h | 1 | ¥5,401 · 39 h · 9 格 | 摄影课、周末露营 |
| 换一台新笔记本 | 物品 | ¥6,999 | 6 h | 2 | ¥1,001 · 34 h · 8 格 | 无 |
| 去冰岛看一次极光 | 体验 | ¥12,000 | 40 h | 4 | 超预算 ¥4,000 | — |

- **全选总需求**：¥25,598 / 89 h / 12 格；缺口 ¥17,598 / 49 h / 2 格。
- **摄影课 vs 露营**：A 比 B 多花 ¥400、多用 6 h、多耗 1 格；A 折合每小时便宜 ¥8；两者回应不同需要（成长 vs 关系）；两个都要会超时 2 h；两者选完都还装得下一把人体工学椅。

## 快速开始 <a id="quick-start"></a>

**不想本地装环境？** 直接打开在线版：<https://2243631751.github.io/Wish-List/>

本地运行要求：**Node.js 18+**（本项目在 Node 22 上开发与验证），无需 `npm install`，零运行时依赖。

```bash
git clone https://github.com/2243631751/Wish-List.git
cd Wish-List

npm start      # 启动静态服务器：http://127.0.0.1:4173
npm test       # 运行全部单元测试（node --test，15 项）
npm run check  # 对 9 个 JS / server 入口做 node --check 语法检查
```

- 换端口：`PORT=4174 npm start`（PowerShell 用 `$env:PORT=4174; npm start`）。
- 也可以直接用任意静态文件服务器托管项目根目录；由于使用原生 ES Modules，请通过 `http://` 访问，不要直接双击 `index.html`（`file://` 会被浏览器拦）。
- 首次打开自带 5 个示例愿望，可以直接改资源、改愿望、点「清空重写」或「恢复示例」。
- 部署到 GitHub Pages、Vercel、Netlify 或任意静态托管：发布整个仓库根目录即可，无需构建命令。

## 测试与质量 <a id="testing"></a>

```text
npm run check   # 9 个 JS / server 入口语法检查
npm test        # 15 / 15 通过：10 项取舍账簿 + 5 项双语 / 格式 / 覆盖率测试
```

- **取舍账簿测试**（`tests/ledger.test.mjs`）：示例总需求与缺口、单项余量 / 占比 / 每小时成本 / 机会成本 `fitsAlong`、零资源与零时间除零、两两对照差额与能否都要、对比槽位轮换、硬币、双语记录文本（英文无中文残留）、输入归一化与上限、示例双语标题、`localStorage` v2 读写与 v1 迁移（含损坏存档与引用清理）。
- **双语测试**（`tests/i18n.test.mjs`）：中英字典 key 双向对齐与全量翻译、HTML 与 `app.js` 引用的所有 key 存在、变量插值与非法语言回退、类别 / 海报 / 记录文案无缺失、金额 / 带符号金额 / 日期本地化。
- **真实浏览器验收**（Edge headless，桌面 1440 px + 移动 390 px）：初始加载、资源变更与总盘脉冲、空标题校验、增删改、对比替换 / 清空 / 恢复、抛硬币、超支警告、选择记录与 1080 × 1440 海报、PNG 下载、复制兜底、改主意确认、恢复示例、英文切换无中文残留、刷新持久化、移动端无横向溢出、空状态与恢复、无控制台错误与失败请求。

## 理论依据

Wish List 是一个帮你把取舍写清楚的**透明账本**，不是心理学实验软件，也不预测未来感受。每条设计对应一个经典决策研究：

| 机制 | 对应理论 | 文献 |
| --- | --- | --- |
| 双趋冲突：两个都想要但资源只够一个 | Approach–approach conflict | Lewin, 1935 |
| 机会成本：真正的代价是被放弃的那个 | Opportunity cost | Bastiat, 1850；Buchanan, 1969 |
| 满意化：看清关键取舍后选一个足够好的就停 | Satisficing / bounded rationality | Simon, 1956 |
| 两两对照：选项太多时减少同时比较的数量 | Choice overload | Iyengar & Lepper, 2000 |
| 先看总盘再看单项 | Mental accounting | Thaler, 1985, 1999 |
| 偏好建构：并排比较时偏好才清晰 | Preference construction | Slovic, 1995 |

## 数据流

```mermaid
flowchart LR
  A["资源池：钱 / 时间 / 精力"] --> C["analyzePool 取舍账簿"]
  B["愿望：类别 / 钱 / 小时 / 精力 / 需要"] --> C
  L["语言：zh / en"] --> C
  C --> D["总需求 · 缺口 · 选后余量 · 机会成本 fitsAlong"]
  C --> E["comparePair 两两对照"]
  E --> F["硬币二元打平"]
  D --> G["就选它 → 取舍记录海报 / 纯文本"]
  F --> G
  G --> H[("localStorage · wish-list:v2")]
  D --> H
  E --> H
```

## 项目结构

```text
Wish-List/
├── index.html                 # 页面结构、弹窗、理论说明、语言切换器、内联 SVG 图标
├── styles/main.css            # 设计令牌、纸本 + 朱砂视觉、v2 账本 / 对比 / 弹窗样式、响应式
├── src/
│   ├── app.js                 # 状态、事件、渲染、弹窗、语言切换、海报下载、剪贴板兜底
│   ├── ledger.js              # 取舍账簿引擎：总需求、缺口、余量、机会成本、两两对照、记录文本
│   ├── copy.js                # 双语领域文案：类别、示例标题 / 需要、记录与海报文案
│   ├── i18n.js                # 界面双语字典、DOM 翻译器与 key 覆盖工具
│   ├── poster.js              # 1080×1440 取舍记录 Canvas 海报与 PNG 导出
│   ├── sample-data.js         # 默认资源、5 条示例愿望、初始状态与默认草稿
│   ├── storage.js             # localStorage v2 读写、v1 迁移、语言检测与容错
│   └── format.js              # 金额、带符号金额、百分比、日期、截断的本地化格式化
├── tests/
│   ├── ledger.test.mjs        # 10 项取舍账簿 / 对比 / 持久化测试
│   └── i18n.test.mjs          # 5 项双语、格式与覆盖率测试
├── server.mjs                 # Node 内置静态服务器（127.0.0.1:4173，防目录穿越）
├── docs/
│   ├── ledger.md              # 取舍模型：输入、公式、机会成本、边界与示例演算
│   ├── zine-motion.svg        # Zine 风格动效主视觉（纯 SVG + CSS，约 2 秒入场后静止）
│   ├── zine-poster.svg        # 同款静态海报（社交预览 / 动效降级）
│   ├── showcase/              # README 用中英文桌面 / 移动 / 海报效果图（内嵌 JPEG 的 SVG 封装）
│   └── screenshots/           # 本地原始 PNG 截图（不随仓库提交）
├── assets/favicon.svg
├── package.json               # type: module；start / test / check 三个脚本
├── LICENSE                    # MIT
└── .gitignore
```

## Zine 动效设计

动效遵循「纸片动，版式不动」的克制原则（默认约 2.2 秒入场，随后静止；支持 `prefers-reduced-motion`）：

1. 黄色标签胶带滑入，大标题「YOU CAN'T HAVE IT ALL. SEE WHAT IT COSTS.」逐行从下方落位；文字、数字与网格全程锁定，不做漂浮或镜头推拉。
2. 三张愿望卡片（#02 露营、#03 人体工学椅、#01 摄影课）从右上方向内聚拢，像亲手把成本卡片按在纸面上——头版卡片只展示真实成本：`¥2,200 · 24 h · 3 energy pts`、选后还剩 `¥5,800 · 16h · 7 pts`、以及「STILL FITS: CHAIR」。
3. 朱砂马克笔划出下划线；四角星弹出；「取舍记录」印章从 1.46 倍按入并轻微回弹，伴随一圈虚线印痕。
4. 底部黑色刊物条与红色 `★ STAR THE REPO` 贴纸最后到位；此后画面完全静止。

直接查看：[`docs/zine-motion.svg`](docs/zine-motion.svg)（动效） · [`docs/zine-poster.svg`](docs/zine-poster.svg)（静态）。

## 已知边界

- 机会成本的 `fitsAlong` 只检查「剩余资源是否单独装得下另一个愿望」，不枚举所有组合，也不解背包最优解——这是为了让每个数字都能一眼核对、不重新制造黑箱。
- 精力格（资源池 1–20 格、愿望 1–5 格）是你对自己主观消耗的粗粒度估计，不是生理学单位。
- 取舍账簿不是财务、心理或医疗建议；它不替你判断什么值得，只把代价与余量摊开，帮你看清之后再选。
- 单机本地存储，没有云同步、多端协作、账号或分享链接；清理浏览器数据会丢失记录。当前固定人民币 `¥` 展示，仅支持中 / 英双语。
- 用户自己输入的愿望标题、需要与理由保持原文，不做机器翻译。

## 参与贡献 · Contributing

- 发现 Bug 或有新想法：直接开 [Issue](https://github.com/2243631751/Wish-List/issues)，带上你的资源池设定与预期行为。
- 想改代码：Fork → 新建分支 → 保持零运行时依赖与零构建 → `npm run check && npm test` 全绿后提 PR。
- 欢迎贡献：更多语言（`src/i18n.js` / `src/copy.js` 按 key 对齐即可）、货币切换、JSON 导入 / 导出、可分享的只读取舍记录、更易读的移动端排版。
- 如果 Wish List 帮你少纠结了一次，点个 ⭐ **Star** 就是最好的投票，也能让更多正在纠结的人看到它。

## 参考文献

1. Lewin, K. (1935). *A Dynamic Theory of Personality*. McGraw-Hill.
2. Bastiat, F. (1850). *What Is Seen and What Is Not Seen*. In *Economic Sophisms*.
3. Buchanan, J. M. (1969). *Cost and Choice: An Inquiry in Economic Theory*. Markham.
4. Simon, H. A. (1956). Rational choice and the structure of the environment. *Psychological Review*, 63(2), 129–138.
5. Thaler, R. (1985). Mental accounting and consumer choice. *Marketing Science*, 4(3), 199–214.
6. Thaler, R. H. (1999). Mental accounting matters. *Journal of Behavioral Decision Making*, 12(3), 183–206.
7. Iyengar, S. S., & Lepper, M. R. (2000). When choice is demotivating: Can one desire too much of a good thing? *Journal of Personality and Social Psychology*, 79(6), 995–1006.
8. Slovic, P. (1995). The construction of preference. *American Psychologist*, 50(5), 364–371.

## License

[MIT](LICENSE) © 2026 Ezreveal