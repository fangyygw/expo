import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 接口与枚举契约',
    data: [
      {
        id: 'F-01-001',
        title: '校验跳转接口与枚举常量',
        desc: '核对 ActivityAction、ResultCode 枚举及原生跳转方法契约。',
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
        desc: '支持本应用包名快捷拉起或输入自定义包名测试权限与包查找边界。',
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
  ActivityAction: 'F-01-001',
  ResultCode: 'F-01-001',
  startActivityAsync: 'F-02-001',
  openApplication: 'F-02-002',
  getApplicationIconAsync: 'F-02-003',
};
