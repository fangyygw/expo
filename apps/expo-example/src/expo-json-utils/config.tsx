import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 JSON 字典',
    data: [
      {
        id: 'F-01-001',
        title: '读取嵌套值和错误类型',
        desc: '核对中文嵌套字段、数组、空值回退和错误类型。',
      },
    ],
  },
];
