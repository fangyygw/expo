import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  withoutANSIColorStyles: 'F-01-001',
  parseWebBuildErrors: 'F-01-001',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 日志工具与回归断言',
    data: [
      {
        id: 'F-01-001',
        title: '验证 ANSI 清理与错误解析工具',
        desc: '调用 withoutANSIColorStyles、parseWebBuildErrors 与 setupLogBox，核对文本清洗与幂等行为。',
      },
      {
        id: 'F-01-002',
        title: '多段日志颜色与原始对象断言',
        desc: '复测 ANSI 颜色转义清理并保留中文、换行和非文本对象引用。',
      },
    ],
  },
];
