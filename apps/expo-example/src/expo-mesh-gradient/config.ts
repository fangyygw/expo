export type MeshGradientCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type MeshGradientSection = {
  id: string;
  title: string;
  data: MeshGradientCaseSpec[];
};

export const meshGradientCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '模块导出与基础 2×2 网格渲染',
    desc: '验证 MeshGradientView 导出与原生模块注册，核对 2×2 四角网格绘制及布局回调。',
    action: '校验导出与布局',
    steps: '1. 观察下方 2×2 四角网格渐变视图是否显示红、橙、紫、蓝平滑过渡。\n2. 点击「校验导出与布局」，核对 JS 导出、原生模块及容器布局尺寸。',
    expected: 'MeshGradientView 函数与 ExpoMeshGradient 原生模块均可用，容器布局宽高大于 0，画面呈现红/橙/紫/蓝四角平滑渐变。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '3×3 网格动态点位、配色与采样更新',
    desc: '动态修改 3×3 网格中心顶点坐标、反转配色与切换 resolution，并验证子视图交互。',
    action: '核对当前状态',
    steps: '1. 依次点击「移动中心点」「反转配色」「切换采样（1×1 / 8×8 / 16×16）」观察渐变形态与色彩实时变化。\n2. 点击渐变内的「子按钮」与下方「移除/添加子文本」，确认子视图显示在渐变上方且可正常响应点击。\n3. 点击「核对当前状态」汇总校验结果。',
    expected: '中心点偏移后色彩分布随之拉伸，反转配色后颜色对调，采样段数切换实时生效且无闪烁崩溃，子按钮计数正常递增。',
  },
  'F-01-003': {
    id: 'F-01-003',
    title: '2×3 矩形网格、透明度与尺寸/挂载变化',
    desc: '验证非方阵 2×3 网格、半透明色彩叠加、容器尺寸变化重绘与卸载重挂载生命周期。',
    action: '记录当前状态',
    steps: '1. 初始观察 2×3 半透明网格叠加在双色底图上，可透出底层文字「透明底图」。\n2. 依次点击「切为不透明 / 切为半透明」「切换 250 高 / 恢复 150 高」「卸载渐变 / 重新挂载」，观察遮盖变化、高度变化重绘及重挂载恢复。',
    expected: '半透明态可清晰透出底层双色背景与文字，不透明态完全遮盖底图；切换高度后渐变撑满新尺寸；卸载后无残留，重新挂载后正常恢复。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'smoothsColors 色彩插值对照',
    desc: '并排对比 smoothsColors 为 true 与 false 时相同 3×3 网格的颜色过渡效果。',
    action: '切换对照配色',
    steps: '1. 并排观察左侧（smoothsColors=true）与右侧（smoothsColors=false）的过渡差异。\n2. 点击「切换对照配色」在暖冷高对比与多色预设间切换，持续观察两侧色带变化。',
    expected: '左右两侧网格形状一致，smoothsColors=true 与 false 渲染正常无异常，开启平滑插值时顶点附近颜色更饱满、过渡曲线与线性模式存在可辨差异。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: 'ignoresSafeArea 与 mask（iOS 平台特有属性）',
    desc: '验证 iOS（SwiftUI）专属属性 ignoresSafeArea 与 mask 在各平台上的适用性结论（非 iOS 返回条件不满足，安全传参不崩溃）。',
    action: '校验平台适用性',
    steps: '1. 可选切换「ignoresSafeArea」与「mask」开关并点击渐变内子按钮，确认传参不会导致崩溃且子视图保持可交互。\n2. 点击「校验平台适用性」，查看 Result 结论。',
    expected: 'ignoresSafeArea 与 mask 为 iOS（SwiftUI）特有属性（@platform ios），Android / HarmonyOS 上 Result 进入「条件不满足」并清晰说明原因；组件传参不崩溃且子视图正常响应点击。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '空网格、单行列、超界坐标与分辨率边界',
    desc: '验证空网格、不足两列、非正/超大 resolution 及超出 [0, 1] 顶点坐标的容错表现。',
    action: '执行自动边界巡检',
    steps: '1. 可点击「执行自动边界巡检」依次切换所有边界配置，或手动点击下方各个边界按钮单独观察。\n2. 观察空网格与单列网格时不绘制三角形但保留子内容；非法分辨率兜底默认采样；超大分辨率自动限幅；超界坐标按容器裁剪。',
    expected: '所有边界配置切换过程中应用无崩溃、无白屏异常；空网格/单列不绘制渐变但子文本正常显示；恢复正常网格后渐变完整重绘。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '点色数量不匹配、非法颜色与恢复绘制',
    desc: '验证 points/colors 数量不足或包含非法颜色字符串时的容错兜底及恢复能力。',
    action: '执行异常与恢复巡检',
    steps: '1. 点击「执行异常与恢复巡检」依次经历「点数不足 → 颜色不足 → 非法颜色 → 恢复 2×2 正常网格」，或手动点击单项按钮观察。\n2. 确认异常态不会崩溃且子视图保持可见，恢复后正常绘制四角渐变。',
    expected: '点数不足、颜色不足及非法颜色（按透明黑兜底）均不导致崩溃或原生异常；恢复合法 2×2 参数后四角渐变完整恢复显示。',
  },
} satisfies Record<string, MeshGradientCaseSpec>;

export const expoMeshGradientSections: MeshGradientSection[] = [
  {
    id: 'F-01',
    title: 'F-01 基础网格渲染与动态更新',
    data: [
      meshGradientCases['F-01-001'],
      meshGradientCases['F-01-002'],
      meshGradientCases['F-01-003'],
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 色彩插值与平台属性兼容',
    data: [
      meshGradientCases['F-02-001'],
      meshGradientCases['F-02-002'],
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 参数边界容错与恢复',
    data: [
      meshGradientCases['F-03-001'],
      meshGradientCases['F-03-002'],
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 自动验证',
    data: [
      {
        id: 'F-04-001',
        title: '原生视图属性',
        desc: '网格的行、列、顶点、颜色、平滑和分辨率均已注册。',
        action: '运行用例',
        expected: '网格的行、列、顶点、颜色、平滑和分辨率均已注册。',
      },
    ],
  },
];
