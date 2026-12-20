export type LinearGradientCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type LinearGradientSection = {
  id: string;
  title: string;
  data: LinearGradientCaseSpec[];
};

export const linearGradientCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '原生模块与 API 导出',
    desc: '验证 ExpoLinearGradient 原生模块、原生视图管理器配置及 LinearGradient 组件导出完整。',
    action: '检查模块导出',
    precondition: '已在 HarmonyOS 设备或模拟器上安装并打开示例应用。',
    steps:
      '1. 点击「检查模块导出」按钮。\n2. 观察 Result 区域输出的逐项检查日志与最终判定状态。',
    expected:
      '自动判定 PASS：ExpoLinearGradient 原生模块已注册、原生视图管理器就绪且注册 colors/locations/startPoint/endPoint/borderRadii 属性，JS 层正确导出 LinearGradient 类组件。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '渐变方向与起止点格式',
    desc: '验证默认垂直渐变、水平、反向垂直、对角、反对角（对象 {x, y} 与数组元组 [x, y]）及 null 恢复默认行为。',
    action: '切换渐变方向',
    precondition: '已安装示例应用，页面顶部渐变卡片可见。',
    steps:
      '1. 依次点击下方 6 个方向按钮：「默认（缺省）」「水平（对象）」「反向垂直（对象）」「对角（对象）」「反对角（数组元组）」「null 恢复默认」。\n2. 每次切换后观察卡片中「红 → 黄 → 蓝」的渐变走向是否与按钮方向一致。\n3. 确认 Result 前置检查通过后，在 Result 区域完成人工审核判定。',
    expected:
      '缺省或传 null 时均为上红 → 中黄 → 下蓝的垂直渐变；水平为左红右蓝；反向垂直为下红上蓝；对角为左上红→右下蓝；反对角 [1,0]→[0,1] 为右上红→左下蓝，对象与元组格式均即时重绘。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: '多色插值与透明色混合',
    desc: '验证 2 色、3 色、5 色多色段平滑过渡、命名色/rgba，以及含 transparent 渐变叠在条纹底景上的淡出效果。',
    action: '切换色板',
    precondition: '已安装示例应用，页面内上方多色卡片与下方条纹透明卡片均可见。',
    steps:
      '1. 依次点击「2 色基础」「3 色过渡」「5 色光谱」「命名色与 rgba」按钮，观察上方渐变卡片色彩过渡是否平滑自然。\n2. 观察下方叠加在黑白条纹与橙色文字上的蓝色透明卡片：顶部接近纯蓝，向下逐渐淡出至完全透明。\n3. 确认 Result 前置检查通过后完成人工审核判定。',
    expected:
      '2/3/5 色及命名色/rgba 均平滑过渡无断层；透明渐隐卡片从顶部深蓝自然过渡到底部 transparent，底层黑白条纹与“底层参考文字”越往下越清晰透出。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '自定义 locations 与硬过渡',
    desc: '验证均匀分布、偏移停靠（首尾色延伸）、50% 单点硬过渡以及三段纯色带硬过渡效果。',
    action: '切换停靠模式',
    precondition: '已安装示例应用，页面顶部渐变卡片可见。',
    steps:
      '1. 依次点击「均匀分布 (null)」「偏移延伸 [0.2, 0.65, 0.85]」「50% 硬过渡」「三段硬色带」。\n2. 核对「偏移延伸」时左端 0~20% 为纯红、右端 85~100% 为纯蓝；核对「50% 硬过渡」与「三段硬色带」分界线清晰锐利无模糊。\n3. 确认 Result 前置检查通过后完成人工审核判定。',
    expected:
      'locations=null 颜色均匀分布；未覆盖 [0, 1] 两端时首尾颜色自动向两端延伸纯色；相邻相同停靠值处呈现无模糊的锐利硬过渡分界线。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '视图外起止坐标延伸',
    desc: '对比标准 [0, 1] 端点与超出视图边界的坐标（如 -0.5 → 1.5、-1 → 2、0.5 → 1.8）对渐变跨度与色域的影响。',
    action: '切换坐标跨度',
    precondition: '已安装示例应用，页面内上方标准对照条与下方测试卡片均可见。',
    steps:
      '1. 先观察上方标准对照条 (0, 0.5) → (1, 0.5)：最左端为纯红、最右端为纯绿。\n2. 依次点击下方「水平延伸 (-0.5 → 1.5)」「超宽延伸 (-1 → 2)」「对角延伸 (-0.3 → 1.3)」「偏心外推 (0.5 → 1.8)」。\n3. 与上方对照条对比：前 3 项左右边缘颜色应明显比标准条更柔和（未到达纯红/纯绿）；「偏心外推」左半部分应保持纯红，右半部分才开始向偏绿过渡。\n4. 确认 Result 前置检查通过后完成人工审核判定。',
    expected:
      '视图外起止坐标精确投影并插值裁剪到视图区间，前 3 项比标准对照条明显更柔和舒缓；「偏心外推 (0.5 → 1.8)」左半为纯红、右半仅过渡到约 38% 绿度，不出现被压扁成标准 0→1 渐变的现象。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '圆角裁剪与动态尺寸重绘',
    desc: '验证未设置 overflow: hidden 时的 borderRadius 统一圆角、四角独立圆角裁剪，以及动态改变高度时的同步重绘。',
    action: '切换圆角与尺寸',
    precondition: '已安装示例应用，页面顶部渐变卡片可见（卡片故意不设 overflow: hidden 以验证原生圆角裁剪）。',
    steps:
      '1. 依次点击「直角 0」「统一圆角 20」「分角圆角」「胶囊圆角」，检查渐变背景四角是否严格贴合圆角，无直角颜色溢出。\n2. 点击「切换为展开高度 (168dp)」与「切换为紧凑高度 (84dp)」，观察高度变化与 LinearGradient onLayout 数值同步更新，对角渐变完整铺满新区域。\n3. 确认 Result 前置检查通过后完成人工审核判定。',
    expected:
      '渐变背景严格按统一圆角、各角独立圆角与胶囊圆角裁剪无四角溢出；高度在 84dp 与 168dp 之间切换时同步重绘，onLayout 尺寸更新正确且无留白或错位。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '子组件触控透传验证',
    desc: '验证渐变层 HitTestMode.None 不阻断内部子按钮点击，且布局尺寸回传正常。',
    action: '点此验证渐变内点击',
    precondition: '已安装示例应用，页面顶部渐变卡片及其内部黑色按钮可见。',
    steps:
      '1. 直接点击渐变卡片内部的黑色按钮「点此验证渐变内点击」。\n2. 观察点击计数递增、LinearGradient onLayout 尺寸非零，以及 Result 自动判定为 PASS。',
    expected:
      '自动判定 PASS：LinearGradient 完成非零尺寸布局，渐变层 HitTestMode.None 不拦截内部子组件触摸事件，按钮点击计数递增。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: '非法 colors/locations/端点保护边界',
    desc: '验证少于 2 色、locations 偏长截断、locations 偏短/逆序/越界/NaN 及非法端点数组时的容错与恢复。',
    action: '测试边界输入',
    precondition: '已安装示例应用；初始状态为合法的「暖色基线（红→黄水平渐变）」。',
    steps:
      '1. 确认初始卡片为红 → 黄水平渐变。\n2. 依次点击非法项「仅 1 色」「locations 偏短」「locations 逆序」「locations 越界/NaN」，确认应用不崩溃且卡片保留上一帧有效渐变不被破坏。\n3. 点击「locations 偏长（截断）」确认变为绿 → 蓝渐变；点击「非法端点 [0]」确认回退为橙 → 粉垂直渐变。\n4. 最后点击「恢复合法蓝紫渐变」，确认立即恢复绘制蓝 → 紫水平渐变，然后在 Result 完成人工审核判定。',
    expected:
      'locations 偏长时警告并截断正常绘制；少于 2 色、locations 偏短/逆序/越界/NaN 均由原生安全拒绝并保留上一帧有效渐变不崩溃；非法端点回退默认垂直方向；恢复合法参数后立即重绘蓝紫渐变。',
  },
  'F-03-004': {
    id: 'F-03-004',
    title: 'Android 专属 dither 属性平台适用性',
    desc: '检查 Android 平台特有属性 dither（@platform android）在 HarmonyOS 上的平台适用性与安全兼容。',
    action: '检查 dither 平台适用性',
    precondition: '已安装示例应用；dither 为 Android 平台特有属性（用于控制 Android Paint.DITHER_FLAG），HarmonyOS 不适用。',
    steps:
      '1. 页面已向 LinearGradient 传入 dither 属性，可点击「dither=true / false / undefined」确认渲染无崩溃。\n2. 点击「检查 dither 平台适用性」，核对 Result 进入「条件不满足」并说明原因。',
    expected:
      '条件不满足：明确提示 dither 为 Android 平台特有属性（@platform android），HarmonyOS 不适用（HarmonyOS 安全忽略该属性并按 ArkUI 默认方式平滑渲染渐变）。',
  },
} satisfies Record<string, LinearGradientCaseSpec>;

export const expoLinearGradientSections: LinearGradientSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与基础渐变',
    data: [
      linearGradientCases['F-01-001'],
      linearGradientCases['F-01-002'],
      linearGradientCases['F-01-003'],
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 locations 停靠点与视图外坐标',
    data: [
      linearGradientCases['F-02-001'],
      linearGradientCases['F-02-002'],
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 圆角裁剪、触控与平台边界',
    data: [
      linearGradientCases['F-03-001'],
      linearGradientCases['F-03-002'],
      linearGradientCases['F-03-003'],
      linearGradientCases['F-03-004'],
    ],
  },
];
