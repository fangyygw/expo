export type SplashScreenCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type SplashScreenSection = {
  id: string;
  title: string;
  data: SplashScreenCaseSpec[];
};

export const splashScreenCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '原生模块与 API 导出',
    desc: '验证 ExpoSplashScreen 原生模块及 JS/原生公开方法均已正确注册导出。',
    action: '检查模块导出',
    expected:
      'ExpoSplashScreen 原生模块已注册，JS 层导出 preventAutoHideAsync、hide、hideAsync、setOptions，原生侧包含 hideAsync 及内部生命周期方法。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: 'preventAutoHideAsync 行为',
    desc: '验证就绪后单次及连续调用 preventAutoHideAsync 恒返回 true 且不重现启动画面。',
    action: '调用 preventAutoHideAsync',
    expected:
      '单次、连续及并发调用 preventAutoHideAsync() 均 resolve 为布尔值 true，且不会重新弹出已隐藏的启动画面。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: 'hide 与 hideAsync 幂等性',
    desc: '验证隐藏后多次调用 hide、hideAsync 及交错调用 preventAutoHideAsync 保持幂等无异常。',
    action: '验证隐藏幂等性',
    expected:
      '同步 hide()、异步 hideAsync()、原生 hideAsync() 多次或并发调用，以及与 preventAutoHideAsync() 交错执行均不抛错且返回 undefined。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'setOptions 合法选项与默认恢复',
    desc: '验证合法 duration/fade 组合、单字段、边界值及空对象/缺省恢复默认行为。',
    action: '验证合法选项',
    expected:
      '完整配置、单字段配置、边界值（0 与 2147483547）、空对象 {} 及 null/undefined 缺省调用均成功无异常，结束后恢复默认选项。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: 'setOptions 非法 duration 校验',
    desc: '验证负数、NaN、Infinity、超上限及非数字 duration 均抛出 ERR_SPLASH_SCREEN_OPTIONS。',
    action: '验证非法 duration',
    expected:
      'duration 为 -1、NaN、Infinity、-Infinity、2147483647 及字符串 "400" 时均同步抛出 ERR_SPLASH_SCREEN_OPTIONS。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: 'setOptions 非法 fade 与非对象校验',
    desc: '验证非布尔 fade 以及顶层传入数组、字符串、数字、布尔值时抛出 ERR_SPLASH_SCREEN_OPTIONS。',
    action: '验证非法 fade 与入参',
    expected:
      'fade 为非布尔值（"true"、1）及顶层入参为非普通对象（[]、"invalid"、123、true）时均同步抛出 ERR_SPLASH_SCREEN_OPTIONS。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '冷启动配置与安全交接核对',
    desc: '核对 app.json 启动画面资源契约，验证应用就绪后的安全交接并结合冷启动目检。',
    action: '验证就绪交接',
    precondition: '应用已通过 expo-splash-screen 插件完成预构建并在 HarmonyOS 设备冷启动。',
    steps:
      '1. 回顾冷启动过程：先出现系统启动窗口，随后应用内启动画面无缝接续，待字体加载完成后淡出。\n2. 点击「验证就绪交接」，核对下方配置与返回结果。',
    expected:
      '冷启动期间显示浅灰背景（#F2F2F7）与居中 contain 缩放的应用图标，首屏就绪后平滑淡出且不阻塞交互；就绪后重复防自动隐藏与隐藏均幂等成功。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '淡出选项切换与重载目检',
    desc: '切换慢速淡出、立即消失与默认选项，配合开发菜单 Reload 肉眼验证淡出动画差异。',
    action: '应用选项',
    precondition: '已安装开发版 HarmonyOS 示例应用，可通过摇一摇或开发菜单触发 Reload。',
    steps:
      '1. 先点击「慢速淡出（1200ms）」并打开开发菜单触发 Reload，观察启动画面重现并缓慢淡出。\n2. 再点击「无动画立即隐藏（0ms）」并触发 Reload，观察启动画面直接消失无淡出。\n3. 测试完成后点击「恢复默认（400ms 淡出）」。',
    expected:
      '1200ms 模式下重载后启动画面明显缓慢淡出；0ms/fade=false 模式下重载后启动画面立即消失；恢复默认后回到 400ms 淡出效果。',
  },
} satisfies Record<string, SplashScreenCaseSpec>;

export const methodCases: Readonly<Record<string, string>> = {
  hide: 'F-04-001',
  hideAsync: 'F-04-002',
  preventAutoHideAsync: 'F-01-002',
  setOptions: 'F-02-001',
};

export const expoSplashScreenSections: SplashScreenSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与基础控制',
    data: [
      splashScreenCases['F-01-001'],
      splashScreenCases['F-01-002'],
      splashScreenCases['F-01-003'],
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 过渡选项 setOptions',
    data: [
      splashScreenCases['F-02-001'],
      splashScreenCases['F-02-002'],
      splashScreenCases['F-02-003'],
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 启动交接与视觉核对',
    data: [splashScreenCases['F-03-001'], splashScreenCases['F-03-002']],
  },
  {
    id: 'F-04',
    title: 'F-04 独立隐藏方法',
    data: [
      {
        id: 'F-04-001',
        title: '同步隐藏启动画面',
        desc: '执行两次隐藏调用，核对返回和页面状态。',
        action: '执行 hide',
        expected: '两次调用均完成，返回 undefined，页面保持可操作。',
      },
      {
        id: 'F-04-002',
        title: '异步隐藏启动画面',
        desc: '执行两次隐藏调用，核对返回和页面状态。',
        action: '执行 hideAsync',
        expected: '两次调用均完成，返回 undefined，页面保持可操作。',
      },
    ],
  },
];
