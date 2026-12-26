import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 邮件能力与客户端查询',
    data: [
      {
        id: 'F-01-001',
        title: '检测邮件服务可用性与状态枚举',
        desc: '调用 isAvailableAsync() 并校验 MailComposerStatus 枚举值。',
      },
      {
        id: 'F-01-002',
        title: '枚举设备已安装邮件客户端',
        desc: '调用 getClients() 并核对返回数组项与可用性一致性。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 邮件草稿拉起与格式边界',
    data: [
      {
        id: 'F-02-001',
        title: '拉起纯文本邮件草稿',
        desc: '填充收件人、抄送、密送、主题和正文，核对草稿弹窗与返回状态。',
      },
      {
        id: 'F-02-002',
        title: 'HTML 正文与附件草稿边界校验',
        desc: '验证富文本与本地临时附件；基于 mailto: 的平台按 ERR_MAIL_FORMAT 拦截。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  isAvailableAsync: 'F-01-001',
  MailComposerStatus: 'F-01-001',
  getClients: 'F-01-002',
  composeAsync: 'F-02-001',
};
