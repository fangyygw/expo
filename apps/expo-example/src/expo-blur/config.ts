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
    steps: '1. 点击「检查模块导出」按钮。\n2. 查看 Result 区域的逐项检查日志，核对结论自动判定为 PASS。',
    expected: 'ExpoBlur 原生模块、ExpoBlurView 视图管理器与视图属性配置均已注册，JS 层完整导出 BlurView、BlurTargetView。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '基础毛玻璃与明暗背景对比',
    desc: '对比默认 BlurView 与无模糊对照层在深色/浅色高对比背景上的柔化效果。',
    action: '切换明暗背景',
    steps: '1. 观察上方默认 BlurView（tint=default, intensity=50）与下方无模糊对照卡（intensity=0）的视觉差异。\n2. 依次点击「深色高对比底景」与「浅色高对比底景」，确认前置检查通过后，在两种底景下目视核对毛玻璃效果。',
    expected: '前置尺寸检查通过且进入待人工审核；上方 BlurView 卡片后方的彩球、色条与文字呈现明显毛玻璃柔化，下方 intensity=0 对照卡后方底景保持清晰锐利。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: '子组件触控透传与 Ref 校验',
    desc: '验证模糊层 HitTestMode.None 不拦截子组件点击，且 BlurView ref 引用可用。',
    action: '点此验证 BlurView 内点击',
    steps: '1. 点击位于毛玻璃卡片内部的蓝色按钮「点此验证 BlurView 内点击」。\n2. 观察按钮点击计数递增、BlurView onLayout 显示非零尺寸，以及 Result 自动判定为 PASS。',
    expected: '点击 BlurView 内部按钮能正常触发回调且计数递增，BlurView 完成非零尺寸布局，ref 与动画视图引用均非空。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'intensity 梯度与零值无模糊',
    desc: '动态切换 intensity（0/25/50/75/100 及步进调节），核对强度连续变化与 0 值关闭模糊。',
    action: '切换强度',
    steps: '1. 依次点击「0」「25」「50」「75」「100」预设按钮或「强度 -10」「强度 +10」步进按钮。\n2. 观察卡片后方背景：核对 intensity=0 时完全清晰无模糊，25 → 50 → 75 → 100 模糊程度逐步增强。',
    expected: '前置布局检查通过；intensity=0 时呈现无模糊透明效果（BlurStyle.NONE）；25 → 50 → 75 → 100 模糊程度逐级增强，切换过程无闪烁或崩溃。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: 'intensity 越界钳制与非有限值保护',
    desc: '验证负数钳制为 0、超 100 钳制为 100，以及 NaN/Infinity/-Infinity 被原生层忽略并保持原值。',
    action: '测试强度边界',
    steps: '1. 先点击「基线 60」建立明显模糊状态。\n2. 点击「-20（钳制 0）」确认模糊完全消失；点击「150（钳制 100）」确认呈现最强模糊。\n3. 再次点击「基线 60」，随后依次点击「NaN（忽略）」「Infinity（忽略）」「-Infinity（忽略）」，核对模糊保持在 60 不突变也不崩溃。',
    expected: '-20 表现为无模糊（等同 0），150 表现为最强模糊（等同 100）；传入 NaN、Infinity、-Infinity 时原生层忽略更新并维持此前 60 模糊效果，应用无异常。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: '21 种 tint 五档材质与明暗模式',
    desc: '按 HarmonyOS 五档材质厚度与三态明暗模式分组切换全部 21 种 BlurTint 枚举值。',
    action: '下一个色调',
    steps: '1. 点击「下一个色调」「上一个色调」或下方「极薄/薄/常规/厚/极厚材质」分组中的任意 tint 标签。\n2. 对比不同厚度档位的毛玻璃厚重感，以及 Light（浅色）、Dark（深色）与 SYSTEM（跟随系统）变体的明暗差异。',
    expected: '全部 21 种 BlurTint 均可正常渲染无报错；Light 变体呈浅色毛玻璃、Dark 变体呈深色毛玻璃，5 档材质厚度在视觉上有所区分。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '圆角裁剪与动态尺寸更新',
    desc: '验证 BlurView 搭配 borderRadius + overflow: hidden 裁剪，以及动态改变宽高时的模糊区域同步。',
    action: '切换外观与尺寸',
    steps: '1. 依次点击「直角 0」「圆角 20」「大圆角 44」「不对称圆角」按钮，观察卡片边角。\n2. 点击「切换为展开尺寸 (160dp)」/「切换为紧凑尺寸 (96dp)」，核对模糊层边界与下方 onLayout 尺寸保持一致。',
    expected: '毛玻璃效果严格裁剪在圆角轮廓内无溢出毛边；动态改变容器高度时，模糊层同步跟随重绘且 onLayout 尺寸准确更新。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: 'BlurTargetView 跨平台容器与 Ref',
    desc: '验证 BlurTargetView 跨平台容器正常渲染子节点、完成非零布局并转发 Ref，与兄弟 BlurView 正常叠加。',
    action: '验证 BlurTargetView 容器',
    steps: '1. 等待页面完成 BlurTargetView（底层容器）与 BlurView（上层毛玻璃）布局挂载。\n2. 点击「验证 BlurTargetView 容器」，核对 Result 逐项日志并自动判定为 PASS。',
    expected: '自动判定 PASS：BlurTargetView 在 HarmonyOS 上作为跨平台容器正常渲染与布局，ref 绑定非空，且与兄弟 BlurView 叠加正常。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: 'Android 专属模糊属性平台适用性',
    desc: '检查 Android 平台特有属性（blurTarget / blurMethod / blurReductionFactor）在 HarmonyOS 上的平台适用性与安全兼容。',
    action: '检查 Android 专属属性',
    precondition: '已安装示例应用；blurTarget、blurMethod 与 blurReductionFactor 均为 Android 平台特有属性（@platform android）。',
    steps: '1. 页面已将 blurTarget、blurMethod 与 blurReductionFactor 传入 BlurView，先确认页面正常渲染无崩溃。\n2. 点击「检查 Android 专属属性」，核对 Result 进入「条件不满足」并说明原因与 HarmonyOS 推荐写法。',
    expected: '条件不满足：明确提示 blurTarget / blurMethod / blurReductionFactor 为 Android 平台特有属性，HarmonyOS 不适用（推荐直接使用 intensity 与 tint 控制 ArkUI 原生背景模糊）。',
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
      blurCases['F-03-003'],
    ],
  },
];
