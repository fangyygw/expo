import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  'default.getWebViewUserAgentAsync': 'F-01-002',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 配置与运行环境',
    data: [
      {
        id: 'F-01-001',
        title: '读取应用配置',
        desc: '核对内置应用 slug 和会话标识是否存在。',
      },
      {
        id: 'F-01-002',
        title: '读取 WebView UA',
        desc: '查看设备返回的 User-Agent 状态和长度。',
      },
    ],
  },
];
