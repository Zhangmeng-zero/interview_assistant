# 吉卜力风格 · 求职面试助手（桌面版）设计规范

> 手绘的天空与草地，暖到发甜的绿，一切都慢半拍——但表格要能一眼读完。

**Theme:** light ｜ **Platform:** Desktop Web（≥1280px 优先）｜ **Version:** 2.0（项目适配版）

本文是吉卜力风格在「求职面试助手」这个具体产品上的落地规范。风格本身不变，改动集中在三件事：**中文能正常显示**、**桌面后台的信息密度**、**动效收敛**。

---

## 0. 本次改动一览

| # | 原始写法 | 现写法 | 为什么改 |
|---|---|---|---|
| 1 | Quicksand 为「全站唯一字体」 | Quicksand 只负责拉丁字母与数字，中文显式交给 Noto Sans SC | Quicksand 没有中文字形，中文会 fallback 到任意系统字体，圆润感整段丢失 |
| 2 | 中文也吃 Quicksand 的 600 字重 | 中文只用 400 / 500 / 700，禁止 600 | Noto Sans SC 没有 600 字重，浏览器会合成假粗体，边缘发虚 |
| 3 | display 48px | 页面标题 28px、display 32px | 后台不是落地页，48px 会把首屏吃掉 |
| 4 | hover 旋转 0.8° + 放大 1.01 | 只做 2px 上浮 + 阴影，禁止旋转 | 桌面鼠标扫过密集列表时，旋转会让整片内容抖动 |
| 5 | 过渡 500–700ms | 交互反馈 120–160ms，最长不超过 240ms | 后台是高频操作场景，慢动效会让人觉得卡 |
| 6 | 云层 60 秒漂移 | 云层静态，不做循环动画 | 常驻页面的无限动画只会耗电和分心 |
| 7 | 首屏满幅天空、区块间距 112px | 顶部 240px 天空 band、区块间距 32px | 侧边栏 + 主内容的后台布局，不能沿用落地页构图 |
| 8 | 无对比度要求 | 给出具体对比度数值与禁用组合 | 白字压在 #7cb9a8 上只有 2.25:1，不可读 |

---

## 1. 定位与约束

- **产品**：面向求职者的面试助手，左侧导航 + 右侧主内容区，四大模块：首页仪表盘 / 岗位求职 / 面试题库 / 简历管理。
- **使用场景**：桌面浏览器，用户一天内会反复打开、扫读列表、填表，单次停留 10–30 分钟。
- **风格目标**：让人愿意停留，但**不能用氛围感换可读性**。凡是"好看但看不清、好看但点不准"的做法一律放弃。
- **优先级**：可读性 > 信息密度 > 风格质感。三者冲突时按此顺序取舍。

---

## 2. 字体

### 2.1 字体栈（必须逐字照抄）

```css
--font-sans:
  "Quicksand",            /* 只作用于拉丁字母与数字 */
  "Noto Sans SC",         /* 中文字形的主要来源 */
  "PingFang SC",          /* macOS 兜底 */
  "Microsoft YaHei",      /* Windows 兜底 */
  ui-sans-serif,
  system-ui,
  sans-serif;
```

**加载方式**：`Quicksand` 与 `Noto Sans SC` 各引一次，字重只取实际用到的 400/500/700。

```html
<link rel="stylesheet"
  href="https://miaoda.feishu.cn/fonts/css2?family=Quicksand:wght@400;500;700&family=Noto+Sans+SC:wght@400;500;700&display=swap">
```

### 2.2 中英分工

| 内容 | 字体 | 说明 |
|---|---|---|
| 中文正文、标题、按钮文案 | Noto Sans SC 400 / 500 / 700 | 600 不可用，见下方警告 |
| 英文单词、品牌名 | Quicksand 500 / 600 | 例如 App、Offer、PDF |
| 数字（数据卡、金额、时间） | Quicksand 600 + `font-variant-numeric: tabular-nums` | 等宽数字，纵向对齐才不会跳 |

> **警告**：`font-weight: 600` 会让中文落到合成粗体（假粗）。中文标题一律写 **700**，中文强调写 **500**，不要写 600。若整条样式表统一用 600，中文字会发虚、笔画粘连。

### 2.3 字号与行高（桌面）

| Role | 中文权重 | 字号 | 行高 | 字距 | 场景 |
|---|---|---|---|---|---|
| display | 700 | 32px | 1.3 | 0 | 天空 band 里的大标题 |
| h1 | 700 | 28px | 1.3 | 0 | 页面主标题 |
| h2 | 700 | 20px | 1.4 | 0 | 区块标题（「接下来」「历史版本」）|
| title | 500 | 16px | 1.5 | 0 | 卡片标题、列表主行 |
| body | 400 | 14px | 1.7 | 0 | 正文、说明文字 |
| small | 400 | 13px | 1.6 | 0 | 次要信息、时间、单位 |
| label | 500 | 12px | 1.5 | 0.06em | 全大写英文标签（如 `PENDING`）|
| metric | 600 | 30px | 1.2 | 0 | 仪表盘数字 |

- **中文不要负字距**。原文档的 `-0.01em` 是给拉丁文排的，中文会被压得挤在一起。
- 正文字号不要低于 **13px**，11–12px 的中文在 Windows 上会糊。
- 行高：连续段落 1.7，列表行 1.5，数据卡 1.2。

---

## 3. 颜色

### 3.1 色板

| Name | Value | Token | 用途 |
|---|---|---|---|
| Sage | `#7cb9a8` | `--color-sage` | **只用于图形**：渐变上半段、图标、进度条、描边 |
| Sage Deep | `#3f7266` | `--color-sage-deep` | 需要承载白字的底色（按钮、导航选中）|
| Sage Ink | `#2f6b5f` | `--color-sage-ink` | 奶油底上的链接与强调文字 |
| Cream | `#f4e4bc` | `--color-cream` | 卡片底、band 下半段 |
| Paper | `#fdf7e8` | `--color-paper` | 列表行、输入框底色 |
| Page | `#fbf5e6` | `--color-page` | 页面背景 |
| Warm Brown | `#5a4a3a` | `--color-warm-brown` | 全部正文与标题，替代纯黑 |
| Brown Soft | `#6b5947` | `--color-brown-soft` | 次要文字（时间、单位、说明）|
| Coral | `#e8a87c` | `--color-coral` | 暖色强调、徽标、进度右上段 |
| Sky Teal | `#85cdca` | `--color-sky-teal` | 天空渐变上半段、图形 |
| Rose Grey | `#c38d94` | `--color-rose-grey` | 极小面积点缀，不承载文字 |

### 3.2 对比度实测（WCAG AA 正文需 ≥ 4.5:1）

| 前景 / 背景 | 对比度 | 结论 |
|---|---|---|
| `#5a4a3a` / `#f4e4bc` | **6.74** | ✅ 正文 |
| `#5a4a3a` / `#fdf7e8` | **7.95** | ✅ 正文 |
| `#6b5947` / `#f4e4bc` | **4.97** | ✅ 次要文字 |
| `#2f6b5f` / `#f4e4bc` | **4.91** | ✅ 链接 |
| `#ffffff` / `#3f7266` | **5.51** | ✅ 按钮白字 |
| `#ffffff` / `#43806f` | **4.61** | ✅ 可用下限 |
| `#ffffff` / `#7cb9a8` | **2.25** | ❌ **禁止**，白字压浅绿完全不可读 |
| `#5a4a3a` 68% / `#f4e4bc` | **3.25** | ⚠️ 只可用于 ≥18px 粗体或纯装饰 |

**因此**：`--color-sage` 不能当按钮底色、不能当导航选中底色，也不能当文字色。需要绿色底 + 白字时用 `--color-sage-deep`。

### 3.3 渐变

- 天空：`linear-gradient(#87ceeb, #b4e4f5, #f4e4bc)`，**只用在顶部 band，高度 240px**。
- 卡片：`linear-gradient(135deg, rgba(253,247,232,.92), rgba(244,228,188,.9))`。
- 按钮：`linear-gradient(180deg, #85cdca, #3f7266)`（比原式更深一档，为了白字可读）。
- 禁止：彩虹渐变、渐变文字、渐变描边、彩色发光。

---

## 4. 布局与栅格

```
┌────────────┬──────────────────────────────────────┐
│ 侧边导航    │  天空 band（240px，渐变 + 静态云）      │
│ 240px      ├──────────────────────────────────────┤
│ sticky     │  内容区 max-width 880px，居中          │
│            │  padding 0 24px                      │
└────────────┴──────────────────────────────────────┘
```

| 项 | 值 | 说明 |
|---|---|---|
| 侧边栏宽 | 240px | `position: sticky; top: 0; height: 100vh` |
| 侧栏内边距 | 32px 16px | 品牌区在上，导航居中偏上，用户信息贴底 |
| 导航项 | 高 44px，圆角 999px，项间距 4px | 图标 20px + 文字 15px |
| 主内容最大宽 | 880px | 外层容器可到 1120px，正文栏收窄到 880 更易读 |
| 页面内边距 | 24px | 左右各 24px |
| 区块间距 | **32px** | 原文档 112px 只适合落地页 |
| 卡片内边距 | 24px（数据卡）/ 32px（内容卡）|  |
| 元素间距 | 16px | 列表行之间、表单控件之间 |
| 基准单位 | 8px | 所有间距取 8 的倍数 |

### 断点

| 宽度 | 行为 |
|---|---|
| ≥ 1280px | 标准布局，统计卡 4 列 |
| 1100–1279px | 统计卡 2 列，内容区自适应 |
| 900–1099px | 侧栏收窄到 200px、导航只留图标 + 悬浮提示 |
| < 900px | 侧栏折为顶部横向标签条，可横向滚动，绝不撑破页面 |

窄屏必须保证 `scrollWidth === clientWidth`，不允许出现横向滚动条。

---

## 5. 组件

### 5.1 导航项 Nav Item

高 44px、左右内边距 16px、圆角 999px、图标 20px 线性、文字 15px / 500。
默认透明；hover `rgba(124,185,168,.14)`；选中 `--color-sage-deep` 底 + 白字。
过渡 **140ms**，只过渡 `background-color` 与 `color`。

### 5.2 内容卡 Card

底色奶油渐变、`1px solid rgba(212,196,154,.5)` 描边、圆角 24px、内边距 32px。
阴影 `0 1px 2px rgba(90,74,58,.06), 0 8px 24px rgba(90,74,58,.05)`。
hover：`translateY(-2px)`，阴影换成 `0 12px 28px rgba(124,185,168,.16)`，**160ms**。
**不旋转、不放大、不加滤镜。**

### 5.3 数据卡 Stat Card

内边距 24px，圆角 24px，结构固定三行：
`label（12px / 500 / 字距 .06em）` → `metric（30px / 600 / tabular-nums）` → `note（13px / 400 / brown-soft）`。
四列时列距 16px；卡片不做 hover 位移，只做描边颜色轻微加深，避免扫过时整片跳动。

### 5.4 列表行 Row

底色 `--color-paper`、`1px` 描边、圆角 20px、内边距 20px 24px、行间 16px。
左：主标题（16px / 500）+ 副信息（13px / 400 / brown-soft）；右：状态徽标或时间。
hover 只变底色与描边，**120ms**，无位移。

### 5.5 徽标 Badge

高 24px、左右内边距 12px、圆角 999px、12px / 500。
状态色只用底色 + 深色文字的组合：

| 语义 | 底色 | 文字 |
|---|---|---|
| 进行中 / 已练 | `rgba(124,185,168,.18)` | `#2f6b5f` |
| 已投递 / 进阶 | `rgba(232,168,124,.26)` | `#8a4f22` |
| 已拒绝 | `rgba(195,141,148,.24)` | `#7a454c` |
| 待处理 / 未练 | `rgba(212,196,154,.35)` | `#6b5947` |

颜色不能是唯一信息载体，徽标内必须有文字。

### 5.6 按钮 Button

主按钮：`linear-gradient(180deg, #85cdca, #3f7266)` 底、白字、圆角 999px、`16px 28px`、16px / 500。
阴影 `0 4px 14px rgba(63,114,102,.24)`；hover 加深到 `0 6px 18px`，**150ms**；按下 `translateY(1px)`。
尺寸三档：大 44px 高 / 中 36px / 小 28px（仅用于行内操作）。
禁用：`rgba(212,196,154,.45)` 底 + `#8a7b68` 文字，`cursor: not-allowed`，无 hover。

> 原文档的 `hover: 上浮 4px + 放大 1.01 + 旋转 0.8°` 全部取消：按钮在列表里会被反复点，旋转会让人误点。

### 5.7 输入框 Input

高 44px、圆角 16px、`2px solid rgba(212,196,154,.6)`、底色 `rgba(244,228,188,.55)`、内边距 `12px 16px`、14px 字。
聚焦：描边转 `--color-sage`、底色提到 `.8`、外加 `0 0 0 3px rgba(124,185,168,.18)` 光圈，**150ms**。
错误：描边 `#b4635f`，下方 13px 错误文案，不用抖动画。

### 5.8 进度条 Progress

高 8px、圆角 999px、轨道 `rgba(124,185,168,.2)`、填充 `linear-gradient(90deg, #85cdca, #7cb9a8)`。
必须带 `role="progressbar"` + `aria-valuenow`。

### 5.9 天空 Band 与云

高度 240px，左右各 24px，下圆角 32px，内边距 32px 40px。
3–4 块白色椭圆（`rgba(255,255,255,.5)`、`filter: blur(4px)`、宽高比 2:1），**静态**，互不重叠，只在上三分之一。
标题与副标题压在下沿，颜色 `#5a4a3a` / `rgba(90,74,58,.75)`。

### 5.10 空状态 Empty

虚线描边 2px、圆角 24px、内边距 48px、居中：40px 线性图标 + 18px 标题 + 14px 说明 +（可选）一个按钮。
每个列表页都必须有，且文案要说清「为什么空」和「下一步做什么」。

---

## 6. 动效规范

**总原则：动效只用于确认操作已发生，不用于营造氛围。**

| 场景 | 时长 | 属性 | 允许的位移 |
|---|---|---|---|
| 导航项 / 列表行 hover | 120–140ms | `background-color`、`border-color` | 无 |
| 卡片 hover | 160ms | `box-shadow`、`transform` | `translateY(-2px)` |
| 按钮 hover / active | 150ms | `box-shadow`、`background-color`、`transform` | 上浮 2px，按下 1px |
| 输入框聚焦 | 150ms | `border-color`、`box-shadow` | 无 |
| 页面切换 | 0ms | — | 直接切换，不做淡入 |

**明确禁止**

- 旋转（任何角度）
- 放大超过 1.02
- 过渡时长超过 240ms
- 无限循环的动画（含云层漂移、呼吸光、漂浮）
- 入场动画、滚动视差、数字滚动
- `transition: all`

**都必须回退**

```css
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition-duration: .01ms !important; }
  .card:hover, .btn:hover { transform: none !important; }
}
```

缓动统一 `cubic-bezier(.4, 0, .2, 1)`，禁用 `linear` 和弹性曲线。

---

## 7. 状态清单

每个数据模块至少给出四态：

| 状态 | 表现 |
|---|---|
| 加载中 | 骨架屏：与真实行同高、同圆角的奶油灰块（`rgba(212,196,154,.35)`），不用旋转 loading |
| 空 | 见 5.10，文案区分「还没有数据」与「筛选后无结果」 |
| 错误 | 行内提示条：`#b4635f` 描边 + 暖棕文字 + 「重试」文字按钮 |
| 成功 | 顶部一条 3 秒后自动消失的浅绿提示条，不做弹窗 |

---

## 8. 无障碍

- 正文对比度 ≥ 4.5:1（见 3.2 表，别凭感觉调）。
- 所有可交互元素 `:focus-visible` 给 `2px solid #3f7266` 外描边，偏移 2px。
- 点击区不小于 40×40px（列表行的整行可点，不要只让文字可点）。
- 图标按钮必须有 `aria-label`；纯装饰图标 `aria-hidden="true"`。
- 状态不只靠颜色区分，必须有文字。
- 字号不随视口缩放，禁止使用 `text-size-adjust` 之外的字体缩放技巧。

---

## 9. 图标与插画

- 图标：20px / 24px 线性，`stroke-width: 1.8`，`stroke-linecap: round`，颜色继承文字。
- 不用 emoji 当图标，不用彩色 3D 图标，不用带阴影的拟物图标。
- 插画：本版只用 CSS 渐变 + 椭圆云。要加手绘插画时，统一 5%–10% 纸张/水彩纹理叠层，且必须 `aria-hidden`。

---

## 10. Do / Don't

### Do

- 中文用 Noto Sans SC，标题 700、正文 400、强调 500
- 数字用 Quicksand + `tabular-nums`
- 用 `#5a4a3a` 做文字，不用纯黑
- 卡片圆角 24px、按钮圆角 999px、输入框 16px
- 用 1px 描边 + 极浅阴影做分层
- 交互反馈控制在 240ms 内，只动颜色 / 阴影 / 2px 位移
- 窄屏优先保证不横向溢出

### Don't

- 不要给中文设 600 字重
- 不要把白字压在 `#7cb9a8` 上
- 不要旋转、放大、抖动、无限循环动画
- 不要用 500ms 以上的过渡
- 不要用 48px 的大标题占掉首屏
- 不要用 112px 的区块间距
- 不要用满屏天空当后台背景
- 不要在长列表上使用 `backdrop-filter`（滚动会掉帧）

---

## 11. 实现契约（交给 AI 时直接附这一段）

```text
目标：桌面端（≥1280px）求职面试助手，左侧 240px 侧边导航 + 右侧主内容区，
四个模块：仪表盘 / 岗位求职 / 面试题库 / 简历管理。

必须遵守：
1. 字体栈 "Quicksand","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif；
   Quicksand 只作用于英文与数字，中文不设 600 字重（用 400/500/700）。
2. 文字色 #5a4a3a，次要 #6b5947，页面底 #fbf5e6；禁止纯黑与饱和色。
3. 绿色底承载白字时必须用 #3f7266；#7cb9a8 只用于图形。
4. 卡片圆角 24px、按钮 999px、输入框 16px；分层靠 1px 描边 + 极浅阴影。
5. 天空渐变只出现在顶部 240px band，云层静态，不做动画。
6. 所有交互过渡 120–160ms，禁止旋转、放大与无限循环动画；
   必须支持 prefers-reduced-motion。
7. 列表页必须有空状态；数据模块必须有加载 / 空 / 错误 / 成功四态。
8. 不改动项目已有技术栈与组件，不引入 UI 组件库；示例数据需标注是示例。
```

---

## 12. Token（可直接复制）

```css
:root {
  /* 颜色 */
  --color-sage: #7cb9a8;
  --color-sage-deep: #3f7266;
  --color-sage-ink: #2f6b5f;
  --color-cream: #f4e4bc;
  --color-paper: #fdf7e8;
  --color-page: #fbf5e6;
  --color-warm-brown: #5a4a3a;
  --color-brown-soft: #6b5947;
  --color-coral: #e8a87c;
  --color-sky-teal: #85cdca;
  --color-rose-grey: #c38d94;
  --color-line: rgba(212, 196, 154, .5);
  --color-danger: #b4635f;

  /* 字体 */
  --font-sans: "Quicksand", "Noto Sans SC", "PingFang SC", "Microsoft YaHei",
               ui-sans-serif, system-ui, sans-serif;
  --text-display: 32px;
  --text-h1: 28px;
  --text-h2: 20px;
  --text-title: 16px;
  --text-body: 14px;
  --text-small: 13px;
  --text-label: 12px;
  --text-metric: 30px;
  --weight-regular: 400;
  --weight-medium: 500;
  --weight-bold: 700;

  /* 间距（8 基准） */
  --space-4: 4px;   --space-8: 8px;   --space-12: 12px; --space-16: 16px;
  --space-24: 24px; --space-32: 32px; --space-48: 48px; --space-64: 64px;

  /* 布局 */
  --sidebar-w: 240px;
  --content-max: 880px;
  --page-padding: 24px;
  --section-gap: 32px;

  /* 圆角 */
  --radius-card: 24px;
  --radius-row: 20px;
  --radius-input: 16px;
  --radius-pill: 999px;

  /* 阴影 */
  --shadow-card: 0 1px 2px rgba(90, 74, 58, .06), 0 8px 24px rgba(90, 74, 58, .05);
  --shadow-card-hover: 0 12px 28px rgba(124, 185, 168, .16);
  --shadow-btn: 0 4px 14px rgba(63, 114, 102, .24);

  /* 动效 */
  --ease: cubic-bezier(.4, 0, .2, 1);
  --dur-fast: 120ms;
  --dur-base: 160ms;

  /* 表面 */
  --surface-sky: linear-gradient(#87ceeb, #b4e4f5, #f4e4bc);
  --surface-card: linear-gradient(135deg, rgba(253,247,232,.92), rgba(244,228,188,.9));
}
```

---

## 附：适用范围

本文件是吉卜力风格针对「求职面试助手（桌面版）」的适配版本，也可作为其他后台型产品的起点。若要做营销落地页那类以氛围为主的产品，需另行放宽字号、区块间距与动效时长——本版的取值是为信息密度做的取舍。

数值以本文件为准；`SKILL.md` 只负责流程与优先级，不重复定义任何色值。