import type { CaseSection } from '../validation/SectionedCaseList';

export const documentPickerSections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 文档选择',
    data: [
      {
        id: 'F-01-001',
        title: '单选、多选与取消',
        desc: '打开系统文件选择器，检查缓存副本、文件回显和取消后重选。',
      },
      {
        id: 'F-01-002',
        title: '多类型筛选与参数边界',
        desc: '测试文本/音视频等通配符与具体 MIME 筛选，并校验空 type 数组参数边界。',
      },
    ],
  },
];
