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
