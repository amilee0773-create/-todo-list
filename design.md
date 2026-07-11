# 情绪正反馈 To-do 小程序 · UI Design System

> **版本**：v0.1.4-redesign  
> **地位**：后续所有 UI 大修的唯一设计标准。  
> **气质**：不是任务管理器，不是后台表单，而是「完成一件小事后被认真看见、被温柔庆祝、被人格化陪伴」的情绪正反馈空间。

---

## 1. 设计总目标

1. **情绪优先**：视觉服务于「被庆祝」而非「被催促」。
2. **柔雾玻璃**：蓝白渐变 + 通透漂浮卡片 + 白色描边高光，拒绝实色表单块。
3. **低压留白**：大圆角、空气感、层级清晰，一屏一个视觉重心。
4. **陪伴感**：人格化点缀（MBTI 色仅作轻 tint），不用 KPI 墙、效率工具范式。
5. **小程序务实**：`backdrop-filter` 可降级；动效克制，庆祝时刻可有仪式感。

---

## 2. 视觉关键词

- 雾蓝冰白（Mist Sky）
- 柔光玻璃（Frosted Glass）
- 白色描边高光（Glass Rim）
- 大圆角漂浮卡片（Float Card）
- 呼吸留白（Breathing Space）
- 低饱和人格点缀（MBTI Accent）
- 庆祝舞台（Celebration Stage）

---

## 3. Design Tokens

### 背景

| Token | 值 |
|-------|-----|
| `--mist-bg-base` | `#EAF3FF` |
| `--mist-bg-gradient` | `linear-gradient(165deg, #D6E8FF 0%, #EDF5FF 38%, #F8FBFF 72%, #E3EFFF 100%)` |
| `--mist-blob-a` | `radial-gradient(circle, rgba(186,214,255,0.55) 0%, transparent 68%)` |
| `--mist-blob-b` | `radial-gradient(circle, rgba(210,228,255,0.45) 0%, transparent 70%)` |
| `--mist-blob-accent` | `radial-gradient(circle, rgba(255,220,235,0.25) 0%, transparent 65%)` |

### 主色 / 辅助色

| Token | 值 |
|-------|-----|
| `--mist-primary` | `#6BA8F5` |
| `--mist-primary-deep` | `#4F8FDE` |
| `--mist-primary-soft` | `rgba(107,168,245,0.18)` |
| `--mist-accent-purple` | `rgba(168,158,230,0.35)` |
| `--mist-accent-green` | `rgba(152,210,190,0.35)` |
| `--mist-accent-blue` | `rgba(140,190,235,0.35)` |
| `--mist-accent-warm` | `rgba(255,214,170,0.35)` |

### 文本

| Token | 值 | 用途 |
|-------|-----|------|
| `--mist-text-primary` | `rgba(26,40,66,0.92)` | 主文案 |
| `--mist-text-secondary` | `rgba(36,52,82,0.68)` | 正文 |
| `--mist-text-weak` | `rgba(36,52,82,0.48)` | 辅助 |
| `--mist-text-whisper` | `rgba(36,52,82,0.32)` | 占位 / 开发入口 |

### 玻璃

| Token | 值 |
|-------|-----|
| `--mist-glass-bg` | `rgba(255,255,255,0.28)` |
| `--mist-glass-bg-strong` | `rgba(255,255,255,0.42)` |
| `--mist-glass-border` | `rgba(255,255,255,0.55)` |
| `--mist-glass-border-2` | `rgba(255,255,255,0.28)` |
| `--mist-glass-blur` | `18px`（降级：`12px` 或提高 opacity） |

### 阴影

| Token | 值 |
|-------|-----|
| `--mist-shadow-float` | `0 24rpx 80rpx rgba(88,140,210,0.14)` |
| `--mist-shadow-card` | `0 12rpx 40rpx rgba(88,140,210,0.10)` |

### 圆角

| Token | 值 |
|-------|-----|
| `--mist-radius-xl` | `40rpx` |
| `--mist-radius-lg` | `32rpx` |
| `--mist-radius-md` | `24rpx` |
| `--mist-radius-sm` | `16rpx` |
| `--mist-radius-pill` | `999rpx` |

### 间距（8rpx 基准）

| Token | 值 |
|-------|-----|
| `--mist-page-x` | `32rpx` |
| `--mist-page-top` | `24rpx`（自定义导航下：statusBar + 12rpx） |
| `--mist-section-gap` | `32rpx` |
| `--mist-card-gap` | `16rpx` |
| `--mist-inset` | `24rpx` |

### 字体阶梯

| 层级 | 字号 / 字重 / 行高 |
|------|-------------------|
| Display | `40rpx / 600 / 1.45` |
| Title | `34rpx / 600 / 1.4` |
| Headline | `28rpx / 600 / 1.45` |
| Body | `26rpx / 500 / 1.6` |
| Caption | `22rpx / 400 / 1.65` |
| Whisper | `20rpx / 400 / 1.5` |
| Micro | `18rpx / 400` |

### tabBar

- 背景：`#F5FAFF`
- 未选中：`#8A9BB5`
- 选中：`#5A9AE8`
- 风格：细线半透明图标，轻顶部分割高光

### 遮罩

| 场景 | 值 |
|------|-----|
| 添加任务 | `rgba(168,192,224,0.38)` |
| 庆祝 | `rgba(150,180,220,0.45)` |

### 弹窗

- 底部 Sheet：圆角 `40rpx 40rpx 0 0` + 顶部 handle `64×8rpx`
- 居中仪式卡：圆角 `40rpx` + 外层光晕 blob
- 入场：`opacity + translateY(16rpx)` 或 `scale(0.96→1)`，`240–360ms ease-out`

---

## 4. 玻璃拟态规范

### 标准玻璃卡 `.glass-card`

```
background: rgba(255,255,255,0.28)
border: 1rpx solid rgba(255,255,255,0.55)
border-radius: 32rpx
box-shadow: 0 12rpx 40rpx rgba(88,140,210,0.10)
backdrop-filter: blur(18px)
```

### 强玻璃卡 `.glass-card-strong`

```
background: rgba(255,255,255,0.42)
border: 1rpx solid rgba(255,255,255,0.65)
border-radius: 32–40rpx
box-shadow: 0 24rpx 80rpx rgba(88,140,210,0.14)
backdrop-filter: blur(18px)
```

### 原则

1. **描边是灵魂**：每张卡必须有 1rpx 白色半透明描边。
2. **通透优于实白**：背景 opacity 控制在 0.28–0.42，靠 blur + 光斑营造纵深。
3. **漂浮靠阴影**：外柔影 + 可选轻微错位/倾斜（仅 hero 区）。
4. **人格色作 tint**：MBTI 色只用于角标光晕或 6rpx 柔光条，不做整块实色底。
5. **降级策略**：低端机 blur 失效时，opacity 提升至 0.45–0.55，保留描边与阴影。

### 按钮

- **主按钮** `.primary-pill-button`：蓝白渐变胶囊 + 白描边 + 柔影
- **次按钮** `.ghost-pill-button`：半透明玻璃胶囊 + 白描边
- **弱操作** `.whisper-text`：仅文字，用于移除、清空等

---

## 5. 页面级规范

### onboarding（情绪入口）

- 结构：视觉主角区（倾斜漂浮玻璃卡 + 柔光球）→ slogan → 副文案玻璃条 → 单 CTA
- 重心：居中偏上，不下坠
- 禁止：大段说明框、普通引导页排版

### select（待做）

- 两步轻选择，每屏 ≤4 卡；MBTI 卡轻 tint，鼓励风格卡中性玻璃

### home（待做）

- 陪伴 Hero + 漂浮任务小卡 + FAB；重置入口 whisper 化

### TaskAddPanel（待做）

- 「点亮一件小事」仪式输入；分类/难度/日期为横向胶囊，非 field 表单

### CelebrationModal（庆祝高潮）

- 柔雾蓝遮罩 + 半屏庆祝舞台（约 62vh）
- 中心柔光球 + 环形光晕 + 轻粒子（CSS only）
- 鼓励语 Headline 级居中；成就提示不可过淡
- 主「收下这次庆祝」/ 次「查看今日进度」；禁止催促文案

### achievements（待做）

- 安静成长档案；大数字、少文字、分组留白

### settings / 我（待做）

- 角色档案 Hero + 分组玻璃设置卡；非标准 picker 表单墙

### 导航

- 沉浸页（onboarding）：`navigationStyle: custom` + `safe-area-page`
- Tab 页：逐步迁移 custom 或至少 `navigationBarBackgroundColor: #EAF3FF`

---

## 6. v0.1.4 问题复盘

| # | 问题 |
|---|------|
| 1 | 仅浅层蓝白化，无真正玻璃纵深 |
| 2 | 页面仍像微信表单 |
| 3 | 顶部黑色原生导航栏割裂沉浸感 |
| 4 | 卡片缺通透漂浮感（描边、多层阴影、景深） |
| 5 | onboarding 无视觉主角 |
| 6 | select 信息密度过高 |
| 7 | home 层级混乱 |
| 8 | TaskAddPanel 像普通表单 |
| 9 | CelebrationModal 仪式感不足，像系统 alert |
| 10 | achievements 像列表页 |
| 11 | settings 像设置表单 |
| 12 | 字体、居中、间距不统一 |

---

## 7. 本轮验收标准（v0.1.4-redesign-step2）

**范围**：`design.md` + 全局 token class + onboarding + CelebrationModal

### 必须通过

1. `design.md` 已创建并成为唯一设计标准。
2. `app.wxss` 有可复用通用 class，后续页面不得重复造玻璃样式。
3. onboarding 使用 `navigationStyle: custom`，状态栏区域背景自然延伸，无黑色标题栏。
4. onboarding 具备：柔雾渐变 + ≥2 光斑 + 视觉主角（漂浮玻璃卡 + 柔光球）+ 居中 slogan + 玻璃副文案 + 胶囊 CTA。
5. CelebrationModal 具备：柔雾蓝遮罩 + 半屏庆祝舞台 + 中心光晕/粒子 + 渐变主按钮 + 玻璃次按钮。
6. 业务主链路不变：onboarding → select → home → 完成 → 庆祝 → 收下/查看进度。

### 本轮失败条件

- 只改了颜色/圆角/阴影，无气质变化
- onboarding 仍像普通文字引导页
- CelebrationModal 仍像 `wx.showModal` 白底弹窗
- onboarding 顶部仍有明显黑色原生导航条
- 缺少柔雾背景、漂浮玻璃、视觉主角或庆祝仪式感

---

## 8. 实施顺序（已确认）

1. **step2（本轮）**：`design.md` + 全局 class + onboarding + CelebrationModal
2. **step3**：home + TaskAddPanel
3. **step4**：select
4. **step5**：achievements + settings + tabBar 图标终版

---

## 9. 不可改动（业务层）

- store / userStore / taskStore / feedback 规则
- 路由与 tabBar 结构
- 正式文案库 / 动效库
- 任务 CRUD、本地存储 key
