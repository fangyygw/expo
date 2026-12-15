export type CheckboxCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type CheckboxSection = {
  id: string;
  title: string;
  data: CheckboxCaseSpec[];
};

export const checkboxCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '模块导出与零原生校验',
    desc: '验证 expo-checkbox 与 本地复选框兼容入口 导出恒等、为普通函数组件且零原生依赖。',
    action: '检查模块导出',
    expected: 'expo-checkbox 仅导出 Checkbox 与 default 且二者严格恒等（普通函数组件，arity=1、非 forwardRef）；本地复选框兼容入口 再导出完全一致；ExpoCheckbox 无原生模块注册（optional 返回 null）。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '默认尺寸、样式覆盖与四态布局',
    desc: '通过 onLayout 实测默认 20×20、自定义 style 44×44 及四态组合渲染，并复核 HarmonyOS 默认配色边界。',
    action: '验证布局与尺寸',
    expected: '默认复选框及四态（未选中/禁用未选中/选中/禁用选中）onLayout 尺寸均为 20×20（±1 dp）；自定义 style 覆盖为 44×44（±1 dp）；Platform.select({ ios, android }) 在 HarmonyOS 返回 undefined。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: '受控切换与 onValueChange 往返',
    desc: '手动点击受控复选框完成未选中 -> 选中 -> 未选中往返，验证 onValueChange 回调参数序列准确取反。',
    action: '验证切换序列',
    precondition: '在 HarmonyOS 设备上运行示例应用，当前页面复选框初始为未选中（false）。',
    steps: '1. 连续点击下方受控复选框至少 2 次（false -> true -> false）。\n2. 观察勾选态与对勾实时切换。\n3. 点击「验证切换序列」，查看 Result。',
    expected: 'onValueChange 依次收到 [true, false]（!value 取反），受控状态随之切换并正确显示/隐藏对勾。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: 'onChange 与 onValueChange 非对称契约',
    desc: '同时传入 onValueChange 与 onChange，验证原生/HarmonyOS 实现仅触发 onValueChange 而不触发 onChange。',
    action: '验证回调契约',
    precondition: '在 HarmonyOS 设备上运行示例应用。',
    steps: '1. 点击下方同时绑定 onValueChange 与 onChange 的复选框至少 1 次。\n2. 点击「验证回调契约」，查看 Result。',
    expected: 'onValueChange 触发次数 >= 1 且传回正确布尔值；onChange 触发次数恒为 0（上游 ExpoCheckbox.tsx 原生实现解构丢弃 onChange，仅 Web 端双发，业务应统一使用 onValueChange）。',
  },
  'F-02-003': {
    id: 'F-02-003',
    title: '禁用态（disabled）拦截点击',
    desc: '点击 disabled=true 的未选中与已选中复选框，验证触摸到达节点但 Pressable 拦截 onValueChange。',
    action: '验证禁用拦截',
    precondition: '在 HarmonyOS 设备上运行示例应用。',
    steps: '1. 点击下方灰色禁用态复选框（未选中或已选中）至少 1 次，确认外层容器触摸计数增加。\n2. 点击「验证禁用拦截」，查看 Result。',
    expected: '外层触摸计数 >= 1（触摸已送达节点），但 onValueChange 触发次数恒为 0，勾选状态保持不变。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: '自定义颜色与默认配色对比（目检）',
    desc: '对比多种自定义 color 在选中/未选中态的边框与填充表现，以及无 color 时在浅/深底上的默认配色边界。',
    action: '记录目检状态',
    precondition: '在 HarmonyOS 真机上运行示例应用。',
    steps: '1. 依次点击蓝色、绿色、红色、紫色复选框，观察选中态背景色与边框色随 color 生效、白色对勾清晰。\n2. 对比「无 color」示例在浅色卡片与深色衬底上的表现（因 HarmonyOS 下 Platform.select({ ios, android }) 为 undefined，无 color 选中态为透明底+白勾，业务应显式传 color）。\n3. 点击「记录目检状态」。',
    expected: '显式传入 color 时，未选中显示对应色边框，选中显示对应色填充与清晰白色对勾；无 color 时在深色衬底上可见白色对勾，验证默认配色边界与文档一致。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: '尺寸、圆角与禁用叠加样式（目检）',
    desc: '验证自定义宽高、圆角及 color + disabled 叠加时的样式覆盖优先级，并实时显示 onLayout 尺寸。',
    action: '读取当前样式布局',
    precondition: '在 HarmonyOS 真机上运行示例应用。',
    steps: '1. 观察 16×16、20×20、32×32、44×44 及圆形（borderRadius=22）复选框的边框与对勾缩放比例。\n2. 点击「切换全选」观察所有非禁用复选框同步切换，并观察带 color 的禁用复选框呈现置灰样式（#CCD6DD / #AAB8C2）。\n3. 点击「读取当前样式布局」。',
    expected: '各尺寸与圆角渲染清晰不裁切，onLayout 读数与目标宽高一致；disabled 样式位于 style 数组后段，视觉上覆盖自定义 color 呈灰态。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: '多选表单与无障碍属性透传（目检）',
    desc: '结合全选/反选、hitSlop 扩大热区与 accessibilityLabel / accessibilityHint / testID 验证真实表单交互。',
    action: '记录表单状态',
    precondition: '在 HarmonyOS 真机上运行示例应用（可选开启屏幕朗读验证无障碍播报）。',
    steps: '1. 在下方偏好设置清单中勾选或取消各项，测试点击复选框及周边 hitSlop 热区。\n2. 使用「全选 / 清空 / 反选」按钮验证受控联动。\n3. 点击「记录表单状态」，核对已选项与无障碍状态摘要。',
    expected: '多选表单联动流畅，hitSlop 扩大点击热区生效，组件固定暴露 accessibilityRole="checkbox" 与实时 accessibilityState（checked / disabled），自定义 label / hint / testID 正常透传。',
  },
} satisfies Record<string, CheckboxCaseSpec>;

export const expoCheckboxSections: CheckboxSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与布局基线',
    data: [
      checkboxCases['F-01-001'],
      checkboxCases['F-01-002'],
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 受控交互与回调行为',
    data: [
      checkboxCases['F-02-001'],
      checkboxCases['F-02-002'],
      checkboxCases['F-02-003'],
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 颜色、样式与无障碍核对',
    data: [
      checkboxCases['F-03-001'],
      checkboxCases['F-03-002'],
      checkboxCases['F-03-003'],
    ],
  },
];
