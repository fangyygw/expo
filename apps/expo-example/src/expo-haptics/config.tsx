export type Item = {
  id: string;
  title: string;
  desc: string;
};

export type Group = {
  id: string;
  title: string;
  data: Item[];
};

export const expoHapticsSections: Group[] = [
  {
    id: 'F-01',
    title: 'F-01 反馈样式',
    data: [
      { id: 'F-01-001', title: '选择反馈', desc: '触发选择变化脉冲。' },
      { id: 'F-01-002', title: '冲击反馈', desc: '对比五种冲击样式。' },
      { id: 'F-01-003', title: '通知反馈', desc: '对比成功、警告和错误通知。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 参数校验',
    data: [
      { id: 'F-02-001', title: '非法参数', desc: '核对原生错误码及后续调用。' },
    ],
  },
];
