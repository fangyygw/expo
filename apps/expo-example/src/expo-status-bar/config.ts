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
    precondition: '已安装包含 expo-status-bar 的示例应用。',
    steps: '1. 点击「检查模块导出」。\n2. 观察「执行步骤日志」中枚举出的导出键、别名恒等校验与旧 API 缺席校验。\n3. 查看下方 Result 自动判定结果（PASS / FAIL）。',
    expected: 'expo-status-bar 仅导出 StatusBar、setStatusBarStyle、setStatusBarHidden，别名与 StatusBar.setStyle / StatusBar.setHidden 恒等且 arity 为 2；已移除的 backgroundColor / translucent / networkActivityIndicatorVisible 均不存在；零 Expo 原生模块注册。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '伴生门面与 RN 执行层探测',
    desc: '验证本地兼容入口再导出一致，且当前平台 React Native StatusBar 执行层可用。',
    action: '探测执行层',
    precondition: '已安装包含 expo-status-bar 与本地兼容入口的示例应用。',
    steps: '1. 点击「探测执行层」。\n2. 观察「执行步骤日志」中兼容入口引用对比、RN StatusBar 方法与状态栏高度读数。\n3. 查看下方 Result 自动判定结果（PASS / FAIL）。',
    expected: '本地兼容入口与 expo-status-bar 导出面完全一致；React Native StatusBar 暴露 setBarStyle、setHidden、_propsStack；Android / HarmonyOS 下 currentHeight 为正数且默认背景色非空（iOS 跳过该两项常量断言）。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '样式四值折算（setStyle）',
    desc: '验证 light、dark、auto、inverted 四种样式经 StatusBar.setStyle 与 setStatusBarStyle 正确折算。',
    action: '验证四值折算',
    precondition: '已安装包含 expo-status-bar 的示例应用。',
    steps: '1. 点击「验证四值折算」，自动依次调用 StatusBar.setStyle 与 setStatusBarStyle 测试 light / dark / auto / inverted。\n2. 观察「执行步骤日志」中每项样式对应的实际 RN barStyle 折算值及复位记录。\n3. 查看下方 Result 自动判定结果（PASS / FAIL）。',
    expected: 'light 恒折算为 light-content、dark 恒折算为 dark-content；auto 与 inverted 根据当前 Appearance 色系正确映射为相反的 barStyle；测试结束后自动恢复为 auto 默认样式。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '显隐命令式往返（setHidden）',
    desc: '验证 StatusBar.setHidden 与 setStatusBarHidden 在多种动画参数下正确翻转并复位隐藏状态。',
    action: '验证显隐往返',
    precondition: '已安装包含 expo-status-bar 的示例应用，屏幕处于全屏可见状态。',
    steps: '1. 点击「验证显隐往返」，自动使用默认及 none / fade / slide 参数反复隐藏并恢复顶部状态栏。\n2. 观察「执行步骤日志」中每步 hidden 状态（false → true → false）的实测值。\n3. 查看下方 Result 自动判定结果（PASS / FAIL），确认测试结束后状态栏保持可见。',
    expected: '调用 setHidden(true) 后隐藏状态翻转为 true，支持 none / fade / slide 动画参数且不抛异常；调用 setStatusBarHidden(false) 后恢复为可见（false）。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: '缺省参数与非法样式边界',
    desc: '验证 style 传入 undefined 时按 auto 折算，传入非枚举字符串时不抛异常并安全回退。',
    action: '验证边界入参',
    precondition: '已安装包含 expo-status-bar 的示例应用。',
    steps: '1. 点击「验证边界入参」，依次传入 undefined 样式、undefined 动画参数及非法样式 "bogus"。\n2. 观察「执行步骤日志」中每个边界入参的实际回退结果。\n3. 查看下方 Result 自动判定结果（PASS / FAIL）。',
    expected: 'setStyle(undefined) 回退到 auto 折算规则，setHidden(false, undefined) 正常执行；传入非枚举样式（如 "bogus"）时不抛异常并静默回退为 dark-content，结束后恢复默认状态。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '声明式 <StatusBar> 挂载栈与全属性校验',
    desc: '验证声明式组件挂载、更新与卸载全流程：style / hidden / animated / hideTransitionAnimation 正确压栈并还原。',
    action: '验证组件栈',
    precondition: '已安装包含 expo-status-bar 的示例应用。',
    steps: '1. 点击「验证组件栈」，自动执行「挂载 <StatusBar> → 动态更新全部 4 项属性 → 卸载组件」完整流程。\n2. 观察「执行步骤日志」中栈深度与栈顶 barStyle / hidden / animated / transition 字段明细。\n3. 查看下方 Result 自动判定结果（PASS / FAIL）。',
    expected: '挂载后 _propsStack 深度加 1，inverted / hidden=true / animated=true / hideTransitionAnimation="slide" 均正确入栈；更新为 dark / hidden=false / animated=false / hideTransitionAnimation="none" 后栈顶同步更新且 none 映射为默认 fade；卸载后栈深度完全还原。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '样式与显隐交互切换（目检）',
    desc: '通过声明式组件或命令式 API 实时切换状态栏文字颜色与显隐，前置状态断言通过后人工目视核对。',
    action: '记录当前状态',
    precondition: '在 iOS / Android / HarmonyOS 真机（非自由窗口/悬浮窗模式）上运行示例应用，屏幕顶部系统状态栏可见。',
    steps: '1. 切换「声明式组件 / 命令式 API」模式。\n2. 依次点击 style: light、dark、auto、inverted，观察顶部状态栏时间与图标明暗变化（浅底页面下 light 变浅、dark 变深）。\n3. 点击「隐藏状态栏 / 显示状态栏」，观察顶部状态栏消失与重新出现（注：hideTransitionAnimation 过渡动画差异见 F-04-001）。\n4. 点击「恢复默认」或返回上一页，确认状态栏恢复可见与默认深色图标，并核对 Result 人工审核项。',
    expected: '每次操作均先通过底层状态断言；HarmonyOS / Android（及 iOS 26 及以下 SDK）目视切换 light 时状态栏图标变浅、dark 时变深，隐藏时状态栏消失、恢复后重新显示；iOS 27+ SDK 已停用 RN 0.86 RCTStatusBarManager 依赖的 UIApplication 旧接口，系统视觉不发生变化属预期；离开页面自动复位。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: '多组件叠加优先级（目检）',
    desc: '同时挂载底层与顶层两个 <StatusBar> 组件，验证后挂载者覆盖前者、卸载顶层后自动回退。',
    action: '读取当前栈状态',
    precondition: '在 iOS / Android / HarmonyOS 真机（非自由窗口/悬浮窗模式）上运行示例应用，屏幕顶部系统状态栏可见。',
    steps: '1. 确认初始已挂载「底层 StatusBar（dark / 可见）」，观察顶部状态栏图标为深色。\n2. 点击「挂载顶层（light）」，观察顶部状态栏图标变为浅色（顶层覆盖底层）；可选点击「顶层改为隐藏」观察状态栏消失。\n3. 点击「卸载顶层（light）」，确认状态栏立即回退到底层的深色可见配置。\n4. 点击「读取当前栈状态」执行前置栈断言，确认无报错后按目视现象完成 Result 人工审核。',
    expected: '每挂载一个 <StatusBar> 时 _propsStack 深度增加 1，且栈顶属性与当前最高层组件一致；HarmonyOS / Android（及 iOS 26 及以下 SDK）目视顶层优先覆盖底层、卸载顶层后立即还原为底层配置；iOS 27+ SDK 已停用 RN 0.86 RCTStatusBarManager 依赖的 UIApplication 旧接口，视觉不变化属预期。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: 'iOS 专属动画参数平台边界（hideTransitionAnimation）',
    desc: '验证 hideTransitionAnimation（fade / slide）在 iOS 26 及以下 SDK 正常工作，在 Android / HarmonyOS 及 iOS 27+ SDK 上安全降级不崩溃并说明限制原因。',
    action: '验证平台边界',
    precondition: '已安装包含 expo-status-bar 的示例应用。',
    steps: '1. 点击「验证平台边界」，程序将先安全调用 hideTransitionAnimation="slide" / "fade" / "none" 并校验显隐切换不崩溃、可正常复位。\n2. 观察「执行步骤日志」中的降级校验记录。\n3. 查看下方 Result：iOS 26 及以下 SDK 判 PASS；Android / HarmonyOS 及 iOS 27+ SDK 应提示「条件不满足」并说明平台/SDK 限制原因。',
    expected: '传入 hideTransitionAnimation（none / fade / slide）均不抛异常且显隐切换正常复位；iOS 26 及以下 SDK 判 PASS，Android / HarmonyOS 及 iOS 27+ SDK（Apple 已停用 UIApplication.setStatusBarHidden:withAnimation:）明确标注为「条件不满足」与安全降级行为。',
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
  {
    id: 'F-04',
    title: 'F-04 平台差异与能力边界',
    data: [
      statusBarCases['F-04-001'],
    ],
  },
];
