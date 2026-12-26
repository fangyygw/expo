import type { CaseSection } from '../validation/SectionedCaseList';

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 响应压缩协商',
    data: [
      { id: 'F-01-001', title: '检查测试服务的响应编码', desc: 'HTTP 为 200，实际编码与预期一致，并返回非零字节数。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 协议错误',
    data: [
      { id: 'F-02-001', title: '拒绝不支持的协议', desc: '原生接口以 ERR_NETWORK_URL 拒绝非 HTTPS 地址。' },
    ],
  },
];

export const methodCases: Readonly<Record<string, string>> = {
  'default': 'F-01-001',
  'default.inspectEncodingAsync': 'F-01-001',
  'inspectEncodingAsync': 'F-01-001',
};
