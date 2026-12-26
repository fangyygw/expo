export type WidgetsCaseSpec = {
  id: string;
  title: string;
  desc: string;
  action: string;
  precondition?: string;
  steps?: string;
  expected: string;
};

export type WidgetsSection = {
  id: string;
  title: string;
  data: WidgetsCaseSpec[];
};

export const widgetsCases = {
  'F-01-001': {
    id: 'F-01-001',
    title: '原生模块与 API 导出',
    desc: '验证 ExpoWidgets 原生模块、JS 公开导出面及非空 file:// widgetsDirectory 沙箱路径。',
    action: '检查模块导出',
    expected: 'ExpoWidgets 原生模块已注册且覆盖上游 stub；JS 层 9 项公开导出齐全；widgetsDirectory 为非空 file:// 路径且指向应用沙箱 expo-widgets 子目录。',
  },
  'F-01-002': {
    id: 'F-01-002',
    title: '构造入参校验与 JSON 树兼容',
    desc: '验证 createWidget 非法名称/布局抛 TypeError，且手写 JSON 布局树可正常建卡与更新快照。',
    action: '验证入参与 JSON 树',
    expected: '空名称或非函数/非字符串布局抛出 TypeError；手写 JSON 树被识别为 tree 模式，createWidget、updateSnapshot、getTimeline 与 reload 全链路无异常。',
  },
  'F-02-001': {
    id: 'F-02-001',
    title: 'JSX 组件编译与视图树渲染',
    desc: '验证带 "widget" 指令的 @expo/ui/swift-ui 组件编译还原、节点渲染、按钮 target 补全及快照落库。',
    action: '验证 JSX 渲染',
    expected: 'widget 函数经 Babel 替换为源码串并由 widgetRuntime 还原为 VStackView / HStackView / TextView / ProgressView / Button 节点；显式 target 原样保留、未命名按钮自动补全 __expo_widgets_target_0；props 文字注入视图树并写入时间线。',
  },
  'F-02-002': {
    id: 'F-02-002',
    title: '多尺寸、深浅色变体与沙箱图片',
    desc: '验证 renderVariants 按 systemSmall / systemMedium 与 light / dark 分别预渲染，以及沙箱 PNG 图片接入 ImageView。',
    action: '验证变体与图片',
    expected: 'systemSmall 与 systemMedium 渲染树不同，light 与 dark 渲染树不同；写入 widgetsDirectory 的 PNG 文件 URI 正确注入 ImageView.props.uiImage 并随快照写入时间线。',
  },
  'F-03-001': {
    id: 'F-03-001',
    title: 'updateSnapshot 单条替换与 reload',
    desc: '验证 updateSnapshot 将多条时间线整体替换为单条当前快照，且 widget.reload / reloadAllWidgets 不抛异常。',
    action: '验证快照与重载',
    expected: '先写入多条时间线后调用 updateSnapshot，getTimeline() 精确返回 1 条条目，时间戳落在当前窗口内且 props 深等还原；widget.reload() 与原生 reloadAllWidgets() 均同步执行不抛异常。',
  },
  'F-03-002': {
    id: 'F-03-002',
    title: 'updateTimeline 排程与持久化读回',
    desc: '验证多条固定基线时间线写入与读回无损，并支持强杀重启后单独验证持久化读回。',
    action: '写入并验证时间线',
    precondition: '已安装包含 expo-widgets 原生模块的示例应用（iOS / HarmonyOS；Android 为上游空桩不支持）。',
    steps: '1. 点击「写入并验证时间线」，将 3 条固定时间戳（过去/现在/未来 +6 分钟）条目写入影子存储并断言立即读回一致。\n2. （可选跨重启验证）强杀应用后重新进入本页，点击「仅读回持久化时间线」，核对 3 条基线仍完整存活。',
    expected: '写入后立即 getTimeline() 返回 3 条完整条目且时间戳与 props 无损；强杀重启后直接点击「仅读回持久化时间线」仍可读回相同 3 条持久化数据。',
  },
  'F-03-003': {
    id: 'F-03-003',
    title: '交互事件、按钮回推与 PushToStart 事件',
    desc: '验证用户交互事件 4 键契约、按钮 onPress 自动回推新 props、无回调按钮幂等及 PushToStart 令牌事件。',
    action: '验证事件闭环',
    expected: '模拟交互事件携带 source / target / timestamp / type="ExpoWidgetsUserInteraction"；点击 inc 按钮后自动执行 onPress 并将 count+1 推回时间线；点击 noop 按钮不改 props；PushToStart 监听收到令牌且取消订阅后不再触发。',
  },
  'F-04-001': {
    id: 'F-04-001',
    title: 'LiveActivity 拒绝语义与 after 策略',
    desc: '验证 HarmonyOS 上 LiveActivityFactory.start 诚实抛出 ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED 且 getInstances 为空。',
    action: '验证 LiveActivity 边界',
    expected: 'createLiveActivity 成功构造工厂实例，start() 同步抛出错误码 ERR_WIDGETS_LIVE_ACTIVITY_UNSUPPORTED，getInstances() 返回空数组 []；after(date) 正确返回 { after: date } 策略对象。',
  },
  'F-04-002': {
    id: 'F-04-002',
    title: '桌面卡片登记状态与推送目检',
    desc: '查看当前宿主桌面卡片注册表（formId/名称/尺寸），并手动推送快照或 6 分钟定时换条时间线。',
    action: '刷新卡片注册表',
    precondition: '若需在桌面观察真实服务卡片变化，宿主需在 app.json 配置 harmony.widgets并在桌面添加对应服务卡片；未加卡时可核对注册表为 0 条及推送 no-op 行为。',
    steps: '1. 点击「刷新卡片注册表」，查看当前已登记的桌面卡片数量与明细。\n2. 点击「推送测试快照」「排程 6 分钟定时换条」或「全量重载」，观察接口无报错。\n3. 若桌面已添加对应卡片，返回桌面目检卡片内容与 6 分钟后自动换条效果。',
    expected: '可准确读取 debugFormIdsCount 与 debugFormRecords；推送快照、定时换条与全量重载均无异常；已加卡场景下桌面卡片内容随推送同步更新。',
  },
} satisfies Record<string, WidgetsCaseSpec>;

export const expoWidgetsSections: WidgetsSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块导出与构造基线',
    data: [
      widgetsCases['F-01-001'],
      widgetsCases['F-01-002'],
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 JSX 视图渲染与多形态适配',
    data: [
      widgetsCases['F-02-001'],
      widgetsCases['F-02-002'],
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 快照、时间线与事件闭环',
    data: [
      widgetsCases['F-03-001'],
      widgetsCases['F-03-002'],
      widgetsCases['F-03-003'],
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 LiveActivity 与桌面卡片检查',
    data: [
      widgetsCases['F-04-001'],
      widgetsCases['F-04-002'],
    ],
  },
];
