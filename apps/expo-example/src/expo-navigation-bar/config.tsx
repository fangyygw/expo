import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 导航栏可见性、监听与 Hook',
    data: [
      {
        id: 'F-01-001',
        title: '读取与切换导航栏可见性',
        desc: '核对 getVisibilityAsync、setVisibilityAsync 与 NavigationBar.setHidden 状态切换与恢复。',
      },
      {
        id: 'F-01-002',
        title: '可见性变更监听与 useVisibility Hook',
        desc: '订阅 addVisibilityListener，切换导航栏可见性并验证回调及 Hook 状态。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 导航栏样式与声明式组件',
    data: [
      {
        id: 'F-02-001',
        title: '命令式设置导航栏按钮样式',
        desc: '依次测试 dark、light、auto、inverted 样式并自动恢复。',
      },
      {
        id: 'F-02-002',
        title: '声明式 NavigationBar 组件挂载与属性切换',
        desc: '动态挂载 NavigationBar 并切换 style/hidden 属性，验证卸载后无报错。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  getVisibilityAsync: 'F-01-001',
  setVisibilityAsync: 'F-01-001',
  'NavigationBar.setHidden': 'F-01-001',
  addVisibilityListener: 'F-01-002',
  useVisibility: 'F-01-002',
  'NavigationBar.setStyle': 'F-02-001',
  setStyle: 'F-02-001',
  NavigationBar: 'F-02-002',
};
