import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 短信可用性与草稿',
    data: [
      { id: 'F-01-001', title: '检查短信服务', desc: '返回布尔值，false 表示当前环境没有短信界面。' },
      { id: 'F-01-002', title: '打开固定样本短信草稿', desc: '短信面板能预填指定测试内容，取消返回 cancelled 或 unknown。' },
    ],
  },
  {
    id: 'F-12',
    title: 'F-12 附件边界',
    data: [
      { id: 'F-12-001', title: '检查鸿蒙短信附件边界', desc: '包含附件的调用在打开短信界面前被拒绝。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'isAvailableAsync': 'F-01-001',
  'sendSMSAsync': 'F-01-002',
};
