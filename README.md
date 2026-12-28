<div align="center">

# Wish List v3 · First-principles Decision Deck / 选择困难决策舱

**别再加权。让约束替你选。**  
*Stop weighting. Let constraints choose.*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-online-cf3b22?style=flat-square)](https://2243631751.github.io/Wish-List/)
[![Version](https://img.shields.io/badge/version-3.0.0-cf3b22?style=flat-square)](https://github.com/2243631751/Wish-List/releases/tag/v3.0.0)
[![Tests](https://img.shields.io/badge/tests-45%20passing-2d5447?style=flat-square)](#testing)
[![Dependencies](https://img.shields.io/badge/dependencies-0-2d5447?style=flat-square)](#quick-start)
[![Bilingual](https://img.shields.io/badge/UI-ZH%20%7C%20EN-b3862d?style=flat-square)](#bilingual)
[![Oracle](https://img.shields.io/badge/oracle-optional%20%C2%B7%20off%20by%20default-6b4f2a?style=flat-square)](#oracle)
[![License](https://img.shields.io/badge/license-MIT-191714?style=flat-square)](#license)

[**▶ 在线体验 Live Demo**](https://2243631751.github.io/Wish-List/) · [为什么有效](#why) · [效果图](#showcase) · [四步决策舱](#how) · [决策模型](docs/decision-model.md) · [可选问卦](#oracle) · [中英双语](#bilingual) · [快速开始](#quick-start) · [提交 Issue](https://github.com/2243631751/Wish-List/issues)

</div>

![Wish List v3 首页 · 别再加权，让约束替你选](docs/showcase/zh-v3-home.svg)

> **选择困难不是性格缺陷**，而是三件事同时没做完：约束没算清、二元取舍没做完、对不确定性的恐惧没有被安放。  
> Wish List 不再给「当下快乐 / 三个月后是否还值 / 省心 / 目标契合」打 1–10 分，而是只做四件事：**算清资源 → 筛掉装不下的 → 逼出二选一 → 签下可执行、可止损、可复盘的合约**。  
> 需要时，你也可以主动开启一份**默认关闭**的「可选问卦」：先读条款并明确同意，再填写出生年月日（时间可选），按四柱八字与《梅花易数》排盘起卦——只作另一面镜子，不参与决策计算。

---

## 为什么 v3 有效 <a id="why"></a>

**核心问题不是「给这个愿望打几分」，而是「我当前为这个愿望付出的时间、金钱、精力，相对于其他选择，是否值得？」**

主观感受不可通约，也不该被伪装成精确数字。v3 沿用并重构 v2 的资源取舍模型，把每条判断落到你能自己核对的实账上：

| 常见卡点 | v3 的机制 | 为什么有效 |
| --- | --- | --- |
| 「我到底有多少预算和时间？」 | **约束舱**：总预算 − 安全垫 = 可支配池；另加可投入时间与精力（1–5 格） | 先把物理约束摆上桌，同一份资源只能花一次 |
| 「全选装不装得下？差多少？」 | **筛选**：逐项算总需求与缺口，只显示非零缺口；同类别被支配提醒 | 装不下的愿望直接出局，不浪费注意力；只提醒，不替用户淘汰 |
| 「五个都想要，不知道先选谁」 | **二元对决擂台**：N 个可行候选择恰好 N−1 场 A/B 对决 | 把多选一拆成一串二选一，强制暴露真实偏好 |
| 「A 和 B 到底差在哪？」 | **对照读数**：钱 / 时间 / 精力差额、每小时单价差、同需要提醒、两个都要还差什么、选后还能装下谁 | 用相对付出与机会成本代替主观打分 |
| 「我怕选了后悔」 | **决策合约**：试跑 / 止损信号 / 复盘日期 / 理由；可改主意、可归档、可导出 1080×1440 海报 | 用最小可逆试跑与提前约定的纠偏时点应对不确定性 |

> 没有 1–10 分、没有权重、没有综合分、没有排名、没有「实时预估分」。**NO FAKE SCORES.**

### English in one paragraph

**Wish List v3** is a zero-dependency, local-first **First-principles Decision Deck** for people who want too many things at once. Instead of forcing subjective factors into a fake-precise 0–10 score, it runs a four-step loop: **constraints** (spendable money = budget − safety reserve, hours, energy) → **cut** what cannot fit (feasibility, gap, dominance hints) → **duel** (a king-of-the-hill bracket that turns N feasible candidates into exactly N−1 A/B choices, with money/time/energy deltas, hourly-rate differences, post-choice opportunity cost and a coin tie-breaker) → **contract** (probe-first or commit, kill signal, review date, frozen snapshot, review log, and an exportable 1080 × 1440 contract poster). An **optional oracle is off by default**: after explicit consent to the terms, enter a birth date (time optional) to cast Four Pillars (Bazi) and a classical *Mei Hua Yi Shu* year–month–day–hour reading — it never scores, never changes numbers, and never leaves your browser. Full **Chinese / English** UI, no account, no backend, no build step, no `npm install`.

完整公式、状态机与 API 见 [`docs/decision-model.md`](docs/decision-model.md)。

---

## 四步决策舱 <a id="how"></a>

```mermaid
flowchart LR
  A["01 约束\n预算 − 安全垫 · 时间 · 精力"] --> B["02 筛选\n可行 / 超高 / 缺口 / 被支配提醒"]
  B --> C["03 对决\nN 候选 · N−1 场 A/B 擂台"]
  C --> D["04 合约\n试跑 / 止损 / 复盘 / 归档"]
  D -->|"改主意"| C
```

1. **约束**：填入总预算、安全垫（不动用的保命钱 / 下月房租）、可投入时间与可承受精力。实时得到可支配池、全部候选总需求与缺口。
2. **筛选**：装得下才进入对决池；超出项自动出局并说明差在哪；同类别中如果有一个愿望三项都不更贵、至少一项更省，只给「被支配」提醒。
3. **对决**：可行候选择按「擂主守擂」一对一。每场只做一个 A/B 选择；读数展示差额与每小时付出差、两者是否回应同一种需要、两个都要是否装得下、选 A 或 B 后剩余资源还单独装得下谁。实在打平，可抛一次硬币，听自己更怕失去哪一个。
4. **合约**：为胜者选择「先试跑」或「直接执行」，写下最小试跑、止损信号、理由与复盘日期（默认 30 天后）。签下即冻结标题、三项成本、选后余量、放弃项与对决路径；之后改清单不会篡改历史。到期给出复盘提醒，可「完成复盘」或「改主意」归档重开。

**示例数据（打开即见）**：预算 ¥8,000 / 安全垫 ¥0 / 40 小时 / 5 格精力；5 个示例愿望总需求 ¥38,100 · 89 小时 · 12 格 → 缺口 ¥30,100 · 49 小时 · 7 格；4 个装得下，去冰岛看极光因预算出局，需 3 场对决。一条演示路径：摄影课 vs 露营 → 工学椅 vs 摄影课 → 工学椅 vs 笔记本 → 冠军「换一把人体工学椅」。

---

## 效果图 · Showcase <a id="showcase"></a>

> 以下均为 v3 实拍截图（Edge 桌面 1440×1000、移动 390×844 @2x），未做后期合成；中文与英文界面均来自同一套字典与组件。展示图以「内嵌 JPEG 的 SVG」形式放在 `docs/showcase/`，原始 PNG 保存在本地 `docs/screenshots/`（不入库，避免仓库体积膨胀）。

### 首页与决策舱

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/showcase/zh-v3-home.svg" alt="Wish List v3 中文首页：别再加权，让约束替你选"><br><sub><b>中文首页</b> · 第一性原理宣言、4 个实时指标、决策循环示意卡</sub></td>
    <td width="50%" align="center"><img src="docs/showcase/zh-v3-console.svg" alt="Wish List v3 决策舱：资源池、阶段轨道、A/B 二元对决"><br><sub><b>决策舱</b> · 资源池 + 阶段轨道 + A/B 对决 + 差额与选后余量</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/showcase/en-v3-home.svg" alt="Wish List v3 English home: Stop weighting. Let constraints choose."><br><sub><b>English home</b> · 同一模型、同一版式，标题与示意卡全英文</sub></td>
    <td width="50%" align="center"><img src="docs/showcase/zh-v3-duel.svg" alt="Wish List v3 对决完成：冠军卡与出局条"><br><sub><b>对决完成</b> · 3 场二元选择后的冠军卡、出局条与余量</sub></td>
  </tr>
</table>

### 决策合约与海报

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/showcase/zh-v3-contract.svg" alt="Wish List v3 已签署的中文决策合约"><br><sub><b>已签合约</b> · 已签署 / 试跑中 / 试跑动作 / 止损信号 / 复盘日期</sub></td>
    <td width="50%" align="center"><img src="docs/showcase/en-v3-contract.svg" alt="Wish List v3 已签署的英文决策合约"><br><sub><b>English contract</b> · 冻结快照中的内置示例标题同步译为英文</sub></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/showcase/zh-v3-poster.svg" width="420" alt="Wish List v3 导出的 1080×1440 决策合约海报"><br><sub><b>合约海报</b> · 由 Canvas 现场生成 1080×1440 PNG：三项成本、选后余量、清楚放弃项、止损与复盘日、朱砂印章</sub></td>
  </tr>
</table>

### 可选问卦 · 先条款，后生辰，默认关闭 <a id="oracle"></a>

<table>
  <tr>
    <td width="25%" align="center"><img src="docs/showcase/zh-v3-oracle-locked.svg" alt="问卦默认关闭的锁定卡"><br><sub><b>① 默认关闭</b> · 没有出生输入框</sub></td>
    <td width="25%" align="center"><img src="docs/showcase/zh-v3-oracle-terms.svg" alt="问卦条款弹窗：五项条款，未勾选前同意按钮禁用"><br><sub><b>② 先读条款</b> · 未勾选同意前按钮禁用</sub></td>
    <td width="25%" align="center"><img src="docs/showcase/zh-v3-oracle-birth.svg" alt="出生信息弹窗：公历日期必填，时间可选"><br><sub><b>③ 再填生辰</b> · 日期必填、时间可选、只存本机</sub></td>
    <td width="25%" align="center"><img src="docs/showcase/zh-v3-oracle-reading.svg" alt="四柱八字与梅花易数排盘结果"><br><sub><b>④ 正统规则排盘</b> · 四柱 + 五行明字 + 本卦 / 互卦 / 变卦</sub></td>
  </tr>
</table>

### 移动端 · Mobile (390 px)

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/showcase/zh-v3-mobile-home.svg" width="300" alt="Wish List v3 移动端首页"><br><sub><b>移动端首页</b> · 2×2 指标、无横向溢出</sub></td>
    <td width="50%" align="center"><img src="docs/showcase/zh-v3-mobile-duel.svg" width="300" alt="Wish List v3 移动端对决"><br><sub><b>移动端对决</b> · 选项卡纵向堆叠、时间单价整行展示不截断</sub></td>
  </tr>
</table>

---

## 中英双语（ZH / EN） <a id="bilingual"></a>

- 右上角「中 / EN」一键切换；`<html lang>`、`document.title`、按钮、标签、错误提示、确认弹窗、复盘横幅、海报与复制文本全部跟随切换。
- v3 字典 `src/v3-i18n.js` 中英各 286 个 key 一一对齐，插值变量一致；静态 HTML 的 `data-t` 与 `data-i18n` 由测试保障覆盖，不残留硬编码中文。
- 内置示例愿望在界面、合约快照与海报中按当前语言展示标题；用户自己写的标题、试跑与理由保持原文，不会被机器翻译篡改。
- 金额、日期、相对天数按语言格式化；旧问卦弹窗继续使用 `src/i18n.js`，中英文均可用。

---

## 可选问卦：四柱八字 + 梅花易数 <a id="oracle"></a>

> 传统民俗文化参考，不是科学预测；不参与资源计算、不改变对决结果、不替你做决定。

**开启流程（版本闸门 `DIVINATION_TERMS_VERSION = '1.0'`）**

1. **默认关闭**：页面只显示锁定卡与「查看条款并开启」，不存在出生信息表单。
2. **先过条款**：弹窗列出性质与边界、排盘与推演规则、数据与隐私、自愿开启与撤回、年龄与责任五条；未勾选同意前「同意并开启」禁用。
3. **同意后再填生辰**：出生日期必填（公历 1900-01-31 至今天），出生时间可选；未填时辰只排年、月、日三柱，起卦时支以「问卦时刻」补足并在结果中标注。
4. **正统规则，不随机抽卦**：
   - **四柱**：年柱以立春为界、月柱按十二节令、日柱子初（23:00）换日、时柱用五鼠遁、纳音按六十甲子、五行只统计四柱明字；年柱与月柱的节气交接按北京时间（UTC+8）近似推算，交界时辰提示以专业万年历复核。
   - **梅花易数**：按年月日时起卦（年支数 + 农历月 + 农历日取上卦，再加时支数取下卦，总数取动爻），给出本卦、互卦、变卦、动爻爻辞与体用生克解读。
5. **只存本机，可随时撤回**：生辰与起卦时间仅存 `localStorage`（`wish-list:v3`），不上传、不追踪、不询问姓名/性别/联系方式；「关闭并清除」需二次确认并立即清空授权与生辰。

示例：公历 `1998-05-20 08:30` → 农历戊寅年四月廿五 → 四柱 `戊寅 · 丁巳 · 丁卯 · 甲辰`（日主丁火，明字缺金、水）→ 年月日时起卦得本卦地风升（46）、互卦雷泽归妹（54）、变卦地天泰（11），变爻初六。历法口径、公式与更多测试向量见 [`docs/divination.md`](docs/divination.md)。

---

## 快速开始 <a id="quick-start"></a>

零依赖、零构建、无后端、无账号；所有数据只保存在当前浏览器。

```bash
# 推荐：本地静态服务器（项目使用原生 ES Modules，不能直接 file:// 双击打开）
node server.mjs
# 打开 http://127.0.0.1:4173/

# 或者任意静态服务器
python -m http.server 4173
# 打开 http://127.0.0.1:4173/
```

在线版部署在 GitHub Pages：[https://2243631751.github.io/Wish-List/](https://2243631751.github.io/Wish-List/)（纯静态，无跟踪脚本、无外部字体/CDN 请求）。

### 常用操作

- **新增 / 编辑 / 搁置 / 删除愿望**：写清标题、类别、钱、小时、精力（1–5 格）、门型（双向门 / 可试跑 / 锁死门）与可选试跑动作；搁置的愿望不计入总需求与对决池，但保留在清单里。
- **调整资源**：改预算、安全垫、时间、精力后立即重算；若已打入部分对决且前缀仍有效，会保留进度而不是无脑重开。
- **对决**：每场只选 A 或 B；点中间硬币只用于打平破局；已签合约后对决锁定。
- **导出**：签署后可生成 1080×1440 PNG 合约海报，或复制纯文本合约；剪贴板 API 不可用时会回退到手写复制弹窗（可全选复制）。
- **隐私**：清空浏览器站点数据即彻底清除；「恢复示例」会重置愿望、对决、合约以及问卦授权与生辰；「清空重来」只清空愿望、对决与合约，保留问卦授权（要清除问卦数据请在结果页点「关闭并清除」）。

---

## 测试与质量 <a id="testing"></a>

```bash
npm run check   # 对全部源码执行 node --check 语法检查
npm test        # Node 内置测试运行器，45 项全部通过
```

| 测试文件 | 数量 | 覆盖重点 |
| --- | --- | --- |
| `tests/decision.test.mjs` | 16 | 资源归一化、可行性、每小时付出、示例数据、池分析、被支配提醒、机会成本、二元洞察、擂台与边界、持续同步、日期、复盘状态、合约校验与冻结 |
| `tests/storage.test.mjs` | 9 | v3 往返、损坏回退、归一化、v2/v1 迁移、v3 优先级、问卦隐私闸门、独立示例副本 |
| `tests/i18n.test.mjs` | 7 | 中英 key 与变量对齐、`translateV3` 回退、静态 HTML 与 app.js key 覆盖、旧问卦字典、文案与格式化 |
| `tests/poster.test.mjs` | 5 | 合约纯文本中英文、占位文案、文件名清洗、假 Canvas 1080×1440 绘制 |
| `tests/divination.test.mjs` | 8 | 农历换算、出生校验、四柱、时辰不详降级、梅花易数、时支补足、64 卦数据完整性 |

此外，v3 在开发期用真实 Edge（headless CDP，1440 px + 390 px）跑通 **95 项端到端断言、0 控制台错误**：首屏指标、语言切换（含示意卡和已签合约标题翻译）、新增/编辑/搁置/删除、预算与安全垫边界、三场对决完整路径、试跑校验、签署、海报导出（1080×1440 PNG）、复制降级、改主意归档、刷新持久化、问卦默认关闭→条款→出生→四柱与卦象、移动端无横向溢出、v2 存档迁移。验收脚本在本地 `scripts/.capture/verify-v3.mjs`（已 gitignore，不随仓库分发）。

---

## 项目结构

```text
Wish List/
├── index.html               # 单页结构：决策舱 / 候选清单 / 决策合约 / 第一性原理 / 可选问卦
├── server.mjs               # 零依赖本地静态服务器（仅开发/本地体验用）
├── styles/
│   ├── main.css             # v3 纸本工程图 + 黑色顶栏 + 深色方法区 + 响应式
│   └── oracle.css           # 问卦专属样式（借用 v2 纸本卡片语言）
├── src/
│   ├── app.js               # 渲染与交互、合约弹窗、问卦挂载、事件绑定
│   ├── decision.js          # 纯函数决策引擎：约束/筛选/机会成本/擂台/复盘/合约
│   ├── storage.js           # localStorage v3 + v2/v1 迁移 + 问卦授权版本闸门
│   ├── v3-i18n.js           # v3 中英字典（各 286 key）与翻译器
│   ├── poster.js            # 合约纯文本 + 1080×1440 Canvas 合约海报
│   ├── sample-data.js       # 示例资源池、示例愿望、初始状态
│   ├── copy.js              # 类别、示例翻译与冻结快照显示辅助
│   ├── format.js            # 金额/日期格式化
│   ├── divination.js        # 农历、四柱八字、梅花易数纯函数
│   ├── iching-data.js       # 64 卦数据（CC BY 4.0，见下）
│   └── i18n.js              # 旧问卦弹窗中英字典
├── tests/                   # 45 项 Node 单元测试
├── docs/
│   ├── decision-model.md    # v3 模型、公式、状态与版本对比
│   ├── divination.md        # 问卦条款、历法口径、起卦公式与验算例
│   └── showcase/            # 内嵌 JPEG 的 SVG 展示素材（README 稳定引用）
├── package.json             # 无依赖；仅 scripts 与元数据
└── LICENSE                  # MIT
```

---

## 设计原则与理论依据

- **第一性原理**：选择困难 = 约束不清 + 二元取舍未完成 + 不确定性未兜底；所以产品只做「约束 → 淘汰 → 决胜 → 合约」四个不可再省的动作。
- **第二性原理（系统性创新）**：不优化「打分算法」，而是重构整个决策回路——资源池、擂台、合约、复盘与存储迁移是一个整体；UI、文档、问卦版本闸门、中英字典都围绕同一模型。
- **未来视角**：不预测「三个月后会不会后悔」，而是在当下提前约定复盘日期、止损信号与退出路径；把未来的纠偏权保留给未来的自己。
- **韧性**：默认选择最小可逆试跑（双向门 / 可试跑先走 99 元体验课）；承认会改主意，所以有「改主意」归档与历史日志，而不是假装一次选对。

| 机制 | 对应理论 | 文献 |
| --- | --- | --- |
| 双趋冲突：两个都想要但资源只够一个 | Approach–approach conflict | Lewin, 1935 |
| 机会成本：真正的代价是被放弃的那个 | Opportunity cost | Bastiat, 1850；Buchanan, 1969 |
| 满意化：看清关键取舍后选一个足够好的就停 | Satisficing / bounded rationality | Simon, 1956 |
| 两两对照：选项太多时减少同时比较的数量 | Choice overload | Iyengar & Lepper, 2000 |
| 先看总盘再看单项 | Mental accounting | Thaler, 1985, 1999 |
| 偏好建构：并排比较时偏好才清晰 | Preference construction | Slovic, 1995 |

---

## 已知边界

- v3 以单一币种 `¥` 计（不做汇率换算）；精力是主观容量，统一为 1–5 格，不跨人比较。
- 存储仅限当前浏览器 `localStorage`；换浏览器或清站点数据会丢失，暂未做 JSON 导入 / 导出。
- 合约海报与纯文本导出是本地生成；不提供云端同步或账号系统。
- 问卦依赖内置农历表（支持公历 1900-01-31 至 2100 年）与北京时间节气近似，不校正历史夏令时；不提供真太阳时、藏干十神、大运流年等进阶排盘。
- 问卦不构成投资、医疗、法律、婚恋、职业等专业意见；重大决定请回到事实与你的价值排序。
- 公用电脑上使用问卦后，请在结果页点「关闭并清除」（需二次确认）；仅关闭页面不会撤销本机同意记录与生辰。

---

## 参与贡献 · Contributing

- 发现 Bug 或有新想法：直接开 [Issue](https://github.com/2243631751/Wish-List/issues)，带上你的资源池设定、复现步骤与预期行为。
- 想改代码：Fork → 新建分支 → 保持零运行时依赖与零构建 → `npm run check && npm test` 全绿后提 PR。
- 欢迎贡献：更多语言（`src/v3-i18n.js` 按 key 对齐）、货币切换、JSON 导入 / 导出、可分享的只读合约、更易读的移动端排版、问卦历法校验（真太阳时 / 藏干十神等请附权威对照表与测试向量）。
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
9. 邵雍（传）.《梅花易数》. 年月日时起卦、互卦、变卦与体用生克规则依据。
10. *The Ask Yi I Ching* — 64 卦英文卦辞与爻辞数据，translated by manpo（[askyi.app](https://askyi.app)），来源 [`manpoai/ask-yi-i-ching/data/iching.json`](https://github.com/manpoai/ask-yi-i-ching)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可使用；本地数据注释与 [`docs/divination.md`](docs/divination.md) 均保留署名。

## License

- **本项目代码与原创文档、视觉素材**：[MIT](LICENSE) © 2026 Ezreveal
- **`src/iching-data.js` 中的 64 卦卦辞 / 爻辞及英文译文**：来自 *The Ask Yi I Ching*（translated by manpo, askyi.app），按 **CC BY 4.0** 许可使用；再分发时请保留署名与许可说明。