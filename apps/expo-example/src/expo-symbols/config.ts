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
    desc: '验证 SymbolModule 原生模块、JS 导出及 isSymbolAvailable 合法/非法名称判定。',
    action: '检查模块导出',
    expected:
      'SymbolModule 原生模块已注册且包含 isSymbolAvailable，JS 导出 SymbolView 与 unstable_getMaterialSymbolSourceAsync；合法鸿蒙图标返回 true，缺失名称、带前缀或含非法字符的名称返回 false。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '名称动态切换与挂载生命周期',
    desc: '动态修改 name.harmony 并在有效图标、缺失图标与卸载/重挂载之间切换。',
    action: '记录当前状态',
    steps:
      '1. 依次点击「房屋」「Wi-Fi」「文件夹」「不存在的名称」，或手动修改输入框中的 name.harmony。\n2. 观察预览区域及 onLayout 尺寸变化，并切换「卸载组件 / 挂载组件」。\n3. 点击「记录当前状态」核对结果。',
    expected:
      '有效名称直接切换鸿蒙系统图标无需重新挂载；不存在的名称显示 fallback，切回有效名称立即恢复；卸载与重新挂载过程无崩溃且 onLayout 正常回传。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: '非鸿蒙名称与 Fallback 渲染',
    desc: '验证 SF 字符串、仅其他平台字段、带 sys.symbol. 前缀、空串及缺省 fallback 行为。',
    action: '校验非鸿蒙名称',
    steps:
      '1. 观察下方 7 组非鸿蒙/无效名称样例的渲染结果。\n2. 点击「校验非鸿蒙名称」确认原生查询全部返回 false。',
    expected:
      'SF 字符串、仅 ios/android/web 对象、空串、sys.symbol. 前缀及不存在名称均显示 fallback；未提供 fallback 时不渲染任何内容；走 fallback 分支时不触发 size/颜色校验异常。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'size 尺寸、0 值隐藏与容器样式',
    desc: '验证 size 切换（24/48/72/96/0）以及 style 覆盖容器宽高时的居中表现。',
    action: '记录尺寸与布局',
    steps:
      '1. 依次切换 size 为 24、48、72、96、0，观察图标大小变化及 0 时隐藏图形。\n2. 切换「容器 120×120」对比默认 size×size 容器与自定义 style 容器。\n3. 点击「记录尺寸与布局」核对 onLayout 尺寸。',
    expected:
      '默认容器尺寸与 size×size 一致；size=0 时隐藏图形；设置 style={{ width: 120, height: 120 }} 后容器尺寸变为 120×120 且字形保持自身 size 居中显示。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: 'weight 字重映射与对象回退',
    desc: '验证 ultraLight 到 black 全部字重字符串及平台对象 weight 回退为 400 的显示效果。',
    action: '记录字重样本',
    steps:
      '1. 观察上方 10 个字重（unspecified 及 ultraLight–black）横向对比矩阵。\n2. 点击下方按钮交互切换单图字重（含对象形式 { ios, android }），确认无报错。',
    expected:
      '支持变重的图标从 ultraLight(100) 到 black(900) 笔画由细变粗；unspecified 与对象形式 weight 按 400 显示且不抛出异常。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: 'type 渲染模式与 colors 调色板',
    desc: '切换 monochrome / hierarchical / palette / multicolor 及多色/单色/空调色板。',
    action: '记录配色配置',
    steps:
      '1. 依次点击 monochrome、hierarchical、palette、multicolor 观察文件夹图标图层效果。\n2. 在 palette 模式下依次切换「三色调色板」「四色（仅取前三）」「单色」「字符串单色」「清空 colors」。',
    expected:
      'monochrome 单色渲染，hierarchical 按图层透明度分层，multicolor 显示系统多色；palette 需至少两个颜色才生效且最多使用前三个，单色或空数组恢复默认单色。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: 'tintColor 优先级、透明色与重置',
    desc: '验证 tintColor 覆盖 colors、hierarchical 保留分层透明、transparent 隐藏及移除恢复。',
    action: '记录着色状态',
    steps:
      '1. 在 palette 与 hierarchical 模式间切换，分别点击「红色覆盖」「品牌蓝」「全透明」「移除 tint」。\n2. 观察图标颜色变化，确认移除 tintColor 后恢复调色板或系统默认配色。',
    expected:
      'tintColor 优先于 colors；hierarchical 保留分层透明度，其余模式整图单色；transparent 使图形完全不可见；移除 tintColor 后正确恢复 colors 调色板或系统默认配色。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: '非法 size 与非法颜色异常校验',
    desc: '验证负数/NaN/Infinity size 抛出 RangeError，非法颜色抛出 TypeError，fallback 跳过校验。',
    action: '运行参数校验测试',
    expected:
      'size 为 -1/NaN/Infinity/-Infinity 抛出 RangeError；tintColor 或 colors 前三项含非法颜色抛出 TypeError；fallback 分支传入非法 size 和颜色不抛出异常。',
  },
  'F-04-002': {
    id: 'F-04-002',
    title: '平台边界属性与 Material 接口',
    desc: '验证 unstable_getMaterialSymbolSourceAsync 返回 null，以及 scale/resizeMode/animationSpec 兼容忽略。',
    action: '执行边界接口检查',
    steps:
      '1. 点击「执行边界接口检查」，校验 unstable_getMaterialSymbolSourceAsync 返回值。\n2. 观察下方带 scale / resizeMode / animationSpec 的 SymbolView 保持静态正常渲染。',
    expected:
      'unstable_getMaterialSymbolSourceAsync 恒 resolve 为 null；传入 scale、resizeMode、animationSpec 不报错，图标保持固定字号居中静态显示。',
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
    data: [
      {
        id: 'F-05-001',
        title: '导出 Material 符号图片',
        desc: '在 Android 生成图标并预览，核对鸿蒙返回的兼容结果。',
        action: '生成 home 符号图片',
        expected: 'Android 有效名称返回可预览图片；鸿蒙返回 null。symbol=null 返回 null。',
      },
    ],
  },
];
