export type SymbolCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type SymbolSection = {
  id: string;
  title: string;
  data: SymbolCaseSpec[];
};

export const symbolCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '原生模块导出与符号查询',
    desc: '验证 SymbolModule 原生模块、原生视图属性注册、JS 导出及 isSymbolAvailable 合法/非法名称判定。',
    action: '检查模块导出',
    precondition: '已在 HarmonyOS 设备或模拟器上安装并打开示例应用。',
    steps:
      '1. 点击「检查模块导出」按钮。\n2. 查看 Result 区域的逐项步骤日志，核对原生模块、视图属性、JS 导出与合法/非法名称探测全部通过并自动判定为 PASS。',
    expected:
      '自动判定 PASS：SymbolModule 原生模块与视图属性（name/size/weight/tintColor/type/colors）注册完整，JS 导出 SymbolView 与 unstable_getMaterialSymbolSourceAsync；合法鸿蒙图标返回 true，缺失/带前缀/非法字符名称均返回 false。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '名称动态切换与挂载生命周期',
    desc: '动态修改 name.harmony 并在有效图标、缺失图标与卸载/重挂载之间切换。',
    action: '校验并记录当前状态',
    precondition: '已安装示例应用，页面顶部预览区显示系统房屋图标（house_fill）。',
    steps:
      '1. 依次点击「房屋」「Wi-Fi」「文件夹」「不存在的名称」，或手动修改 name.harmony 输入框。\n2. 观察预览区图标实时切换，点击「卸载组件 / 挂载组件」确认重挂载正常且 onLayout 显示 64 × 64。\n3. 点击「校验并记录当前状态」，确认前置断言通过后在 Result 完成人工审核。',
    expected:
      '前置断言通过；有效名称即时切换鸿蒙系统图标无需重新挂载，不存在的名称显示 fallback 文本，切回有效名称立即恢复，卸载与重新挂载过程无崩溃且 onLayout 正常回传。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: '有效名称对照与 Fallback 渲染',
    desc: '对比有效名称与非鸿蒙/无效名称（SF 字符串、仅其他平台字段、带前缀、空串及缺省 fallback）。',
    action: '校验非鸿蒙名称',
    precondition: '已安装示例应用，下方 10 行对比列表均已渲染。',
    steps:
      '1. 目视检查前 2 行对照：「跨平台完整名称」三端均显示房屋图标；「仅鸿蒙」在鸿蒙上显示房屋图标，在 iOS/Android 显示 fallback。\n2. 核对下方 7 行非当前平台/无效名称均显示 fallback 标签，最后 1 行（不传 fallback）为空白占位。\n3. 点击「校验非鸿蒙名称」，确认前置原生查询全为 false 后，在 Result 完成人工审核。',
    expected:
      '前置断言通过；有效对照行正常显示房屋图标，非鸿蒙/无效名称均显示 fallback；缺省 fallback 时不渲染任何内容；走 fallback 分支时不触发 size/颜色校验异常。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'size 尺寸、0 值隐藏与容器样式',
    desc: '验证 size 切换（24/48/72/96/0）以及 style 覆盖容器宽高时的居中表现。',
    action: '校验尺寸与布局',
    precondition: '已安装示例应用，页面预览框中显示蓝色虚线边框与房屋图标。',
    steps:
      '1. 依次点击「size=24」「size=48」「size=72」「size=96」「size=0（隐藏）」，观察图标大小变化及 size=0 时隐藏图形。\n2. 切回 size=24，点击「应用 style 120×120 容器」，观察蓝色虚线框和图形是否居中。\n3. 点击「校验尺寸与布局」，确认实测 onLayout 与预期容器尺寸完全一致后完成人工审核。',
    expected:
      '默认容器宽高等于 size，0 时隐藏图形。容器改为 120×120 后图形居中，iOS 按 scaleAspectFit 等比缩放，Android 和鸿蒙保持自身尺寸。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: 'weight 字重映射与跨端对象',
    desc: '验证三端字重变化：iOS/HarmonyOS 使用字符串字重，Android 通过 expo-symbols/androidWeights/* 映射。',
    action: '校验并记录字重样本',
    precondition: '已安装示例应用，页面上方 10 个字重矩阵与下方大图预览区可见。',
    steps:
      '1. 观察上方 10 个字重（unspecified 及 ultraLight–black）横向对比矩阵的笔画粗细变化。\n2. 依次点击下方「ultraLight (100)」「regular (400)」「bold (700)」「black (900)」「平台对象 (iOS/Android 700 · 鸿蒙回退 400)」，确认大图同步更新且无报错。\n3. 点击「校验并记录字重样本」，确认前置布局检查通过后完成人工审核。',
    expected:
      '前置布局断言通过；支持多字重的图标在三端随字重从细到粗变化（Android 最高 700Bold）；鸿蒙传入对象形式 weight 时按 400 显示且不抛异常。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: 'type 渲染模式与 colors 调色板',
    desc: 'iOS 与 HarmonyOS 切换 monochrome / hierarchical / palette / multicolor 及多色调色板（Android 提示不适用）。',
    action: '校验并记录配色配置',
    precondition: '已安装示例应用，页面预览区显示多图层文件夹系统图标。',
    steps:
      '1. 在 iOS / HarmonyOS 上：依次点击「monochrome」「hierarchical」「palette」「multicolor」，观察文件夹图标的图层渲染差异。\n2. 依次点击「双色调色板 (蓝+橙)」「冷暖对比 (绿+红)」「四色（按图层取前色）」「清空 colors」（会自动切回 palette 模式），核对配色生效与恢复默认单色效果。\n3. 在 Android 上：不支持多色/分层渲染，直接点击「校验并记录配色配置」确认进入「条件不满足」。',
    expected:
      'iOS / HarmonyOS 前置断言通过，4 种渲染模式与调色板切换生效（点击调色板按钮自动切回 palette）；Android 进入「条件不满足」。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: 'tintColor 优先级、透明色与重置',
    desc: 'iOS 与 HarmonyOS 验证 tintColor 覆盖 colors、hierarchical 分层透明、transparent 隐藏及重置（Android 提示不适用）。',
    action: '校验并记录着色状态',
    precondition: '已安装示例应用，页面预览区显示文件夹系统图标（底层已配置三色 colors）。',
    steps:
      '1. 在 iOS / HarmonyOS 上：在「palette / hierarchical / multicolor」间切换，再分别点击「红色覆盖」「品牌蓝」「全透明」「移除 tint」，观察覆盖、隐身与恢复效果。\n2. 在 Android 上：不支持 type 与 colors，直接点击「校验并记录着色状态」确认进入「条件不满足」。',
    expected:
      'iOS / HarmonyOS 前置断言通过，tintColor 优先于 colors，transparent 时完全不可见，移除 tintColor 后恢复调色板或系统默认配色；Android 进入「条件不满足」。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: 'iOS 专属属性（scale/resizeMode/animationSpec）平台适用性',
    desc: '检查 iOS 平台特有属性（scale / resizeMode / animationSpec）在 HarmonyOS 上的平台适用性与零崩溃兼容。',
    action: '检查 iOS 专属属性适用性',
    precondition: '已安装示例应用；scale、resizeMode 与 animationSpec 均为 iOS 平台特有属性（@platform ios）。',
    steps:
      '1. 确认上方传入 scale="large"、resizeMode="scaleAspectFill" 与 animationSpec 的 SymbolView 正常静态显示无崩溃。\n2. 点击「检查 iOS 专属属性适用性」，核对 Result 进入「条件不满足」并清晰说明原因。',
    expected:
      '条件不满足：明确提示 scale / resizeMode / animationSpec 为 iOS 平台特有属性（@platform ios），HarmonyOS 不适用（HarmonyOS 安全忽略并保持静态渲染，推荐使用 size / weight / type / colors / tintColor）。',
  },
  'F-05-001': {
    id: 'F-05-001',
    title: '导出 Material 符号图片（Android 专属）',
    desc: '验证 Android 平台特有 API unstable_getMaterialSymbolSourceAsync 在 Android 导出图标、在 HarmonyOS 进入条件不满足。',
    action: '生成 home 符号图片',
    precondition: 'unstable_getMaterialSymbolSourceAsync 为 Android 平台特有 API（@platform android，用于将 Material Symbols 字体渲染为图片），HarmonyOS 不适用。',
    steps:
      '1. 点击「生成 home 符号图片」按钮。\n2. 在 HarmonyOS 上核对空桩调用无崩溃返回 null，且 Result 进入「条件不满足」并说明原因与推荐替代方案（在 Android 上则显示生成的蓝色 home 图标并自动 PASS）。',
    expected:
      'HarmonyOS 上进入「条件不满足」（注明该 API 为 Android 平台特有、鸿蒙空桩返回 null，推荐直接使用 <SymbolView name={{ harmony }} />）；Android 上有效名称返回可预览图片且 symbol=null 返回 null。',
  },
} satisfies Record<string, SymbolCaseSpec>;

export const methodCases: Readonly<Record<string, string>> = {
  unstable_getMaterialSymbolSourceAsync: 'F-05-001',
};

export const expoSymbolsSections: SymbolSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与符号解析',
    data: [symbolCases['F-01-001'], symbolCases['F-01-002'], symbolCases['F-01-003']],
  },
  {
    id: 'F-02',
    title: 'F-02 尺寸、字重与布局',
    data: [symbolCases['F-02-001'], symbolCases['F-02-002']],
  },
  {
    id: 'F-03',
    title: 'F-03 渲染模式与着色策略',
    data: [symbolCases['F-03-001'], symbolCases['F-03-002']],
  },
  {
    id: 'F-04',
    title: 'F-04 iOS 专属属性边界',
    data: [symbolCases['F-04-001']],
  },
  {
    id: 'F-05',
    title: 'F-05 独立图像导出方法',
    data: [symbolCases['F-05-001']],
  },
];
