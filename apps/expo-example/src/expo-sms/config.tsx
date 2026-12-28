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
    id: 'F-02',
    title: 'F-02 短信附件与平台边界',
    data: [
      { id: 'F-02-001', title: '发送带附件短信草稿与平台限制', desc: 'iOS / Android 拉起带附件彩信草稿；HarmonyOS 验证 ERR_SMS_ATTACHMENT 限制说明。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'isAvailableAsync': 'F-01-001',
  'sendSMSAsync': 'F-01-002',
};
