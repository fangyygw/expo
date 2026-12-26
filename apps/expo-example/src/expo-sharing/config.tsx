import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  isAvailableAsync: 'F-01-001',
  shareAsync: 'F-01-002',
  getSharedPayloads: 'F-02-001',
  getResolvedSharedPayloadsAsync: 'F-02-002',
  clearSharedPayloads: 'F-02-003',
  useIncomingShare: 'F-02-004',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 发起分享',
    data: [
      {
        id: 'F-01-001',
        title: '检查系统分享服务',
        desc: '查询当前设备是否能打开系统分享面板，查看可用状态。',
      },
      {
        id: 'F-01-002',
        title: '分享内置测试图片',
        desc: '用内置 PNG 打开系统分享面板，核对分享内容后取消。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 接收入站分享',
    data: [
      {
        id: 'F-02-001',
        title: '读取入站分享原始数据',
        desc: '从其他应用分享测试图片进来，核对收到的记录数和类型。',
      },
      {
        id: 'F-02-002',
        title: '读取解析后的分享数据',
        desc: '接收测试分享后读取解析结果，检查内容类型和是否有 URI。',
      },
      {
        id: 'F-02-003',
        title: '清除已接收的测试分享',
        desc: '接收一份测试分享，清除后检查原始和解析列表是否都已清空。',
      },
      {
        id: 'F-02-004',
        title: '观察入站分享 Hook',
        desc: '接收测试样本后回到页面，观察 Hook 的记录数和解析状态。',
      },
    ],
  },
  {
    id: 'F-12',
    title: 'F-03 分享服务断言',
    data: [
      { id: 'F-12-001', title: '系统分享服务', desc: '检查设备是否提供分享服务，查看可用状态。' },
    ],
  },
];
