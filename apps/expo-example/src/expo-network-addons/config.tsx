import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 模块契约与平台适用性',
    data: [
      {
        id: 'F-01-001',
        title: '校验默认导出与平台适用性',
        desc: '上游 expo-network-addons 为 Android OkHttp Zstd/Brotli/Gzip 压缩构建插件，JS 默认导出应为空对象 {}。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  default: 'F-01-001',
};
