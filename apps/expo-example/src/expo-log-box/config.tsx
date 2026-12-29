import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  withoutANSIColorStyles: 'F-01-001',
  setupLogBox: 'F-01-001',
  parseWebBuildErrors: 'F-01-002',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 日志工具与错误解析',
    data: [
      {
        id: 'F-01-001',
        title: '验证 ANSI 清理与 setupLogBox',
        desc: '核对 withoutANSIColorStyles 清洗多段 ANSI 颜色、保留中文/换行/非文本引用，以及 @expo/log-box/lib setupLogBox 透传行为。',
      },
      {
        id: 'F-01-002',
        title: '验证 parseWebBuildErrors 错误解析分支',
        desc: '分别构造 TransformError、模块解析错误（resolution）与通用静态错误（static），核对返回结构与 parseErrorStack 调用。',
      },
    ],
  },
];
