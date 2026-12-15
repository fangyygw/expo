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
    desc: '验证 ExpoLinearGradient 原生模块、ExpoLinearGradientView 视图管理器及 LinearGradient 导出完整。',
    action: '检查模块导出',
    expected: 'ExpoLinearGradient 原生模块与原生视图管理器均已注册，JS 层正确导出 LinearGradient 类组件。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '渐变方向与起止点格式',
    desc: '验证默认垂直渐变、水平、对角、反对角（数组元组 [x, y] 与对象 {x, y}）及 null 恢复默认行为。',
    action: '切换渐变方向',
    steps: '1. 依次切换默认（缺省）、水平（对象）、垂直（对象）、对角（对象）、反对角（数组元组 [1,0]→[0,1]）以及 null 恢复默认。\n2. 核对渐变方向与箭头标签完全吻合。',
    expected: '缺省或传入 null 时呈现从上到下 (0.5, 0) → (0.5, 1) 垂直渐变；对象与数组元组格式的 start/end 均能即时重绘对应方向。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: '多色插值与透明色混合',
    desc: '验证 2 色、3 色、5 色多色段平滑过渡，以及含 alpha / transparent 颜色叠加在纹路底景上的渐变淡出。',
    action: '切换色板',
    steps: '1. 切换「2 色」「3 色」「5 色光谱」查看多色平滑插值。\n2. 观察下方透明渐隐卡片：顶部高饱和蓝色向下平滑过渡到完全透明，底部条纹清晰透出。',
    expected: '多色渐变颜色过渡平滑均匀无断层；透明渐隐卡片从不透明蓝色自然淡出至 transparent，下方棋盘/条纹底景逐步清晰显现。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '自定义 locations 与硬过渡',
    desc: '验证均匀分布、偏移停靠（首尾色延伸）、50% 单点硬过渡以及三段色带硬过渡效果。',
    action: '切换停靠模式',
    steps: '1. 切换「均匀分布 (null)」「偏移停靠 [0.2, 0.65, 0.85]」「50% 硬过渡 [0, 0.5, 0.5, 1]」「三段色带」。\n2. 核对偏移停靠两端纯色延伸，以及重复停靠值形成锐利分界线。',
    expected: 'locations=null 颜色均匀分布；未覆盖 [0, 1] 两端时首尾颜色向外延伸；相邻相同停靠点处呈现无模糊的锐利硬过渡分界。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '视图外起止坐标延伸',
    desc: '对比标准 [0, 1] 端点与超出视图边界的坐标（如 -0.5 → 1.5、-0.3 → 1.3）对渐变跨度的影响。',
    action: '切换坐标跨度',
    steps: '1. 观察上方标准范围 (0, 0.5) → (1, 0.5) 对照条。\n2. 在下方卡片切换「延伸 (-0.5 → 1.5)」「超宽 (-1 → 2)」「对角延伸 (-0.3,-0.3 → 1.3,1.3)」，对比色域柔和度变化。',
    expected: '视图外端点坐标使渐变轴向视图外延伸，视图内部仅截取中间段色带，过渡明显更舒缓柔和且不发生裁剪异常。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '圆角裁剪与动态尺寸重绘',
    desc: '验证 borderRadius 统一圆角、四角独立圆角裁剪，以及动态改变宽高触发 ArkUI Canvas 重绘。',
    action: '切换圆角与尺寸',
    steps: '1. 依次切换「直角」「统一圆角 20」「不对称分角圆角」「胶囊圆角」。\n2. 点击高度切换按钮在 84dp 与 168dp 间变化，核对渐变填充完整铺满新区域。',
    expected: '渐变 Canvas 严格按统一圆角与各角独立圆角裁剪无溢出；尺寸动态变化时 onAreaChange 触发即时重绘，无留白或拉伸错位。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '子组件触控透传与 dither 兼容',
    desc: '验证渐变层 HitTestMode.None 不阻断子按钮点击，且 Android 专属 dither 属性安全兼容。',
    action: '点此验证渐变内点击',
    steps: '1. 可选切换 dither 属性（true / false / undefined）。\n2. 点击渐变卡片内部的按钮，核对点击计数、布局尺寸与 Result 判定。',
    expected: 'dither 在 true / false / undefined 间切换均不抛错，LinearGradient 具备非零尺寸布局，内部子按钮点击回调正常触发并累加计数。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: '非法 colors/locations/端点保护边界',
    desc: '验证少于 2 色、locations 偏长截断、locations 偏短/逆序/越界/NaN 及非法端点数组时的容错与恢复。',
    action: '测试边界输入',
    steps: '1. 初始状态为有效暖色基线渐变（红→黄）。\n2. 依次触发各类非法输入：1 色、locations 偏长（截断生效）、偏短、逆序、越界/NaN、非法端点数组 [0]，观察应用不崩溃且被拒更新保留上一帧有效渐变。\n3. 最后点击「恢复有效蓝紫渐变」，确认恢复正常重绘。',
    expected: 'locations 多于 colors 时警告并截断绘制；少于 2 色、locations 偏短/逆序/越界/NaN 被原生安全忽略并保留上一帧渐变不崩溃；非法端点回退默认；恢复合法参数后立即重绘蓝紫渐变。',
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
    title: 'F-03 圆角裁剪、触控与非法参数边界',
    data: [
      linearGradientCases['F-03-001'],
      linearGradientCases['F-03-002'],
      linearGradientCases['F-03-003'],
    ],
  },
];
