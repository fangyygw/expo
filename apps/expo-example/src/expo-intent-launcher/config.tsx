import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 接口检查',
    data: [
      {
        id: 'F-01-001',
        title: '检查鸿蒙跳转接口',
        desc: '核对鸿蒙宿主是否注册三个跳转接口。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 应用跳转与图标',
    data: [
      {
        id: 'F-02-001',
        title: '打开页面并读取返回结果',
        desc: '打开示例网页或系统设置，返回后核对结果码。',
      },
      {
        id: 'F-02-002',
        title: '按包名打开应用',
        desc: '填写已安装应用的包名，观察系统是否打开目标应用。',
      },
      {
        id: 'F-02-003',
        title: '读取当前应用图标',
        desc: '按当前应用包名读取 PNG 图标并检查预览。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  startActivityAsync: 'F-02-001',
  openApplication: 'F-02-002',
  getApplicationIconAsync: 'F-02-003',
};
