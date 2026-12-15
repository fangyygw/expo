export type BlurCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type BlurSection = {
  id: string;
  title: string;
  data: BlurCaseSpec[];
};

export const blurCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '原生模块与 API 导出',
    desc: '验证 ExpoBlur 原生模块、ExpoBlurView 视图管理器及 JS 层 BlurView/BlurTargetView 导出完整。',
    action: '检查模块导出',
    expected: 'ExpoBlur 原生模块与 ExpoBlurView 原生视图已注册，JS 层导出 BlurView、BlurTargetView 且 BlurView 原型包含 getAnimatableRef 方法。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '基础毛玻璃与明暗背景对比',
    desc: '对比默认 BlurView 与无模糊对照层在深色/浅色高对比背景上的柔化效果。',
    action: '切换明暗背景',
    steps: '1. 观察上方默认 BlurView（tint=default, intensity=50）与下方无模糊对照卡（intensity=0）的视觉差异。\n2. 点击「切换明暗背景」，分别在深色与浅色底景下核对毛玻璃效果。',
    expected: 'BlurView 卡片覆盖区域的彩球、色条与文字呈现明显柔化模糊，而 intensity=0 对照卡下方底景保持清晰锐利，深浅底景切换正常。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: '子组件触控透传与 Ref 校验',
    desc: '验证模糊层 HitTestMode.None 不拦截子组件点击，且 BlurView ref 的 getAnimatableRef 可用。',
    action: '点此验证 BlurView 内点击',
    steps: '1. 点击位于毛玻璃卡片内部的「点此验证 BlurView 内点击」按钮。\n2. 查看点击计数、尺寸布局及 Result 判定结果。',
    expected: '点击 BlurView 内部按钮能正常触发回调且计数递增，BlurView 完成非零尺寸布局，且 ref.getAnimatableRef() 返回非空原生视图引用。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'intensity 梯度与零值无模糊',
    desc: '动态切换 intensity（0/25/50/75/100 及步进调节），核对强度连续变化与 0 值关闭模糊。',
    action: '切换强度',
    steps: '1. 依次点击 0、25、50、75、100 预设按钮或步进按钮，无需重新挂载即可观察变化。\n2. 重点核对 intensity=0 时背景清晰无模糊，从 25 到 100 模糊程度逐步增强。',
    expected: 'intensity=0 时呈现无模糊透明效果（BlurStyle.NONE）；25 → 50 → 75 → 100 模糊程度逐级增强，且切换过程无闪烁或崩溃。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: 'intensity 越界钳制与非有限值保护',
    desc: '验证负数钳制为 0、超 100 钳制为 100，以及 NaN/Infinity/-Infinity 被原生层忽略并保持原值。',
    action: '测试强度边界',
    steps: '1. 先点击「基线 60」建立可见模糊状态。\n2. 点击「-20（钳制 0）」确认模糊消失；点击「150（钳制 100）」确认呈现最强模糊。\n3. 再次点击「基线 60」，随后依次点击「NaN」「Infinity」「-Infinity」，核对模糊保持在 60 不突变也不崩溃。',
    expected: '-20 表现为无模糊（等同 0），150 表现为最强模糊（等同 100）；传入 NaN、Infinity、-Infinity 时原生层记录警告并保持此前 60 模糊效果，应用无异常。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: '21 种 tint 五档材质与明暗模式',
    desc: '按 HarmonyOS 五档材质厚度与三态明暗模式分组切换全部 21 种 BlurTint 枚举值。',
    action: '下一个色调',
    steps: '1. 通过材质档位或具体 tint 按钮在全部 21 种取值间切换。\n2. 观察极薄 → 薄 → 常规 → 厚 → 极厚的厚度变化，以及 Light（浅色）、Dark（深色）与默认（跟随系统）变体的色调差异。',
    expected: '全部 21 种 BlurTint 均可正常渲染无报错；Light 变体呈浅色毛玻璃、Dark 变体呈深色毛玻璃，不同厚度档位视觉厚重感有所区分。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '圆角裁剪与动态尺寸更新',
    desc: '验证 BlurView 搭配 borderRadius + overflow: hidden 裁剪，以及动态改变宽高时的模糊区域同步。',
    action: '切换外观与尺寸',
    steps: '1. 切换「直角」「圆角 20」「胶囊大圆角」「不对称圆角」样式。\n2. 切换「紧凑」与「展开」尺寸，核对模糊层边界与 onLayout 尺寸保持一致。',
    expected: '毛玻璃效果严格裁剪在圆角轮廓内无溢出毛边；动态改变容器高度或宽度时，模糊层同步跟随重绘且 onLayout 尺寸准确更新。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: 'BlurTargetView 与 Android 专属属性兼容',
    desc: '验证 BlurTargetView 容器渲染，以及 blurTarget/blurReductionFactor/blurMethod 在 HarmonyOS 安全无报错。',
    action: '执行兼容属性验证',
    steps: '1. 等待页面完成 BlurTargetView 与 BlurView 布局挂载。\n2. 点击「执行兼容属性验证」，循环切换 blurReductionFactor 与 blurMethod 并核对布局与运行结果。',
    expected: 'BlurTargetView 按普通容器正常渲染背景内容，传入 blurTarget、blurReductionFactor 与 blurMethod（none/dimezisBlurView/dimezisBlurViewSdk31Plus）均不抛错，模糊层持续正常工作。',
  },
} satisfies Record<string, BlurCaseSpec>;

export const expoBlurSections: BlurSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与基础渲染',
    data: [
      blurCases['F-01-001'],
      blurCases['F-01-002'],
      blurCases['F-01-003'],
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 强度 intensity 与色调 tint',
    data: [
      blurCases['F-02-001'],
      blurCases['F-02-002'],
      blurCases['F-02-003'],
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 裁剪布局与跨平台兼容',
    data: [
      blurCases['F-03-001'],
      blurCases['F-03-002'],
    ],
  },
];
