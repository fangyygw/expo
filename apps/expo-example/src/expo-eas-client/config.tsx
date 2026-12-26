import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 EAS 客户端标识与确定性采样',
    data: [
      {
        id: 'F-01-001',
        title: '读取安装级持久化 clientID',
        desc: '校验 clientID 为合法 UUID v4 且与原生 EASClient 模块返回值一致。',
      },
      {
        id: 'F-01-002',
        title: '校验确定性均匀采样值 deterministicUniformValue',
        desc: '校验采样值为 [0, 1) 区间内的有限数字，重复读取保持稳定。',
      },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  clientID: 'F-01-001',
  deterministicUniformValue: 'F-01-002',
};
