import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 通用基础与容器控件',
    data: [
      {
        id: 'F-01-001',
        title: '滚轮与菜单同步',
        desc: '用两种选择器切换时长，核对同步、计数和禁用行为。',
      },
      {
        id: 'F-01-002',
        title: '拖动底部弹层',
        desc: '切换半屏、八成和全屏，核对每次关闭的回调计数。',
      },
      {
        id: 'F-01-003',
        title: '检查控件注册',
        desc: '查询当前平台原生 UI 模块与控件属性/事件注册。',
      },
      {
        id: 'F-01-004',
        title: '通用基础控件组合交互',
        desc: '联动预览 Button 全变体、Switch、Checkbox、Slider、Spacer、Collapsible、FieldGroup Header/Footer 与 RNHostView。',
      },
      {
        id: 'F-01-005',
        title: 'Host 主题着色、列表刷新与插槽交互',
        desc: '切换 seedColor / colorScheme / RTL、测量 onLayoutContent，验证 List onRefresh 与 ListItem 复合插槽和 colors。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 公开方法、Hook 与图标',
    data: [
      {
        id: 'F-02-001',
        title: '核对分组行位置',
        desc: '传入单行和三行的索引，核对首、中、末行标记。',
      },
      {
        id: 'F-02-002',
        title: '写入并读回可观察状态',
        desc: '写入新的样本文本，核对 getter 和输入框同步。',
      },
      {
        id: 'F-02-003',
        title: '选择并预览系统图标',
        desc: '传入多平台图标定义，验证 Icon.select、Host 内图标预览、点击事件与图片源渲染。',
      },
      {
        id: 'F-02-004',
        title: 'SwiftUI 与 Jetpack Compose 平台限定入口',
        desc: '在 iOS / Android 上验证 SwiftUI / Jetpack Compose 专属子入口，在 HarmonyOS 返回条件不满足。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 输入框与 Ref 方法',
    data: [
      {
        id: 'F-03-001',
        title: '通过 Ref 聚焦',
        desc: '用固定文本 ABCDE 验证 focus 的实际效果。',
      },
      {
        id: 'F-03-002',
        title: '通过 Ref 取消焦点',
        desc: '用固定文本 ABCDE 验证 blur 的实际效果。',
      },
      {
        id: 'F-03-003',
        title: '通过 Ref 清空内容',
        desc: '用固定文本 ABCDE 验证 clear 的实际效果。',
      },
      {
        id: 'F-03-004',
        title: '查询输入框焦点',
        desc: '用固定文本 ABCDE 验证 isFocused 的实际效果。',
      },
      {
        id: 'F-03-005',
        title: '选中固定文本区间',
        desc: '在 iOS 18+ 与 HarmonyOS 上用固定文本 ABCDE 验证 setSelection 效果，其他平台提示条件不满足。',
      },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 社区兼容组件',
    data: [
      {
        id: 'F-04-001',
        title: 'MaskedView 透明通道遮罩裁切',
        desc: '验证 @expo/ui/community/masked-view 的文字与胶囊透明通道遮罩裁切效果。',
      },
      {
        id: 'F-04-002',
        title: 'Community BottomSheet 与 Modal 命令式控制',
        desc: '验证 BottomSheetModalProvider、BottomSheetModal、useBottomSheet 与 Ref 命令序列。',
      },
      {
        id: 'F-04-003',
        title: 'DateTimePicker 多模式与弹窗/内联切换',
        desc: '验证 date / time / datetime 模式、日期边界约束、24 小时制及 inline / dialog 切换。',
      },
      {
        id: 'F-04-004',
        title: 'Slider、Picker、Segmented、Menu 与 Pager 综合交互',
        desc: '验证剩余 5 个社区兼容组件及其限位、嵌套菜单、Ref 聚焦与翻页控制。',
      },
    ],
  },
  {
    id: 'F-05',
    title: 'F-05 ArkUI 宿主与布局（@expo/ui/ark-ui）',
    data: [
      {
        id: 'F-05-001',
        title: 'Host 宿主容器',
        desc: '验证 colorScheme、layoutDirection、matchContents 动态尺寸同步与 onLayoutContent。',
      },
      {
        id: 'F-05-002',
        title: 'RNHostView 内嵌 RN 视图',
        desc: '验证 ArkUI 树内通过 ContentSlot 嵌入 React Native 组件、触摸转发与动态高度。',
      },
      {
        id: 'F-05-003',
        title: 'Column 纵向容器',
        desc: '验证 space 间距、alignItems、justifyContent 与 reverse 倒序布局。',
      },
      {
        id: 'F-05-004',
        title: 'Row 横向容器',
        desc: '验证 space、交叉轴对齐、主轴分布、reverse 与子项 layoutWeight 比例分配。',
      },
      {
        id: 'F-05-005',
        title: 'Stack 层叠容器',
        desc: '验证 9 方位 alignContent、zIndex 置顶切换与 offset 偏移叠放。',
      },
      {
        id: 'F-05-006',
        title: 'Scroll 滚动容器',
        desc: '验证纵横滚动、滚动条、回弹、边缘事件与 ScrollRef（scrollTo/scrollBy/scrollEdge）。',
      },
      {
        id: 'F-05-007',
        title: 'Blank 弹性空白',
        desc: '验证 Row/Column 内两端撑开、min 最小尺寸与 color 可视化槽位。',
      },
      {
        id: 'F-05-008',
        title: 'Divider 分割线',
        desc: '验证横向与纵向（vertical）分割线、strokeWidth、color 与 lineCap 端点样式。',
      },
      {
        id: 'F-05-009',
        title: 'List / ListItem / ListItemGroup',
        desc: '验证吸顶分组头尾、lanes 多列、选中态、onScrollIndex 与 ListRef.scrollToIndex。',
      },
    ],
  },
  {
    id: 'F-06',
    title: 'F-06 ArkUI 展示与图标（@expo/ui/ark-ui）',
    data: [
      {
        id: 'F-06-001',
        title: 'Text 原生文本',
        desc: '验证字号/字重/斜体、对齐、ellipsis/marquee 截断、装饰线、大小写与长按复制。',
      },
      {
        id: 'F-06-002',
        title: 'SymbolGlyph 系统符号',
        desc: '验证系统图标字号/粗细、单色/多色/层次渲染策略与动效策略。',
      },
      {
        id: 'F-06-003',
        title: 'Image 原生图片',
        desc: '验证本地资源与国内 HTTPS 图源、6 种 objectFit、圆形裁切及 onComplete/onError。',
      },
    ],
  },
  {
    id: 'F-07',
    title: 'F-07 ArkUI 交互与选择（@expo/ui/ark-ui）',
    data: [
      {
        id: 'F-07-001',
        title: 'Button 原生按钮',
        desc: '验证 capsule/normal/circle、emphasized/normal/textual/error、小号、禁用与图文子节点。',
      },
      {
        id: 'F-07-002',
        title: 'Toggle 多形态切换',
        desc: '验证 switch / checkbox / button 三种原生形态与自定义着色和受控同步。',
      },
      {
        id: 'F-07-003',
        title: 'Checkbox 复选框',
        desc: '验证圆形/圆角方形、自定义勾号 mark 样式与全选联动。',
      },
      {
        id: 'F-07-004',
        title: 'Slider 原生滑块',
        desc: '验证 outSet/inSet/none、步进刻度、气泡提示、反向、纵向与 onChange(value, mode)。',
      },
      {
        id: 'F-07-005',
        title: 'SegmentButton 分段按钮',
        desc: '验证 tab / capsule 双形态、自定义主题色、单项禁用与整体禁用。',
      },
      {
        id: 'F-07-006',
        title: 'Select 下拉选择器',
        desc: '验证原生下拉菜单、箭头方位、选中配色、受控切换与 onSelect 回调。',
      },
    ],
  },
  {
    id: 'F-08',
    title: 'F-08 ArkUI 输入与反馈（@expo/ui/ark-ui）',
    data: [
      {
        id: 'F-08-001',
        title: 'TextInput 输入框与 Ref',
        desc: '验证多输入类型、下划线、密码图标、事件回调及 focus/blur/clear/setSelection。',
      },
      {
        id: 'F-08-002',
        title: 'Search 原生搜索栏',
        desc: '验证实时搜索过滤、搜索按钮提交、清除按钮与 SearchRef 命令式控制。',
      },
      {
        id: 'F-08-003',
        title: 'Progress 进度条（5 形态）',
        desc: '验证 linear / capsule / ring / scaleRing / eclipse 全部 5 种原生进度形态。',
      },
      {
        id: 'F-08-004',
        title: 'LoadingProgress 加载指示器',
        desc: '验证多尺寸、自定义着色与 enableLoading 启停控制。',
      },
    ],
  },
  {
    id: 'F-09',
    title: 'F-09 ArkUI 浮层与修饰符（@expo/ui/ark-ui）',
    data: [
      {
        id: 'F-09-001',
        title: 'Sheet 原生半模态弹窗',
        desc: '验证 bindSheet 多档 detents、标题/拖动条、内部 ArkUI 树交互与 onDismiss。',
      },
      {
        id: 'F-09-002',
        title: 'Menu 原生菜单',
        desc: '验证点击/长按/受控触发、分组标题、二级子菜单、勾选/禁用/危险项与 onSelect。',
      },
      {
        id: 'F-09-003',
        title: 'modifiers 通用修饰符引擎',
        desc: '验证 @expo/ui/ark-ui/modifiers 全部 26 个布局、外观、动效与生命周期修饰符。',
      },
    ],
  },
  {
    id: 'F-10',
    title: 'F-10 ArkUI 高级容器与导航（@expo/ui/ark-ui）',
    data: [
      {
        id: 'F-10-001',
        title: 'Flex 弹性流式容器',
        desc: '验证 direction、wrap/wrapReverse/noWrap、justifyContent 与 main/cross 间距。',
      },
      {
        id: 'F-10-002',
        title: 'Grid / GridItem 网格布局',
        desc: '验证 columnsTemplate、行列间距、跨列合并单元格、选中态与 ScrollRef。',
      },
      {
        id: 'F-10-003',
        title: 'Tabs / TabContent 原生页签',
        desc: '验证顶/底部页签栏、自定义 ReactNode TabBar、滑屏切换与 TabsRef.changeIndex。',
      },
      {
        id: 'F-10-004',
        title: 'Swiper 原生轮播容器',
        desc: '验证指示点、自动播放、循环、纵横方向、多卡同屏与 SwiperRef 命令控制。',
      },
      {
        id: 'F-10-005',
        title: 'Refresh 原生下拉刷新',
        desc: '验证下拉刷新指示器、promptText、onStateChange 状态流转与 onRefreshing 复位。',
      },
    ],
  },
  {
    id: 'F-11',
    title: 'F-11 ArkUI 展示与数据可视化（@expo/ui/ark-ui）',
    data: [
      {
        id: 'F-11-001',
        title: 'Badge 原生角标',
        desc: '验证数字角标（含 99+ 溢出）、文字角标、纯红点与三方位及配色切换。',
      },
      {
        id: 'F-11-002',
        title: 'Marquee 原生跑马灯',
        desc: '验证长文本跑马灯启停、速度 step、正反向与 onStart/onBounce 回调。',
      },
      {
        id: 'F-11-003',
        title: 'Gauge 原生数据量规表盘',
        desc: '验证多段色带/单色、起止角度、线宽与中心自定义子节点联动。',
      },
      {
        id: 'F-11-004',
        title: 'DataPanel 原生数据占比面板',
        desc: '验证 circle 环形与 line 条形双形态、多段配色、底轨色与光晕特效。',
      },
      {
        id: 'F-11-005',
        title: 'QRCode 原生二维码',
        desc: '验证动态内容编码、前景色/背景色主题切换与 contentOpacity 透明度。',
      },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 ArkUI 表单与选择器（@expo/ui/ark-ui）',
    data: [
      {
        id: 'F-12-001',
        title: 'TextArea 多行输入域与 Ref',
        desc: '验证多行输入、maxLength/showCounter 字数统计与 TextAreaRef 焦点/选区/清空。',
      },
      {
        id: 'F-12-002',
        title: 'Radio 原生单选框',
        desc: '验证同组互斥单选、dot/tick 指示样式、自定义着色与受控同步。',
      },
      {
        id: 'F-12-003',
        title: 'CheckboxGroup 全选复选组',
        desc: '验证与同组 Checkbox 的全选/半选/全不选双向联动及 onChange 事件。',
      },
      {
        id: 'F-12-004',
        title: 'Chip / ChipGroup 原生操作块',
        desc: '验证独立 Chip 激活/关闭/禁用态与 ChipGroup 单选/多选筛选分组。',
      },
      {
        id: 'F-12-005',
        title: 'Counter 原生步进计数器',
        desc: '验证加减回调 onInc/onDec、中心数值展示与上下界自动禁用。',
      },
      {
        id: 'F-12-006',
        title: 'Rating 原生星级评分',
        desc: '验证可交互滑动/点击评分、半星/整星步进与只读 indicator 模式。',
      },
      {
        id: 'F-12-007',
        title: 'TextPicker 原生文本滚轮',
        desc: '验证单列/双列滚轮切换、canLoop 循环滚动与 onChange(value, index)。',
      },
      {
        id: 'F-12-008',
        title: 'DatePicker 原生日期滚轮',
        desc: '验证公历/农历切换、起止日期边界与 onChange(Date) 实时同步。',
      },
      {
        id: 'F-12-009',
        title: 'TimePicker 原生时间滚轮',
        desc: '验证 24H/12H 制式、时分/时分秒格式切换与 onChange 时间对象回调。',
      },
      {
        id: 'F-12-010',
        title: 'CalendarPicker 原生下拉日历',
        desc: '验证系统月历弹窗触发器、对齐方位切换与 onChange(Date) 回调。',
      },
    ],
  },
  {
    id: 'F-13',
    title: 'F-13 ArkUI 弹窗与系统提示（@expo/ui/ark-ui）',
    data: [
      {
        id: 'F-13-001',
        title: 'Popup 原生气泡弹窗',
        desc: '验证 bindPopup 标准按钮气泡与自定义 ArkUI 内容气泡、方位与关闭同步。',
      },
      {
        id: 'F-13-002',
        title: 'AlertDialog 系统警告弹窗',
        desc: '验证 showAlertDialog 双按钮/单确认按钮、对齐方式与 onAction/onDismiss。',
      },
      {
        id: 'F-13-003',
        title: 'ActionSheet 系统列表弹窗',
        desc: '验证 showActionSheet 多项选择、取消按钮与 onSelect/onDismiss 回调。',
      },
      {
        id: 'F-13-004',
        title: 'CustomDialog 原生自定义弹窗',
        desc: '验证 CustomDialogController 承载自定义 ArkUI 交互子树与关闭同步。',
      },
      {
        id: 'F-13-005',
        title: 'Toast 与 showToast 系统提示',
        desc: '验证声明式 <Toast /> 与命令式 await showToast() 双入口及自定义样式。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  BottomSheet: 'F-01-002',
  Picker: 'F-01-001',
  Host: 'F-01-005',
  Button: 'F-01-004',
  Switch: 'F-01-004',
  Checkbox: 'F-01-004',
  Slider: 'F-01-004',
  Spacer: 'F-01-004',
  Collapsible: 'F-01-004',
  List: 'F-01-005',
  ListItem: 'F-01-005',
  FieldGroup: 'F-01-004',
  RNHostView: 'F-01-004',
  TextInput: 'F-03-001',
  Icon: 'F-02-003',
  getFieldItemPosition: 'F-02-001',
  useNativeState: 'F-02-002',
  'Icon.select': 'F-02-003',
  'TextInputRef#focus': 'F-03-001',
  'TextInputRef#blur': 'F-03-002',
  'TextInputRef#clear': 'F-03-003',
  'TextInputRef#isFocused': 'F-03-004',
  'TextInputRef#setSelection': 'F-03-005',
};
