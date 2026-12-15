export type StatusBarCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type StatusBarSection = {
  id: string;
  title: string;
  data: StatusBarCaseSpec[];
};

export const statusBarCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: 'API 导出与 SDK 57 契约',
    desc: '验证 expo-status-bar 仅导出 3 项运行时符号、静态方法别名恒等且无旧版废弃函数。',
    action: '检查模块导出',
    expected: 'expo-status-bar 仅导出 StatusBar、setStatusBarStyle、setStatusBarHidden，别名与 StatusBar.setStyle / StatusBar.setHidden 恒等且 arity 为 2；已移除的 backgroundColor / translucent / networkActivityIndicatorVisible 均不存在；零 Expo 原生模块注册。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '伴生门面与 RN 执行层探测',
    desc: '验证 本地状态栏兼容入口 再导出一致，且 HarmonyOS React Native StatusBar 执行层可用。',
    action: '探测执行层',
    expected: '本地状态栏兼容入口 与 expo-status-bar 导出面完全一致；React Native StatusBar 暴露 setBarStyle、setHidden、_propsStack，且 currentHeight 为正数、默认背景色非空。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '样式四值折算（setStyle）',
    desc: '验证 light、dark、auto、inverted 四种样式经 StatusBar.setStyle 与 setStatusBarStyle 正确折算。',
    action: '验证四值折算',
    expected: 'light 恒折算为 light-content、dark 恒折算为 dark-content；auto 与 inverted 根据当前 Appearance 色系正确映射为相反的 barStyle；测试结束后自动恢复为 auto 默认样式。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '显隐命令式往返（setHidden）',
    desc: '验证 StatusBar.setHidden 与 setStatusBarHidden 在多种动画参数下正确翻转并复位隐藏状态。',
    action: '验证显隐往返',
    expected: '调用 setHidden(true) 后隐藏状态翻转为 true，支持 none / fade / slide 动画参数且不抛异常；调用 setStatusBarHidden(false) 后恢复为可见（false）。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: '缺省参数与非法样式边界',
    desc: '验证 style 传入 undefined 时按 auto 折算，传入非枚举字符串时不抛异常并安全回退。',
    action: '验证边界入参',
    expected: 'setStyle(undefined) 回退到 auto 折算规则，setHidden(false, undefined) 正常执行；传入非枚举样式（如 "bogus"）时不抛异常并静默回退为 dark-content，结束后恢复默认状态。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '声明式 <StatusBar> 挂载栈与卸载还原',
    desc: '验证声明式组件挂载时压入 RN StatusBar props 栈、按 inverted 折算，卸载后出栈还原。',
    action: '验证组件栈',
    expected: '挂载 <StatusBar style="inverted" hidden={false} /> 后，_propsStack 深度加 1 且栈顶 barStyle 与 inverted 折算值一致；卸载后 _propsStack 深度恢复到初始基线。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '样式与显隐交互切换（目检）',
    desc: '通过声明式组件或命令式 API 实时切换状态栏文字颜色、显隐及动画选项，退出页面自动复位。',
    action: '记录当前状态',
    precondition: '在 HarmonyOS 真机上运行示例应用，屏幕顶部系统状态栏可见。',
    steps: '1. 切换「声明式组件 / 命令式 API」模式。\n2. 依次点击 light、dark、auto、inverted，观察顶部状态栏时间与图标明暗变化。\n3. 切换「隐藏状态栏 / 显示状态栏」，观察状态栏消失与重新出现。\n4. 点击「恢复默认」或返回上一页，确认状态栏恢复可见与默认深色图标。',
    expected: '切换 light 时状态栏图标变浅色，切换 dark 时变深色；切换隐藏时顶部状态栏消失，恢复后正常显示；点击恢复默认或离开页面时状态栏自动复位。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: '多组件叠加优先级（目检）',
    desc: '同时挂载底层与顶层两个 <StatusBar> 组件，验证后挂载者覆盖前者、卸载顶层后自动回退。',
    action: '读取当前栈状态',
    precondition: '在 HarmonyOS 真机上运行示例应用，屏幕顶部系统状态栏可见。',
    steps: '1. 先挂载「底层 StatusBar（dark / 可见）」，观察顶部状态栏图标为深色。\n2. 再挂载「顶层 StatusBar（light / 可选隐藏）」，观察顶层配置覆盖底层生效。\n3. 卸载「顶层 StatusBar」，确认状态栏自动回退到底层的深色可见配置。',
    expected: '每挂载一个 <StatusBar> 时 _propsStack 深度增加 1，后挂载的顶层组件属性优先覆盖底层；卸载顶层组件后立即还原为底层配置，离开页面时全部卸载复位。',
  },
} satisfies Record<string, StatusBarCaseSpec>;

export const expoStatusBarSections: StatusBarSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与执行层基线',
    data: [
      statusBarCases['F-01-001'],
      statusBarCases['F-01-002'],
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 命令式控制与边界行为',
    data: [
      statusBarCases['F-02-001'],
      statusBarCases['F-02-002'],
      statusBarCases['F-02-003'],
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 声明式组件与真机视觉交互',
    data: [
      statusBarCases['F-03-001'],
      statusBarCases['F-03-002'],
      statusBarCases['F-03-003'],
    ],
  },
];
