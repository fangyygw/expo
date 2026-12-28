export type Item = {
  id: string;
  title: string;
  desc: string;
};

export type Group = {
  id: string;
  title: string;
  data: Item[];
};

export const expoHapticsSections: Group[] = [
  {
    id: 'F-01',
    title: 'F-01 反馈样式',
    data: [
      { id: 'F-01-001', title: '选择反馈', desc: '验证 selectionAsync 触发选择变化脉冲与返回值。' },
      { id: 'F-01-002', title: '冲击反馈', desc: '验证 impactAsync 五种 ImpactFeedbackStyle 及默认参数。' },
      { id: 'F-01-003', title: '通知反馈', desc: '验证 notificationAsync 三种 NotificationFeedbackType 及默认参数。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 参数校验',
    data: [
      { id: 'F-02-001', title: '非法参数', desc: '核对非法反馈参数被原生 CodedError 拒绝（记录实际 code）且后续有效调用正常。' },
    ],
  },
  {
    id: 'F-03',
    title: 'F-03 平台特有 API',
    data: [
      { id: 'F-03-001', title: 'Android 触感反馈', desc: '核对 performAndroidHapticsAsync（@platform android）与 AndroidHaptics 枚举，非 Android 平台进入条件不满足。' },
    ],
  },
  {
    id: 'F-04',
    title: 'F-04 自动验证',
    data: [
      { id: 'F-04-001', title: '无振动反馈和非法参数', desc: '无振动模式应正常返回，未知模式必须拒绝。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  selectionAsync: 'F-01-001',
  impactAsync: 'F-01-002',
  notificationAsync: 'F-01-003',
  performAndroidHapticsAsync: 'F-03-001',
  ImpactFeedbackStyle: 'F-01-002',
  NotificationFeedbackType: 'F-01-003',
  AndroidHaptics: 'F-03-001',
};
