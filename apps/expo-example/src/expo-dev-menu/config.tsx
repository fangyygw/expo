import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  openMenu: 'F-01-001',
  hideMenu: 'F-01-001',
  closeMenu: 'F-01-001',
  registerDevMenuItems: 'F-01-002',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 开发菜单控制与自定义项',
    data: [
      {
        id: 'F-01-001',
        title: '打开、隐藏与关闭开发菜单',
        desc: '调用 openMenu → hideMenu → closeMenu 验证无阻塞闭环，并支持单独打开目视查看。',
      },
      {
        id: 'F-01-002',
        title: '注册自定义菜单项与重复拦截',
        desc: '注册测试菜单项并验证重复名称被拦截（ERR_DEV_MENU_ITEM），结束后恢复空列表。',
      },
    ],
  },
];
