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
        title: '验证全局 Web Crypto Polyfill',
        desc: '已有全局 crypto 时核对原引用保留；缺失时临时安装、填充随机字节、验证幂等性并还原。',
      },
      {
        id: 'F-01-003',
        title: '参数边界与异常校验',
        desc: '校验空数组、有符号整数数组、非整数数组（TypeError）与超 65536 字节（QuotaExceededError）。',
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
