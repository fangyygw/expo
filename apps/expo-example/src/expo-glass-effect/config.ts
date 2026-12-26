export type GlassEffectCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type GlassEffectSection = {
  id: string;
  title: string;
  data: GlassEffectCaseSpec[];
};

export const glassEffectCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '原生模块与 API 导出',
    desc: '验证 ExpoGlassEffect 原生模块、GlassView/GlassContainer 视图管理器与 JS 导出完整。',
    action: '检查模块导出',
    expected:
      'ExpoGlassEffect 原生模块及 GlassView/GlassContainer 原生视图已注册，JS 层导出 GlassView、GlassContainer、isLiquidGlassAvailable、isGlassEffectAPIAvailable。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '可用性探测函数契约',
    desc: '验证 isLiquidGlassAvailable() 与 isGlassEffectAPIAvailable() 在 HarmonyOS 诚实返回 false。',
    action: '执行双探测校验',
    expected:
      '多次连续调用 isLiquidGlassAvailable() 与 isGlassEffectAPIAvailable() 均同步返回严格布尔值 false（ArkUI 近似滤镜不伪装原生液态玻璃能力）。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'glassEffectStyle 三档样式对比',
    desc: '在彩色高对比底景上对比 regular、clear、none 三档字符串形态的玻璃滤镜效果。',
    action: '切换玻璃样式',
    steps:
      '1. 观察底部并排对照条中 regular、clear、none 三种档位的模糊半径与饱和度差异。\n2. 点击按钮在主预览卡上动态切换 regular / clear / none，确认无需重新挂载即可更新。',
    expected:
      'regular 呈现较强柔化与高饱和玻璃质感（radius=40），clear 呈较轻薄通透感（radius=16），none 关闭玻璃模糊呈透明状态（radius=0）。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '配置对象与过渡动画时长',
    desc: '验证 GlassEffectStyleConfig 的 animate 与 animationDuration（含默认与边界时长）切换表现。',
    action: '触发样式过渡',
    steps:
      '1. 选择不同动画模式（关闭动画 / 默认时长 / 0.25s / 0.8s / 边界值 0s、-1s、NaN）。\n2. 点击「在 regular / clear / none 间切换」观察过渡平滑度与边界容错。',
    expected:
      'animate=true 时玻璃模糊随 animationDuration（秒→毫秒）平滑过渡；animate=false 立即生效；传入 0、-1 或 NaN 时安全回退无崩溃。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: 'tintColor 色值格式与非法串容错',
    desc: '验证 #hex、rgb/rgba、hsl/hsla 染色叠加，以及清除染色和非法色串被安全忽略不抛错。',
    action: '切换染色',
    steps:
      '1. 依次点击无染色、#66CCFF、rgba、hsl、hsla 等合法染色按钮，观察玻璃叠加色调变化。\n2. 点击非法色串（not-a-color）与命名色（rebeccapurple），确认原生记录警告并回退透明不崩溃。',
    expected:
      '合法 #/rgb/rgba/hsl/hsla 染色均在玻璃卡片上呈现对应色调；无染色或非法格式回退为透明且应用运行稳定无报错。',
  },
  'F-02-004': {
    id: 'F-02-004',
    title: 'colorScheme 明暗方案偏置',
    desc: '验证 auto、light、dark 三种 colorScheme 在 HarmonyOS 下的亮度偏置（0 / +0.1 / -0.1）差异。',
    action: '切换明暗方案',
    steps:
      '1. 观察上方三联对比卡片中 light、auto、dark 的亮度差异。\n2. 点击按钮在主预览卡上动态切换 auto / light / dark。',
    expected:
      'light 方案较 auto 略显提亮（+0.1 brightness），dark 方案较 auto 略显压暗（-0.1 brightness），三态切换平稳无异常。',
  },
  'F-02-005': {
    id: 'F-02-005',
    title: 'isInteractive 与子组件触控透传',
    desc: '验证 isInteractive 开关在 HarmonyOS 安全接收且玻璃层 HitTestMode.None 不拦截子组件点击。',
    action: '点此验证 GlassView 内点击',
    steps:
      '1. 可选切换 isInteractive（false / true）。\n2. 点击位于 GlassView 卡片内部的按钮，核对点击计数、布局尺寸与 Result 判定。',
    expected:
      'isInteractive 在 true/false 间切换无报错，GlassView 完成有效非零尺寸布局，且内部按钮可正常响应点击并累计计数。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: 'GlassContainer 布局与 spacing 兼容',
    desc: '验证 GlassContainer 包裹多枚 GlassView 的宿主布局与 spacing 各类取值（含负值/缺省）兼容表现。',
    action: '执行容器与 spacing 验证',
    steps:
      '1. 确认容器内两枚子 GlassView 卡片已可见渲染。\n2. 点击「执行容器与 spacing 验证」循环切换 spacing（undefined / 0 / 16 / 48 / -10）并校验布局结果。',
    expected:
      'GlassContainer 与子 GlassView 均具备有效非零 onLayout 尺寸；spacing 传入 undefined、0、16、48 及边界值 -10 均不抛错。',
  },
} satisfies Record<string, GlassEffectCaseSpec>;

export const methodCases: Readonly<Record<string, string>> = {
  GlassView: 'F-02-001',
  GlassContainer: 'F-03-001',
  isGlassEffectAPIAvailable: 'F-04-001',
  isLiquidGlassAvailable: 'F-04-002',
};

export const expoGlassEffectSections: GlassEffectSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与可用性探测',
    data: [glassEffectCases['F-01-001'], glassEffectCases['F-01-002']],
  },
  {
    id: 'F-02',
    title: 'F-02 GlassView 样式、动画与外观',
    data: [
      glassEffectCases['F-02-001'],
      glassEffectCases['F-02-002'],
      glassEffectCases['F-02-003'],
      glassEffectCases['F-02-004'],
      glassEffectCases['F-02-005'],
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 GlassContainer 容器兼容',
    data: [glassEffectCases['F-03-001']],
  },
  {
    id: 'F-04',
    title: 'F-04 独立能力查询',
    data: [
      {
        id: 'F-04-001',
        title: '玻璃 API 可用性',
        desc: '连续查询三次，核对当前设备的能力标记。',
        action: '查询玻璃 API 可用性',
        expected: '三次结果均为布尔值。iOS 26+ 返回 true，旧版 iOS / Android / HarmonyOS 返回 false。',
      },
      {
        id: 'F-04-002',
        title: '液态玻璃可用性',
        desc: '连续查询三次，核对当前设备的能力标记。',
        action: '查询液态玻璃可用性',
        expected: '三次结果均为布尔值。iOS 26+ 返回 true，旧版 iOS / Android / HarmonyOS 返回 false。',
      },
    ],
  },
  {
    id: 'F-05',
    title: 'F-05 视图引用',
    data: [
      {
        id: 'F-05-001',
        title: '核对两个玻璃视图的 Ref',
        desc: '挂载 GlassContainer 和 GlassView 后，核对尺寸和视图引用。',
        action: '核对视图 Ref',
        expected: '两个已挂载组件均提供 Ref，布局宽高均大于 0。',
      },
    ],
  },
];
