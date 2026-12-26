import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  openMenu: 'F-01-001',
  hideMenu: 'F-01-001',
  closeMenu: 'F-01-001',
  registerDevMenuItems: 'F-01-002',
  isDevelopmentBuild: 'F-02-001',
  getCurrentProject: 'F-02-001',
  returnToLauncher: 'F-02-001',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 开发菜单透传接口',
    data: [
      {
        id: 'F-01-001',
        title: '开发菜单打开与自动收起',
        desc: '调用 openMenu → hideMenu → closeMenu 完成闭环，并附单独打开按钮。',
      },
      {
        id: 'F-01-002',
        title: '自定义开发菜单项注册与重置',
        desc: '通过 registerDevMenuItems 注册测试项后自动恢复为空列表。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 开发容器状态查询',
    data: [
      {
        id: 'F-02-001',
        title: '查询开发构建状态与返回启动器保护',
        desc: '核对 isDevelopmentBuild / getCurrentProject 与普通包 returnToLauncher 隔离。',
      },
    ],
  },
];
