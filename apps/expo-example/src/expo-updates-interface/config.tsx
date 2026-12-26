import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 更新控制器状态机契约',
    data: [
      {
        id: 'F-01-001',
        title: '验证更新状态实例隔离与初始序列号',
        desc: '创建两个 UpdateState 实例，修改其中一个不应影响另一个，初始序列号为 0。',
      },
    ],
  },
];
