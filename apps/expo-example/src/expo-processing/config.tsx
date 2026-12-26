import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 Processing WebGL 画布',
    data: [
      {
        id: 'F-01-001',
        title: 'ProcessingView 画布初始化与帧循环断言',
        desc: '自动挂载 ProcessingView，校验尺寸有效且 draw 回调执行至少 3 帧后卸载清理。',
      },
      {
        id: 'F-01-002',
        title: 'ProcessingView 动态图形实时预览',
        desc: '实时渲染动画图形并支持切换配色方案与手动卸载，确认首帧后人工目检。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  ProcessingView: 'F-01-001',
};
