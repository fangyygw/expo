import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 运行时与启动资源',
    data: [
      {
        id: 'F-01-001',
        title: '解析更新清单',
        desc: '解析内置清单，核对启动文件与运行时匹配规则。',
      },
    ],
  },
];
