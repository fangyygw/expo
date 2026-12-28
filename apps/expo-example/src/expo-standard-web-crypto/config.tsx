import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  'default.getRandomValues': 'F-01-001',
  polyfillWebCrypto: 'F-01-002',
  default: 'F-01-001',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 随机数组与全局兼容',
    data: [
      {
        id: 'F-01-001',
        title: '原地填充随机数组',
        desc: '用 Web Crypto 填充 Uint8Array 和 Uint16Array，并核对对象引用。',
      },
      {
        id: 'F-01-002',
        title: '验证已有全局 Web Crypto',
        desc: '全局 crypto 已就绪时调用 polyfill，核对原对象和方法都保留。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 原有接口断言',
    data: [
      {
        id: 'F-02-001',
        title: '随机数组类型和引用',
        desc: '复测两种整数数组是否原地填充。',
      },
    ],
  },
];
