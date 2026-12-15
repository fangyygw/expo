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

export const expoSystemUISections: Group[] = [
  {
    id: 'F-01',
    title: 'F-01 根窗口背景',
    data: [
      { id: 'F-01-001', title: '背景色读写', desc: '验证设置后读回规范化颜色。' },
      { id: 'F-01-002', title: '重置背景色', desc: '设置颜色后清除覆盖并读取回落值。' },
      { id: 'F-01-003', title: '根窗口观察', desc: '在透明观察窗对比根窗口实际颜色。' },
    ],
  },
  {
    id: 'F-02',
    title: 'F-02 参数校验',
    data: [
      { id: 'F-02-001', title: '非法颜色', desc: '确认拒绝非法色且保留原值。' },
    ],
  },
];
