export type SplashScreenCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition: string;
  steps: string;
  expected: string;
};

export type SplashScreenSection = {
  id: string;
  title: string;
  data: SplashScreenCaseSpec[];
};

const BASE_PRECONDITION =
  '已安装并冷启动包含 expo-splash-screen 原生模块的 HarmonyOS 示例应用，当前停留在用例详情页。';

export const splashScreenCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '原生模块与 API 导出',
    desc: '验证 ExpoSplashScreen 原生模块及 4 项公开 JS API 均已正确注册导出。',
    action: '检查模块导出',
    precondition: BASE_PRECONDITION,
    steps:
      '1. 点击下方「检查模块导出」按钮。\n2. 观察「步骤日志」中逐项检查的公开 API（preventAutoHideAsync、hide、hideAsync、setOptions）与原生模块注册状态。\n3. 核对 Result 是否自动判定为 PASS。',
    expected:
      'ExpoSplashScreen 原生模块已注册，4 项公开 JS API（preventAutoHideAsync、hide、hideAsync、setOptions）均为可调用函数，Result 自动判定 PASS。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: 'preventAutoHideAsync 行为',
    desc: '验证就绪后单次、连续及并发调用 preventAutoHideAsync 恒返回 true 且不重现启动画面。',
    action: '调用 preventAutoHideAsync',
    precondition: BASE_PRECONDITION,
    steps:
      '1. 点击下方「调用 preventAutoHideAsync」按钮。\n2. 观察页面不会重新弹出白色启动遮罩，且「步骤日志」打印单次、二次与并发 3 次调用的实测返回值。\n3. 核对 Result 是否自动判定为 PASS。',
    expected:
      '单次、二次与并发 3 次调用 preventAutoHideAsync() 均 resolve 为 true，页面保持正常显示不重现启动画面，Result 自动判定 PASS。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: 'hide 与 hideAsync 幂等性',
    desc: '验证隐藏后多次、并发调用 hide / hideAsync 及与 preventAutoHideAsync 交错执行均保持幂等。',
    action: '验证隐藏幂等性',
    precondition: BASE_PRECONDITION,
    steps:
      '1. 点击下方「验证隐藏幂等性」按钮。\n2. 观察「步骤日志」依次输出同步 hide()、异步 hideAsync()、交错 preventAutoHideAsync() 与并发隐藏调用的实测返回值。\n3. 核对 Result 是否自动判定为 PASS，且页面仍可正常点击滚动。',
    expected:
      '同步 hide()、异步 hideAsync() 与原生 hideAsync() 多次或并发调用均返回 undefined 且不抛错；交错调用 preventAutoHideAsync() 返回 true，Result 自动判定 PASS。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'setOptions 合法选项与默认恢复',
    desc: '验证合法 duration/fade 组合、单字段、边界值及空对象/缺省恢复默认行为。',
    action: '验证合法选项',
    precondition: BASE_PRECONDITION,
    steps:
      '1. 点击下方「验证合法选项」按钮。\n2. 观察「步骤日志」中 10 组合法入参（含 0ms、2147483547ms 边界、单字段、空对象与缺省值）均无异常通过，并在 finally 中恢复默认选项（400ms, fade=true）。\n3. 核对 Result 是否自动判定为 PASS。',
    expected:
      '全部 10 组合法 setOptions 入参均同步执行成功无异常，结束后自动恢复默认选项（duration=400, fade=true），Result 自动判定 PASS。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: 'setOptions 非法 duration 校验',
    desc: '验证负数、NaN、Infinity、超上限及非数字 duration 均抛出 ERR_SPLASH_SCREEN_OPTIONS。',
    action: '验证非法 duration',
    precondition: BASE_PRECONDITION,
    steps:
      '1. 点击下方「验证非法 duration」按钮。\n2. 观察「步骤日志」逐条验证 6 组非法 duration（-1、NaN、Infinity、-Infinity、2147483647、"400"）均捕获到预期错误码。\n3. 核对 Result 是否自动判定为 PASS。',
    expected:
      '6 组非法 duration 入参均同步抛出错误码 ERR_SPLASH_SCREEN_OPTIONS，结束后恢复默认选项，Result 自动判定 PASS。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: 'setOptions 非法 fade 与非对象校验',
    desc: '验证非布尔 fade 以及顶层传入数组、字符串、数字、布尔值时抛出 ERR_SPLASH_SCREEN_OPTIONS。',
    action: '验证非法 fade 与入参',
    precondition: BASE_PRECONDITION,
    steps:
      '1. 点击下方「验证非法 fade 与入参」按钮。\n2. 观察「步骤日志」逐条验证 6 组非法输入（fade="true"/1 及顶层 []/"invalid"/123/true）均捕获到预期错误码。\n3. 核对 Result 是否自动判定为 PASS。',
    expected:
      '6 组非法 fade 及非普通对象入参均同步抛出错误码 ERR_SPLASH_SCREEN_OPTIONS，结束后恢复默认选项，Result 自动判定 PASS。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '冷启动配置与安全交接核对',
    desc: '核对 app.json 与 Harmony 插件资源契约，自动验证就绪交接后结合冷启动画面人工目检。',
    action: '验证就绪交接',
    precondition:
      '应用已通过 expo-splash-screen Config Plugin 完成预构建并在 HarmonyOS 设备冷启动进入本页。',
    steps:
      '1. 回顾刚才冷启动过程（如需复测可划掉后台后重新冷启动）：先出现系统启动页，再由应用启动画面无缝接续，待字体加载完毕后平滑淡出。\n2. 点击「验证就绪交接」，先完成程序化断言与步骤日志检查。\n3. 对照下方配置色块与路径目视核对无误后，在 Result 中人工勾选 PASS / FAIL。',
    expected:
      '程序化前置断言通过（preventAutoHideAsync 返回 true、重复 hide/hideAsync 幂等）；目视确认冷启动背景为浅灰（#F2F2F7）并居中显示应用图标，首屏就绪后平滑淡出且不阻塞页面交互。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '淡出选项切换与重载目检',
    desc: '切换慢速淡出、无动画立即隐藏与默认选项，配合开发菜单 Reload 肉眼验证动画差异。',
    action: '应用选项',
    precondition:
      '已安装开发版 HarmonyOS 示例应用（Metro 连接正常），可通过摇一摇或开发菜单触发 Reload。',
    steps:
      '1. 点击「慢速淡出（1200ms）」，确认日志记录已生效，然后打开开发菜单触发 Reload，观察启动画面明显缓慢淡出（约 1.2 秒）。\n2. 再次进入本页点击「无动画立即隐藏（0ms）」，触发 Reload，观察启动画面直接消失无渐隐动画。\n3. 测试完成后点击「恢复默认（400ms 淡出）」，在 Result 中按目视结果勾选 PASS / FAIL。',
    expected:
      'setOptions 跨 Reload 持久生效：1200ms 模式下启动画面明显缓慢淡出；0ms/fade=false 模式下立即消失；恢复默认后回到 400ms 平滑淡出。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: '同步隐藏启动画面',
    desc: '连续两次同步调用 SplashScreen.hide()，核对返回值均为 undefined 且页面可交互。',
    action: '执行 hide',
    precondition: BASE_PRECONDITION,
    steps:
      '1. 点击下方「执行 hide」按钮。\n2. 观察「步骤日志」中两次调用 SplashScreen.hide() 的实测返回值均为 undefined。\n3. 核对 Result 自动判定为 PASS，并尝试滑动页面确认未阻塞交互。',
    expected:
      '连续两次调用 hide() 均无异常完成且返回 undefined，页面保持可操作，Result 自动判定 PASS。',
  },
  'F-04-002': {
    id: 'F-04-002',
    title: '异步隐藏启动画面',
    desc: '连续两次异步调用 SplashScreen.hideAsync()，核对 resolve 值为 undefined 且页面可交互。',
    action: '执行 hideAsync',
    precondition: BASE_PRECONDITION,
    steps:
      '1. 点击下方「执行 hideAsync」按钮。\n2. 观察「步骤日志」中两次 await SplashScreen.hideAsync() 的实测返回值均为 undefined。\n3. 核对 Result 自动判定为 PASS，并尝试滑动页面确认未阻塞交互。',
    expected:
      '连续两次调用 hideAsync() 均 resolve 为 undefined 且无异常，页面保持可操作，Result 自动判定 PASS。',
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
    data: [splashScreenCases['F-04-001'], splashScreenCases['F-04-002']],
  },
];
