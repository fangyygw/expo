import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 标题、文本与布局',
    data: [
      {
        id: 'F-01-001',
        title: '语义文本与列表',
        desc: '切换标题和列表项目，核对粗体、斜体、列表及内容更新。',
      },
      {
        id: 'F-01-002',
        title: '标题层级与区域布局',
        desc: '同时预览 H1–H6 及语义区域，观察不同层级的上下顺序。',
      },
      {
        id: 'F-01-003',
        title: '内联样式、引述与分隔',
        desc: '检查强调、删除线、高亮、日期和代码块的视觉输出。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 表格与链接',
    data: [
      {
        id: 'F-02-001',
        title: '表头、表身与汇总',
        desc: '切换表格数据，核对表注、行列与汇总对齐。',
      },
      {
        id: 'F-02-002',
        title: '链接组件的本地点击',
        desc: '点按 A 组件并核对点击计数。',
      },
    ],
  },
];
