import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 启动遥测模块契约',
    data: [
      {
        id: 'F-01-001',
        title: '校验默认导出与原生启动监控模块注册',
        desc: '核对 expo-insights 默认导出为空对象且原生 ExpoInsights 模块已注册；支持单调计时接口的平台检查连续读取不回退。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  default: 'F-01-001',
};
