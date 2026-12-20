import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 选择器与底部弹层',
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
        desc: '查询鸿蒙控件的 value 属性和变更事件注册。',
      },
      {
        id: 'F-01-004',
        title: '通用基础控件组合交互',
        desc: '联动预览 Button、Switch、Checkbox、Slider、Collapsible、List、FieldGroup、RNHostView 等通用控件。',
      },
      {
        id: 'F-01-005',
        title: '社区兼容控件交互验证',
        desc: '在 HarmonyOS 上预览 community 的 Slider、Picker、SegmentedControl、Menu、PagerView 与 DateTimePicker。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 公开方法与 Hook',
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
        desc: '传入多平台图标定义，在鸿蒙核对实际选中的名称和图标。',
      },
      {
        id: 'F-02-004',
        title: 'SwiftUI 与 Jetpack Compose 平台限定入口',
        desc: '核对 iOS SwiftUI 与 Android Jetpack Compose 专属入口在 HarmonyOS 返回条件不满足。',
      },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 输入框 Ref 方法',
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
        desc: '用固定文本 ABCDE 验证 setSelection 的实际效果。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  getFieldItemPosition: 'F-02-001',
  useNativeState: 'F-02-002',
  'Icon.select': 'F-02-003',
  'TextInputRef#focus': 'F-03-001',
  'TextInputRef#blur': 'F-03-002',
  'TextInputRef#clear': 'F-03-003',
  'TextInputRef#isFocused': 'F-03-004',
  'TextInputRef#setSelection': 'F-03-005',
};
