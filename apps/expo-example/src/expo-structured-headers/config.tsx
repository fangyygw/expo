import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 RFC 8941 结构化字典契约',
    data: [
      {
        id: 'F-01-001',
        title: '结构化字段序列化、转义往返与重复键拦截',
        desc: '校验带逗号与引号的字符串可往返解析，并拒绝重复字典键。',
      },
    ],
  },
];
