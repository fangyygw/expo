import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 能力与配置',
    data: [
      {
        id: 'F-01-001',
        title: '检查评价能力',
        desc: '查看系统评价能力返回 true 还是 false。',
      },
      {
        id: 'F-01-002',
        title: '检查评价入口',
        desc: '核对入口状态与系统评价能力、商店地址是否一致。',
      },
      {
        id: 'F-01-003',
        title: '读取商店地址',
        desc: '核对商店地址是否与当前平台应用配置一致。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 系统评价',
    data: [
      {
        id: 'F-02-001',
        title: '请求系统评价',
        desc: '完成一次本地样例操作后观察系统评价面板。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  isAvailableAsync: 'F-01-001',
  hasAction: 'F-01-002',
  storeUrl: 'F-01-003',
  requestReview: 'F-02-001',
};
