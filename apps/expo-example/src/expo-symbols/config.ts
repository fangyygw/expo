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
    title: '非鸿蒙名称与 Fallback 渲染',
    desc: '验证 SF 字符串、仅其他平台字段、带 sys.symbol. 前缀、空串及缺省 fallback 行为。',
    action: '校验非鸿蒙名称',
    precondition: '已安装示例应用，下方 8 行对比列表均已渲染。',
    steps:
      '1. 逐行目视检查下方 8 组非鸿蒙/无效名称样例：前 7 行应显示对应 fallback 标签，最后 1 行（不传 fallback）应为空白占位。\n2. 点击「校验非鸿蒙名称」，确认前置原生查询全为 false 后，在 Result 完成人工审核。',
    expected:
      '前置断言通过；SF 字符串、仅 ios/android/web 对象、空串、sys.symbol. 前缀及不存在名称均显示 fallback；缺省 fallback 时不渲染任何内容；走 fallback 分支时不触发 size/颜色校验异常。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'size 尺寸、0 值隐藏与容器样式',
    desc: '验证 size 切换（24/48/72/96/0）以及 style 覆盖容器宽高时的居中表现。',
    action: '校验尺寸与布局',
    precondition: '已安装示例应用，页面预览框中显示蓝色虚线边框与房屋图标。',
    steps:
      '1. 依次点击「size=24」「size=48」「size=72」「size=96」「size=0（隐藏）」，观察图标大小变化及 size=0 时隐藏图形。\n2. 点击「应用 style 120×120 容器」，观察蓝色虚线框扩大为 120×120 且图标按自身 size 居中显示。\n3. 点击「校验尺寸与布局」，确认实测 onLayout 与预期容器尺寸完全一致后完成人工审核。',
    expected:
      '前置尺寸断言通过；默认容器尺寸等于 size×size，size=0 时隐藏图形；设置 style 120×120 后容器实测为 120×120 且字形保持自身 size 居中不拉伸。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: 'weight 字重映射与对象回退',
    desc: '验证 ultraLight 到 black 全部字重字符串及平台对象 weight 回退为 400 的显示效果。',
    action: '校验并记录字重样本',
    precondition: '已安装示例应用，页面上方 10 个字重矩阵与下方大图预览区可见。',
    steps:
      '1. 观察上方 10 个字重（unspecified 及 ultraLight–black）横向对比矩阵的笔画粗细变化。\n2. 依次点击下方「ultraLight (100)」「regular (400)」「bold (700)」「black (900)」「平台对象 (回退 400)」，确认大图同步更新且无报错。\n3. 点击「校验并记录字重样本」，确认前置布局检查通过后完成人工审核。',
    expected:
      '前置布局断言通过；支持多字重的系统图标从 ultraLight(100) 到 black(900) 笔画逐级变粗；unspecified 与平台对象形式 weight 按 400 显示且不抛异常。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: 'type 渲染模式与 colors 调色板',
    desc: '切换 monochrome / hierarchical / palette / multicolor 及多色/单色/空调色板。',
    action: '校验并记录配色配置',
    precondition: '已安装示例应用，页面预览区显示多图层文件夹系统图标（ohos_folder_badge_plus）。',
    steps:
      '1. 依次点击「monochrome」「hierarchical」「palette」「multicolor」，观察文件夹图标的图层渲染差异。\n2. 切回 palette 模式，依次点击「三色调色板」「四色（截断取前三）」「单色数组」「单色字符串」「清空 colors」，核对配色生效与回退效果。\n3. 点击「校验并记录配色配置」，确认前置断言通过后完成人工审核。',
    expected:
      '前置断言通过；monochrome 单色渲染，hierarchical 按图层透明度分层，multicolor 显示系统多色；palette 需至少 2 色才生效且最多取前 3 色，单色或空数组恢复默认单色。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: 'tintColor 优先级、透明色与重置',
    desc: '验证 tintColor 覆盖 colors、hierarchical 保留分层透明、transparent 隐藏及移除恢复。',
    action: '校验并记录着色状态',
    precondition: '已安装示例应用，页面预览区显示文件夹系统图标（底层已配置三色 colors）。',
    steps:
      '1. 在「palette 模式」「hierarchical 模式」「multicolor 模式」间切换。\n2. 分别点击「红色覆盖」「品牌蓝」「全透明」「移除 tint」，观察图标颜色覆盖、完全隐身及恢复底色的效果。\n3. 点击「校验并记录着色状态」，确认前置断言通过后完成人工审核。',
    expected:
      '前置断言通过；tintColor 优先于 colors；hierarchical 下保留分层透明度，其余模式整图单色；transparent 使图形完全不可见；移除 tintColor 后恢复 colors 调色板或系统默认配色。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: '非法 size 与非法颜色异常校验',
    desc: '验证负数/NaN/Infinity size 抛出 RangeError，非法颜色抛出 TypeError，fallback 跳过校验。',
    action: '运行参数校验测试',
    precondition: '已安装示例应用，系统符号 house_fill 可用。',
    steps:
      '1. 点击「运行参数校验测试」按钮。\n2. 查看 Result 区域的逐条断言日志，核对结论自动判定为 PASS。',
    expected:
      '自动判定 PASS：size 为 -1 / NaN / Infinity / -Infinity 全部抛出 RangeError；tintColor 或 colors 含非法颜色抛出 TypeError；缺失符号走 fallback 分支时跳过校验且不抛异常。',
  },
  'F-04-002': {
    id: 'F-04-002',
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
    title: 'F-04 参数校验与平台边界',
    data: [symbolCases['F-04-001'], symbolCases['F-04-002']],
  },
  {
    id: 'F-05',
    title: 'F-05 独立图像导出方法',
    data: [symbolCases['F-05-001']],
  },
];
