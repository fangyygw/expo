import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 事件队列',
    data: [
      {
        id: 'F-01-001',
        title: '确认后台事件入队与去重',
        desc: '在独立缓存队列里检查跨实例读回、去重与确认。',
      },
    ],
  },
];
