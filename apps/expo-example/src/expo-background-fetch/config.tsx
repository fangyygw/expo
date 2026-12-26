import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 状态与注册流程',
    data: [
      { id: 'F-01-001', title: '读取后台调度状态', desc: '获取到有效状态枚举，平台无状态时允许 null。' },
      { id: 'F-01-002', title: '注册并验证测试任务', desc: '重复注册只生成一条任务，测试宿主回送匹配事件后自动注销。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 调度与清理',
    data: [
      { id: 'F-02-001', title: '注销指定测试任务', desc: '注册时为 true，注销后为 false。' },
      { id: 'F-02-002', title: '设置后台拉取最短间隔', desc: '有效间隔调用完成。鸿蒙实现应拒绝负数。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  BackgroundFetchResult: 'F-01-001',
  BackgroundFetchStatus: 'F-01-001',
  getStatusAsync: 'F-01-001',
  registerTaskAsync: 'F-01-002',
  unregisterTaskAsync: 'F-02-001',
  setMinimumIntervalAsync: 'F-02-002',
};
