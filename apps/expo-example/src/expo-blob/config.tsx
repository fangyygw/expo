import type { CaseSection } from '../validation/SectionedCaseList';

export const methodCases: Readonly<Record<string, string>> = {
  'Blob#arrayBuffer': 'F-01-002',
  'Blob#bytes': 'F-01-003',
  'Blob#slice': 'F-01-004',
  'Blob#stream': 'F-01-005',
  'Blob#text': 'F-01-006',
  Blob: 'F-01-001',
  'Blob#toString': 'F-01-001',
  'Blob#size': 'F-01-001',
  'Blob#type': 'F-01-004',
};

export const sections: CaseSection[] = [
  {
    id: 'F-01',
    title: 'F-01 读取、切片与流',
    data: [
      {
        id: 'F-01-001',
        title: '二进制快照与负下标切片',
        desc: '修改原始数组后读取快照，再从末尾切出中文。',
      },
      {
        id: 'F-01-002',
        title: '读取独立缓冲区',
        desc: '改写返回的缓冲区，对照原始 Blob 的内容。',
      },
      {
        id: 'F-01-003',
        title: '读取字节数组',
        desc: '读取固定二进制值，核对字节数组类型和顺序。',
      },
      {
        id: 'F-01-004',
        title: '按 UTF-8 字节切片',
        desc: '截取覆盖单个汉字的区间，显示文字、字节数与 MIME。',
      },
      {
        id: 'F-01-005',
        title: '逐块读取流',
        desc: '读完整个流后核对字节顺序、总长度和结束状态。',
      },
      {
        id: 'F-01-006',
        title: '读取 UTF-8 文本',
        desc: '读取中英文混排文本，核对字符与二进制长度。',
      },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 原有接口断言',
    data: [
      {
        id: 'F-02-001',
        title: '中文边界与独立副本',
        desc: '同时验证 MIME、中文切片和修改副本后的原始文本。',
      },
    ],
  },
];
