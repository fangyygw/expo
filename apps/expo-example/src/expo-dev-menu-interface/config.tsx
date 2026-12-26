import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 菜单项与宿主注册契约',
    data: [
      {
        id: 'F-01-001',
        title: '校验菜单项去重与非空约束',
        desc: '保留不同的菜单项名称，并拦截重复或空白名称。',
      },
    ],
  },
];
